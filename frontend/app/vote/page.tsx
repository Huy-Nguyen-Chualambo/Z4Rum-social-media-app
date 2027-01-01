"use client";
import { useEffect, useRef, useState } from "react";
import { voteApi, VoteTopic, VoteComment } from "@/lib/api/voteApi";
import { useToast } from "@/lib/ui/toast";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Image as ImageIcon, Loader2, Plus, Send, X } from "@/lib/ui/icons";
import { soft } from "@/lib/ui/motion";
import { fullTime, relativeTime } from "@/lib/utils/time";
import Avatar from "../_components/Avatar";
import PageHeader from "../_components/PageHeader";
import { PostSkeleton } from "../_components/PostCard";
import RequireAuth from "../_components/RequireAuth";
import Sheet from "../_components/Sheet";

const formatTimeRemaining = (endsAt: string) => {
  const now = new Date();
  const end = new Date(endsAt);
  const diff = end.getTime() - now.getTime();

  if (diff <= 0) return "Đã kết thúc";

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (hours >= 24) return `Còn ${Math.floor(hours / 24)} ngày`;
  if (hours > 0) return `Còn ${hours} giờ ${minutes} phút`;
  return `Còn ${minutes} phút`;
};

export default function VotePage() {
  const { push } = useToast();
  const [topics, setTopics] = useState<VoteTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);

  // Create form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [durationHours, setDurationHours] = useState(24);

  // Comments state
  const [commentsByTopic, setCommentsByTopic] = useState<Record<string, VoteComment[]>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, { content: string; imageUrl: string }>>({});
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());
  const [loadingComments, setLoadingComments] = useState<Record<string, boolean>>({});
  const [sendingComment, setSendingComment] = useState<Record<string, boolean>>({});
  const commentSendLocks = useRef(new Set<string>());

  const loadTopics = async () => {
    setLoading(true);
    try {
      const data = await voteApi.list();
      setTopics(data);
    } catch (error: any) {
      push(error?.response?.data?.error || "Tải bình chọn thất bại", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTopics();
  }, []);

  const handleVote = async (topicId: string, optionId: string) => {
    try {
      const updated = await voteApi.vote(topicId, optionId);
      setTopics((prev) => prev.map((t) => (t.id === topicId ? updated : t)));
      push("Đã ghi phiếu của bạn", "success");
    } catch (error: any) {
      push(error?.response?.data?.error || "Chưa ghi được phiếu", "error");
    }
  };

  const handleCreate = async () => {
    if (!title.trim() || options.filter((o) => o.trim()).length < 2) {
      push("Vui lòng nhập tiêu đề và ít nhất 2 lựa chọn", "error");
      return;
    }

    setCreating(true);
    try {
      const newTopic = await voteApi.create({
        title: title.trim(),
        description: description.trim() || undefined,
        options: options.filter((o) => o.trim()),
        durationHours,
      });
      setTopics((prev) => [newTopic, ...prev]);
      setShowCreateModal(false);
      setTitle("");
      setDescription("");
      setOptions(["", ""]);
      setDurationHours(24);
      push("Đã tạo bình chọn", "success");
    } catch (error: any) {
      push(error?.response?.data?.error || "Tạo bình chọn thất bại", "error");
    } finally {
      setCreating(false);
    }
  };

  const addOption = () => {
    if (options.length < 10) {
      setOptions([...options, ""]);
    }
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const getTotalVotes = (topic: VoteTopic) => {
    return topic.options.reduce((sum, opt) => sum + (opt._count?.votes || 0), 0);
  };

  const getUserVote = (topic: VoteTopic) => {
    return topic.votes?.[0]?.optionId;
  };

  const loadComments = async (topicId: string) => {
    if (loadingComments[topicId]) return;
    setLoadingComments((prev) => ({ ...prev, [topicId]: true }));
    try {
      const data = await voteApi.comments.list(topicId, { limit: 50 });
      setCommentsByTopic((prev) => ({ ...prev, [topicId]: data.items }));
    } catch (error: any) {
      push(error?.response?.data?.error || "Tải bình luận thất bại", "error");
    } finally {
      setLoadingComments((prev) => ({ ...prev, [topicId]: false }));
    }
  };

  const toggleComments = (topicId: string) => {
    const newExpanded = new Set(expandedTopics);
    if (newExpanded.has(topicId)) {
      newExpanded.delete(topicId);
    } else {
      newExpanded.add(topicId);
      if (!commentsByTopic[topicId]) {
        loadComments(topicId);
      }
    }
    setExpandedTopics(newExpanded);
  };

  const handleAddComment = async (topicId: string) => {
    const input = commentInputs[topicId] || { content: "", imageUrl: "" };
    if (!input.content.trim() && !input.imageUrl.trim()) {
      push("Vui lòng nhập nội dung hoặc đường dẫn ảnh", "error");
      return;
    }

    if (commentSendLocks.current.has(topicId)) return;
    commentSendLocks.current.add(topicId);
    setSendingComment((prev) => ({ ...prev, [topicId]: true }));

    try {
      const result = await voteApi.comments.create(topicId, {
        content: input.content.trim() || undefined,
        imageUrl: input.imageUrl.trim() || undefined,
      });
      setCommentsByTopic((prev) => ({
        ...prev,
        [topicId]: [result.item, ...(prev[topicId] || [])],
      }));
      setCommentInputs((prev) => ({ ...prev, [topicId]: { content: "", imageUrl: "" } }));
      push("Đã thêm bình luận!", "success");
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } catch (error: any) {
      push(error?.response?.data?.error || "Thêm bình luận thất bại", "error");
    } finally {
      commentSendLocks.current.delete(topicId);
      setSendingComment((prev) => ({ ...prev, [topicId]: false }));
    }
  };

  const field = "w-full rounded-md bg-raised px-4 py-3 text-[15px] outline-none placeholder:text-faint focus:ring-2 focus:ring-brand";

  return (
    <div className="pb-8">
      <RequireAuth />
      <PageHeader title="Bình chọn" />
      <button type="button" onClick={() => setShowCreateModal(true)} className="flex min-h-15 w-full items-center gap-3 border-b border-line px-4 text-left text-muted hover:text-white sm:px-5"><Plus size={22} />Hỏi anh em một câu</button>

      <div>
        {loading && <><PostSkeleton /><PostSkeleton /></>}
        {!loading && topics.length === 0 && <p className="py-10 text-center text-muted">Chưa có bình chọn nào. Hỏi anh em một câu đi!</p>}
        {topics.map((topic) => {
          const totalVotes = getTotalVotes(topic);
          const userVote = getUserVote(topic);
          const isEnded = new Date(topic.endsAt) < new Date();
          const revealed = isEnded || Boolean(userVote);
          const comments = commentsByTopic[topic.id];
          const expanded = expandedTopics.has(topic.id);

          return (
            <article key={topic.id} className="border-b border-line px-4 pb-1.5 pt-4 sm:px-5">
              <header className="flex items-baseline justify-between gap-3 text-sm text-muted">
                <span className="truncate">{topic.author?.username}</span>
                <span className="shrink-0">{formatTimeRemaining(topic.endsAt)}</span>
              </header>
              <h2 className="mt-1 text-[23px] font-bold leading-tight text-balance [overflow-wrap:anywhere]">{topic.title}</h2>
              {topic.description && <p className="mt-1 text-sm leading-relaxed text-muted [overflow-wrap:anywhere]">{topic.description}</p>}

              <div className="mt-2.5">
                {topic.options.map((option) => {
                  const votes = option._count?.votes || 0;
                  const share = totalVotes > 0 ? (votes / totalVotes) * 100 : 0;
                  const picked = userVote === option.id;
                  return (
                    <button key={option.id} type="button" onClick={() => handleVote(topic.id, option.id)} disabled={isEnded || picked} aria-pressed={picked} className={`group block min-h-11 w-full py-2 text-left ${picked ? "font-semibold text-white" : ""}`}>
                      <span className="flex items-center gap-3">
                        {!revealed && <span aria-hidden className="h-5 w-5 shrink-0 rounded-full border-2 border-line-strong group-hover:border-sky" />}
                        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{option.text}{picked && <Check size={19} className="ml-2 inline-block align-[-4px] text-sky" />}</span>
                        {revealed && <span className="shrink-0 tabular-nums">{Math.round(share)}%<span className="sr-only">, {votes} phiếu</span></span>}
                      </span>
                      {revealed && <span aria-hidden className="mt-2 block h-1.5 bg-raised"><motion.span initial={{ scaleX: 0 }} animate={{ scaleX: share / 100 }} transition={{ duration: 0.5, ease: "easeOut" }} className={`block h-full origin-left ${picked ? "bg-brand" : "bg-line-strong"}`} /></span>}
                    </button>
                  );
                })}
              </div>

              <div className="mt-1 flex items-center justify-between gap-3 text-sm">
                <span className="text-muted">{totalVotes} phiếu{!revealed && " · chọn để xem kết quả"}</span>
                <button type="button" aria-expanded={expanded} onClick={() => toggleComments(topic.id)} className="flex h-11 items-center text-sky hover:underline">Bình luận{comments?.length ? ` (${comments.length})` : ""}</button>
              </div>

              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={soft} className="overflow-hidden">
                    <div className="space-y-3 pb-3 pt-1">
                      <form onSubmit={(event) => { event.preventDefault(); handleAddComment(topic.id); }} className="space-y-2 p-0.5">
                        <div className="flex items-center gap-2">
                          <input aria-label="Viết bình luận" value={commentInputs[topic.id]?.content || ""} disabled={sendingComment[topic.id]} onChange={(event) => setCommentInputs((prev) => ({ ...prev, [topic.id]: { ...(prev[topic.id] || { content: "", imageUrl: "" }), content: event.target.value } }))} placeholder="Góp một câu…" className="h-12 min-w-0 flex-1 rounded-md bg-raised px-5 text-[15px] outline-none placeholder:text-faint focus:ring-2 focus:ring-inset focus:ring-brand" />
                          <button type="submit" disabled={sendingComment[topic.id] || !(commentInputs[topic.id]?.content.trim() || commentInputs[topic.id]?.imageUrl.trim())} aria-busy={!!sendingComment[topic.id]} aria-label={sendingComment[topic.id] ? "Đang xử lý bình luận" : "Gửi bình luận"} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-brand text-white hover:bg-brand-strong disabled:bg-raised disabled:text-faint">{sendingComment[topic.id] ? <Loader2 size={19} className="animate-spin" /> : <Send size={19} />}</button>
                        </div>
                        <label className="flex items-center gap-2 rounded-md px-4 text-faint focus-within:ring-2 focus-within:ring-inset focus-within:ring-brand"><ImageIcon size={17} /><input aria-label="Đường dẫn ảnh" value={commentInputs[topic.id]?.imageUrl || ""} disabled={sendingComment[topic.id]} onChange={(event) => setCommentInputs((prev) => ({ ...prev, [topic.id]: { ...(prev[topic.id] || { content: "", imageUrl: "" }), imageUrl: event.target.value } }))} placeholder="Dán đường dẫn ảnh nếu có" className="h-10 min-w-0 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-faint" /></label>
                      </form>
                      {loadingComments[topic.id] ? <Loader2 aria-label="Đang tải bình luận" size={22} className="mx-auto my-4 animate-spin text-sky" /> : comments?.length === 0 ? <p className="pb-2 text-center text-sm text-muted">Chưa ai nói gì. Bạn mở lời đi.</p> : (
                        <ul>
                          {comments?.map((comment) => (
                            <li key={comment.id} className="flex gap-3 border-t border-line py-3">
                              <Avatar src={comment.author.avatarUrl} name={comment.author.username} className="h-9 w-9 text-sm" />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-baseline gap-2"><span className="truncate text-sm font-bold">{comment.author.username}</span><time dateTime={comment.createdAt} title={fullTime(comment.createdAt)} className="shrink-0 text-xs text-faint">{relativeTime(comment.createdAt)}</time></div>
                                {comment.content && <p className="mt-0.5 whitespace-pre-wrap text-[15px] leading-relaxed [overflow-wrap:anywhere]">{comment.content}</p>}
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                {comment.imageUrl && <img src={comment.imageUrl} alt="Ảnh trong bình luận" className="mt-2 max-h-80 max-w-full rounded-md object-contain" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </article>
          );
        })}
      </div>

      <Sheet
        open={showCreateModal}
        title="Bình chọn mới"
        onClose={() => setShowCreateModal(false)}
        footer={<button type="button" onClick={handleCreate} disabled={creating || !title.trim() || options.filter((option) => option.trim()).length < 2} className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand font-bold text-white hover:bg-brand-strong disabled:bg-raised disabled:text-faint">{creating && <Loader2 size={18} className="animate-spin" />}{creating ? "Đang tạo…" : "Tạo bình chọn"}</button>}
      >
        <div className="space-y-5 p-0.5">
          <label className="block text-sm font-bold">Câu hỏi<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Trà sữa hay cà phê?" className={`${field} mt-1.5 font-normal`} /></label>
          <label className="block text-sm font-bold">Nói thêm (không bắt buộc)<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={2} className={`${field} mt-1.5 resize-none font-normal`} /></label>
          <fieldset>
            <legend className="mb-1.5 text-sm font-bold">Lựa chọn, ít nhất 2</legend>
            <div className="space-y-2">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input aria-label={`Lựa chọn ${index + 1}`} value={option} onChange={(event) => setOptions(options.map((item, i) => (i === index ? event.target.value : item)))} placeholder={`Lựa chọn ${index + 1}`} className={field} />
                  {options.length > 2 && <button type="button" aria-label={`Xoá lựa chọn ${index + 1}`} onClick={() => removeOption(index)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-danger"><X size={18} /></button>}
                </div>
              ))}
              {options.length < 10 && <button type="button" onClick={addOption} className="flex h-12 w-full items-center justify-center gap-2 rounded-md border-2 border-dashed border-line text-sm font-bold text-muted hover:border-brand hover:text-sky"><Plus size={17} />Thêm lựa chọn</button>}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-bold">Mở trong bao lâu</legend>
            <div className="mb-2 grid grid-cols-4 gap-2">
              {([[1, "1 giờ"], [24, "1 ngày"], [72, "3 ngày"], [168, "7 ngày"]] as const).map(([hours, label]) => <button key={hours} type="button" aria-pressed={durationHours === hours} onClick={() => setDurationHours(hours)} className={`h-11 rounded-md text-sm font-bold ${durationHours === hours ? "bg-brand text-white" : "bg-raised hover:bg-line"}`}>{label}</button>)}
            </div>
            <label className="flex items-center gap-3 text-sm text-muted">Hoặc tự chọn số giờ<input type="number" min="1" max="168" value={durationHours} onChange={(event) => setDurationHours(Number(event.target.value))} className="h-11 w-24 rounded-md bg-raised px-4 text-fg outline-none focus:ring-2 focus:ring-brand" /></label>
          </fieldset>
        </div>
      </Sheet>
    </div>
  );
}
