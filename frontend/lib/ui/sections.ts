import {
  Clapperboard, Home, MessageCircle, Search, Sparkles, User, VenetianMask, Vote, type LucideIcon,
} from "lucide-react";

export type Accent = "sky" | "pink" | "sun" | "mint" | "violet" | "orange";

/** Full class names, so Tailwind can see them. */
export const accentBg: Record<Accent, string> = {
  sky: "bg-sky", pink: "bg-pink", sun: "bg-sun", mint: "bg-mint", violet: "bg-violet", orange: "bg-orange",
};
export const accentText: Record<Accent, string> = {
  sky: "text-sky", pink: "text-pink", sun: "text-sun", mint: "text-mint", violet: "text-violet", orange: "text-orange",
};

export type Section = { name: string; short: string; icon: LucideIcon; href: string; accent: Accent };

export const sections = {
  home: { name: "Trang chủ", short: "Trang chủ", icon: Home, href: "/home", accent: "sky" },
  explore: { name: "Tìm kiếm", short: "Tìm kiếm", icon: Search, href: "/explore", accent: "orange" },
  messages: { name: "Nhắn tin", short: "Nhắn tin", icon: MessageCircle, href: "/messages", accent: "mint" },
  match: { name: "Chat với người lạ", short: "Chat lạ", icon: VenetianMask, href: "/match", accent: "pink" },
  z4chat: { name: "Z4chat", short: "Z4chat", icon: Sparkles, href: "/z4chat", accent: "violet" },
  theater: { name: "Z4theater", short: "Z4theater", icon: Clapperboard, href: "/z4theater", accent: "orange" },
  vote: { name: "Bình chọn", short: "Bình chọn", icon: Vote, href: "/vote", accent: "sun" },
  profile: { name: "Hồ sơ của tôi", short: "Hồ sơ", icon: User, href: "/profile", accent: "sky" },
} satisfies Record<string, Section>;
