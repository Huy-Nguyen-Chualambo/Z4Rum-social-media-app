import Announcements from "./Announcements";

export default function RightRail() {
  return (
    <aside aria-label="Bảng tin" className="no-scrollbar sticky top-16 hidden h-[calc(100dvh-64px)] overflow-y-auto px-4 py-4 lg:block">
      <h2 className="mb-3 px-1 text-sm font-extrabold">Thông báo từ Bảnh</h2>
      <Announcements />
      <p className="px-1 pt-5 text-xs leading-relaxed text-faint">Z4rum, mạng xã hội của Bảnh.<br />Nhiều chuyện để kể.</p>
    </aside>
  );
}
