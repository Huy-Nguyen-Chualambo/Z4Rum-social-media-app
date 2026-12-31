"use client";
import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Info, TriangleAlert } from "lucide-react";
import { snappy } from "./motion";

type Toast = { id: number; message: string; type: "success" | "error" | "info" };
type Push = (message: string, type?: Toast["type"]) => void;

const ToastCtx = createContext<{ push: Push } | null>(null);
const look = {
  success: { icon: Check, color: "bg-mint" },
  error: { icon: TriangleAlert, color: "bg-danger" },
  info: { icon: Info, color: "bg-sky" },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback<Push>((message, type = "info") => {
    const id = Date.now() + Math.random();
    // Three at most, so a burst of errors never covers the page.
    setToasts((all) => [...all, { id, message, type }].slice(-3));
    setTimeout(() => setToasts((all) => all.filter((item) => item.id !== id)), 3200);
  }, []);
  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 top-[calc(68px+env(safe-area-inset-top))] z-[300] flex flex-col items-center gap-2">
        <AnimatePresence>
          {toasts.map((toast) => {
            const { icon: Icon, color } = look[toast.type];
            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: -28, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.15 } }}
                transition={snappy}
                className="flex max-w-md items-center gap-3 rounded-[22px] border border-line bg-raised py-2 pl-2 pr-5 text-sm font-semibold text-fg shadow-xl shadow-black/40"
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink ${color}`}><Icon size={17} strokeWidth={2.75} /></span>
                {toast.message}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
