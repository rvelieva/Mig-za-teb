import React, { useEffect, useState } from 'react';
import { X, ArrowRight, Loader2, Camera } from 'lucide-react';
import { DayPhoto, DayWrap } from '../types';
import { formatBulgarianDate, formatShortDate } from '../lib/storage';

interface EveningWrapModalProps {
  open: boolean;
  dateKey: string;
  completedCount: number;
  totalCount: number;
  unfinishedCount: number;
  focusMinutes: number;
  todayPhoto: DayPhoto | null;
  savedWraps: Record<string, DayWrap>;
  userName: string;
  onClose: () => void;
  onSaveWrap: (wrap: DayWrap) => void;
  onMoveUnfinishedToTomorrow: () => void;
}

export const EveningWrapModal: React.FC<EveningWrapModalProps> = ({
  open,
  dateKey,
  completedCount,
  totalCount,
  unfinishedCount,
  focusMinutes,
  todayPhoto,
  savedWraps,
  userName,
  onClose,
  onSaveWrap,
  onMoveUnfinishedToTomorrow,
}) => {
  const existing = savedWraps[dateKey];
  const [goodMoment, setGoodMoment] = useState(existing?.goodMoment || '');
  const [aiComment, setAiComment] = useState(existing?.aiComment || '');
  const [loading, setLoading] = useState(false);
  const [moved, setMoved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const cur = savedWraps[dateKey];
      setGoodMoment(cur?.goodMoment || '');
      setAiComment(cur?.aiComment || '');
      setMoved(false);
      setError(null);
    }
  }, [open, dateKey, savedWraps]);

  if (!open) return null;

  const memories = Object.values(savedWraps)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);

  const handleGenerateWrap = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/evening-wrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          completedCount,
          totalCount,
          focusMinutes,
          goodMoment,
          userName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Грешка при генериране.');
      setAiComment(data.comment);
      onSaveWrap({
        date: dateKey,
        completedCount,
        totalCount,
        focusMinutes,
        habitsDone: 0,
        goodMoment: goodMoment.trim(),
        aiComment: data.comment,
        photoDataUrl: todayPhoto?.dataUrl,
        photoCaption: todayPhoto?.caption,
        savedAt: Date.now(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Опитай пак.');
    } finally {
      setLoading(false);
    }
  };

  const handleMove = () => {
    onMoveUnfinishedToTomorrow();
    setMoved(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#26201B]/45 p-0 sm:p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90dvh] sm:max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] px-5 pt-3 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-5 animate-sheet-up sm:animate-soft-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-[#D5C9B8] sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#6B6056]">
              {formatBulgarianDate(dateKey)}
            </p>
            <h3 className="font-display text-2xl font-semibold text-[#26201B]">
              Край на деня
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

        <div className="grid grid-cols-2 gap-3 border-y border-[#E6DDD0] py-4">
          <div>
            <p className="text-xs text-[#6B6056]">Задачи</p>
            <p className="mt-1 font-mono-tabular text-xl font-medium text-[#26201B]">
              {completedCount}/{totalCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#6B6056]">Фокус</p>
            <p className="mt-1 font-mono-tabular text-xl font-medium text-[#26201B]">
              {focusMinutes} <span className="text-xs text-[#6B6056]">мин</span>
            </p>
          </div>
        </div>

        {todayPhoto && (
          <div className="flex items-center gap-3.5 rounded-lg bg-[#FAF7F2] border border-[#E6DDD0] p-2.5">
            <img
              src={todayPhoto.dataUrl}
              alt={todayPhoto.caption || 'Кадър от деня'}
              className="h-16 w-16 rounded-md object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#6B6056]">Кадър от днес</p>
              <p className="text-sm text-[#26201B] truncate">
                {todayPhoto.caption || 'Запазена снимка без надпис'}
              </p>
            </div>
          </div>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#26201B]">Добър момент днес</span>
          <input
            type="text"
            value={goodMoment}
            onChange={(e) => setGoodMoment(e.target.value)}
            placeholder="Един ред — кафе, разходка, изпит, смях..."
            maxLength={140}
            className="w-full rounded-lg border border-[#D5C9B8] bg-[#FAF7F2] px-3.5 py-2.5 text-base sm:text-sm text-[#26201B] placeholder:text-[#6B6056]/70 focus:border-[#3A5A40] focus:outline-none"
          />
        </label>

        {aiComment && (
          <div className="rounded-lg bg-[#E8EFE8]/70 border border-[#3A5A40]/20 p-4 text-sm leading-relaxed text-[#26201B]">
            {aiComment}
          </div>
        )}

        {error && <p className="text-xs text-[#9E4B4B]">{error}</p>}

        <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 sm:gap-3">
          {unfinishedCount > 0 ? (
            <button
              type="button"
              onClick={handleMove}
              disabled={moved}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              {moved
                ? 'Пренесени за утре'
                : `Пренеси ${unfinishedCount} за утре`}
            </button>
          ) : (
            <span className="text-xs text-[#3A5A40] font-medium">
              Всички задачи за днес са готови.
            </span>
          )}

          <button
            type="button"
            onClick={handleGenerateWrap}
            disabled={loading}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 rounded-lg bg-[#3A5A40] px-4 py-2.5 sm:py-2 text-sm sm:text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {loading ? 'Пиша...' : 'Запази и коментирай'}
          </button>
        </div>

        {memories.length > 0 && (
          <div className="pt-4 border-t border-[#E6DDD0] space-y-3">
            <p className="text-xs font-semibold text-[#6B6056]">Спомени</p>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {memories.map((m) => (
                <div
                  key={m.date}
                  className="w-36 shrink-0 rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] p-2 space-y-1.5"
                >
                  {m.photoDataUrl ? (
                    <img
                      src={m.photoDataUrl}
                      alt={m.goodMoment || m.date}
                      className="h-20 w-full rounded object-cover"
                    />
                  ) : (
                    <div className="h-20 w-full rounded bg-[#F2ECE2] flex items-center justify-center">
                      <Camera className="h-4 w-4 text-[#6B6056]/60" />
                    </div>
                  )}
                  <p className="font-mono-tabular text-[11px] text-[#6B6056]">
                    {formatShortDate(m.date)} · {m.completedCount}/{m.totalCount}
                  </p>
                  {m.goodMoment && (
                    <p className="text-[11px] text-[#26201B] line-clamp-2 leading-snug">
                      {m.goodMoment}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
