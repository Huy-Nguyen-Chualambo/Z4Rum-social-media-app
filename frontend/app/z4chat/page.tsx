"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BookOpen, MessageSquare, Plus, Search, Users } from "lucide-react";
import { motion } from "framer-motion";
import { snappy } from "@/lib/ui/motion";
import { sections } from "@/lib/ui/sections";
import PageBubble from "../_components/PageBubble";
import { PostSkeleton } from "../_components/PostCard";
import RequireAuth from "../_components/RequireAuth";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useZ4chatStore } from "@/lib/store/useZ4chatStore";
import { useToast } from "@/lib/ui/toast";
import { z4chatAi, z4chatApi } from "@/lib/api/z4chatApi";
import { commonTags, matchesSearch } from "@/lib/z4chat/browse";
import type { Z4Character, Z4SessionSummary, Z4Story } from "@/lib/z4chat/types";
import CharacterCard from "./_components/CharacterCard";
import CharacterForm from "./_components/CharacterForm";
import SessionCard from "./_components/SessionCard";
import StartChatModal from "./_components/StartChatModal";
import StoryCard from "./_components/StoryCard";
import StoryForm from "./_components/StoryForm";

type Tab = "characters" | "stories" | "sessions";
type Scope = "mine" | "public";

const TABS: Array<{ id: Tab; label: string; icon: typeof Users }> = [
  { id: "characters", label: "Nhân vật", icon: Users },
  { id: "stories", label: "Cốt truyện", icon: BookOpen },
  { id: "sessions", label: "Đang chat", icon: MessageSquare },
];

export default function Z4chatHubPage() {
  const router = useRouter();
  const { push } = useToast();
  const { token, user } = useAuthStore();
  const unreadTotal = useZ4chatStore((state) => state.unreadTotal);
  const setUnread = useZ4chatStore((state) => state.setUnread);

  const [tab, setTab] = useState<Tab>("characters");
  const [scope, setScope] = useState<Scope>("mine");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [characters, setCharacters] = useState<Z4Character[]>([]);
  const [stories, setStories] = useState<Z4Story[]>([]);
  const [sessions, setSessions] = useState<Z4SessionSummary[]>([]);
  const [aiReady, setAiReady] = useState(true);

  const [characterForm, setCharacterForm] = useState<{ open: boolean; editing: Z4Character | null }>({
    open: false,
    editing: null,
  });
  const [storyForm, setStoryForm] = useState<{ open: boolean; editing: Z4Story | null }>({
    open: false,
    editing: null,
  });
  const [startFor, setStartFor] = useState<Z4Character | null>(null);
  const [starting, setStarting] = useState(false);

  // Land on the conversation list only for people who already have one going.
  const pickedInitialTab = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [characterList, storyList, sessionList] = await Promise.all([
        z4chatApi.characters.list("all"),
        z4chatApi.stories.list("all"),
        z4chatApi.sessions.list(),
      ]);
      setCharacters(characterList);
      setStories(storyList);
      setSessions(sessionList);
      setUnread(sessionList.reduce((sum, session) => sum + session.unreadCount, 0));

      if (!pickedInitialTab.current) {
        pickedInitialTab.current = true;
        if (sessionList.length) setTab("sessions");
        // Nothing of their own yet: show what is ready to chat with instead of an empty page.
        const me = useAuthStore.getState().user?.id;
        if (!characterList.some((item) => item.ownerId === me)) setScope("public");
      }
    } catch (error: any) {
      push(error?.response?.data?.error || "Không tải được Z4chat", "error");
    } finally {
      setLoading(false);
    }
  }, [push, setUnread]);

  useEffect(() => {
    if (!token) return;
    load();
    // A missing key is a setup problem, not an error - warn once, up front,
    // instead of letting the first reply fail.
    z4chatAi
      .models()
      .then((data) => setAiReady(data.ready))
      .catch(() => setAiReady(false));
  }, [token, load]);

  const mine = <T extends { ownerId: string }>(items: T[]) =>
    items.filter((item) => (scope === "mine" ? item.ownerId === user?.id : item.ownerId !== user?.id));

  const handleStart = async (storyId: string | null) => {
    if (!startFor) return;
    setStarting(true);
    try {
      const session = await z4chatApi.sessions.create({
        characterId: startFor.id,
        ...(storyId ? { storyId } : {}),
      });
      router.push(`/z4chat/${session.id}`);
    } catch (error: any) {
      push(error?.response?.data?.error || "Không mở được cuộc trò chuyện", "error");
      setStarting(false);
    }
  };

  const handleDeleteCharacter = async (character: Z4Character) => {
    if (!confirm(`Xoá "${character.name}"? Mọi cuộc trò chuyện với nhân vật này cũng mất luôn.`)) return;
    try {
      await z4chatApi.characters.remove(character.id);
      setCharacters((prev) => prev.filter((item) => item.id !== character.id));
      setSessions((prev) => prev.filter((item) => item.characterId !== character.id));
      push("Đã xoá nhân vật", "success");
    } catch (error: any) {
      push(error?.response?.data?.error || "Không xoá được nhân vật", "error");
    }
  };

  const handleDeleteStory = async (story: Z4Story) => {
    if (!confirm(`Xoá cốt truyện "${story.title}"?`)) return;
    try {
      await z4chatApi.stories.remove(story.id);
      setStories((prev) => prev.filter((item) => item.id !== story.id));
      push("Đã xoá cốt truyện", "success");
    } catch (error: any) {
      push(error?.response?.data?.error || "Không xoá được cốt truyện", "error");
    }
  };

  const handleDeleteSession = async (session: Z4SessionSummary) => {
    if (!confirm(`Xoá cuộc trò chuyện với ${session.character.name}? Toàn bộ tin nhắn sẽ mất.`)) return;
    try {
      await z4chatApi.sessions.remove(session.id);
      setSessions((prev) => prev.filter((item) => item.id !== session.id));
      setUnread(Math.max(0, unreadTotal - session.unreadCount));
      push("Đã xoá cuộc trò chuyện", "success");
    } catch (error: any) {
      push(error?.response?.data?.error || "Không xoá được cuộc trò chuyện", "error");
    }
  };

  const scopedCharacters = mine(characters);
  const scopedStories = mine(stories);
  const tagChoices = commonTags(tab === "stories" ? scopedStories : scopedCharacters);
  // A tag picked on one tab or scope may not exist on the next.
  const activeTag = tag && tagChoices.includes(tag) ? tag : null;
  const filtering = Boolean(query.trim() || activeTag);
  const visibleCharacters = scopedCharacters.filter(
    (item) =>
      (!activeTag || item.tags.includes(activeTag)) && matchesSearch(query, [item.name, item.tagline, ...item.tags])
  );
  const visibleStories = scopedStories.filter(
    (item) =>
      (!activeTag || item.tags.includes(activeTag)) && matchesSearch(query, [item.title, item.synopsis, ...item.tags])
  );

  return (
    <div className="pb-8">
      <RequireAuth />

      <PageBubble section={sections.z4chat} title="Z4chat">
        Tạo nhân vật, dựng cốt truyện rồi nhập vai cùng họ. Họ nhớ chuyện cũ, và đôi khi nhắn bạn trước.
      </PageBubble>
      <div className="px-3 sm:px-5">

      {!aiReady && (
        <div className="flex items-start gap-3 bg-[#fbbf24]/10 border border-[#fbbf24]/30 rounded-xl p-4 mb-6">
          <AlertTriangle size={18} className="text-[#fbbf24] shrink-0 mt-0.5" />
          <p className="text-[#fcd34d] text-[13px] leading-relaxed">
            Chưa cấu hình API key nào nên nhân vật chưa trả lời được. Thêm{" "}
            <code className="text-[#fef3c7]">OPENAI_API_KEY</code> (hoặc OPENROUTER / GEMINI / GROQ / DEEPSEEK) vào{" "}
            <code className="text-[#fef3c7]">frontend/.env.local</code> rồi khởi động lại là xong. Việc tạo nhân vật và
            cốt truyện vẫn dùng bình thường.
          </p>
        </div>
      )}

      <nav className="flex items-center gap-1 bg-surface rounded-[22px] p-1.5 mb-5">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              aria-label={item.label}
              onClick={() => setTab(item.id)}
              aria-pressed={active}
              className={`relative flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[17px] text-sm font-bold ${active ? "text-ink" : "text-muted hover:text-white"}`}
            >
              {active && <motion.span layoutId="z4chat-tab" transition={snappy} className="absolute inset-0 rounded-[17px] bg-violet" />}
              <Icon size={16} className="relative hidden sm:block" />
              <span className="relative">{item.label}</span>
              {item.id === "sessions" && unreadTotal > 0 && (
                <span className="relative min-w-5 h-5 px-1 rounded-full bg-pink text-ink text-[11px] font-bold flex items-center justify-center">
                  {unreadTotal}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {tab !== "sessions" && (
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-1 bg-surface rounded-full p-1">
            {(["mine", "public"] as Scope[]).map((value) => (
              <button
                key={value}
                onClick={() => setScope(value)}
                className={`px-4 h-9 rounded-full text-xs font-bold ${
                  scope === value ? "bg-raised text-white" : "text-faint hover:text-muted"
                }`}
              >
                {value === "mine" ? "Của tôi" : "Cộng đồng"}
              </button>
            ))}
          </div>

          <button
            onClick={() =>
              tab === "characters"
                ? setCharacterForm({ open: true, editing: null })
                : setStoryForm({ open: true, editing: null })
            }
            className="flex items-center gap-2 px-4 h-11 rounded-full bg-brand text-white text-sm font-bold hover:bg-brand-strong"
          >
            <Plus size={16} />
            {tab === "characters" ? "Tạo nhân vật" : "Tạo cốt truyện"}
          </button>
        </div>
      )}

      {tab !== "sessions" && !loading && (tab === "characters" ? scopedCharacters : scopedStories).length > 6 && (
        <div className="mb-4 space-y-3">
          <label className="flex items-center gap-2.5 h-11 px-4 rounded-full bg-surface text-muted">
            <Search size={16} className="shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={tab === "characters" ? "Tìm theo tên hoặc thể loại" : "Tìm cốt truyện hoặc thể loại"}
              aria-label={tab === "characters" ? "Tìm nhân vật" : "Tìm cốt truyện"}
              className="min-w-0 flex-1 bg-transparent text-sm text-fg placeholder:text-faint outline-none"
            />
          </label>
          {tagChoices.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {[null, ...tagChoices].map((value) => (
                <button
                  key={value ?? "all"}
                  onClick={() => setTag(value)}
                  aria-pressed={activeTag === value}
                  className={`shrink-0 h-11 px-4 rounded-full text-xs font-bold ${
                    activeTag === value ? "bg-violet text-ink" : "bg-raised text-muted hover:text-white"
                  }`}
                >
                  {value ?? "Tất cả"}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div aria-label="Đang tải" className="grid gap-4 sm:grid-cols-2"><PostSkeleton /><PostSkeleton /></div>
      ) : tab !== "sessions" && filtering && !(tab === "characters" ? visibleCharacters : visibleStories).length ? (
        <div className="text-center text-muted text-sm py-10">
          <p>Không có kết quả nào khớp.</p>
          <button
            onClick={() => {
              setQuery("");
              setTag(null);
            }}
            className="mt-3 h-11 px-5 rounded-full bg-raised text-white text-sm font-bold hover:bg-line"
          >
            Bỏ lọc
          </button>
        </div>
      ) : tab === "characters" ? (
        visibleCharacters.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {visibleCharacters.map((character) => (
              <CharacterCard
                key={character.id}
                character={character}
                isOwner={character.ownerId === user?.id}
                onChat={() => setStartFor(character)}
                onEdit={() => setCharacterForm({ open: true, editing: character })}
                onDelete={() => handleDeleteCharacter(character)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Users size={22} />}
            title={scope === "mine" ? "Bạn chưa có nhân vật nào" : "Chưa ai chia sẻ nhân vật"}
            body={
              scope === "mine"
                ? "Tạo một nhân vật là chat được ngay. Không biết bắt đầu từ đâu thì tả một câu rồi để AI dựng nháp cho bạn."
                : "Khi có người bật “cho người khác dùng nhân vật này”, nhân vật của họ sẽ hiện ở đây."
            }
            action={
              scope === "mine"
                ? { label: "Tạo nhân vật", onClick: () => setCharacterForm({ open: true, editing: null }) }
                : undefined
            }
          />
        )
      ) : tab === "stories" ? (
        visibleStories.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {visibleStories.map((story) => (
              <StoryCard
                key={story.id}
                story={story}
                isOwner={story.ownerId === user?.id}
                onEdit={() => setStoryForm({ open: true, editing: story })}
                onDelete={() => handleDeleteStory(story)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<BookOpen size={22} />}
            title={scope === "mine" ? "Chưa có cốt truyện nào" : "Chưa ai chia sẻ cốt truyện"}
            body="Cốt truyện cho nhân vật một bối cảnh, một vai cho bạn, và một màn mở đầu — nhờ vậy hội thoại có hướng đi chứ không lan man. Không có cũng chat được."
            action={
              scope === "mine"
                ? { label: "Tạo cốt truyện", onClick: () => setStoryForm({ open: true, editing: null }) }
                : undefined
            }
          />
        )
      ) : sessions.length ? (
        <div className="space-y-3">
          {sessions.map((session) => (
            <SessionCard key={session.id} session={session} onDelete={() => handleDeleteSession(session)} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<MessageSquare size={22} />}
          title="Chưa có cuộc trò chuyện nào"
          body="Chọn một nhân vật ở tab Nhân vật rồi bấm “Bắt đầu chat”."
          action={{ label: "Xem nhân vật", onClick: () => setTab("characters") }}
        />
      )}

      </div>

      <CharacterForm
        open={characterForm.open}
        editing={characterForm.editing}
        onClose={() => setCharacterForm({ open: false, editing: null })}
        onSaved={(saved) =>
          setCharacters((prev) => {
            const exists = prev.some((item) => item.id === saved.id);
            return exists ? prev.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...prev];
          })
        }
      />

      <StoryForm
        open={storyForm.open}
        editing={storyForm.editing}
        onClose={() => setStoryForm({ open: false, editing: null })}
        onSaved={(saved) =>
          setStories((prev) => {
            const exists = prev.some((item) => item.id === saved.id);
            return exists ? prev.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...prev];
          })
        }
      />

      <StartChatModal
        key={startFor?.id ?? "none"}
        open={Boolean(startFor)}
        character={startFor}
        stories={stories}
        starting={starting}
        onClose={() => {
          setStartFor(null);
          setStarting(false);
        }}
        onStart={handleStart}
      />
    </div>
  );
}

function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex flex-col items-center text-center bg-surface rounded-[26px] px-6 py-12">
      <div className="p-4 rounded-[34%] bg-violet text-ink mb-4">{icon}</div>
      <h3 className="text-white font-bold mb-2">{title}</h3>
      <p className="text-muted text-[13px] leading-relaxed max-w-sm">{body}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="mt-5 flex items-center gap-2 px-5 h-11 rounded-full bg-brand text-white text-sm font-bold hover:bg-brand-strong"
        >
          <Plus size={16} />
          {action.label}
        </button>
      )}
    </div>
  );
}
