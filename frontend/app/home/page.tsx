"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { postApi, type PostItem } from "@/lib/api/postApi";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useSocketStore } from "@/lib/store/useSocketStore";
import { onPostCreated } from "@/lib/ui/postEvents";
import { useToast } from "@/lib/ui/toast";
import { apiError } from "@/lib/utils/apiError";
import Announcements from "../_components/Announcements";
import Composer from "../_components/Composer";
import ConfirmSheet from "../_components/ConfirmSheet";
import PageHeader from "../_components/PageHeader";
import PostCard, { PostSkeleton } from "../_components/PostCard";
import PostSheet from "../_components/PostComments";
import RequireAuth from "../_components/RequireAuth";

const PAGE = 10;
const merge = (...lists: PostItem[][]) =>
  Array.from(new Map(lists.flat().map((post) => [post.id, post])).values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

export default function HomePage() {
  const { push } = useToast();
  const { user, token } = useAuthStore();
  const { socket } = useSocketStore();
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [liveLikes, setLiveLikes] = useState<Record<string, number>>({});
  const [added, setAdded] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<PostItem | null>(null);
  const [removing, setRemoving] = useState<PostItem | null>(null);
  const [busy, setBusy] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);

  const load = useCallback(async (from?: string) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    setFailed(false);
    try {
      const page = await postApi.list({ limit: PAGE, cursor: from });
      setPosts((all) => merge(all, page.items));
      setCursor(page.nextCursor);
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (token) load(); }, [load, token]);
  useEffect(() => onPostCreated((post) => setPosts((all) => merge([post], all))), []);

  useEffect(() => {
    if (!socket) return;
    const update = ({ postId, likes }: { postId: string; likes: number }) => setLiveLikes((all) => ({ ...all, [postId]: likes }));
    socket.on("post:likeUpdated", update);
    return () => { socket.off("post:likeUpdated", update); };
  }, [socket]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || !cursor || failed) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) load(cursor); }, { rootMargin: "400px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [cursor, failed, load]);

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      await postApi.remove(removing.id);
      setPosts((all) => all.filter((post) => post.id !== removing.id));
      setRemoving(null);
      push("Đã xoá bài", "success");
    } catch (error) {
      push(apiError(error, "Xoá bài thất bại"), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pb-8">
      <RequireAuth />
      <PageHeader title="Chuyện anh em" />
      <section aria-label="Đăng bài" className="border-b border-line px-4 py-3 sm:px-5"><Composer /></section>
      <details className="hidden border-b border-line px-5 py-3 md:block lg:hidden">
        <summary className="text-sm font-semibold">Thông báo từ Bảnh</summary>
        <Announcements />
      </details>
      <div>
        <AnimatePresence mode="popLayout">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              likesCount={liveLikes[post.id] ?? post._count?.likes ?? 0}
              commentCount={(post._count?.comments ?? 0) + (added[post.id] ?? 0)}
              onOpen={() => setOpen(post)}
              onDelete={post.author.id === user?.id ? () => setRemoving(post) : undefined}
            />
          ))}
        </AnimatePresence>
        {loading && <><PostSkeleton /><PostSkeleton /></>}
        {failed && (
          <div role="alert" className="px-5 py-10 text-center">
            <p className="font-bold">Chưa tải được bài viết</p>
            <p className="mt-1 text-sm text-muted">Máy chủ có thể đang khởi động. Đợi một chút rồi thử lại.</p>
            <button type="button" onClick={() => load(cursor ?? undefined)} className="mt-4 h-11 rounded-md bg-brand px-5 text-sm font-bold text-white hover:bg-brand-strong">Thử lại</button>
          </div>
        )}
        {!loading && !failed && !posts.length && <p className="py-10 text-center text-muted">Chưa có bài nào. Mở hàng đi bạn!</p>}
      </div>
      <div ref={sentinel} className="h-8" />

      <PostSheet post={open} onClose={() => setOpen(null)} onCommented={(id) => setAdded((all) => ({ ...all, [id]: (all[id] ?? 0) + 1 }))} />
      <ConfirmSheet open={Boolean(removing)} title="Xoá bài này?" body="Bài viết, lượt thích và bình luận sẽ mất hẳn, không lấy lại được." confirm="Xoá bài" busy={busy} onConfirm={remove} onClose={() => setRemoving(null)} />
    </div>
  );
}
