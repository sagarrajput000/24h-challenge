"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { setCsrfToken } from "@/components/admin/api-client";

type Variant = "success" | "error" | "info";
type Toast = { id: number; message: string; variant: Variant };

const ToastContext = createContext<{ push: (message: string, variant?: Variant) => void }>({
  push: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

const ICONS = {
  success: CircleCheck,
  error: CircleAlert,
  info: Info,
};

const STYLES: Record<Variant, string> = {
  success: "border-accent-deep/40 bg-accent-soft/90 text-ink",
  error: "border-red-200 bg-red-50 text-red-800",
  info: "border-line-strong bg-white text-ink",
};

export function AdminProviders({
  csrfToken,
  children,
}: {
  csrfToken: string;
  children: ReactNode;
}) {
  setCsrfToken(csrfToken);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((message: string, variant: Variant = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4200);
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const Icon = ICONS[toast.variant];
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className={`pointer-events-auto flex max-w-sm items-start gap-2.5 rounded-2xl border px-4 py-3 text-[14px] font-medium shadow-lift ${STYLES[toast.variant]}`}
              >
                <Icon className="mt-0.5 size-4 shrink-0" strokeWidth={2.2} />
                <span className="leading-5">{toast.message}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
