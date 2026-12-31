"use client";
import Avatar from "@/app/_components/Avatar";
import { BellRing, MessageSquare, Pencil, Trash2 } from "lucide-react";
import type { Z4Character } from "@/lib/z4chat/types";

export default function CharacterCard({
  character,
  isOwner,
  onChat,
  onEdit,
  onDelete,
}: {
  character: Z4Character;
  isOwner: boolean;
  onChat: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="bubble-in flex flex-col rounded-[26px] bg-surface p-4">
      <div className="flex items-start gap-3.5 mb-3">
        <Avatar src={character.avatarUrl} name={character.name} className="h-14 w-14 text-2xl" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="text-white font-bold truncate">{character.name}</h3>
            {character.proactive && (
              <span title="Sẽ nhắn tin trước" className="shrink-0 leading-none">
                <BellRing size={13} className="text-sky" />
              </span>
            )}
          </div>
          <p className="text-muted text-[13px] leading-snug line-clamp-2 mt-0.5">
            {character.tagline || character.description}
          </p>
          {!isOwner && character.owner && (
            <p className="text-faint text-xs mt-1">của {character.owner.username}</p>
          )}
        </div>
      </div>

      {character.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3.5">
          {character.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-raised px-2.5 py-1 text-xs font-semibold text-muted"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 mt-auto">
        <button
          onClick={onChat}
          className="flex-1 flex items-center justify-center gap-2 h-11 rounded-full bg-brand text-sm font-bold text-white hover:bg-brand-strong"
        >
          <MessageSquare size={15} />
          Bắt đầu chat
        </button>
        {isOwner && (
          <>
            <button
              onClick={onEdit}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-raised text-muted hover:text-white hover:bg-line"
              aria-label="Sửa nhân vật"
            >
              <Pencil size={15} />
            </button>
            <button
              onClick={onDelete}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-raised text-muted hover:text-danger hover:bg-line"
              aria-label="Xoá nhân vật"
            >
              <Trash2 size={15} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
