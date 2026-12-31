"use client";
import { useEffect, useRef, useState } from "react";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useSocketStore } from "@/lib/store/useSocketStore";
import { useMatchStore } from "@/lib/store/useMatchStore";
import RequireAuth from "../_components/RequireAuth";
import Avatar from "../_components/Avatar";
import { ChatInput, MessageBubble } from "../_components/ChatParts";
import PageBubble from "../_components/PageBubble";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Search, Users, VenetianMask, X } from "lucide-react";
import { snappy, soft } from "@/lib/ui/motion";
import { sections } from "@/lib/ui/sections";
import { useToast } from "@/lib/ui/toast";

const modes = [
  { id: "normal", title: "Ai cũng được", hint: "Ghép cả nam và nữ", icon: Users },
  { id: "opposite", title: "Khác giới", hint: "Chỉ ghép khác giới", icon: Heart },
] as const;
const openers = ["Hello, bạn ở đâu á?", "Đang nghe bài gì đó?", "Kể mình nghe một chuyện vui đi"];
const crowd = [
  { color: "bg-sun", position: "left-1 top-8" },
  { color: "bg-mint", position: "right-2 top-3" },
  { color: "bg-violet", position: "bottom-5 right-4" },
  { color: "bg-orange", position: "bottom-9 left-3" },
];

export default function MatchPage() {
  const { user } = useAuthStore();
  const { socket } = useSocketStore();
  const finding = useMatchStore((state) => state.finding);
  const sessionId = useMatchStore((state) => state.sessionId);
  const messages = useMatchStore((state) => state.messages);
  const startFinding = useMatchStore((state) => state.startFinding);
  const endSession = useMatchStore((state) => state.endSession);
  const { push } = useToast();
  const [selectedMode, setSelectedMode] = useState<"normal" | "opposite">("normal");
  const [messageInput, setMessageInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const lastMessageCountRef = useRef(0);

  // The socket belongs to the whole app and outlives this page, so leaving
  // mid-search has to give up the place in the queue itself.
  useEffect(() => () => {
    if (!useMatchStore.getState().finding) return;
    useSocketStore.getState().socket?.emit("match:leave");
    useMatchStore.getState().endSession();
  }, []);

  // Check if user is near bottom of chat
  const isNearBottom = () => {
    const container = chatContainerRef.current;
    if (!container) return true;
    const threshold = 100; // pixels from bottom
    return container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
  };

  // Auto scroll only if user is near bottom or sent a message
  const scrollToBottom = (force = false) => {
    if (force || shouldAutoScrollRef.current) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 100);
    }
  };

  // Track scroll position
  useEffect(() => {
    const container = chatContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      shouldAutoScrollRef.current = isNearBottom();
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [sessionId]);

  // Messages arrive through MatchListener; here we only follow them.
  useEffect(() => {
    const isNew = messages.length > lastMessageCountRef.current;
    lastMessageCountRef.current = messages.length;
    if (isNew) scrollToBottom(messages[messages.length - 1].senderId === user?.id);
  }, [messages, user?.id]);

  useEffect(() => {
    const { setViewing } = useMatchStore.getState();
    setViewing(true);
    return () => setViewing(false);
  }, []);

  const handleStartFinding = () => {
    if (!socket || !user) return;
    startFinding(selectedMode);
    // Offline, MatchListener joins once the connection is back.
    if (socket.connected) socket.emit("match:join", { mode: selectedMode });
  };

  const handleStopFinding = () => {
    if (!socket) return;
    socket.emit("match:leave");
    endSession();
  };

  const handleEndSession = () => {
    if (!socket || !sessionId || !user) return;
    socket.emit("session:end", { sessionId, by: user.id });
    endSession();
  };

  const handleSendMessage = async () => {
    const text = messageInput.trim();
    if (!text || !socket || !sessionId || !user) return;

    shouldAutoScrollRef.current = true;
    setMessageInput("");
    const before = new Set(useMatchStore.getState().messages.map((message) => message.id));
    // The message shows when the server sends it back, so what you see was stored.
    const sent = await socket
      .timeout(10_000)
      .emitWithAck("message:send", { sessionId, from: user.id, content: text })
      .then((reply: { ok: boolean }) => reply.ok)
      // The answer can get lost although the message arrived.
      .catch(() => useMatchStore.getState().messages.some((message) => !before.has(message.id) && message.senderId === user.id && message.content === text));
    if (sent || useMatchStore.getState().sessionId !== sessionId) return;
    push("Tin chưa gửi được. Kiểm tra mạng rồi gửi lại nhé.", "error");
    setMessageInput((current) => current || text);
  };

  if (sessionId)
    return (
      <div className="px-3 py-4 sm:px-5">
        <RequireAuth />
        <div className="mobile-chat-panel flex h-[calc(100dvh-96px)] flex-col overflow-hidden rounded-[26px] bg-surface">
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="pop-in flex h-11 w-11 items-center justify-center rounded-[34%] bg-pink text-ink"><VenetianMask size={24} /></span>
              <div><h1 className="font-bold">Người lạ</h1><p className="text-xs text-muted">Hai bên đều ẩn danh</p></div>
            </div>
            <button type="button" onClick={handleEndSession} className="flex h-11 items-center gap-2 rounded-full bg-danger-bg px-4 text-sm font-bold text-danger hover:bg-danger-line"><X size={17} />Kết thúc</button>
          </div>

          <div ref={chatContainerRef} role="log" aria-label="Tin nhắn" className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-3">
            {messages.length === 0 && (
              <div className="m-auto max-w-xs text-center">
                <p className="font-display text-xl">Hai bạn đã gặp nhau</p>
                <p className="mb-4 mt-1 text-sm text-muted">Chưa biết nói gì? Chọn một câu.</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {openers.map((line) => <button key={line} type="button" onClick={() => setMessageInput(line)} className="min-h-11 rounded-full bg-raised px-4 text-sm font-semibold hover:bg-line">{line}</button>)}
                </div>
              </div>
            )}
            {messages.map((msg: { id: string; content: string; senderId: string; createdAt: string }, index: number) => (
              <MessageBubble key={msg.id} mine={msg.senderId === user?.id} content={msg.content} createdAt={msg.createdAt} followed={messages[index + 1]?.senderId === msg.senderId} />
            ))}
            <div ref={messagesEndRef} />
          </div>

          <ChatInput value={messageInput} onChange={setMessageInput} onSend={handleSendMessage} />
        </div>
      </div>
    );

  return (
    <div className="pb-8">
      <RequireAuth />
      <PageBubble section={sections.match} title="Chat với người lạ">Bảnh ghép kèo. Anh em mở lời.</PageBubble>
      <div className="px-3 sm:px-5">
        <AnimatePresence mode="wait" initial={false}>
          {finding ? (
            <motion.div key="finding" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={soft} className="flex flex-col items-center rounded-[28px] bg-surface px-5 pb-8 pt-6 text-center">
              <div aria-hidden className="relative flex h-60 w-60 items-center justify-center">
                {[0, 1, 2].map((ring) => <span key={ring} className="absolute inset-0 rounded-full border-2 border-pink opacity-0" style={{ animation: `ripple 2.7s ${ring * 0.9}s ease-out infinite` }} />)}
                {crowd.map(({ color, position }, index) => <span key={position} className={`absolute flex h-11 w-11 items-center justify-center rounded-[34%] font-display text-lg text-ink ${color} ${position}`} style={{ animation: `bob ${2 + index * 0.35}s ease-in-out infinite` }}>?</span>)}
                <Avatar src={user?.avatarUrl} name={user?.username} className="relative h-20 w-20 text-3xl" />
              </div>
              <p role="status" className="mt-2 text-lg font-extrabold">Đang tìm người cho bạn…</p>
              <p className="mt-1 text-sm text-muted">Giữ trang này mở nhé, có người là vào chat luôn.</p>
              <button type="button" onClick={handleStopFinding} className="mt-6 flex h-12 items-center gap-2 rounded-full bg-raised px-6 font-bold hover:bg-line"><X size={18} />Huỷ tìm</button>
            </motion.div>
          ) : (
            <motion.div key="choose" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={soft}>
              <h2 className="mb-3 font-extrabold">Bạn muốn gặp ai?</h2>
              <div className="grid grid-cols-2 gap-3">
                {modes.map(({ id, title, hint, icon: Icon }) => {
                  const active = selectedMode === id;
                  return (
                    <button key={id} type="button" aria-pressed={active} onClick={() => setSelectedMode(id)} className={`relative flex min-h-36 flex-col justify-between overflow-hidden rounded-[26px] p-4 text-left ${active ? "text-ink" : "bg-surface hover:bg-raised"}`}>
                      {active && <motion.span layoutId="match-mode" transition={snappy} className="absolute inset-0 rounded-[26px] bg-pink" />}
                      <Icon size={30} className={`relative transition-transform duration-300 ${active ? "-rotate-12 scale-110" : "text-pink"}`} />
                      <span className="relative"><span className="block font-extrabold">{title}</span><span className={`mt-0.5 block text-sm ${active ? "" : "text-muted"}`}>{hint}</span></span>
                    </button>
                  );
                })}
              </div>
              <button type="button" onClick={handleStartFinding} disabled={!socket || !user} className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-brand text-base font-extrabold text-white hover:bg-brand-strong disabled:opacity-50"><Search size={20} />{socket && user ? "Tìm người để chat" : "Đang kết nối…"}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
