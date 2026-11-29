import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "../lib/format";

interface Props { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; drawer?: boolean }

/** Native <dialog>: focus trap, Esc to close and inert background come for free. */
export function Modal({ open, onClose, title, children, footer, drawer }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cx("border border-line bg-surface p-0 text-ink backdrop:bg-black/60", drawer ? "m-0 ml-auto h-full max-h-full w-[min(480px,100%)]" : "m-auto w-[min(480px,calc(100%-32px))] rounded-md shadow-2xl")}
    >
      {open && (
        <>
          <h2 id="dialog-title" className="px-u pt-u text-xl">{title}</h2>
          <div className="p-u">{children}</div>
          {footer && <div className="flex justify-end gap-3 border-t border-line p-u">{footer}</div>}
        </>
      )}
    </dialog>
  );
}

export function ConfirmDialog(p: { open: boolean; title: string; body: ReactNode; confirmLabel: string; busyLabel?: string; busy?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal open={p.open} onClose={p.onClose} title={p.title}
      footer={<><button className="btn btn-ghost" onClick={p.onClose}>Cancel</button><button className="btn" disabled={p.busy} aria-busy={p.busy} onClick={p.onConfirm}>{p.busy ? p.busyLabel ?? "Working…" : p.confirmLabel}</button></>}>
      <p className="text-mute">{p.body}</p>
    </Modal>
  );
}
