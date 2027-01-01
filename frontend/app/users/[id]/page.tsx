"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Loader2, LogOut, MessageCircle, Pencil } from "lucide-react";
import Avatar from "@/app/_components/Avatar";
import ConfirmSheet from "@/app/_components/ConfirmSheet";
import PostCard, { PostSkeleton } from "@/app/_components/PostCard";
import PostSheet from "@/app/_components/PostComments";
import RequireAuth from "@/app/_components/RequireAuth";
import Sheet from "@/app/_components/Sheet";
import { postApi, type PostItem } from "@/lib/api/postApi";
import { userApi } from "@/lib/api/userApi";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useSocketStore } from "@/lib/store/useSocketStore";
import { onPostCreated } from "@/lib/ui/postEvents";
import { useToast } from "@/lib/ui/toast";
import { apiError } from "@/lib/utils/apiError";
import { uploadImage } from "@/lib/utils/cloudinary";

type Profile = Awaited<ReturnType<typeof userApi.get>>;
type Gender = "male" | "female";
const PAGE = 10;
const genderName: Record<Gender, string> = { male: "Nam", female: "Nữ" };
const field = "w-full rounded-[18px] bg-raised px-4 py-3 text-[15px] outline-none placeholder:text-faint focus:ring-2 focus:ring-sky";

export default function UserProfilePage() {
  const { id: userId } = useParams<{ id: string }>();
  // A fresh page per person, so nothing carries over from the last profile.
  return <ProfileView key={userId} userId={userId} />;
}

function ProfileView({ userId }: { userId: string }) {
  const router = useRouter();
  const { push } = useToast();
  const { user: me, token, logout } = useAuthStore();
  const { socket } = useSocketStore();
  const isOwner = me?.id === userId;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [liveLikes, setLiveLikes] = useState<Record<string, number>>({});
  const [added, setAdded] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<PostItem | null>(null);
  const [editingPost, setEditingPost] = useState<string | null>(null);
  const [removing, setRemoving] = useState<PostItem | null>(null);
  const [busy, setBusy] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    userApi.get(userId)
      .then((found) => active && setProfile(found))
      .catch((error) => active && push(apiError(error, "Không tải được hồ sơ"), "error"))
      .finally(() => active && setLoadingProfile(false));
    return () => { active = false; };
  }, [userId, push, token]);

  const load = useCallback(async (from?: string) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    setFailed(false);
    try {
      const page = await postApi.list({ limit: PAGE, cursor: from, authorId: userId });
      setPosts((all) => Array.from(new Map([...all, ...page.items].map((post) => [post.id, post])).values()));
      setCursor(page.nextCursor);
    } catch (error) {
      setFailed(true);
      push(apiError(error, "Tải bài viết thất bại"), "error");
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, [userId, push]);

  useEffect(() => { if (token) load(); }, [load, token]);
  useEffect(() => onPostCreated((post) => { if (post.author.id === userId) setPosts((all) => [post, ...all]); }), [userId]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || !cursor || failed) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) load(cursor); }, { rootMargin: "400px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [cursor, failed, load]);

  useEffect(() => {
    if (!socket) return;
    const update = ({ postId, likes }: { postId: string; likes: number }) => setLiveLikes((all) => ({ ...all, [postId]: likes }));
    socket.on("post:likeUpdated", update);
    return () => { socket.off("post:likeUpdated", update); };
  }, [socket]);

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

  if (loadingProfile)
    return <div className="space-y-3 px-3 py-4 sm:px-5"><RequireAuth /><PostSkeleton /><PostSkeleton /></div>;
  if (!profile)
    return <div className="px-5 py-16 text-center"><RequireAuth /><h1 className="font-bold">Không tìm thấy người này</h1><p className="mt-1 text-sm text-muted">Tài khoản có thể đã bị xoá, hoặc liên kết bị sai.</p></div>;

  return (
    <div className="space-y-3 px-3 py-4 sm:px-5">
      <RequireAuth />
      <section className="bubble bubble-in mb-7 bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <motion.div whileHover={{ rotate: -6, scale: 1.04 }}>
            <Avatar src={profile.avatarUrl} name={profile.username} className="h-20 w-20 text-4xl sm:h-24 sm:w-24" />
          </motion.div>
          <div className="min-w-0 flex-1 pt-1">
            <h1 className="font-display text-2xl leading-tight [overflow-wrap:anywhere]">{profile.username}</h1>
            {profile.gender && <p className="mt-1 text-sm text-faint">{genderName[profile.gender]}</p>}
          </div>
        </div>
        <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed [overflow-wrap:anywhere]">{profile.bio || <span className="text-muted">Chưa có giới thiệu.</span>}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {isOwner ? (
            <>
              <button type="button" onClick={() => setEditing(true)} className="flex h-11 items-center gap-2 rounded-full bg-raised px-5 text-sm font-bold hover:bg-line"><Pencil size={16} />Sửa hồ sơ</button>
              <button type="button" onClick={() => setLeaving(true)} className="flex h-11 items-center gap-2 rounded-full px-4 text-sm font-bold text-muted hover:bg-raised hover:text-danger"><LogOut size={16} />Đăng xuất</button>
            </>
          ) : (
            <Link href={`/messages/${userId}`} className="flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-bold text-white hover:bg-brand-strong"><MessageCircle size={17} />Nhắn tin</Link>
          )}
        </div>
      </section>

      <AnimatePresence mode="popLayout">
        {posts.map((post, index) => (
          <PostCard
            key={post.id}
            post={post}
            order={index % PAGE}
            likesCount={liveLikes[post.id] ?? post._count?.likes ?? 0}
            commentCount={(post._count?.comments ?? 0) + (added[post.id] ?? 0)}
            onOpen={() => setOpen(post)}
            onEdit={isOwner ? () => setEditingPost(post.id) : undefined}
            onDelete={isOwner ? () => setRemoving(post) : undefined}
            editor={editingPost === post.id ? (
              <PostEditor
                post={post}
                onCancel={() => setEditingPost(null)}
                onSaved={(changes) => {
                  setPosts((all) => all.map((item) => (item.id === post.id ? { ...item, ...changes } : item)));
                  setEditingPost(null);
                }}
              />
            ) : undefined}
          />
        ))}
      </AnimatePresence>
      {loading && <PostSkeleton />}
      {failed && <button type="button" onClick={() => load(cursor ?? undefined)} className="mx-auto block h-11 rounded-full bg-raised px-5 text-sm font-bold">Tải lại bài viết</button>}
      {!loading && !failed && !posts.length && <p className="py-10 text-center text-muted">{isOwner ? "Bạn chưa đăng bài nào." : "Chưa đăng bài nào."}</p>}
      <div ref={sentinel} className="h-8" />

      <ProfileEditor open={editing} profile={profile} onClose={() => setEditing(false)} onSaved={(updated) => { setProfile({ ...profile, ...updated }); setEditing(false); }} />
      <PostSheet post={open} onClose={() => setOpen(null)} onCommented={(id) => setAdded((all) => ({ ...all, [id]: (all[id] ?? 0) + 1 }))} />
      <ConfirmSheet open={Boolean(removing)} title="Xoá bài này?" body="Bài viết, lượt thích và bình luận sẽ mất hẳn, không lấy lại được." confirm="Xoá bài" busy={busy} onConfirm={remove} onClose={() => setRemoving(null)} />
      <ConfirmSheet open={leaving} title="Đăng xuất?" body="Bạn cần đăng nhập lại để đăng bài và nhắn tin." confirm="Đăng xuất" onConfirm={() => { logout(); router.replace("/login"); }} onClose={() => setLeaving(false)} />
    </div>
  );
}

function PostEditor({ post, onCancel, onSaved }: { post: PostItem; onCancel: () => void; onSaved: (changes: Pick<PostItem, "content" | "imageUrl">) => void }) {
  const { push } = useToast();
  const [content, setContent] = useState(post.content);
  const [imageUrl, setImageUrl] = useState(post.imageUrl || "");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      const updated = await postApi.update(post.id, { content: content.trim(), imageUrl: imageUrl.trim() || undefined });
      push("Đã sửa bài", "success");
      onSaved({ content: updated.content, imageUrl: updated.imageUrl });
    } catch (error) {
      push(apiError(error, "Sửa bài thất bại"), "error");
      setSaving(false);
    }
  };
  return (
    <div className="space-y-3">
      <textarea autoFocus aria-label="Nội dung bài viết" value={content} onChange={(event) => setContent(event.target.value)} className={`${field} field-sizing-content min-h-28 resize-none leading-relaxed`} />
      <input aria-label="Đường dẫn ảnh" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="Đường dẫn ảnh (không bắt buộc)" className={field} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {imageUrl && <img src={imageUrl} alt="Ảnh của bài" className="max-h-64 rounded-[20px] object-contain" />}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="h-11 rounded-full px-5 text-sm font-bold text-muted hover:bg-raised">Thôi</button>
        <button type="button" onClick={save} disabled={saving || !content.trim()} className="flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-bold text-white hover:bg-brand-strong disabled:opacity-50">{saving && <Loader2 size={16} className="animate-spin" />}Lưu</button>
      </div>
    </div>
  );
}

function ProfileEditor({ open, profile, onClose, onSaved }: { open: boolean; profile: Profile; onClose: () => void; onSaved: (changes: Partial<Profile>) => void }) {
  const { push } = useToast();
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || "");
  const [gender, setGender] = useState(profile.gender);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  // Start from the saved profile each time it opens.
  useEffect(() => {
    if (!open) return;
    setUsername(profile.username);
    setBio(profile.bio || "");
    setAvatarUrl(profile.avatarUrl || "");
    setGender(profile.gender);
  }, [open, profile]);

  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    setUploading(true);
    try {
      setAvatarUrl(await uploadImage(picked));
    } catch (error) {
      push((error as Error).message || "Lỗi khi tải ảnh lên", "error");
    } finally {
      setUploading(false);
    }
  };
  const save = async () => {
    setSaving(true);
    try {
      const updated = await userApi.update(profile.id, { username: username.trim() || undefined, avatarUrl: avatarUrl.trim() || undefined, bio: bio.trim(), gender });
      push("Đã lưu hồ sơ", "success");
      onSaved({ username: updated.username, avatarUrl: updated.avatarUrl, bio: updated.bio, gender: updated.gender });
    } catch (error) {
      push(apiError(error, "Lưu hồ sơ thất bại"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      title="Sửa hồ sơ"
      onClose={onClose}
      maxWidth="max-w-md"
      footer={<button type="button" onClick={save} disabled={saving || uploading} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand font-bold text-white hover:bg-brand-strong disabled:opacity-50">{saving && <Loader2 size={17} className="animate-spin" />}Lưu hồ sơ</button>}
    >
      <div className="space-y-4">
        <button type="button" aria-label="Đổi ảnh đại diện" onClick={() => file.current?.click()} disabled={uploading} className="relative mx-auto block">
          <Avatar src={avatarUrl} name={username} className="h-24 w-24 text-4xl" />
          <span className="absolute -bottom-1 -right-1 flex h-10 w-10 items-center justify-center rounded-full bg-sun text-ink ring-4 ring-surface">{uploading ? <Loader2 size={17} className="animate-spin" /> : <Camera size={18} />}</span>
        </button>
        <input ref={file} type="file" accept="image/*" aria-label="Chọn ảnh đại diện" className="hidden" onChange={upload} />
        <p className="text-center text-xs text-faint">Ảnh tối đa 5MB</p>
        <label className="block text-sm font-bold">Tên hiển thị<input value={username} onChange={(event) => setUsername(event.target.value)} className={`${field} mt-1.5 font-normal`} /></label>
        <label className="block text-sm font-bold">Giới thiệu<textarea value={bio} onChange={(event) => setBio(event.target.value)} rows={3} className={`${field} mt-1.5 resize-none font-normal`} /></label>
        <fieldset>
          <legend className="mb-1.5 text-sm font-bold">Giới tính</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["male", "female"] as Gender[]).map((value) => (
              <label key={value} className={`flex h-12 cursor-pointer items-center justify-center rounded-[18px] text-sm font-bold has-focus-visible:ring-2 has-focus-visible:ring-sky ${gender === value ? "bg-sky text-ink" : "bg-raised"}`}>
                <input type="radio" name="gender" checked={gender === value} onChange={() => setGender(value)} className="sr-only" />{genderName[value]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </Sheet>
  );
}
