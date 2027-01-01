"use client";
import Avatar from "@/app/_components/Avatar";
import Link from "next/link";
import { BellRing, BookOpen, Trash2 } from "@/lib/ui/icons";
import type { Z4SessionSummary } from "@/lib/z4chat/types";

/** "3 phút trước", "hôm qua" - short enough to sit on one line next to the name. */
function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";

  const minutes = Math.round((Date.now() - then) / 60_000);
  if (minutes < 1) return "vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;

  const days = Math.round(hours / 24);
  if (days === 1) return "hôm qua";
  if (days < 30) return `${days} ngày trước`;
  return new Date(then).toLocaleDateString("vi-VN");
}

export default function SessionCard({
  session,
  onDelete,
}: {
  session: Z4SessionSummary;
  onDelete: () => void;
}) {
  const unread = session.unreadCount > 0;

  return (
    <div
      className="flex items-start gap-2 border-b border-line px-4 py-3.5 hover:bg-surface sm:px-5"
    >
      <Link href={`/z4chat/${session.id}`} className="flex items-start gap-3.5 flex-1 min-w-0">
        <div className="relative shrink-0">
          <Avatar src={session.character.avatarUrl} name={session.character.name} className="h-14 w-14 text-2xl" />
          {unread && (
            <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 rounded-full bg-brand text-white text-[11px] font-bold flex items-center justify-center  ">
              {session.unreadCount}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <h3 className="text-white font-bold truncate">{session.character.name}</h3>
            <span className="text-faint text-[11px] shrink-0">{relativeTime(session.updatedAt)}</span>
          </div>

          {session.story && (
            <p className="flex items-center gap-1.5 text-sky text-xs mt-0.5 truncate">
              <BookOpen size={11} className="shrink-0" />
              {session.story.title}
            </p>
          )}

          {unread ? (
            <p className="flex items-center gap-1.5 text-sky text-[13px] font-semibold mt-1">
              <BellRing size={12} className="shrink-0" />
              {session.unreadCount === 1 ? "1 tin nhắn mới" : `${session.unreadCount} tin nhắn mới`}
            </p>
          ) : (
            <p className="text-muted text-[13px] leading-snug line-clamp-2 mt-1">
              {session.lastMessage
                ? `${session.lastMessage.role === "user" ? "Bạn: " : ""}${session.lastMessage.content.replace(/\*/g, "")}`
                : "Chưa có tin nhắn nào"}
            </p>
          )}
        </div>
      </Link>

      <button
        onClick={onDelete}
        className="-mr-3 flex h-11 w-11 shrink-0 items-center justify-center text-faint hover:text-danger"
        aria-label="Xoá cuộc trò chuyện"
      >
        <Trash2 size={18} />
      </button>
    </div>
  );
}
