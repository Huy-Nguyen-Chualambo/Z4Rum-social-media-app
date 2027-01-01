"use client";
import { Send } from "lucide-react";
import { clockTime, fullTime } from "@/lib/utils/time";

/** One message. Runs from the same person sit close; only the last shows a tail and the time. */
export function MessageBubble({ mine, content, createdAt, followed }: { mine: boolean; content: string; createdAt: string; followed: boolean }) {
  return (
    <div className={`message-in flex max-w-[82%] flex-col sm:max-w-[70%] ${mine ? "items-end self-end" : "items-start self-start"} ${followed ? "mb-1" : "mb-3"}`} style={{ transformOrigin: mine ? "100% 100%" : "0 100%" }}>
      <div className={`whitespace-pre-wrap rounded-[20px] px-4 py-2.5 text-[15px] leading-snug [overflow-wrap:anywhere] ${mine ? "bg-brand text-white" : "bg-raised"} ${followed ? "" : mine ? "rounded-br-[5px]" : "rounded-bl-[5px]"}`}>{content}</div>
      {!followed && <time dateTime={createdAt} title={fullTime(createdAt)} className="mt-1 px-1 text-xs text-faint">{clockTime(createdAt)}</time>}
    </div>
  );
}

export function ChatInput({ value, onChange, onSend, disabled = false }: { value: string; onChange: (value: string) => void; onSend: () => void; disabled?: boolean }) {
  return (
    <form className="chat-input-row flex shrink-0 items-center gap-2 px-3 py-3" onSubmit={(event) => { event.preventDefault(); onSend(); }}>
      <input value={value} onChange={(event) => onChange(event.target.value)} aria-label="Tin nhắn" placeholder="Nhắn gì đó…" autoComplete="off" className="h-12 min-w-0 flex-1 rounded-full bg-raised px-5 outline-none placeholder:text-faint focus:ring-2 focus:ring-sky" />
      <button type="submit" aria-label="Gửi tin nhắn" disabled={disabled || !value.trim()} className="group flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-strong disabled:bg-raised disabled:text-faint">
        <Send size={20} className="transition-transform duration-300 group-active:-translate-y-1 group-active:translate-x-1" />
      </button>
    </form>
  );
}
