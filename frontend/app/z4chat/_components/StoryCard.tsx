"use client";
import { Pencil, Trash2, UserSquare } from "lucide-react";
import type { Z4Story } from "@/lib/z4chat/types";
import StoryCover from "./StoryCover";

export default function StoryCard({
  story,
  isOwner,
  onEdit,
  onDelete,
}: {
  story: Z4Story;
  isOwner: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="bubble-in flex flex-col rounded-[26px] bg-surface p-4">
      {story.coverUrl && <StoryCover src={story.coverUrl} className="mb-3.5 aspect-[3/2] w-full rounded-[18px]" />}
      <div className="flex items-start gap-3 mb-3">
        {!story.coverUrl && <StoryCover className="h-11 w-11 shrink-0 rounded-[34%]" />}
        <div className="min-w-0 flex-1">
          <h3 className="text-white font-bold truncate">{story.title}</h3>
          {story.synopsis && (
            <p className="text-muted text-[13px] leading-snug line-clamp-2 mt-0.5">{story.synopsis}</p>
          )}
          {!isOwner && story.owner && <p className="text-faint text-xs mt-1">của {story.owner.username}</p>}
        </div>
      </div>

      {story.userRoleName && (
        <p className="flex items-center gap-1.5 text-faint text-xs mb-3">
          <UserSquare size={12} className="shrink-0" />
          Bạn vào vai: <span className="text-muted">{story.userRoleName}</span>
        </p>
      )}

      {story.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3.5">
          {story.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-raised px-2.5 py-1 text-xs font-semibold text-muted"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 mt-auto pt-1">
        <p className="flex-1 text-faint text-xs">
          {story.openingScene ? "Có màn mở đầu" : "Chưa có màn mở đầu"}
        </p>
        {isOwner && (
          <>
            <button
              onClick={onEdit}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-raised text-muted hover:text-white hover:bg-line"
              aria-label="Sửa cốt truyện"
            >
              <Pencil size={15} />
            </button>
            <button
              onClick={onDelete}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-raised text-muted hover:text-danger hover:bg-line"
              aria-label="Xoá cốt truyện"
            >
              <Trash2 size={15} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
