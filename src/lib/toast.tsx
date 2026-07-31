/* ============================================================
   DownloadKu — Premium Toast Notification System
   Success / Error / Warning / Loading — Developed by BimzOfficial
   ============================================================ */
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, XCircle, AlertTriangle, Loader2, X } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "loading";

export interface ToastItem {
  id: number;
  type: ToastType;
  title: string;
  desc?: string;
}

interface ToastApi {
  push: (type: Exclude<ToastType, "loading">, title: string, desc?: string) => void;
  loading: (title: string, desc?: string) => number;
  resolve: (id: number, type: "success" | "error" | "warning", title: string, desc?: string) => void;
  dismiss: (id: number) => void;
}

const ToastCtx = createContext<ToastApi | null>(null);
export const useToast = () => useContext(ToastCtx)!;

const ICONS: Record<ToastType, ReactNode> = {
  success: <CheckCircle2 size={18} strokeWidth={2.2} className="text-white" />,
  error: <XCircle size={18} strokeWidth={2.2} className="text-zinc-300" />,
  warning: <AlertTriangle size={18} strokeWidth={2.2} className="text-zinc-300" />,
  loading: <Loader2 size={18} strokeWidth={2.2} className="text-white animate-spin" />,
};

let seq = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
    const tm = timers.current.get(id);
    if (tm) clearTimeout(tm);
    timers.current.delete(id);
  }, []);

  const schedule = useCallback(
    (id: number, ms: number) => {
      const tm = setTimeout(() => dismiss(id), ms);
      timers.current.set(id, tm);
    },
    [dismiss]
  );

  const push = useCallback(
    (type: Exclude<ToastType, "loading">, title: string, desc?: string) => {
      const id = seq++;
      setToasts((t) => [...t.slice(-3), { id, type, title, desc }]);
      schedule(id, 4600);
    },
    [schedule]
  );

  const loading = useCallback((title: string, desc?: string) => {
    const id = seq++;
    setToasts((t) => [...t.slice(-3), { id, type: "loading", title, desc }]);
    return id;
  }, []);

  const resolve = useCallback(
    (id: number, type: "success" | "error" | "warning", title: string, desc?: string) => {
      setToasts((t) => t.map((x) => (x.id === id ? { ...x, type, title, desc } : x)));
      schedule(id, 4600);
    },
    [schedule]
  );

  return (
    <ToastCtx.Provider value={{ push, loading, resolve, dismiss }}>
      {children}
      <div className="fixed z-[220] bottom-24 md:bottom-8 right-4 md:right-8 left-4 md:left-auto flex flex-col gap-3 items-center md:items-end pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.92, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, x: 60, scale: 0.94, filter: "blur(4px)" }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="pointer-events-auto glass-deep rounded-2xl pl-4 pr-3 py-3.5 w-full md:w-[380px] shadow-[0_0_44px_-8px_rgba(255,255,255,0.22),0_24px_50px_-20px_rgba(0,0,0,0.9)] relative overflow-hidden"
            >
              <div className="absolute inset-x-0 top-0 hairline" />
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0 grid place-items-center size-8 rounded-full border border-white/15 bg-white/5">
                  {ICONS[t.type]}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-semibold text-sm text-white leading-tight">{t.title}</p>
                  {t.desc && (
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed break-words">{t.desc}</p>
                  )}
                </div>
                <button
                  onClick={() => dismiss(t.id)}
                  className="shrink-0 text-zinc-500 hover:text-white transition-colors mt-0.5"
                  aria-label="Tutup notifikasi"
                >
                  <X size={14} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
