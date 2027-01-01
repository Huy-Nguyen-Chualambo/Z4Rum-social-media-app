"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useMatchStore } from "@/lib/store/useMatchStore";
import { useZ4chatStore } from "@/lib/store/useZ4chatStore";
import { sections, type Section } from "@/lib/ui/sections";
import PostModal from "./PostModal";
import Weather from "./Weather";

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
    <aside className="no-scrollbar sticky top-0 flex h-dvh flex-col overflow-y-auto px-5 pb-4">
      <Link href="/home" aria-label="Z4rum, về trang chủ" className="flex h-15 shrink-0 items-center font-logo text-[25px] text-white">Z4rum</Link>
      <nav aria-label="Điều hướng chính" className="mt-2 flex flex-col">
        {(Object.values(sections) as Section[]).map(({ name, icon, activeIcon, href }) => {
          const active = pathname.startsWith(href) || (href === "/profile" && !!user && pathname === `/users/${user.id}`);
          const badge = !mounted ? 0 : href === "/z4chat" ? unread : href === "/match" ? strangerUnread : 0;
          const Icon = (active && activeIcon) || icon;
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-3.5 ${active ? "font-bold text-white" : "text-muted hover:text-white"}`}>
              <Icon size={22} stroke={active ? 2.25 : 1.75} className="shrink-0" />
              <span className="truncate">{name}</span>
              {badge > 0 && <span className="ml-auto shrink-0 text-sm font-semibold text-sky">{badge > 9 ? "9+" : badge} mới</span>}
            </Link>
          );
        })}
      </nav>
      <div className={`mt-5 flex flex-col gap-2 ${mounted ? "" : "invisible"}`}>
        {mounted && token ? (
          <button type="button" onClick={() => setPosting(true)} className="flex h-11 items-center justify-center rounded-md bg-brand text-[15px] font-semibold text-white hover:bg-brand-strong">Đăng bài</button>
        ) : (
          <>
            <Link href="/login" className="flex h-11 items-center justify-center rounded-md bg-brand text-[15px] font-semibold text-white hover:bg-brand-strong">Đăng nhập</Link>
            <Link href="/register" className="flex h-11 items-center justify-center rounded-md border border-line-strong text-[15px] font-semibold hover:bg-raised">Đăng ký</Link>
          </>
        )}
      </div>
      <div className="mt-auto pt-6"><Weather /></div>
      <PostModal isOpen={posting} onClose={() => setPosting(false)} />
    </aside>
  );
}
