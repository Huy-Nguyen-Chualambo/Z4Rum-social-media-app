"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { RoomMessage } from "@/lib/theater/types";

export default function TheaterChat({
  messages,
  self,
  alone,
  canSend,
  onLogin,
  onSend,
  onClose,
}: {
  messages: RoomMessage[];
  self: string;
  alone: boolean;
  canSend: boolean;
  /** Set for a guest, who can read along but must log in to talk. */
  onLogin?: () => void;
  onSend: (text: string) => boolean;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages]);
  return (
    <section
      aria-label="Trò chuyện"
      className="flex min-h-0 min-w-0 flex-col border-t border-line bg-surface p-2.5 lg:border-l lg:border-t-0 [@media(max-height:500px)]:border-l [@media(max-height:500px)]:border-t-0"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold">Trò chuyện trong phòng</h2>
        <button
          aria-label="Đóng trò chuyện"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-xl hover:bg-raised"
        >
          <X size={16} />
        </button>
      </div>
      <div
        ref={log}
        role="log"
        aria-live="polite"
        className="mb-2 flex min-h-0 flex-1 flex-col overflow-y-auto text-[13px] leading-snug"
      >
        {messages.length ? (
          messages.map((m) => (
            <p key={m.id} className={`message-in my-0.5 w-fit max-w-full break-words rounded-[16px] rounded-bl-[4px] px-3 py-1.5 ${m.from === self ? "bg-brand/25" : "bg-raised"}`}>
              <span
                className={`font-semibold ${m.from === self ? "text-sky" : "text-fg"}`}
              >
                {m.username}:{" "}
              </span>
              {m.text}
            </p>
          ))
        ) : (
          <p className="text-faint">
            {onLogin
              ? "Đăng nhập để trò chuyện cùng cả phòng."
              : alone
                ? "Phòng chỉ có mình bạn. Bấm “Mời bạn” để gửi link cho bạn bè."
                : "Nói gì đó với cả phòng!"}
          </p>
        )}
      </div>
      {onLogin ? (
        <button
          onClick={onLogin}
          className="h-11 shrink-0 rounded-full bg-brand px-3 text-sm font-semibold text-white"
        >
          Đăng nhập để trò chuyện
        </button>
      ) : (
        <form
          className="flex shrink-0 gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (onSend(text)) setText("");
          }}
        >
          <input
            aria-label="Tin nhắn trong phòng"
            maxLength={200}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Nhắn cho cả phòng…"
            className="h-11 min-w-0 flex-1 rounded-full bg-raised px-4 outline-none focus:ring-2 focus:ring-sky text-base placeholder:text-faint md:text-sm"
          />
          <button
            disabled={!canSend || !text.trim()}
            className="h-11 rounded-full bg-brand px-4 text-sm font-semibold text-white disabled:opacity-40"
          >
            Gửi
          </button>
        </form>
      )}
    </section>
  );
}
