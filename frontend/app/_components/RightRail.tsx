import Announcements from "./Announcements";

export default function RightRail() {
  return (
    <aside aria-label="Bảng tin" className="no-scrollbar sticky top-0 hidden h-dvh overflow-y-auto px-6 py-5 lg:block">
      <h2 className="text-[15px] font-bold">Thông báo từ Bảnh</h2>
      <Announcements />
      <p className="pt-5 text-[13px] leading-relaxed text-faint">Z4rum, mạng xã hội của Bảnh.</p>
    </aside>
  );
}
