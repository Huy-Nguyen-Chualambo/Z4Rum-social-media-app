import type { ReactNode } from "react";

/** The page title. On phones the top bar already shows it, so only screen readers get it there. */
export default function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="md:flex md:h-15 md:items-center md:justify-between md:gap-4 md:border-b md:border-line md:px-5">
      <h1 className="sr-only text-[19px] font-bold md:not-sr-only">{title}</h1>
      {children}
    </header>
  );
}
