import { announcements } from "@/lib/constants/announcements";

export default function Announcements() {
  return (
    <ul>
      {announcements.map((item) => (
        <li key={item.title} className="border-b border-line py-3.5 last:border-b-0">
          <h3 className="text-sm font-semibold leading-snug">{item.title}</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">{item.description}</p>
          <a href={item.link} target={item.link.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer" className="mt-1 inline-block py-1 text-sm text-sky hover:underline">{item.linkText}</a>
        </li>
      ))}
    </ul>
  );
}
