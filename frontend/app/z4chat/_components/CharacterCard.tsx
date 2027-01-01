"use client";
import Avatar from "@/app/_components/Avatar";
import { BellRing, Pencil, Trash2 } from "@/lib/ui/icons";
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
    <div className="relative flex gap-3.5 border-b border-line px-4 py-3.5 hover:bg-surface sm:px-5">
      <Avatar src={character.avatarUrl} name={character.name} className="h-[92px] w-[92px] text-4xl" />
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-1.5 font-semibold">
          {/* The whole row starts the chat; owner buttons sit above it. */}
          <button type="button" onClick={onChat} aria-label={`Chat với ${character.name}`} className="truncate text-left after:absolute after:inset-0">{character.name}</button>
          {character.proactive && <span title="Sẽ nhắn tin trước" className="shrink-0"><BellRing size={15} className="text-faint" /></span>}
        </h3>
        <p className="mt-0.5 line-clamp-2 text-sm leading-normal text-[#cfcfcf]">{character.tagline || character.description}</p>
        <p className="mt-0.5 truncate text-[13px] text-faint">
          {[character.tags.slice(0, 3).join(", "), !isOwner && character.owner && `của ${character.owner.username}`].filter(Boolean).join(" · ")}
        </p>
      </div>
      {isOwner && (
        <div className="relative z-10 flex shrink-0 self-start">
          <button type="button" onClick={onEdit} className="flex h-11 w-11 items-center justify-center text-muted hover:text-white" aria-label="Sửa nhân vật"><Pencil size={18} /></button>
          <button type="button" onClick={onDelete} className="flex h-11 w-11 items-center justify-center text-muted hover:text-danger" aria-label="Xoá nhân vật"><Trash2 size={18} /></button>
        </div>
      )}
    </div>
  );
}
