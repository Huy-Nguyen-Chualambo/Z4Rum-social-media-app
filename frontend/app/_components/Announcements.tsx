import { announcements } from "@/lib/constants/announcements";
import { accentBg, type Accent } from "@/lib/ui/sections";

const colors: Accent[] = ["sun", "violet", "mint"];

export default function Announcements() {
  return (
    <ul className="space-y-3">
      {announcements.map((item, index) => (
        <li key={item.title} className="rounded-[22px] bg-surface p-4">
          <div className="flex items-start gap-3">
            <span aria-hidden className={`flex h-9 w-9 shrink-0 -rotate-6 items-center justify-center rounded-[34%] text-ink ${accentBg[colors[index % colors.length]]}`}>{item.icon}</span>
            <h3 className="text-sm font-bold leading-snug">{item.title}</h3>
          </div>
          <p className="mt-2.5 text-[13px] leading-relaxed text-muted">{item.description}</p>
          <a href={item.link} target={item.link.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer" className="mt-2 inline-block text-[13px] font-bold text-sky hover:underline">{item.linkText}</a>
        </li>
      ))}
    </ul>
  );
}
