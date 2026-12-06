import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useDemo } from '../context/DemoContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useDemo();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'warning'
            ? AlertTriangle
            : toast.variant === 'info'
            ? Info
            : CheckCircle2;
        const iconColor =
          toast.variant === 'warning'
            ? 'text-[#B45309]'
            : toast.variant === 'info'
            ? 'text-[#3D6B7D]'
            : 'text-[#15803D]';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto bg-white border border-[#E8E2D8] rounded-xl px-4 py-3 shadow-lg flex items-start gap-3"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-[#1C1917]">{toast.title}</div>
              {toast.detail && (
                <div className="text-[11px] text-[#57534E] mt-0.5">{toast.detail}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[#78716C] hover:text-[#1C1917] p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
