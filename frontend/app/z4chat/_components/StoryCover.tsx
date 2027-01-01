"use client";
import { useState } from "react";
import { BookOpen } from "@/lib/ui/icons";

/** A story's picture, or a plain book tile when it has none or it fails to load. */
export default function StoryCover({ src, className }: { src?: string | null; className: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (src && broken !== src)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" loading="lazy" onError={() => setBroken(src)} className={`${className} bg-raised object-cover`} />
    );
  return (
    <div className={`${className} flex items-center justify-center bg-raised text-faint`}>
      <BookOpen size={24} />
    </div>
  );
}
