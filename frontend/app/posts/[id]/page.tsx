"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "@/lib/ui/icons";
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
    <div className="pb-8">
      <RequireAuth />
      <Link href="/home" className="flex h-15 items-center gap-2 border-b border-line px-4 text-sm font-semibold hover:text-sky sm:px-5"><ArrowLeft size={18} />Trang chủ</Link>
      {missing ? (
        <div className="px-5 py-12 text-center">
          <h1 className="font-bold">Không mở được bài viết</h1>
          <p className="mt-1 text-sm text-muted">Bài có thể đã bị xoá, hoặc liên kết bị sai.</p>
        </div>
      ) : post ? (
        <>
          <PostCard post={post} likesCount={post._count?.likes ?? 0} commentCount={(post._count?.comments ?? 0) + added} />
          <section aria-label="Bình luận" className="space-y-2 px-4 py-4 sm:px-5">
            <CommentInput comments={comments} />
            <CommentList comments={comments} />
          </section>
        </>
      ) : <PostSkeleton />}
    </div>
  );
}
