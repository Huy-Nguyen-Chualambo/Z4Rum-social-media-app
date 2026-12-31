import type { ReactNode } from "react";
import { accentBg, type Section } from "@/lib/ui/sections";

/** The page title, said out loud. */
export default function PageBubble({
  section, title, children, action,
}: {
  section: Section;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const Icon = section.icon;
  return (
    <header className={`bubble bubble-in ${accentBg[section.accent]} mx-4 mb-7 mt-4 px-5 py-5 text-ink sm:mx-5 sm:px-6`}>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl leading-tight sm:text-[2rem]">{title}</h1>
          {children && <div className="mt-1.5 max-w-md text-sm font-medium leading-snug">{children}</div>}
        </div>
        <Icon aria-hidden className="sticker h-14 w-14 shrink-0 sm:h-16 sm:w-16" strokeWidth={1.75} />
      </div>
      {action && <div className="mt-4">{action}</div>}
    </header>
  );
}
