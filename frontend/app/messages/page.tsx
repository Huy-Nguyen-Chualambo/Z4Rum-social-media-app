"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import Avatar from "@/app/_components/Avatar";
import PageBubble from "@/app/_components/PageBubble";
import RequireAuth from "@/app/_components/RequireAuth";
import { soft } from "@/lib/ui/motion";
import { sections } from "@/lib/ui/sections";
import { fullTime, relativeTime } from "@/lib/utils/time";
import { useToast } from "@/lib/ui/toast";
import { messageApi } from "@/lib/api/messageApi";
import { useSocketStore } from "@/lib/store/useSocketStore";
import { useAuthStore } from "@/lib/store/useAuthStore";

type Conversation = { peer: { id: string; username: string; avatarUrl?: string }, lastMessage: { id: string; content: string; createdAt: string; senderId: string; receiverId?: string } };

export default function MessagesIndexPage() {
  const { push } = useToast();
  const { user, token } = useAuthStore();
  const { socket, connect } = useSocketStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastReadByPeer, setLastReadByPeer] = useState<Record<string, string>>({});

  const getLastReadMap = (): Record<string, string> => {
    try {
      const raw = localStorage.getItem("z4rum_last_read_dm");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const list = await (messageApi as any).conversations();
      setConversations(list);
    } catch (e: any) {
      push(e?.response?.data?.error || "Tải hộp thoại thất bại", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    setLastReadByPeer(getLastReadMap());
  }, []);

  useEffect(() => {
    if (!token) return;
    if (!socket) connect(token);
    const s = socket;
    if (!s) return;
    const handler = (m: { id: string; content: string; createdAt: string; senderId: string; receiverId?: string }) => {
      const other = m.senderId === user?.id ? m.receiverId : m.senderId;
      if (!other) return;
      setConversations((prev) => {
        const rest = prev.filter((c) => c.peer.id !== other);
        const existing = prev.find((c) => c.peer.id === other);
        const updated: Conversation = {
          peer: existing?.peer || { id: other, username: other, avatarUrl: undefined },
          lastMessage: m,
        };
        return [updated, ...rest];
      });
    };
    s.on("dm:receive", handler);
    return () => {
      s.off("dm:receive", handler);
    };
  }, [socket, token, connect, user]);

  return (
    <div className="pb-8">
      <RequireAuth />
      <PageBubble section={sections.messages} title="Tin nhắn">Chuyện riêng, nói ở đây.</PageBubble>
      <div className="px-3 sm:px-5">
        {loading && !conversations.length && (
          <div aria-label="Đang tải hội thoại" className="space-y-3">
            {[0, 1, 2].map((row) => <div key={row} className="h-20 animate-pulse rounded-[24px] bg-surface" />)}
          </div>
        )}
        <ul className="space-y-1.5">
          {conversations.map((c, index) => {
            const mine = c.lastMessage.senderId === user?.id;
            const lastRead = lastReadByPeer[c.peer.id];
            const unread = !mine && (!lastRead || new Date(c.lastMessage.createdAt) > new Date(lastRead));
            return (
              <motion.li key={c.peer.id} layout="position" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ ...soft, delay: Math.min(index, 8) * 0.04 }}>
                <Link href={`/messages/${c.peer.id}`} className={`flex items-center gap-3.5 rounded-[24px] p-3 hover:bg-raised ${unread ? "bg-surface" : ""}`}>
                  <Avatar src={c.peer.avatarUrl} name={c.peer.username} className="h-14 w-14 text-2xl" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-bold">{c.peer.username}</span>
                      <time dateTime={c.lastMessage.createdAt} title={fullTime(c.lastMessage.createdAt)} className="shrink-0 text-xs text-faint">{relativeTime(c.lastMessage.createdAt)}</time>
                    </span>
                    <span className={`mt-0.5 block truncate text-sm ${unread ? "font-bold text-white" : "text-muted"}`}>{mine && "Bạn: "}{c.lastMessage.content}</span>
                  </span>
                  {unread && <span role="img" aria-label="Chưa đọc" className="pop-in h-3 w-3 shrink-0 rounded-full bg-mint" />}
                </Link>
              </motion.li>
            );
          })}
        </ul>
        {!loading && conversations.length === 0 && (
          <div className="py-10 text-center">
            <p className="font-bold">Chưa nhắn với ai cả</p>
            <p className="mt-1 text-sm text-muted">Tìm một người, mở hồ sơ rồi bấm Nhắn tin.</p>
            <Link href="/explore" className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-strong"><Search size={18} />Tìm người</Link>
          </div>
        )}
      </div>
    </div>
  );
}
