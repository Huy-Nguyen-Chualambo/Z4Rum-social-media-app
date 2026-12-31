"use client";
import { useEffect } from "react";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useMatchStore } from "@/lib/store/useMatchStore";
import { useSocketStore } from "@/lib/store/useSocketStore";
import { useToast } from "@/lib/ui/toast";

type Incoming = { id: string; sessionId: string; from: string; content: string; createdAt: string };

type Resumed = { session?: { id: string; messages: Omit<Incoming, "sessionId">[] } | null; error?: string };

/** Keeps a chat with a stranger going on every page, not only while /match is open. */
export default function MatchListener() {
  const socket = useSocketStore((state) => state.socket);
  const token = useAuthStore((state) => state.token);
  const { push } = useToast();

  // The next person to log in on this tab must not see the last one's chat.
  useEffect(() => {
    if (!token) useMatchStore.getState().endSession();
  }, [token]);

  useEffect(() => {
    if (!socket) return;
    const match = useMatchStore.getState;

    const onFound = ({ sessionId }: { sessionId: string }) => {
      match().setFound(sessionId);
      if (!match().viewing) push("Đã tìm được người để chat. Vào Chat với người lạ nhé!", "success");
    };
    const onMessage = ({ id, sessionId, from, content, createdAt }: Incoming) => {
      if (sessionId !== match().sessionId) return;
      match().addMessage({ id, content, senderId: from, createdAt }, from === useAuthStore.getState().user?.id);
    };
    const onEnded = ({ sessionId }: { sessionId: string }) => {
      // Ending it yourself clears the session first, so this is the other side leaving.
      if (sessionId !== match().sessionId) return;
      match().endSession();
      push("Người lạ đã kết thúc cuộc trò chuyện", "info");
    };
    // This event also carries direct-message errors, which must not end the chat.
    const onError = ({ code, message }: { code?: string; message?: string }) => {
      if (code === "MATCH_ERROR" || code === "FORBIDDEN") match().endSession();
      push(message || "Có lỗi xảy ra", "error");
    };

    // Every connection starts here: the first one, after a drop, and after a reload.
    const onConnect = async () => {
      const asked = match().sessionId;
      let reply: Resumed;
      try {
        reply = await socket.timeout(10_000).emitWithAck("match:resume", asked ? { sessionId: asked } : {});
      } catch {
        // No answer, or a server that predates this event.
        reply = { error: "timeout" };
      }
      if (!socket.connected) return;
      const now = match();
      if (now.sessionId !== asked) return;
      if (reply.session) {
        if (reply.session.id === now.closed) return;
        now.resume(
          reply.session.id,
          reply.session.messages.map(({ id, from, content, createdAt }) => ({ id, content, createdAt, senderId: from })),
          useAuthStore.getState().user?.id,
        );
      } else if (asked && !reply.error) {
        now.endSession();
        push("Cuộc trò chuyện đã kết thúc khi bạn mất kết nối", "info");
      } else if (now.finding) {
        // The server dropped the search along with the old connection.
        socket.emit("match:join", { mode: now.matchMode });
      }
    };

    socket.on("connect", onConnect);
    if (socket.connected) onConnect();
    socket.on("match:found", onFound);
    socket.on("message:receive", onMessage);
    socket.on("session:ended", onEnded);
    socket.on("error", onError);
    return () => {
      socket.off("connect", onConnect);
      socket.off("match:found", onFound);
      socket.off("message:receive", onMessage);
      socket.off("session:ended", onEnded);
      socket.off("error", onError);
    };
  }, [socket, push]);

  return null;
}
