"use client";
import { useEffect, useRef, useState } from "react";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useSocketStore } from "@/lib/store/useSocketStore";
import { useMatchStore } from "@/lib/store/useMatchStore";
import RequireAuth from "../_components/RequireAuth";
import { ChatInput, MessageBubble } from "../_components/ChatParts";
import PageHeader from "../_components/PageHeader";
import { AnimatePresence, motion } from "framer-motion";
import { Spy, X } from "@/lib/ui/icons";
import { quick } from "@/lib/ui/motion";
import { useToast } from "@/lib/ui/toast";

const modes = [
  { id: "normal", title: "Ai cũng được", hint: "Ghép cả nam và nữ" },
  { id: "opposite", title: "Khác giới", hint: "Chỉ ghép khác giới" },
] as const;
const openers = ["Hello, bạn ở đâu á?", "Đang nghe bài gì đó?", "Kể mình nghe một chuyện vui đi"];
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
      <div>
        <RequireAuth />
        <div className="mobile-chat-panel flex h-dvh flex-col overflow-hidden">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-md bg-raised"><Spy size={22} /></span>
              <div><h1 className="font-bold">Người lạ</h1><p className="text-xs text-muted">Hai bên đều ẩn danh</p></div>
            </div>
            <button type="button" onClick={handleEndSession} className="flex h-11 items-center gap-2 rounded-md border border-danger-line px-4 text-sm font-semibold text-danger hover:bg-danger-bg"><X size={17} />Kết thúc</button>
          </div>

          <div ref={chatContainerRef} role="log" aria-label="Tin nhắn" className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-3">
            {messages.length === 0 && (
              <div className="m-auto max-w-xs text-center">
                <p className="text-xl font-bold">Hai bạn đã gặp nhau</p>
                <p className="mb-4 mt-1 text-sm text-muted">Chưa biết nói gì? Chọn một câu.</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {openers.map((line) => <button key={line} type="button" onClick={() => setMessageInput(line)} className="min-h-11 rounded-md bg-raised px-4 text-sm font-semibold hover:bg-line">{line}</button>)}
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
      <PageHeader title="Chat với người lạ" />
      <div className="px-4 pt-7 sm:px-5">
        <AnimatePresence mode="wait" initial={false}>
          {finding ? (
            <motion.div key="finding" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={quick}>
              <h2 role="status" className="text-[27px] font-bold leading-tight">Đang tìm người cho bạn…</h2>
              <p className="mt-1.5 text-muted">Giữ trang này mở nhé, có người là vào chat luôn.</p>
              <div aria-hidden className="mt-7 h-1 overflow-hidden bg-raised"><div className="h-full w-1/3 bg-brand" style={{ animation: "searching 1.6s ease-in-out infinite" }} /></div>
              <button type="button" onClick={handleStopFinding} className="mt-7 h-12 w-full rounded-md border border-line-strong font-semibold hover:bg-raised">Huỷ tìm</button>
            </motion.div>
          ) : (
            <motion.div key="choose" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={quick}>
              <h2 id="match-title" className="text-[27px] font-bold leading-tight">Bạn muốn gặp ai?</h2>
              <p className="mt-1.5 text-muted">Hai bên đều ẩn danh. Có người là vào chat luôn.</p>
              <div role="radiogroup" aria-labelledby="match-title" className="mt-5 border-b border-line">
                {modes.map(({ id, title, hint }) => (
                  <label key={id} className="flex cursor-pointer items-center gap-3.5 border-t border-line py-4 has-focus-visible:outline-2 has-focus-visible:outline-sky">
                    <input type="radio" name="match-mode" checked={selectedMode === id} onChange={() => setSelectedMode(id)} className="peer sr-only" />
                    <span aria-hidden className="h-[22px] w-[22px] shrink-0 rounded-full border-2 border-line-strong peer-checked:border-[7px] peer-checked:border-brand peer-checked:bg-white" />
                    <span><span className="block text-[17px] font-semibold">{title}</span><span className="mt-0.5 block text-sm text-muted">{hint}</span></span>
                  </label>
                ))}
              </div>
              <button type="button" onClick={handleStartFinding} disabled={!socket || !user} className="mt-7 h-13 w-full rounded-md bg-brand font-semibold text-white hover:bg-brand-strong disabled:opacity-50">{socket && user ? "Tìm người để chat" : "Đang kết nối…"}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
