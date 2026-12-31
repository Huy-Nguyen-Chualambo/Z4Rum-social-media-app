"use client";
import { useState } from "react";
import { accentBg, type Accent } from "@/lib/ui/sections";

const palette: Accent[] = ["sky", "pink", "sun", "mint", "violet", "orange"];
const pick = (seed: string) => {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return palette[hash % palette.length];
};

/** A photo, or the person's initial on a colour that stays theirs. */
export default function Avatar({
  src, name, className = "h-10 w-10 text-base",
}: {
  src?: string | null;
  name?: string | null;
  /** Size and text size. */
  className?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const label = name?.trim() || "?";
  const shape = `${className} shrink-0 rounded-[34%]`;
  if (src && broken !== src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={label} loading="lazy" onError={() => setBroken(src)} className={`${shape} bg-raised object-cover`} />;
  return (
    <span role="img" aria-label={label} className={`${shape} ${accentBg[pick(label)]} inline-flex select-none items-center justify-center font-extrabold uppercase text-ink`}>
      {Array.from(label)[0]}
    </span>
  );
}
