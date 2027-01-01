"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Send } from "lucide-react";
import { postApi, type PostComment, type PostItem } from "@/lib/api/postApi";
import { soft } from "@/lib/ui/motion";
import { useToast } from "@/lib/ui/toast";
import { apiError } from "@/lib/utils/apiError";
import { fullTime, relativeTime } from "@/lib/utils/time";
import Avatar from "./Avatar";
import Sheet from "./Sheet";

/** Comment list and input for one post. */
export function useComments(postId: string | undefined, onAdded?: (postId: string) => void) {
  const { push } = useToast();
  const [items, setItems] = useState<PostComment[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const lock = useRef(false);
  const current = useRef(postId);

  const load = useCallback(async (id: string, from?: string) => {
    setLoading(true);
    try {
      const page = await postApi.comments.list(id, { limit: 20, cursor: from });
      if (current.current !== id) return;
      setItems((all) => Array.from(new Map([...(from ? all : []), ...page.items].map((item) => [item.id, item])).values()));
      setCursor(page.nextCursor);
    } catch (error) {
      if (current.current === id) push(apiError(error, "Tải bình luận thất bại"), "error");
    } finally {
      if (current.current === id) setLoading(false);
    }
  }, [push]);

  useEffect(() => {
    current.current = postId;
    setItems([]);
    setCursor(null);
    setText("");
    if (postId) load(postId);
  }, [postId, load]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const content = text.trim();
    if (!postId || !content || lock.current) return;
    lock.current = true;
    setSending(true);
    try {
      const { item } = await postApi.comments.create(postId, { content });
      if (current.current === postId) {
        setText("");
        setItems((all) => [item, ...all]);
      }
      onAdded?.(postId);
      // A short pause between comments, against double sends.
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } catch (error) {
      push(apiError(error, "Gửi bình luận thất bại"), "error");
    } finally {
      lock.current = false;
      setSending(false);
    }
  };

  return { items, loading, sending, text, setText, send, more: cursor && postId ? () => load(postId, cursor) : undefined };
}

type Comments = ReturnType<typeof useComments>;

export function CommentInput({ comments }: { comments: Comments }) {
  const { text, setText, send, sending } = comments;
  return (
    <form onSubmit={send} className="flex w-full items-center gap-2">
      <input
        value={text}
        readOnly={sending}
        onChange={(event) => setText(event.target.value)}
        aria-label="Viết bình luận"
        placeholder="Góp một câu…"
        className="h-12 min-w-0 flex-1 rounded-full bg-raised px-5 text-[15px] outline-none placeholder:text-faint focus:ring-2 focus:ring-sky"
      />
      <button
        type="submit"
        disabled={sending || !text.trim()}
        aria-busy={sending}
        aria-label={sending ? "Đang xử lý bình luận" : "Gửi bình luận"}
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-strong disabled:bg-raised disabled:text-faint"
      >
        {sending ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
      </button>
    </form>
  );
}

export function CommentList({ comments }: { comments: Comments }) {
  const { items, loading, more } = comments;
  return (
    <div className="flex flex-col items-start gap-3">
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <motion.div
            key={item.id}
            layout
            initial={{ opacity: 0, scale: 0.8, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={soft}
            className="max-w-full origin-bottom-left rounded-[20px] rounded-bl-md bg-raised px-4 py-2.5"
          >
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed [overflow-wrap:anywhere]">{item.content}</p>
            <time dateTime={item.createdAt} title={fullTime(item.createdAt)} className="text-xs text-faint">{relativeTime(item.createdAt)}</time>
          </motion.div>
        ))}
      </AnimatePresence>
      {loading && <Loader2 aria-label="Đang tải bình luận" size={22} className="my-4 animate-spin self-center text-sky" />}
      {!loading && !items.length && <p className="self-center py-6 text-sm text-muted">Chưa ai nói gì. Bạn mở lời đi.</p>}
      {!loading && more && <button type="button" onClick={more} className="min-h-11 self-center rounded-full px-4 text-sm font-bold text-sky hover:bg-raised">Xem thêm bình luận</button>}
    </div>
  );
}

/** The post with its comments, over the feed. */
export default function PostSheet({ post, onClose, onCommented }: { post: PostItem | null; onClose: () => void; onCommented?: (postId: string) => void }) {
  const comments = useComments(post?.id, onCommented);
  // Kept while the sheet slides away, so it doesn't empty on the way out.
  const [shown, setShown] = useState(post);
  if (post && post !== shown) setShown(post);
  return (
    <Sheet open={Boolean(post)} title="Bình luận" onClose={onClose} footer={<CommentInput comments={comments} />}>
      {shown && (
        <>
          <div className="flex items-center gap-3">
            <Avatar src={shown.author.avatarUrl} name={shown.author.username} className="h-11 w-11 text-lg" />
            <div className="min-w-0">
              <div className="truncate font-bold">{shown.author.username}</div>
              <div className="text-xs text-faint">{fullTime(shown.createdAt)}</div>
            </div>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-[17px] leading-relaxed [overflow-wrap:anywhere]">{shown.content}</p>
          {shown.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown.imageUrl} alt="" className="mt-3 max-h-[60dvh] w-full rounded-[20px] bg-ink object-contain" />
          )}
          <div className="mt-5 border-t border-line pt-5"><CommentList comments={comments} /></div>
        </>
      )}
    </Sheet>
  );
}
