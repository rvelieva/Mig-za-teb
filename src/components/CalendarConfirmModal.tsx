import React, { useEffect, useState } from 'react';
import { X, CalendarPlus, Loader2 } from 'lucide-react';
import { Task } from '../types';
import { formatBulgarianDate, formatTimeSlot, PRIORITY_META } from '../lib/storage';

interface CalendarConfirmModalProps {
  task: Task | null;
  isConnected: boolean;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onConnectGoogle: () => Promise<boolean>;
  onConfirm: (startHour: number, startMinute: number) => void;
}

const GoogleGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

export const CalendarConfirmModal: React.FC<CalendarConfirmModalProps> = ({
  task,
  isConnected,
  isSubmitting,
  error,
  onClose,
  onConnectGoogle,
  onConfirm,
}) => {
  const [hour, setHour] = useState(task?.startHour ?? 10);
  const [minute, setMinute] = useState(task?.startMinute ?? 0);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (task) {
      setHour(task.startHour ?? 10);
      setMinute(task.startMinute ?? 0);
    }
  }, [task]);

  if (!task) return null;

  const handleConnect = async () => {
    setConnecting(true);
    try {
      await onConnectGoogle();
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#26201B]/45 p-0 sm:p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl sm:rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] px-5 pt-3 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-5 animate-sheet-up sm:animate-soft-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-[#D5C9B8] sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#6B6056]">Google Calendar</p>
            <h3 className="font-display text-xl font-semibold text-[#26201B]">
              Добави задачата в календара?
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Затвори"
            className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#6B6056] hover:bg-[#F2ECE2] hover:text-[#26201B]"
          >
            <X className="h-5 w-5 sm:h-4 sm:w-4" />
          </button>
        </div>

        <div className="rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] p-4 space-y-2 text-sm">
          <p className="font-semibold text-[#26201B]">{task.title}</p>
          <p className="text-xs text-[#6B6056]">
            {formatBulgarianDate(task.date)} · {task.durationMinutes} мин ·{' '}
            <span className={PRIORITY_META[task.priority].colorClass}>
              {PRIORITY_META[task.priority].label}
            </span>
          </p>
        </div>

        {!isConnected ? (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-[#6B6056]">
              За да запишеш тази задача директно в Google Calendar, първо свържи акаунта си.
              Всички останали функции работят и без вход.
            </p>
            <button
              type="button"
              onClick={handleConnect}
              disabled={connecting}
              className="gsi-material-button w-full"
            >
              <GoogleGlyph />
              <span>{connecting ? 'Свързване...' : 'Вход с Google'}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5 text-xs font-medium text-[#6B6056]">
              Начален час
              <select
                value={hour}
                onChange={(e) => setHour(Number(e.target.value))}
                className="w-full rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3 py-2.5 sm:py-2 text-base sm:text-sm font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
              >
                {Array.from({ length: 18 }, (_, i) => i + 6).map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')} ч.
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-xs font-medium text-[#6B6056]">
              Минути
              <select
                value={minute}
                onChange={(e) => setMinute(Number(e.target.value))}
                className="w-full rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3 py-2.5 sm:py-2 text-base sm:text-sm font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
              >
                <option value={0}>00</option>
                <option value={15}>15</option>
                <option value={30}>30</option>
                <option value={45}>45</option>
              </select>
            </label>
            <p className="col-span-2 text-xs text-[#6B6056]">
              Ще бъде добавено събитие от{' '}
              <span className="font-mono-tabular text-[#26201B] font-medium">
                {formatTimeSlot(hour, minute)}
              </span>{' '}
              за <span className="font-mono-tabular text-[#26201B] font-medium">{task.durationMinutes}</span> мин.
            </p>
          </div>
        )}

        {error && <p className="text-xs text-[#9E4B4B]">{error}</p>}

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] sm:min-h-0 rounded-lg border border-[#D5C9B8] px-4 py-2 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] transition-colors whitespace-nowrap"
          >
            Отказ
          </button>
          {isConnected && (
            <button
              type="button"
              onClick={() => onConfirm(hour, minute)}
              disabled={isSubmitting}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 rounded-lg bg-[#3A5A40] px-4 py-2 text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CalendarPlus className="h-3.5 w-3.5" />
              )}
              {isSubmitting ? 'Добавяне...' : 'Добави в календара'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
