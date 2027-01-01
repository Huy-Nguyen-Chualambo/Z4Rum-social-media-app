import Link from "next/link";
import { sections } from "@/lib/ui/sections";

const rooms = [
  { section: sections.match, title: "Chat với người lạ", text: "Một lời chào, biết đâu lại hợp cạ." },
  { section: sections.theater, title: "Xem phim chung", text: "Mở phòng, gửi link, cả nhóm xem cùng một đoạn." },
  { section: sections.z4chat, title: "Nhập vai với AI", text: "Tự viết nhân vật, tự dựng câu chuyện." },
  { section: sections.vote, title: "Bình chọn", text: "Mỗi người một ý. Vào góp tiếng nào." },
];

export default function LandingPage() {
  return (
    <div className="pb-8">
      <section className="px-4 pb-9 pt-10 sm:px-5 sm:pt-14">
        <h1 className="text-[2.4rem] font-bold leading-[1.1] sm:text-5xl">Bảnh đây.<br />Anh em đâu rồi?</h1>
        <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">Một góc mạng để kể chuyện, hóng hớt, thả meme và gặp những người lạ mà quen.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/register" className="flex h-12 items-center rounded-md bg-brand px-6 font-semibold text-white hover:bg-brand-strong">Cho mình vào với</Link>
          <Link href="/login" className="flex h-12 items-center rounded-md border border-line-strong px-6 font-semibold hover:bg-raised">Mình có tài khoản rồi</Link>
        </div>
      </section>
      <ul className="border-t border-line">
        {rooms.map(({ section: { icon: Icon, href }, title, text }) => (
          <li key={href} className="border-b border-line">
            <Link href={href} className="flex items-center gap-4 px-4 py-4 hover:bg-surface sm:px-5">
              <Icon size={26} stroke={1.75} className="shrink-0 text-muted" />
              <span><span className="block font-semibold">{title}</span><span className="mt-0.5 block text-[15px] text-muted">{text}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
