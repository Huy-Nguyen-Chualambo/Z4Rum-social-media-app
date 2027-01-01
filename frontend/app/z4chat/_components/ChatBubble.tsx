"use client";
import Avatar from "@/app/_components/Avatar";
import { useEffect, useState } from "react";
import { BellRing, Check, Pencil, RefreshCw, Trash2, X } from "lucide-react";
import type { Z4Message } from "@/lib/z4chat/types";

/**
 * Renders *action* markup as italics and leaves speech alone - the convention the
 * system prompt asks the model to follow.
 */
function renderContent(content: string): React.ReactNode {
  return content.split(/(\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={index} className="text-muted not-italic opacity-90 italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

const formatTime = (iso: string): string => {
  try {
    return new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
};

export default function ChatBubble({
  message,
  characterName,
  avatarUrl,
  streaming,
  canRegenerate,
  repeatWarning,
  onRegenerate,
  onEdit,
  onDelete,
}: {
  message: Z4Message;
  characterName: string;
  avatarUrl?: string | null;
  streaming?: boolean;
  canRegenerate?: boolean;
  /** Set when this reply looked too much like recent ones. */
  repeatWarning?: boolean;
  onRegenerate?: () => void;
  onEdit?: (content: string) => void;
  onDelete?: () => void;
}) {
  const isUser = message.role === "user";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);

  useEffect(() => setDraft(message.content), [message.content]);

  const commit = () => {
    const next = draft.trim();
    if (next && next !== message.content) onEdit?.(next);
    setEditing(false);
  };

  return (
    <div className={`message-in flex gap-3 group ${isUser ? "flex-row-reverse" : ""}`}>
      {!isUser && (
        <Avatar src={avatarUrl} name={characterName} className="h-9 w-9 text-sm mt-1" />
      )}

      <div className={`max-w-[85%] sm:max-w-[75%] min-w-0 ${isUser ? "items-end" : "items-start"} flex flex-col`}>
        {message.kind === "proactive" && (
          <span className="flex items-center gap-1.5 text-sky text-[11px] font-bold mb-1 ml-1">
            <BellRing size={11} />
            {characterName} nhắn trước
          </span>
        )}

        {editing ? (
          <div className="w-full">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={Math.min(10, Math.max(2, draft.split("\n").length + 1))}
              autoFocus
              className="w-full bg-surface rounded-[20px] px-4 py-3 text-fg outline-none ring-2 ring-inset ring-violet resize-y leading-relaxed text-[15px]"
            />
            <div className="flex items-center gap-2 mt-2 justify-end">
              <button
                onClick={() => {
                  setDraft(message.content);
                  setEditing(false);
                }}
                className="p-2 rounded-xl border border-line text-muted hover:text-white"
                aria-label="Huỷ sửa"
              >
                <X size={14} />
              </button>
              <button
                onClick={commit}
                className="p-2 rounded-xl bg-brand text-white hover:bg-brand-strong"
                aria-label="Lưu sửa"
              >
                <Check size={14} />
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`px-4 py-2.5 rounded-[20px] text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
              isUser
                ? "bg-brand text-white rounded-br-[5px]"
                : message.kind === "opening"
                ? "bg-violet/15 text-fg rounded-bl-[5px]"
                : "bg-raised text-fg rounded-bl-[5px]"
            }`}
          >
            {streaming && message.content === "…" ? (
              <span role="status" aria-label={`${characterName} đang nhập`} className="flex h-6 items-center gap-1.5">
                {[0, 1, 2].map((dot) => <span key={dot} className="typing-dot h-2 w-2 rounded-full bg-violet" style={{ animationDelay: `${dot * 0.15}s` }} />)}
              </span>
            ) : renderContent(message.content)}
            {streaming && message.content !== "…" && <span className="inline-block w-1.5 h-4 ml-0.5 align-middle bg-violet animate-pulse" />}
          </div>
        )}

        {/* Repetition nudge: flagged, not auto-fixed - rewriting the character's
            line behind the user's back is worse than telling them about it. */}
        {repeatWarning && !streaming && (
          <button
            onClick={onRegenerate}
            className="flex items-center gap-1.5 mt-1.5 ml-1 text-[#fbbf24] hover:text-[#fcd34d] text-[11px] font-semibold"
          >
            <RefreshCw size={11} />
            Câu này khá giống mấy lượt trước — viết lại khác?
          </button>
        )}

        {!editing && !streaming && (
          <div
            className={`flex items-center gap-1 mt-1 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity ${
              isUser ? "flex-row-reverse" : ""
            }`}
          >
            <span className="text-faint text-[11px] px-1">{formatTime(message.createdAt)}</span>
            {canRegenerate && onRegenerate && (
              <button
                onClick={onRegenerate}
                className="p-1.5 rounded-xl text-faint hover:text-sky hover:bg-raised"
                aria-label="Tạo lại câu trả lời"
              >
                <RefreshCw size={13} />
              </button>
            )}
            {onEdit && (
              <button
                onClick={() => setEditing(true)}
                className="p-1.5 rounded-xl text-faint hover:text-sky hover:bg-raised"
                aria-label="Sửa tin nhắn"
              >
                <Pencil size={13} />
              </button>
            )}
            {onDelete && (
              <button
                onClick={onDelete}
                className="p-1.5 rounded-xl text-faint hover:text-danger hover:bg-raised"
                aria-label="Xoá tin nhắn"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
