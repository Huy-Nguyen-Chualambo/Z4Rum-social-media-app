"use client";
import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { X } from "lucide-react";
import { soft } from "@/lib/ui/motion";

/** Open sheets, newest last: Escape closes only the top one. */
const stack: symbol[] = [];
const never = () => () => {};
const focusable = 'button:not([disabled]), a[href], input:not([disabled]):not([type="file"]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

type SheetProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: string;
};

/** A dialog on desktop, a sheet you can pull down on a phone. */
export default function Sheet(props: SheetProps) {
  const mounted = useSyncExternalStore(never, () => true, () => false);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>{props.open && <Panel key="sheet" {...props} />}</AnimatePresence>,
    document.body,
  );
}

function Panel({ title, onClose, children, footer, maxWidth = "max-w-xl" }: SheetProps) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const drag = useDragControls();
  const titleId = useId();
  const phone = window.matchMedia("(max-width: 639px)").matches;
  useEffect(() => { close.current = onClose; }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  // On the document, because focus can leave the sheet when a control gets disabled.
  useEffect(() => {
    const id = Symbol();
    stack.push(id);
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && stack.at(-1) === id) close.current();
    };
    document.addEventListener("keydown", onEscape);
    return () => {
      stack.splice(stack.indexOf(id), 1);
      document.removeEventListener("keydown", onEscape);
    };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Tab" || !panel.current) return;
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>(focusable)).filter((item) => item.getClientRects().length > 0);
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) return;
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panel.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const hidden = phone ? { y: "100%" } : { opacity: 0, scale: 0.92, y: 24 };
  return (
    <div
      className="fixed inset-x-0 z-[200] flex items-end justify-center sm:items-center sm:p-4"
      style={{ top: "var(--visible-top, 0px)", height: "var(--visible-height, 100dvh)" }}
      onKeyDown={onKeyDown}
    >
      <motion.div
        aria-hidden
        className="fixed inset-0 bg-black/70"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={onClose}
      />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative flex max-h-[92%] w-full flex-col rounded-t-[28px] border border-line bg-surface text-fg outline-none sm:rounded-[28px] ${maxWidth}`}
        initial={hidden}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ ...hidden, transition: { duration: 0.18, ease: "easeIn" } }}
        transition={soft}
        drag={phone ? "y" : false}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.8 }}
        onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 600) onClose(); }}
      >
        <div className="shrink-0 touch-none px-5 pb-3 pt-2.5 sm:px-6 sm:pt-5" onPointerDown={(event) => phone && drag.start(event)}>
          <div aria-hidden className="mx-auto mb-2 h-1.5 w-11 rounded-full bg-line-strong sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <h2 id={titleId} className="min-w-0 truncate text-lg font-extrabold">{title}</h2>
            <button type="button" aria-label="Đóng" onPointerDown={(event) => event.stopPropagation()} onClick={onClose} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-raised text-muted hover:text-white">
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-6">{children}</div>
        {footer && (
          <div className="flex shrink-0 items-center justify-end gap-3 border-t border-line px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-6">{footer}</div>
        )}
      </motion.div>
    </div>
  );
}
