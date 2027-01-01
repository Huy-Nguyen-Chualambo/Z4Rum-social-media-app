"use client";
import Avatar from "@/app/_components/Avatar";
import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { bestStoriesFirst, isGoodFit } from "@/lib/z4chat/browse";
import type { Z4Character, Z4Story } from "@/lib/z4chat/types";
import Modal from "./Modal";
import StoryCover from "./StoryCover";
import { GhostButton, PrimaryButton } from "./FormBits";

/**
 * Pair a character with a story. Characters and stories are stored separately so
 * the same character can be dropped into any plot - this is where the two meet.
 */
export default function StartChatModal({
  open,
  character,
  stories,
  starting,
  onClose,
  onStart,
}: {
  open: boolean;
  character: Z4Character | null;
  stories: Z4Story[];
  starting: boolean;
  onClose: () => void;
  onStart: (storyId: string | null) => void;
}) {
  const [storyId, setStoryId] = useState<string | null>(null);

  if (!character) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Bắt đầu cuộc trò chuyện"
      maxWidth="max-w-xl"
      footer={
        <>
          <GhostButton onClick={onClose} disabled={starting}>
            Huỷ
          </GhostButton>
          <PrimaryButton onClick={() => onStart(storyId)} disabled={starting}>
            {starting ? <Loader2 size={16} className="animate-spin" /> : "Vào chat"}
          </PrimaryButton>
        </>
      }
    >
      <div className="flex items-center gap-4 mb-6 bg-surface border border-line rounded-xl p-4">
        <Avatar src={character.avatarUrl} name={character.name} className="h-14 w-14 text-2xl" />
        <div className="min-w-0">
          <h3 className="text-white font-bold truncate">{character.name}</h3>
          <p className="text-muted text-[13px] line-clamp-2">
            {character.tagline || character.description}
          </p>
        </div>
      </div>

      <p className="text-fg text-sm font-semibold mb-3">Chọn cốt truyện</p>

      <div className="space-y-2">
        <button
          onClick={() => setStoryId(null)}
          className={`w-full text-left p-4 rounded-xl border transition-all ${
            storyId === null
              ? "border-violet bg-violet/15"
              : "border-line hover:bg-raised/60"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Sparkles size={16} className="text-sky shrink-0" />
            <span className="text-white font-semibold text-sm">Không cần cốt truyện</span>
          </div>
          <p className="text-faint text-xs mt-1 ml-[26px]">Trò chuyện tự do, câu chuyện tự nảy ra khi chat.</p>
        </button>

        {bestStoriesFirst(character, stories).map((story) => (
          <button
            key={story.id}
            onClick={() => setStoryId(story.id)}
            className={`flex w-full items-center gap-3.5 text-left p-3 rounded-xl border transition-all ${
              storyId === story.id
                ? "border-violet bg-violet/15"
                : "border-line hover:bg-raised/60"
            }`}
          >
            <StoryCover src={story.coverUrl} className="h-[72px] w-[92px] shrink-0 rounded-[14px]" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-white font-semibold text-sm truncate">{story.title}</span>
                {isGoodFit(character, story) && (
                  <span className="ml-auto shrink-0 rounded-full bg-mint px-2.5 py-0.5 text-[11px] font-bold text-ink">
                    Hợp nhất
                  </span>
                )}
              </div>
              {story.synopsis && <p className="text-faint text-xs mt-1 line-clamp-2">{story.synopsis}</p>}
              {story.userRoleName && (
                <p className="text-faint text-xs mt-1 truncate">Bạn vào vai: {story.userRoleName}</p>
              )}
            </div>
          </button>
        ))}

        {stories.length === 0 && (
          <p className="text-faint text-xs text-center py-3">
            Bạn chưa có cốt truyện nào. Tạo một cái ở tab &ldquo;Cốt truyện&rdquo; để nhân vật có bối cảnh rõ ràng hơn.
          </p>
        )}
      </div>
    </Modal>
  );
}
