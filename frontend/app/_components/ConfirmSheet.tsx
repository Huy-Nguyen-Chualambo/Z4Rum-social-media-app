"use client";
import Sheet from "./Sheet";

export default function ConfirmSheet({
  open, title, body, confirm, busy = false, onConfirm, onClose,
}: {
  open: boolean;
  title: string;
  body: string;
  confirm: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet
      open={open}
      title={title}
      onClose={onClose}
      maxWidth="max-w-sm"
      footer={
        <>
          <button type="button" onClick={onClose} className="h-11 rounded-full px-5 text-sm font-bold text-muted hover:bg-raised">Thôi</button>
          <button type="button" onClick={onConfirm} disabled={busy} className="h-11 rounded-full bg-danger px-5 text-sm font-bold text-ink disabled:opacity-50">{confirm}</button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-muted">{body}</p>
    </Sheet>
  );
}
