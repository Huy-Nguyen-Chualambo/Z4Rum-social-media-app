"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import RequireAuth from "@/app/_components/RequireAuth";
import PostCard, { PostSkeleton } from "@/app/_components/PostCard";
import { CommentInput, CommentList, useComments } from "@/app/_components/PostComments";
import { postApi, type PostItem } from "@/lib/api/postApi";
import { useAuthStore } from "@/lib/store/useAuthStore";

/** Where a copied or shared post link lands. */
export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const token = useAuthStore((state) => state.token);
  const [post, setPost] = useState<PostItem | null>(null);
  const [missing, setMissing] = useState(false);
  const [added, setAdded] = useState(0);
  const comments = useComments(post?.id, () => setAdded((count) => count + 1));

  useEffect(() => {
    if (!token) return;
    let active = true;
    postApi.get(id).then((found) => active && setPost(found)).catch(() => active && setMissing(true));
    return () => { active = false; };
  }, [id, token]);

  return (
    <div className="space-y-4 px-3 py-4 sm:px-5">
      <RequireAuth />
      <Link href="/home" className="inline-flex h-11 items-center gap-2 rounded-full bg-surface px-4 text-sm font-bold hover:bg-raised"><ArrowLeft size={18} />Trang chủ</Link>
      {missing ? (
        <div className="rounded-[26px] bg-surface p-8 text-center">
          <h1 className="font-bold">Không mở được bài viết</h1>
          <p className="mt-1 text-sm text-muted">Bài có thể đã bị xoá, hoặc liên kết bị sai.</p>
        </div>
      ) : post ? (
        <>
          <PostCard post={post} likesCount={post._count?.likes ?? 0} commentCount={(post._count?.comments ?? 0) + added} />
          <section aria-label="Bình luận" className="space-y-4 rounded-[26px] bg-surface p-4 sm:p-5">
            <CommentInput comments={comments} />
            <CommentList comments={comments} />
          </section>
        </>
      ) : <PostSkeleton />}
    </div>
  );
}
