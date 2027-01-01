"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { messageApi } from "@/lib/api/messageApi";
import { useToast } from "@/lib/ui/toast";
import { ArrowLeft, Loader2 } from "lucide-react";
import Avatar from "@/app/_components/Avatar";
import { ChatInput, MessageBubble } from "@/app/_components/ChatParts";
import { userApi } from "@/lib/api/userApi";
import RequireAuth from "@/app/_components/RequireAuth";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useSocketStore } from "@/lib/store/useSocketStore";

type DM = { id: string; content: string; senderId: string; receiverId?: string | null; createdAt: string };

export default function ChatPage() {
  const params = useParams<{ userId: string }>();
  const otherId = params?.userId as string;
  const { push } = useToast();
  const { token, user } = useAuthStore();
  const { socket, connect } = useSocketStore();

  const [messages, setMessages] = useState<DM[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [peer, setPeer] = useState<{ username: string; avatarUrl?: string } | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const pageActiveRef = useRef(true);

  const getLastReadMap = (): Record<string, string> => {
    try {
      const raw = localStorage.getItem("z4rum_last_read_dm");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };
  const setLastRead = (peerId: string, iso: string) => {
    try {
      const map = getLastReadMap();
      map[peerId] = iso;
      localStorage.setItem("z4rum_last_read_dm", JSON.stringify(map));
    } catch {}
  };

  const load = async () => {
    setLoading(true);
    try {
      const data = await messageApi.history(otherId);
      setMessages(data);
    } catch (e: any) {
      push(e?.response?.data?.error || "Tải tin nhắn thất bại", "error");
    } finally {
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 0);
    }
  };

  useEffect(() => {
    let active = true;
    setPeer(null);
    userApi.get(otherId).then((found) => active && setPeer(found)).catch(() => active && setPeer({ username: "Người dùng" }));
    return () => { active = false; };
  }, [otherId]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherId]);

  useEffect(() => {
    if (!token) return;
    if (!socket) connect(token);
    // subscribe
    const s = socket;
    if (!s) return;
    const handler = (m: DM) => {
      // only append if this DM is with the opened user
      if ((m.senderId === otherId && m.receiverId === user?.id) || (m.senderId === user?.id && m.receiverId === otherId)) {
        setMessages((prev) => [...prev, m]);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 0);
        // mark as read if message is in this open thread and from other
        if (pageActiveRef.current && m.senderId === otherId) setLastRead(otherId, m.createdAt);
      }
    };
    s.on("dm:receive", handler);
    return () => {
      s.off("dm:receive", handler);
    };
  }, [socket, token, connect, otherId, user]);

  // Mark read when opening this thread
  useEffect(() => {
    pageActiveRef.current = true;
    const latest = messages[messages.length - 1]?.createdAt;
    if (latest) setLastRead(otherId, latest);
    return () => {
      pageActiveRef.current = false;
      const latest2 = messages[messages.length - 1]?.createdAt;
      if (latest2) setLastRead(otherId, latest2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherId, messages.length]);

  const send = async () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    try {
      // prefer socket for realtime fanout
      const s = socket;
      if (s) {
        s.emit("dm:send", { to: otherId, content: text });
      } else {
        const m = await messageApi.send(otherId, { content: text });
        setMessages((prev) => [...prev, m]);
      }
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 0);
    } catch (e: any) {
      push(e?.response?.data?.error || "Gửi tin nhắn thất bại", "error");
    }
  };

  return (
    <div className="px-3 py-4 sm:px-5">
      <RequireAuth />
      <div className="mobile-chat-panel flex h-[calc(100dvh-96px)] flex-col overflow-hidden rounded-[26px] bg-surface">
        <div className="flex shrink-0 items-center gap-1 px-2 py-2.5">
          <Link href="/messages" aria-label="Quay lại tin nhắn" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-white"><ArrowLeft size={21} /></Link>
          <Link href={`/users/${otherId}`} className="flex min-w-0 items-center gap-3 rounded-full py-1 pr-4 hover:bg-raised">
            <Avatar src={peer?.avatarUrl} name={peer?.username} className="h-10 w-10 text-lg" />
            <h1 className="truncate font-bold">{peer?.username ?? "Đang tải…"}</h1>
          </Link>
        </div>
        <div role="log" aria-label="Tin nhắn" className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-3">
          {messages.map((m, index) => (
            <MessageBubble key={m.id} mine={m.senderId === user?.id} content={m.content} createdAt={m.createdAt} followed={messages[index + 1]?.senderId === m.senderId} />
          ))}
          {loading && <Loader2 aria-label="Đang tải tin nhắn" className="m-auto animate-spin text-mint" />}
          {!loading && !messages.length && <p className="m-auto text-sm text-muted">Chưa có tin nào. Gửi lời chào đi!</p>}
          <div ref={bottomRef} />
        </div>
        <ChatInput value={input} onChange={setInput} onSend={send} />
      </div>
    </div>
  );
}
