"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useMatchStore } from "@/lib/store/useMatchStore";
import { useZ4chatStore } from "@/lib/store/useZ4chatStore";
import { snappy } from "@/lib/ui/motion";
import { accentBg, sections, type Section } from "@/lib/ui/sections";
import PostModal from "./PostModal";

const never = () => () => {};

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { token } = useAuthStore();
  const unread = useZ4chatStore((state) => state.unreadTotal);
  const strangerUnread = useMatchStore((state) => state.unread);
  const mounted = useSyncExternalStore(never, () => true, () => false);
  const [posting, setPosting] = useState(false);

  const tab = ({ short, icon: Icon, href, accent }: Section) => {
    const active = pathname.startsWith(href);
    const badge = !mounted ? 0 : href === "/z4chat" ? unread : href === "/match" ? strangerUnread : 0;
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`relative flex min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${active ? "text-ink" : "text-muted"}`}>
        {active && <motion.span layoutId="dock-pill" transition={snappy} className={`absolute inset-0 rounded-[20px] ${accentBg[accent]}`} />}
        <Icon size={21} className="relative" /><span className="relative">{short}</span>
        {badge > 0 && (
          <span aria-label={`${badge} tin chưa đọc`} className="pop-in absolute right-1.5 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-pink px-1 text-[11px] text-ink ring-2 ring-raised">{badge > 9 ? "9+" : badge}</span>
        )}
      </Link>
    );
  };

  return (
    <>
      <nav aria-label="Điều hướng nhanh" className="fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 mx-auto grid h-[68px] max-w-md grid-cols-5 rounded-[26px] bg-raised p-1.5 shadow-2xl shadow-black/60 md:hidden">
        {tab(sections.home)}
        {tab(sections.z4chat)}
        <button type="button" aria-label="Đăng bài" onClick={() => (token ? setPosting(true) : router.push("/login"))} className="mx-auto flex h-14 w-14 items-center justify-center rounded-[20px] rounded-bl-md bg-brand text-white">
          <Plus size={27} strokeWidth={2.75} />
        </button>
        {tab(sections.theater)}
        {tab(sections.match)}
      </nav>
      <PostModal isOpen={posting} onClose={() => setPosting(false)} />
    </>
  );
}
