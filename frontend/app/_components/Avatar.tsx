"use client";
import { useState } from "react";

/** A photo, or the person's initial. */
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
  const shape = `${className} shrink-0 rounded-md`;
  if (src && broken !== src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={label} loading="lazy" onError={() => setBroken(src)} className={`${shape} bg-raised object-cover`} />;
  return (
    <span role="img" aria-label={label} className={`${shape} bg-[#2b2b2b] inline-flex select-none items-center justify-center font-semibold uppercase text-fg`}>
      {Array.from(label)[0]}
    </span>
  );
}
