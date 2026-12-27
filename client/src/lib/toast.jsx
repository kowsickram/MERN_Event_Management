import { createContext, useCallback, useContext, useEffect, useState } from "react";

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const show = useCallback((message, tone = "ok") => setToast({ message, tone }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center">
        {toast && (
          <p className={`rounded-md px-5 py-3 font-semibold text-white shadow-lg ${toast.tone === "error" ? "bg-crest" : "bg-ink"}`}>
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext>
  );
}
