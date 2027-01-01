"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "@/lib/ui/icons";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { sections, type Section } from "@/lib/ui/sections";
import Announcements from "./Announcements";
import Avatar from "./Avatar";
import Sheet from "./Sheet";
import Weather from "./Weather";

const never = () => () => {};
const quick = [sections.explore, sections.messages];
const more: Section[] = [sections.vote, sections.profile, sections.messages, sections.explore];

/** The phone's top bar. Wider screens have the sidebar instead. */
export default function Navbar() {
  const pathname = usePathname();
  const { user, token } = useAuthStore();
  const mounted = useSyncExternalStore(never, () => true, () => false);
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);
  const here = pathname.startsWith("/users/")
    ? sections.profile
    : Object.values(sections).find(({ href }) => href !== "/home" && pathname.startsWith(href));

  return (
    <div className="sticky top-0 z-40 border-b border-line bg-ink pt-[env(safe-area-inset-top)] md:hidden">
      <div className="flex h-15 items-center justify-between gap-3 pl-4 pr-2">
        {here ? (
          <span aria-hidden className="truncate text-xl font-bold">{here.name}</span>
        ) : (
          <Link href="/home" className="font-logo text-[23px]" aria-label="Z4rum, về trang chủ">Z4rum</Link>
        )}
        <div className="flex items-center">
          {quick.map(({ name, icon: Icon, href }) => (
            <Link key={href} href={href} aria-label={name} aria-current={pathname.startsWith(href) ? "page" : undefined} className={`flex h-11 w-11 items-center justify-center ${pathname.startsWith(href) ? "text-white" : "text-muted"}`}>
              <Icon size={24} stroke={1.75} />
            </Link>
          ))}
          <button type="button" aria-label="Mở menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="flex h-11 w-11 items-center justify-center text-muted">
            {mounted && user ? <Avatar src={user.avatarUrl} name={user.username} className="h-8 w-8 text-sm" /> : <Menu size={24} stroke={1.75} />}
          </button>
        </div>
      </div>
      <Sheet open={menuOpen} title={user?.username || "Menu"} onClose={close}>
        <ul className="-mx-5 border-t border-line">
          {more.map(({ name, icon: Icon, href }) => (
            <li key={href} className="border-b border-line">
              <Link href={href} onClick={close} className="flex min-h-13 items-center gap-3.5 px-5 hover:bg-raised"><Icon size={22} stroke={1.75} className="text-muted" />{name}</Link>
            </li>
          ))}
        </ul>
        {mounted && !token && (
          <Link href="/login" onClick={close} className="mt-4 flex h-12 items-center justify-center rounded-md bg-brand font-semibold text-white">Đăng nhập</Link>
        )}
        <div className="mb-1 mt-6 flex items-center justify-between gap-3"><h3 className="text-[15px] font-bold">Thông báo từ Bảnh</h3><Weather /></div>
        <Announcements />
      </Sheet>
    </div>
  );
}
