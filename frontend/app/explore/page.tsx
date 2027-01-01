"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { Loader2, Search, X } from "@/lib/ui/icons";
import Avatar from "../_components/Avatar";
import PageHeader from "../_components/PageHeader";
import PostCard, { PostSkeleton } from "../_components/PostCard";
import PostSheet from "../_components/PostComments";
import RequireAuth from "../_components/RequireAuth";
import { postApi, type PostItem } from "@/lib/api/postApi";
import { userApi } from "@/lib/api/userApi";
import { useToast } from "@/lib/ui/toast";
import { apiError } from "@/lib/utils/apiError";

type Person = { id: string; username: string; avatarUrl?: string };

export default function ExplorePage() {
  const { push } = useToast();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [loading, setLoading] = useState(false);
  const [people, setPeople] = useState<Person[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [open, setOpen] = useState<PostItem | null>(null);
  const [added, setAdded] = useState<Record<string, number>>({});

  // Searches shortly after you stop typing; Enter skips the wait.
  useEffect(() => {
    const timer = setTimeout(() => setSubmitted(query.trim()), query.trim() ? 450 : 0);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let active = true;
    if (!submitted) {
      setPeople([]);
      setPosts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all([userApi.search(submitted), postApi.list({ limit: 20, search: submitted })])
      .then(([users, page]) => {
        if (!active) return;
        setPeople(users);
        setPosts(page.items || []);
      })
      .catch((error) => active && push(apiError(error, "Tìm kiếm thất bại"), "error"))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [submitted, push]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(query.trim());
  };

  return (
    <div className="pb-8">
      <RequireAuth />
      <PageHeader title="Tìm kiếm" />
      <div>
        <form role="search" onSubmit={submit} className="relative border-b border-line">
          {loading ? <Loader2 size={20} className="absolute left-5 top-[18px] animate-spin text-sky" /> : <Search size={20} className="absolute left-5 top-[18px] text-faint" />}
          <input
            type="text"
            enterKeyHint="search"
            aria-label="Tìm người hoặc bài viết"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tên người hoặc nội dung bài"
            className="h-14 w-full bg-transparent pl-13 pr-14 outline-none placeholder:text-faint focus-visible:outline-2 focus-visible:-outline-offset-2"
          />
          {query && <button type="button" aria-label="Xoá nội dung tìm" onClick={() => setQuery("")} className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center text-muted hover:text-white"><X size={18} /></button>}
        </form>

        {submitted && (
          <>
            <h2 className="px-5 pb-1 pt-5 font-bold">Mọi người</h2>
            {people.length ? (
              <ul className="pb-3">
                {people.map((person) => (
                  <li key={person.id}>
                    <Link href={`/users/${person.id}`} className="flex items-center gap-3 px-4 py-2 hover:bg-surface sm:px-5">
                      <Avatar src={person.avatarUrl} name={person.username} className="h-10 w-10 text-[17px]" />
                      <span className="truncate font-semibold">{person.username}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : !loading && <p className="px-5 pb-5 pt-1 text-sm text-muted">Không có ai tên “{submitted}”.</p>}

            <h2 className="border-t border-line px-5 pb-1 pt-5 font-bold">Bài viết</h2>
            <div>
              <AnimatePresence mode="popLayout">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} likesCount={post._count?.likes ?? 0} commentCount={(post._count?.comments ?? 0) + (added[post.id] ?? 0)} onOpen={() => setOpen(post)} />
                ))}
              </AnimatePresence>
              {loading && !posts.length && <PostSkeleton />}
              {!loading && !posts.length && <p className="px-5 pt-1 text-sm text-muted">Không có bài nào nhắc tới “{submitted}”. Thử từ ngắn hơn xem.</p>}
            </div>
          </>
        )}
      </div>
      <PostSheet post={open} onClose={() => setOpen(null)} onCommented={(id) => setAdded((all) => ({ ...all, [id]: (all[id] ?? 0) + 1 }))} />
    </div>
  );
}
