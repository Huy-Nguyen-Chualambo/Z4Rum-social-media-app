"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Image as ImageIcon, Loader2, Smile, X } from "@/lib/ui/icons";
import { postApi, type PostItem } from "@/lib/api/postApi";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { soft } from "@/lib/ui/motion";
import { announcePost } from "@/lib/ui/postEvents";
import { useToast } from "@/lib/ui/toast";
import { apiError } from "@/lib/utils/apiError";
import { uploadImage } from "@/lib/utils/cloudinary";
import Avatar from "./Avatar";

const emojis = ["😂", "😍", "🔥", "💀", "😢", "❤️", "✨", "🙌", "👍", "🤔", "🤣", "😭", "🚀", "🍿", "🎮", "🎸"];
const tool = "flex h-11 w-11 items-center justify-center text-muted hover:text-white";

export default function Composer({ onPosted, roomy = false }: { onPosted?: () => void; roomy?: boolean }) {
  const { user } = useAuthStore();
  const { push } = useToast();
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    setUploading(true);
    try {
      setImageUrl(await uploadImage(picked));
    } catch (error) {
      push((error as Error).message || "Lỗi tải ảnh lên", "error");
    } finally {
      setUploading(false);
    }
  };

  const addEmoji = (emoji: string) => {
    const at = field.current?.selectionStart ?? content.length;
    setContent(content.slice(0, at) + emoji + content.slice(at));
    requestAnimationFrame(() => field.current?.setSelectionRange(at + emoji.length, at + emoji.length));
  };

  const create = async () => {
    if (!content.trim() || creating || uploading) return;
    setCreating(true);
    try {
      const created = await postApi.create({ content: content.trim(), imageUrl: imageUrl || undefined });
      // Older API instances return no author while deployments roll out.
      const post: PostItem = {
        ...created,
        author: created.author ?? { id: user?.id || "", username: user?.username || "Bạn", avatarUrl: user?.avatarUrl },
        _count: created._count ?? { likes: 0, comments: 0 },
      };
      setContent("");
      setImageUrl("");
      setEmojiOpen(false);
      announcePost(post);
      push("Lên sóng rồi!", "success");
      onPosted?.();
    } catch (error) {
      push(apiError(error, "Đăng bài thất bại"), "error");
    } finally {
      setCreating(false);
    }
  };

  // One quiet line until there is something to post.
  const open = roomy || Boolean(content || imageUrl) || uploading || emojiOpen;
  return (
    <div className={`flex gap-3 ${open ? "items-start" : "items-center"}`}>
      <Avatar src={user?.avatarUrl} name={user?.username} className="h-10 w-10 text-[17px]" />
      <div className={`min-w-0 flex-1 ${open ? "" : "flex items-center gap-1"}`}>
        <textarea
          ref={field}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) create(); }}
          aria-label="Nội dung bài viết"
          placeholder="Có chuyện gì? Kể Bảnh nghe."
          rows={roomy ? 5 : 1}
          className={`field-sizing-content block max-h-72 w-full resize-none bg-transparent py-2.5 text-[16px] leading-relaxed outline-none placeholder:text-faint ${roomy ? "min-h-36" : "min-h-11"}`}
        />
        {(imageUrl || uploading) && (
          <div className="relative mb-3 w-fit overflow-hidden rounded-md bg-ink">
            {uploading ? (
              <div className="flex h-32 w-48 items-center justify-center bg-raised"><Loader2 aria-label="Đang tải ảnh" className="animate-spin text-sky" /></div>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="Ảnh sẽ đăng" className="max-h-64 object-contain" />
                <button type="button" aria-label="Bỏ ảnh" onClick={() => setImageUrl("")} className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-md bg-black/75 text-white"><X size={17} /></button>
              </>
            )}
          </div>
        )}
        <AnimatePresence initial={false}>
          {emojiOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={soft} className="overflow-hidden">
              <div className="mb-2 grid grid-cols-8 rounded-md border border-line p-1">
                {emojis.map((emoji) => (
                  <button key={emoji} type="button" aria-label={`Thêm ${emoji}`} onClick={() => addEmoji(emoji)} className="flex h-10 items-center justify-center rounded-md text-2xl hover:bg-raised">{emoji}</button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex shrink-0 items-center">
          <button type="button" aria-label="Thêm ảnh" title="Thêm ảnh" disabled={uploading} onClick={() => file.current?.click()} className={`${tool} ${open ? "-ml-2.5" : "max-sm:-mr-2.5"}`}><ImageIcon size={21} /></button>
          <button type="button" aria-label="Thêm emoji" title="Thêm emoji" aria-expanded={emojiOpen} onClick={() => setEmojiOpen(!emojiOpen)} className={`${tool} ${open ? "" : "-mr-2.5 max-sm:hidden"} ${emojiOpen ? "text-white" : ""}`}><Smile size={21} /></button>
          <input ref={file} type="file" accept="image/*" aria-label="Chọn ảnh" className="hidden" onChange={upload} />
          {open && <button type="button" onClick={create} disabled={creating || uploading || !content.trim()} className="ml-auto flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-bold text-white hover:bg-brand-strong disabled:bg-raised disabled:text-faint">
            {creating && <Loader2 size={16} className="animate-spin" />}{creating ? "Đang đăng" : "Đăng bài"}
          </button>}
        </div>
      </div>
    </div>
  );
}
