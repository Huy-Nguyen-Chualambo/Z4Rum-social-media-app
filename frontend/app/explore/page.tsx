"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Search, X } from "lucide-react";
import Avatar from "../_components/Avatar";
import PageBubble from "../_components/PageBubble";
import PostCard, { PostSkeleton } from "../_components/PostCard";
import PostSheet from "../_components/PostComments";
import RequireAuth from "../_components/RequireAuth";
import { postApi, type PostItem } from "@/lib/api/postApi";
import { userApi } from "@/lib/api/userApi";
import { snappy } from "@/lib/ui/motion";
import { sections } from "@/lib/ui/sections";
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
      <PageBubble section={sections.explore} title="Tìm gì nào?">Tìm người, hoặc một câu bạn nhớ mang máng.</PageBubble>
      <div className="px-3 sm:px-5">
        <form role="search" onSubmit={submit} className="relative">
          {loading ? <Loader2 size={20} className="absolute left-5 top-[18px] animate-spin text-orange" /> : <Search size={20} className="absolute left-5 top-[18px] text-faint" />}
          <input
            type="text"
            enterKeyHint="search"
            aria-label="Tìm người hoặc bài viết"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tên người hoặc nội dung bài"
            className="h-14 w-full rounded-full bg-surface pl-13 pr-14 outline-none placeholder:text-faint focus:ring-2 focus:ring-orange"
          />
          {query && <button type="button" aria-label="Xoá nội dung tìm" onClick={() => setQuery("")} className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-raised"><X size={18} /></button>}
        </form>

        {submitted && (
          <>
            <h2 className="mb-3 mt-7 font-extrabold">Mọi người</h2>
            {people.length ? (
              <div className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3 pb-1 sm:-mx-5 sm:px-5">
                {people.map((person, index) => (
                  <motion.div key={person.id} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...snappy, delay: Math.min(index, 8) * 0.04 }}>
                    <Link href={`/users/${person.id}`} className="flex w-28 flex-col items-center gap-2 rounded-[22px] bg-surface p-3 text-center hover:bg-raised">
                      <Avatar src={person.avatarUrl} name={person.username} className="h-16 w-16 text-2xl" />
                      <span className="w-full truncate text-sm font-bold">{person.username}</span>
                    </Link>
                  </motion.div>
                ))}
              </div>
            ) : !loading && <p className="text-sm text-muted">Không có ai tên “{submitted}”.</p>}

            <h2 className="mb-3 mt-7 font-extrabold">Bài viết</h2>
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {posts.map((post, index) => (
                  <PostCard key={post.id} post={post} order={index} likesCount={post._count?.likes ?? 0} commentCount={(post._count?.comments ?? 0) + (added[post.id] ?? 0)} onOpen={() => setOpen(post)} />
                ))}
              </AnimatePresence>
              {loading && !posts.length && <PostSkeleton />}
              {!loading && !posts.length && <p className="text-sm text-muted">Không có bài nào nhắc tới “{submitted}”. Thử từ ngắn hơn xem.</p>}
            </div>
          </>
        )}
      </div>
      <PostSheet post={open} onClose={() => setOpen(null)} onCommented={(id) => setAdded((all) => ({ ...all, [id]: (all[id] ?? 0) + 1 }))} />
    </div>
  );
}
