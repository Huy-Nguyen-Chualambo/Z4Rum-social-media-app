"use client";
import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Info, AlertTriangle } from "@/lib/ui/icons";
import { quick } from "./motion";

type Toast = { id: number; message: string; type: "success" | "error" | "info" };
type Push = (message: string, type?: Toast["type"]) => void;

const ToastCtx = createContext<{ push: Push } | null>(null);
const look = {
  success: { icon: Check, color: "text-sky" },
  error: { icon: AlertTriangle, color: "text-danger" },
  info: { icon: Info, color: "text-muted" },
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
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={quick}
                className="flex max-w-md items-center gap-3 rounded-md border border-line-strong bg-raised px-4 py-3 text-sm text-fg"
              >
                <Icon size={20} className={`shrink-0 ${color}`} />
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
