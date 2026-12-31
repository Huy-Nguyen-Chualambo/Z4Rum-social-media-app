"use client";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import { snappy } from "@/lib/ui/motion";

const sparks = ["bg-pink", "bg-sun", "bg-mint", "bg-sky", "bg-violet", "bg-orange", "bg-pink", "bg-sun"];

export default function LikeButton({ liked, likes, onToggle }: { liked: boolean; likes: number; onToggle: () => void }) {
  const [burst, setBurst] = useState(0);
  const still = useReducedMotion();
  return (
    <button
      type="button"
      aria-label="Thích bài viết"
      aria-pressed={liked}
      onClick={() => {
        if (!liked) setBurst((count) => count + 1);
        onToggle();
      }}
      className={`flex h-11 min-w-11 items-center gap-2 rounded-full px-3 text-sm font-bold ${liked ? "bg-pink/15 text-pink" : "text-muted hover:bg-raised hover:text-pink"}`}
    >
      <span className="relative flex">
        <motion.span className="flex" animate={{ scale: liked ? [0.5, 1.35, 1] : 1 }} transition={{ duration: 0.38 }}>
          <Heart size={21} className={liked ? "fill-current" : ""} />
        </motion.span>
        {burst > 0 && !still && (
          <span key={burst} aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
            {sparks.map((color, index) => {
              const angle = (index / sparks.length) * Math.PI * 2;
              return (
                <motion.span
                  key={index}
                  className={`absolute -ml-[3px] -mt-[3px] h-1.5 w-1.5 rounded-full ${color}`}
                  initial={{ x: 0, y: 0, scale: 1 }}
                  animate={{ x: Math.cos(angle) * 28, y: Math.sin(angle) * 28, scale: 0 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
              );
            })}
          </span>
        )}
      </span>
      <span className="relative inline-flex overflow-hidden tabular-nums">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={likes} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={snappy}>
            {likes}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}
