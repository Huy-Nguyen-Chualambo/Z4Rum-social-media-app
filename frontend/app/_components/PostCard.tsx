"use client";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { HeartFilled, Link as LinkIcon, MessageCircle, MoreHorizontal, Pencil, Share, Trash2 } from "@/lib/ui/icons";
import type { PostItem } from "@/lib/api/postApi";
import { quick } from "@/lib/ui/motion";
import { useToast } from "@/lib/ui/toast";
import { usePostLike } from "@/lib/ui/usePostLike";
import { fullTime, relativeTime } from "@/lib/utils/time";
import Avatar from "./Avatar";
import LikeButton from "./LikeButton";

const menuItem = "flex min-h-11 w-full items-center gap-3 px-3.5 text-left text-sm hover:bg-line";

export default function PostCard({
  post, likesCount, commentCount, onOpen, onEdit, onDelete, editor,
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
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={quick}
      className="flex gap-3 border-b border-line px-4 pb-1 pt-4 [overflow-wrap:anywhere] sm:px-5"
    >
      <Link href={`/users/${post.author.id}`} tabIndex={-1} aria-hidden className="h-fit">
        <Avatar src={post.author.avatarUrl} name={post.author.username} className="h-10 w-10 text-[17px]" />
      </Link>
      <div className="min-w-0 flex-1">
      <header className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 items-baseline gap-2">
          <Link href={`/users/${post.author.id}`} className="truncate text-[15px] font-semibold hover:underline">{post.author.username}</Link>
          <time dateTime={post.createdAt} title={fullTime(post.createdAt)} suppressHydrationWarning className="shrink-0 text-sm text-faint">{relativeTime(post.createdAt)}</time>
        </div>
        {!editor && (
          <div ref={menu} className="relative -my-2.5 -mr-3">
            <button type="button" aria-label="Tuỳ chọn bài viết" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)} className="flex h-11 w-11 items-center justify-center text-faint hover:text-white">
              <MoreHorizontal size={20} />
            </button>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={quick}
                  className="absolute right-0 top-full z-20 w-52 origin-top-right overflow-hidden rounded-md border border-line-strong bg-raised py-1"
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

      {editor ? <div className="mb-3 mt-2">{editor}</div> : (
        <>
          <div onClick={handleTap} className={`relative mt-0.5 touch-manipulation ${onOpen ? "cursor-pointer" : ""}`}>
            <p className="whitespace-pre-wrap text-base leading-normal text-pretty">{post.content}</p>
            {post.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={post.imageUrl} alt="" loading="lazy" className="mt-3 max-h-[560px] max-w-full rounded-md border border-line object-contain" />
            )}
            <AnimatePresence>
              {heart && (
                <motion.span
                  key={heart.id}
                  aria-hidden
                  className="pointer-events-none absolute text-like"
                  style={{ left: heart.x - 44, top: heart.y - 44 }}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.3 } }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  onAnimationComplete={() => setHeart((current) => (current?.id === heart.id ? null : current))}
                >
                  <HeartFilled size={88} />
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <footer className="flex items-center gap-5">
            <LikeButton liked={liked} likes={likes} onToggle={toggle} />
            <button type="button" aria-label="Xem bình luận" onClick={onOpen} disabled={!onOpen} className="flex h-11 min-w-11 items-center gap-1.5 text-sm text-muted enabled:hover:text-white">
              <MessageCircle size={20} /><span className="tabular-nums">{commentCount}</span>
            </button>
            <button type="button" aria-label="Chia sẻ bài viết" onClick={share} className="ml-auto flex h-11 w-11 items-center justify-end text-muted hover:text-white">
              <Share size={20} />
            </button>
          </footer>
        </>
      )}
      </div>
    </motion.article>
  );
}

export function PostSkeleton() {
  return (
    <div aria-hidden className="flex animate-pulse gap-3 border-b border-line px-4 py-4 sm:px-5">
      <div className="h-10 w-10 shrink-0 rounded-md bg-raised" />
      <div className="flex-1 pt-1">
        <div className="h-3 w-28 rounded-sm bg-raised" />
        <div className="mt-3.5 h-3 w-full rounded-sm bg-raised" />
        <div className="mb-6 mt-2 h-3 w-2/3 rounded-sm bg-raised" />
      </div>
    </div>
  );
}
