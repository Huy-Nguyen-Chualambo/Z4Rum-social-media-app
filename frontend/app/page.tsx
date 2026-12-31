import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { accentBg, sections } from "@/lib/ui/sections";

const rooms = [
  { section: sections.match, title: "Chat với người lạ", text: "Một lời chào, biết đâu lại hợp cạ." },
  { section: sections.theater, title: "Xem phim chung", text: "Mở phòng, gửi link, cả nhóm xem cùng một đoạn." },
  { section: sections.z4chat, title: "Nhập vai với AI", text: "Tự viết nhân vật, tự dựng câu chuyện." },
  { section: sections.vote, title: "Bình chọn", text: "Mỗi người một ý. Vào góp tiếng nào." },
];

export default function LandingPage() {
  return (
    <div className="px-4 pb-8 pt-4 sm:px-5">
      <section className="bubble bubble-in bg-sky p-6 text-ink sm:p-9">
        <h1 className="font-display text-[2.1rem] leading-[1.15] sm:text-5xl sm:leading-[1.12]">Bảnh đây.<br />Anh em đâu rồi?</h1>
        <p className="mt-4 max-w-md font-medium leading-relaxed">Một góc mạng để kể chuyện, hóng hớt, thả meme và gặp những người lạ mà quen.</p>
      </section>
      <div className="bubble-in ml-auto mt-8 flex w-fit flex-wrap justify-end gap-2" style={{ animationDelay: ".12s", animationFillMode: "backwards" }}>
        <Link href="/register" className="flex h-13 items-center rounded-[24px] rounded-br-[5px] bg-brand px-6 font-extrabold text-white transition-transform hover:-rotate-2 hover:bg-brand-strong active:scale-95">Cho mình vào với</Link>
        <Link href="/login" className="flex h-13 items-center rounded-[24px] rounded-br-[5px] bg-raised px-6 font-bold transition-transform hover:bg-line active:scale-95">Mình có tài khoản rồi</Link>
      </div>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {rooms.map(({ section, title, text }, index) => {
          const Icon = section.icon;
          return (
            <Link key={section.href} href={section.href} className="bubble-in group flex items-center gap-4 rounded-[26px] bg-surface p-4 hover:bg-raised sm:flex-col sm:items-start sm:p-5" style={{ animationDelay: `${0.18 + index * 0.06}s`, animationFillMode: "backwards" }}>
              <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[34%] text-ink transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110 ${accentBg[section.accent]}`}><Icon size={27} /></span>
              <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 font-extrabold">{title}<ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></span><span className="mt-0.5 block text-sm leading-relaxed text-muted">{text}</span></span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
