"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, Menu } from "lucide-react";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { accentBg, sections } from "@/lib/ui/sections";
import Announcements from "./Announcements";
import Avatar from "./Avatar";
import Sheet from "./Sheet";
import Weather from "./Weather";

const never = () => () => {};
const quick = [sections.explore, sections.messages];
const more = [sections.vote, sections.profile, sections.messages, sections.explore];

export default function Navbar() {
  const pathname = usePathname();
  const { user, token } = useAuthStore();
  const mounted = useSyncExternalStore(never, () => true, () => false);
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);

  return (
    <div className="sticky top-0 z-40 bg-ink pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4">
        <Link href="/home" className="group flex items-center gap-3" aria-label="Z4rum, về trang chủ">
          <span className="font-display text-2xl">Z4rum</span>
          <span className="hidden rounded-[14px] rounded-bl-[4px] bg-sky px-3 py-1.5 text-xs font-bold text-ink transition-transform duration-300 group-hover:-rotate-3 sm:inline">Chỗ anh em lên tiếng</span>
        </Link>
        <div className="hidden md:block"><Weather /></div>
        <div className="flex items-center gap-1 md:hidden">
          {quick.map(({ name, icon: Icon, href }) => (
            <Link key={href} href={href} aria-label={name} aria-current={pathname.startsWith(href) ? "page" : undefined} className={`flex h-11 w-11 items-center justify-center rounded-full ${pathname.startsWith(href) ? "bg-raised text-white" : "text-muted"}`}>
              <Icon size={22} />
            </Link>
          ))}
          <button type="button" aria-label="Mở menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="flex h-11 w-11 items-center justify-center">
            {mounted && user ? <Avatar src={user.avatarUrl} name={user.username} className="h-9 w-9 text-sm" /> : <Menu size={23} />}
          </button>
        </div>
      </div>
      <Sheet open={menuOpen} title={user?.username || "Menu"} onClose={close}>
        <div className="grid grid-cols-2 gap-3">
          {more.map(({ name, icon: Icon, href, accent }) => (
            <Link key={href} href={href} onClick={close} className={`flex h-24 flex-col justify-between rounded-[22px] p-3.5 font-bold text-ink transition-transform active:scale-95 ${accentBg[accent]}`}>
              <Icon size={24} />{name}
            </Link>
          ))}
        </div>
        {mounted && !token && (
          <Link href="/login" onClick={close} className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full bg-brand font-bold text-white"><LogIn size={18} />Đăng nhập</Link>
        )}
        <div className="mb-3 mt-6 flex items-center justify-between gap-3"><h3 className="text-sm font-extrabold">Thông báo từ Bảnh</h3><Weather /></div>
        <div className="[&_li]:bg-raised"><Announcements /></div>
      </Sheet>
    </div>
  );
}
