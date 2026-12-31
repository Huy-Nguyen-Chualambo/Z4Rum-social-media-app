import { Server, Socket } from "socket.io";
import { PrismaClient } from "@prisma/client";
import { verifyToken } from "./utils/jwt";
import { MatchService } from "./services/matchService";
import { initTheater } from "./theater/theater";

export function initSocket(io: Server, prisma: PrismaClient) {
  const matchService = new MatchService(prisma);
  // Who is waiting for a match, and through which connection: after a reconnect
  // the old connection can close late, and must not cancel the new one's search.
  const waiting = new Map<string, { mode: "normal" | "opposite"; socketId: string }>();

  io.use((socket, next) => {
    try {
      const token = (socket.handshake.auth as any)?.token || (socket.handshake.query as any)?.token;
      if (!token) return next(new Error("Unauthorized"));
      const decoded = verifyToken(token);
      (socket as any).userId = decoded.id;
      next();
    } catch (e) {
      next(new Error("Unauthorized"));
    }
  });

  // A namespace of its own: guests may watch here but never reach the account events below.
  const theater = io.of("/theater");
  theater.use((socket, next) => {
    try {
      const token = (socket.handshake.auth as any)?.token;
      if (typeof token === "string") (socket as any).userId = verifyToken(token).id;
    } catch {
      // A stale token only costs the account features: the viewer carries on as a guest.
    }
    next();
  });
  initTheater(theater, prisma);

  io.on("connection", (socket: Socket) => {
    const userId: string = (socket as any).userId;

    // Join personal room for direct messages
    socket.join(`user:${userId}`);

    socket.on("match:join", async (payload: unknown) => {
      try {
        const requestedMode = objectPayload(payload).mode;
        const mode = requestedMode || "normal";
        if (mode !== "normal" && mode !== "opposite") {
          return socket.emit("error", { code: "INVALID_INPUT", message: "Invalid match mode" });
        }
        const earlier = waiting.get(userId);
        waiting.set(userId, { mode, socketId: socket.id });
        // Joining again replaces the old place, so nobody is queued twice.
        if (earlier) await matchService.leave(userId, earlier.mode);
        const session = await matchService.join(userId, mode);
        if (session) {
          const room = `session:${session.id}`;
          socket.join(room);
          
          // Neither side learns who the other is, not even by id.
          const peers = io.sockets.sockets;
          for (const [, s] of peers) {
            if ((s as any).userId === session.userAId || (s as any).userId === session.userBId) {
              s.join(room);
              s.emit("match:found", { sessionId: session.id });
            }
          }
          waiting.delete(session.userAId);
          waiting.delete(session.userBId);
        } else {
          socket.emit("match:queueStatus", { position: 1 });
        }
      } catch (error: any) {
        socket.emit("error", { code: "MATCH_ERROR", message: error.message });
        waiting.delete(userId);
      }
    });

    // Sent on every connection: puts the socket back in its room and fills the gap.
    socket.on("match:resume", async (payload: unknown, reply: unknown) => {
      if (typeof reply !== "function") return;
      try {
        const sessionId = await matchService.findResumable(userId, objectPayload(payload).sessionId);
        if (!sessionId) return reply({ session: null });
        // Join before reading, so a message sent in between can't slip through.
        await socket.join(`session:${sessionId}`);
        const messages = await matchService.recentMessages(sessionId);
        reply({
          session: {
            id: sessionId,
            messages: messages.map(({ id, senderId, content, createdAt }) => ({ id, from: senderId === userId ? userId : STRANGER, content, createdAt })),
          },
        });
      } catch {
        reply({ error: "Could not resume" });
      }
    });

    socket.on("match:leave", async () => {
      try {
        const mode = waiting.get(userId)?.mode || "normal";
        await matchService.leave(userId, mode);
        waiting.delete(userId);
      } catch {
        socket.emit("error", { code: "MATCH_ERROR", message: "Could not leave queue" });
      }
    });

    // `reply` tells the sender the message is stored. Older clients don't ask for it.
    socket.on("message:send", async (payload: unknown, reply?: unknown) => {
      const answer = (result: { ok: boolean }) => {
        if (typeof reply === "function") reply(result);
      };
      try {
        const { sessionId, content } = objectPayload(payload);
        if (!sessionId || !content?.trim() || content.length > 4000) {
          answer({ ok: false });
          return socket.emit("error", { code: "INVALID_INPUT", message: "Invalid message" });
        }
        const session = await activeMemberSession(prisma, sessionId, userId);
        if (!session) {
          answer({ ok: false });
          return socket.emit("error", { code: "FORBIDDEN", message: "Session not found" });
        }
        await socket.join(`session:${sessionId}`);
        const message = await prisma.message.create({
          data: { content: content.trim(), senderId: userId, sessionId },
        });
        emitToSession(io, session, userId, "message:receive", (from) => ({
          id: message.id,
          sessionId,
          from,
          content: message.content,
          createdAt: message.createdAt,
        }));
        answer({ ok: true });
      } catch {
        answer({ ok: false });
      }
    });

    socket.on("session:end", async (payload: unknown) => {
      const { sessionId, reason } = objectPayload(payload);
      const session = sessionId ? await activeMemberSession(prisma, sessionId, userId) : null;
      if (!session) {
        return socket.emit("error", { code: "FORBIDDEN", message: "Session not found" });
      }
      await matchService.end(session.id);
      emitToSession(io, session, userId, "session:ended", (by) => ({ sessionId, by, reason: reason?.slice(0, 200) }));
    });

    socket.on("session:report", async (payload: unknown) => {
      const { sessionId, reason } = objectPayload(payload);
      const session = sessionId ? await activeMemberSession(prisma, sessionId, userId) : null;
      if (!session) {
        return socket.emit("error", { code: "INVALID_INPUT", message: "Invalid report" });
      }
      // The reporter never knows the other side's id, so it is looked up here.
      const offenderId = session.userAId === userId ? session.userBId : session.userAId;
      // For v1: log to console; extend with Report model later
      console.log("Report:", { sessionId, reporterId: userId, offenderId, reason: reason?.slice(0, 500) });
    });

    // Direct messages (DM)
    socket.on("dm:send", async (payload: unknown) => {
      const { to, content } = objectPayload(payload);
      if (!to || to === userId || !content?.trim() || content.length > 4000) {
        return socket.emit("error", { code: "INVALID_INPUT", message: "Invalid direct message" });
      }
      const receiver = await prisma.user.findUnique({ where: { id: to }, select: { id: true } });
      if (!receiver) return socket.emit("error", { code: "NOT_FOUND", message: "User not found" });
      const message = await prisma.message.create({ data: { content: content.trim(), senderId: userId, receiverId: to } });
      // emit to both parties
      io.to(`user:${to}`).emit("dm:receive", message);
      io.to(`user:${userId}`).emit("dm:receive", message);
    });

    socket.on("disconnect", () => {
      // Remove from queue on disconnect
      const place = waiting.get(userId);
      if (place?.socketId === socket.id) {
        matchService.leave(userId, place.mode).catch(() => {});
        waiting.delete(userId);
      }
    });
  });
}

/** What a client is told instead of the other person's id. */
const STRANGER = "stranger";

/** Tells both sides of a chat what `actorId` did: they see their own id, the other side sees a stranger. */
function emitToSession(
  io: Server,
  session: { id: string; userAId: string; userBId: string },
  actorId: string,
  event: string,
  payload: (actor: string) => unknown,
) {
  const otherId = session.userAId === actorId ? session.userBId : session.userAId;
  const room = `session:${session.id}`;
  io.to(room).except(`user:${otherId}`).emit(event, payload(actorId));
  io.to(room).except(`user:${actorId}`).emit(event, payload(STRANGER));
}

function objectPayload(value: unknown): Record<string, string | undefined> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const input = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(input).map(([key, item]) => [key, typeof item === "string" ? item : undefined])
  );
}

function activeMemberSession(prisma: PrismaClient, sessionId: string, userId: string) {
  return prisma.matchSession.findFirst({
    where: {
      id: sessionId,
      status: "active",
      OR: [{ userAId: userId }, { userBId: userId }],
    },
    select: { id: true, userAId: true, userBId: true },
  });
}
