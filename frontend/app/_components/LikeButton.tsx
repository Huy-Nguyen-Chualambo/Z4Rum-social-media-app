"use client";
import { Heart, HeartFilled } from "@/lib/ui/icons";

export default function LikeButton({ liked, likes, onToggle }: { liked: boolean; likes: number; onToggle: () => void }) {
  const Icon = liked ? HeartFilled : Heart;
  return (
    <button
      type="button"
      aria-label="Thích bài viết"
      aria-pressed={liked}
      onClick={onToggle}
      className={`flex h-11 min-w-11 items-center gap-1.5 text-sm ${liked ? "text-like" : "text-muted hover:text-like"}`}
    >
      <Icon size={20} /><span className="tabular-nums">{likes}</span>
    </button>
  );
}
