import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';

const TOAST_CONFIG = {
  success: {
    icon: CheckCircle2,
    classes: 'border-[#22C55E]/40 bg-[#151D2E] text-[#F9FAFB]',
    iconColor: 'text-[#22C55E]',
  },
  error: {
    icon: XCircle,
    classes: 'border-[#EF4444]/40 bg-[#151D2E] text-[#F9FAFB]',
    iconColor: 'text-[#EF4444]',
  },
  warning: {
    icon: AlertTriangle,
    classes: 'border-[#F59E0B]/40 bg-[#151D2E] text-[#F9FAFB]',
    iconColor: 'text-[#F59E0B]',
  },
  info: {
    icon: Info,
    classes: 'border-[#3B82F6]/40 bg-[#151D2E] text-[#F9FAFB]',
    iconColor: 'text-[#3B82F6]',
  },
};

const ToastNotification = ({ toasts = [], onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed right-4 bottom-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const config = TOAST_CONFIG[toast.type] || TOAST_CONFIG.info;
        const Icon = config.icon;

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-xl transition-all duration-200 ${config.classes}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${config.iconColor}`} />
            <p className="flex-1 text-sm font-medium leading-snug">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss?.(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-0.5 text-[#9CA3AF] transition-colors hover:text-[#F9FAFB] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default ToastNotification;
