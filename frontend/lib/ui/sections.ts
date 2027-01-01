import {
  BookOpen, ChartBar, Clapperboard, Home, HomeFilled, Message, Search, Spy, User, type Icon,
} from "./icons";

export type Section = { name: string; short: string; icon: Icon; activeIcon?: Icon; href: string };

export const sections = {
  home: { name: "Trang chủ", short: "Trang chủ", icon: Home, activeIcon: HomeFilled, href: "/home" },
  explore: { name: "Tìm kiếm", short: "Tìm kiếm", icon: Search, href: "/explore" },
  messages: { name: "Nhắn tin", short: "Nhắn tin", icon: Message, href: "/messages" },
  match: { name: "Chat với người lạ", short: "Chat lạ", icon: Spy, href: "/match" },
  z4chat: { name: "Z4chat", short: "Z4chat", icon: BookOpen, href: "/z4chat" },
  theater: { name: "Z4theater", short: "Phim", icon: Clapperboard, href: "/z4theater" },
  vote: { name: "Bình chọn", short: "Bình chọn", icon: ChartBar, href: "/vote" },
  profile: { name: "Hồ sơ", short: "Hồ sơ", icon: User, href: "/profile" },
} satisfies Record<string, Section>;
