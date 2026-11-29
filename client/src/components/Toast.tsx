import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { cx } from "../lib/format";

type Kind = "success" | "error";
const Ctx = createContext<{ toast: (msg: string, kind?: Kind) => void }>({ toast: () => {} });
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; msg: string; kind: Kind }[]>([]);
  const toast = useCallback((msg: string, kind: Kind = "success") => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { id, msg, kind }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-w right-w z-50 grid gap-3">
        {items.map((t) => (
          <div key={t.id} role={t.kind === "error" ? "alert" : "status"} aria-live={t.kind === "error" ? "assertive" : "polite"} className={cx("rounded border border-line border-l-4 bg-surface px-u py-3 font-medium shadow-lg", t.kind === "success" ? "border-l-ok" : "border-l-danger")}>
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
