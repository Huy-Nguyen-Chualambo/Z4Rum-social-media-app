"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useMatchStore } from "@/lib/store/useMatchStore";
import { useZ4chatStore } from "@/lib/store/useZ4chatStore";
import { snappy } from "@/lib/ui/motion";
import { accentBg, accentText, sections } from "@/lib/ui/sections";
import PostModal from "./PostModal";

const never = () => () => {};

export default function Sidebar() {
  const pathname = usePathname();
  const { token, user } = useAuthStore();
  const unread = useZ4chatStore((state) => state.unreadTotal);
  const strangerUnread = useMatchStore((state) => state.unread);
  // Login state and counts exist only in the browser, so the server render skips them.
  const mounted = useSyncExternalStore(never, () => true, () => false);
  const [posting, setPosting] = useState(false);

  return (
    <aside className="no-scrollbar sticky top-16 flex h-[calc(100dvh-64px)] flex-col overflow-y-auto px-3 py-4">
      <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
        {Object.values(sections).map(({ name, icon: Icon, href, accent }) => {
          const active = pathname.startsWith(href) || (href === "/profile" && !!user && pathname === `/users/${user.id}`);
          const badge = !mounted ? 0 : href === "/z4chat" ? unread : href === "/match" ? strangerUnread : 0;
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`group relative flex min-h-12 items-center gap-3.5 rounded-full px-4 text-[15px] ${active ? "font-bold text-ink" : "font-semibold text-muted hover:text-white"}`}>
              {active && <motion.span layoutId="sidebar-pill" transition={snappy} className={`absolute inset-0 rounded-[22px] rounded-bl-md ${accentBg[accent]}`} />}
              <Icon size={21} className={`relative shrink-0 transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110 ${active ? "" : accentText[accent]}`} />
              <span className="relative truncate">{name}</span>
              {badge > 0 && <span className="pop-in relative ml-auto flex h-6 min-w-6 items-center justify-center rounded-full bg-pink px-1.5 text-xs font-bold text-ink">{badge > 9 ? "9+" : badge}</span>}
            </Link>
          );
        })}
      </nav>
      <div className={`mt-4 flex flex-col gap-2 ${mounted ? "" : "invisible"}`}>
        {mounted && token ? (
          <button type="button" onClick={() => setPosting(true)} className="flex h-13 items-center justify-center gap-2 rounded-full bg-brand font-bold text-white hover:bg-brand-strong"><Plus size={20} strokeWidth={2.75} />Đăng bài</button>
        ) : (
          <>
            <Link href="/login" className="flex h-12 items-center justify-center rounded-full bg-brand font-bold text-white hover:bg-brand-strong">Đăng nhập</Link>
            <Link href="/register" className="flex h-12 items-center justify-center rounded-full bg-raised font-bold hover:bg-line">Đăng ký</Link>
          </>
        )}
      </div>
      <PostModal isOpen={posting} onClose={() => setPosting(false)} />
    </aside>
  );
}
