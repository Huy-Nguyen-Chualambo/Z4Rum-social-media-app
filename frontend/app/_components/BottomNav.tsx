"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Plus } from "@/lib/ui/icons";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useMatchStore } from "@/lib/store/useMatchStore";
import { useZ4chatStore } from "@/lib/store/useZ4chatStore";
import { sections, type Section } from "@/lib/ui/sections";
import PostModal from "./PostModal";

const never = () => () => {};
const cell = "relative flex min-w-0 flex-col items-center justify-center gap-1 text-xs";

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { token } = useAuthStore();
  const unread = useZ4chatStore((state) => state.unreadTotal);
  const strangerUnread = useMatchStore((state) => state.unread);
  const mounted = useSyncExternalStore(never, () => true, () => false);
  const [posting, setPosting] = useState(false);

  const tab = ({ short, icon, activeIcon, href }: Section) => {
    const active = pathname.startsWith(href);
    const badge = !mounted ? 0 : href === "/z4chat" ? unread : href === "/match" ? strangerUnread : 0;
    const Icon = (active && activeIcon) || icon;
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`${cell} ${active ? "font-bold text-white" : "text-muted"}`}>
        <span className="relative">
          <Icon size={24} stroke={active ? 2.25 : 1.75} />
          {badge > 0 && (
            <span aria-label={`${badge} tin chưa đọc`} className="absolute -right-2.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-semibold text-white ring-2 ring-ink">{badge > 9 ? "9+" : badge}</span>
          )}
        </span>
        {short}
      </Link>
    );
  };

  return (
    <>
      <nav aria-label="Điều hướng nhanh" className="fixed inset-x-0 bottom-0 z-40 grid h-[calc(68px+env(safe-area-inset-bottom))] grid-cols-5 border-t border-line bg-ink pb-[env(safe-area-inset-bottom)] md:hidden">
        {tab(sections.home)}
        {tab(sections.z4chat)}
        <button type="button" aria-label="Đăng bài" onClick={() => (token ? setPosting(true) : router.push("/login"))} className={`${cell} text-muted`}>
          <Plus size={24} stroke={1.75} />Đăng
        </button>
        {tab(sections.theater)}
        {tab(sections.match)}
      </nav>
      <PostModal isOpen={posting} onClose={() => setPosting(false)} />
    </>
  );
}
