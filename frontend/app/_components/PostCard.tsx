"use client";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Link as LinkIcon, MessageCircle, MoreHorizontal, Pencil, Send, Trash2 } from "lucide-react";
import type { PostItem } from "@/lib/api/postApi";
import { snappy } from "@/lib/ui/motion";
import { useToast } from "@/lib/ui/toast";
import { usePostLike } from "@/lib/ui/usePostLike";
import { fullTime, relativeTime } from "@/lib/utils/time";
import Avatar from "./Avatar";
import LikeButton from "./LikeButton";

const menuItem = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold hover:bg-line";

export default function PostCard({
  post, likesCount, commentCount, onOpen, onEdit, onDelete, editor, order = 0,
}: {
  post: PostItem;
  likesCount: number;
  commentCount: number;
  /** Opens the comments. Without it the card is already the open post. */
  onOpen?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  /** Takes the place of the text while editing. */
  editor?: ReactNode;
  /** Position in the batch, for the staggered entrance. */
  order?: number;
}) {
  const { liked, likes, toggle } = usePostLike(post.id, likesCount);
  const { push } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [heart, setHeart] = useState<{ id: number; x: number; y: number } | null>(null);
  const tap = useRef<number | undefined>(undefined);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => () => window.clearTimeout(tap.current), []);
  useEffect(() => {
    if (!menuOpen) return;
    const away = (event: PointerEvent) => { if (!menu.current?.contains(event.target as Node)) setMenuOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [menuOpen]);

  // One tap opens the post, two like it: so the first waits a moment for the second.
  const handleTap = (event: MouseEvent<HTMLDivElement>) => {
    if (tap.current !== undefined) {
      window.clearTimeout(tap.current);
      tap.current = undefined;
      window.getSelection()?.removeAllRanges();
      const box = event.currentTarget.getBoundingClientRect();
      setHeart({ id: Date.now(), x: event.clientX - box.left, y: event.clientY - box.top });
      if (!liked) toggle();
      return;
    }
    if (window.getSelection()?.toString()) return;
    tap.current = window.setTimeout(() => {
      tap.current = undefined;
      onOpen?.();
    }, 230);
  };

  const url = () => `${window.location.origin}/posts/${post.id}`;
  const copy = async () => {
    setMenuOpen(false);
    try {
      await navigator.clipboard.writeText(url());
      push("Đã chép liên kết", "success");
    } catch {
      push("Không chép được liên kết", "error");
    }
  };
  const share = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: `Bài của ${post.author.username} trên Z4rum`, url: url() });
    } catch {
      // Closing the share menu lands here; nothing went wrong.
    }
  };

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 28, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.16 } }}
      transition={{ ...snappy, stiffness: 380, delay: Math.min(order, 6) * 0.045 }}
      className="rounded-[26px] bg-surface p-4 [overflow-wrap:anywhere] sm:p-5"
    >
      <header className="flex items-center gap-3">
        <Link href={`/users/${post.author.id}`} className="transition-transform duration-300 hover:-rotate-6">
          <Avatar src={post.author.avatarUrl} name={post.author.username} className="h-11 w-11 text-lg" />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/users/${post.author.id}`} className="block truncate text-[15px] font-bold hover:underline">{post.author.username}</Link>
          <time dateTime={post.createdAt} title={fullTime(post.createdAt)} suppressHydrationWarning className="text-xs text-faint">{relativeTime(post.createdAt)}</time>
        </div>
        {!editor && (
          <div ref={menu} className="relative">
            <button type="button" aria-label="Tuỳ chọn bài viết" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)} className="flex h-11 w-11 items-center justify-center rounded-full text-faint hover:bg-raised hover:text-white">
              <MoreHorizontal size={20} />
            </button>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.1 } }}
                  transition={snappy}
                  className="absolute right-0 top-full z-20 w-52 origin-top-right rounded-2xl border border-line bg-raised p-1.5 shadow-xl shadow-black/40"
                >
                  <button type="button" className={menuItem} onClick={copy}><LinkIcon size={17} />Chép liên kết</button>
                  {onEdit && <button type="button" className={menuItem} onClick={() => { setMenuOpen(false); onEdit(); }}><Pencil size={17} />Sửa bài</button>}
                  {onDelete && <button type="button" className={`${menuItem} text-danger`} onClick={() => { setMenuOpen(false); onDelete(); }}><Trash2 size={17} />Xoá bài</button>}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </header>

      {editor ? <div className="mt-4">{editor}</div> : (
        <>
          <div onClick={handleTap} className={`relative mt-3 touch-manipulation ${onOpen ? "cursor-pointer" : ""}`}>
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{post.content}</p>
            {post.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={post.imageUrl} alt="" loading="lazy" className="mx-auto mt-3 max-h-[560px] w-full rounded-[20px] bg-ink object-contain" />
            )}
            <AnimatePresence>
              {heart && (
                <motion.span
                  key={heart.id}
                  aria-hidden
                  className="pointer-events-none absolute text-pink"
                  style={{ left: heart.x - 44, top: heart.y - 44 }}
                  initial={{ scale: 0, rotate: -24, opacity: 1 }}
                  animate={{ scale: [0, 1.25, 1], rotate: -10 }}
                  exit={{ y: -60, opacity: 0, transition: { duration: 0.3 } }}
                  transition={{ duration: 0.4 }}
                  onAnimationComplete={() => setHeart((current) => (current?.id === heart.id ? null : current))}
                >
                  <Heart size={88} className="fill-current" />
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <footer className="-mb-1 -ml-3 mt-2 flex items-center gap-1">
            <LikeButton liked={liked} likes={likes} onToggle={toggle} />
            <button type="button" aria-label="Xem bình luận" onClick={onOpen} disabled={!onOpen} className="flex h-11 min-w-11 items-center gap-2 rounded-full px-3 text-sm font-bold text-muted enabled:hover:bg-raised enabled:hover:text-sky">
              <MessageCircle size={21} /><span className="tabular-nums">{commentCount}</span>
            </button>
            <button type="button" aria-label="Chia sẻ bài viết" onClick={share} className="ml-auto flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-mint">
              <Send size={20} />
            </button>
          </footer>
        </>
      )}
    </motion.article>
  );
}

export function PostSkeleton() {
  return (
    <div aria-hidden className="animate-pulse rounded-[26px] bg-surface p-5">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-[34%] bg-raised" />
        <div className="space-y-2"><div className="h-3 w-28 rounded-full bg-raised" /><div className="h-2.5 w-16 rounded-full bg-raised" /></div>
      </div>
      <div className="mt-4 h-3 w-full rounded-full bg-raised" />
      <div className="mt-2 h-3 w-2/3 rounded-full bg-raised" />
    </div>
  );
}
