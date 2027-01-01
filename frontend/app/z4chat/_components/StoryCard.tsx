"use client";
import { Pencil, Trash2 } from "@/lib/ui/icons";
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
    <div className="flex gap-3.5 border-b border-line px-4 py-3.5 sm:px-5">
      <StoryCover src={story.coverUrl} className="aspect-[3/2] w-[116px] shrink-0 self-start rounded-md sm:w-[168px]" />
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold leading-snug">{story.title}</h3>
        {story.synopsis && <p className="mt-0.5 line-clamp-2 text-sm leading-normal text-[#cfcfcf]">{story.synopsis}</p>}
        {story.userRoleName && <p className="mt-1 text-[13px] text-muted">Bạn vào vai: {story.userRoleName}</p>}
        <p className="mt-0.5 truncate text-[13px] text-faint">
          {[story.tags.slice(0, 3).join(", "), !isOwner && story.owner && `của ${story.owner.username}`, !story.openingScene && "chưa có màn mở đầu"].filter(Boolean).join(" · ")}
        </p>
      </div>
      {isOwner && (
        <div className="relative z-10 flex shrink-0 self-start">
          <button type="button" onClick={onEdit} className="flex h-11 w-11 items-center justify-center text-muted hover:text-white" aria-label="Sửa cốt truyện"><Pencil size={18} /></button>
          <button type="button" onClick={onDelete} className="flex h-11 w-11 items-center justify-center text-muted hover:text-danger" aria-label="Xoá cốt truyện"><Trash2 size={18} /></button>
        </div>
      )}
    </div>
  );
}
