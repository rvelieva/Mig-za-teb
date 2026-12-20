import React, { useMemo, useState } from 'react';
import { Download, Printer, X, Camera, Quote } from 'lucide-react';
import { DailySpark, DayPhoto, DayWrap, Task } from '../types';
import {
  formatBulgarianDate,
  formatShortDate,
} from '../lib/storage';
import { downloadMonthNotebookPng } from '../lib/imageUtils';

interface MemoryCollageViewProps {
  periodMode: 'month' | 'week';
  onChangePeriodMode: (mode: 'month' | 'week') => void;
  periodLabel: string;
  dateKeys: string[]; // all YYYY-MM-DD in selected month or week
  tasks: Task[];
  photos: Record<string, DayPhoto>;
  wraps: Record<string, DayWrap>;
  sparks: Record<string, DailySpark>;
}

export const MemoryCollageView: React.FC<MemoryCollageViewProps> = ({
  periodMode,
  onChangePeriodMode,
  periodLabel,
  dateKeys,
  tasks,
  photos,
  wraps,
  sparks,
}) => {
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    date: string;
    dataUrl: string;
    caption: string;
  } | null>(null);
  const [exporting, setExporting] = useState(false);

  const dateSet = useMemo(() => new Set(dateKeys), [dateKeys]);

  const periodStats = useMemo(() => {
    const periodTasks = tasks.filter((t) => dateSet.has(t.date));
    const doneTasks = periodTasks.filter((t) => t.done).length;
    const totalTasks = periodTasks.length;

    const photoItems: Array<{ date: string; dataUrl: string; caption: string }> = [];
    dateKeys.forEach((dk) => {
      const p = photos[dk];
      const w = wraps[dk];
      if (p?.dataUrl) {
        photoItems.push({ date: dk, dataUrl: p.dataUrl, caption: p.caption || '' });
      } else if (w?.photoDataUrl) {
        photoItems.push({ date: dk, dataUrl: w.photoDataUrl, caption: w.photoCaption || '' });
      }
    });

    const quoteItems: Array<{ date: string; quote: string; author: string; fortune: string }> = [];
    dateKeys.forEach((dk) => {
      const sp = sparks[dk];
      if (sp?.quote) {
        quoteItems.push({
          date: dk,
          quote: sp.quote,
          author: sp.quoteAuthor,
          fortune: sp.fortune,
        });
      }
    });

    const bestMoments = dateKeys
      .map((dk) => wraps[dk])
      .filter((w): w is DayWrap => Boolean(w && w.goodMoment?.trim()));

    return {
      doneTasks,
      totalTasks,
      photoItems,
      quoteItems,
      bestMoments,
    };
  }, [dateKeys, dateSet, tasks, photos, wraps, sparks]);

  const handleExportCollage = async () => {
    setExporting(true);
    try {
      await downloadMonthNotebookPng({
        periodLabel,
        completedCount: periodStats.doneTasks,
        totalCount: periodStats.totalTasks,
        photoItems: periodStats.photoItems.slice(0, 6),
        topQuote: periodStats.quoteItems[periodStats.quoteItems.length - 1] ?? null,
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="inline-flex items-center gap-1 rounded-lg bg-[#F2ECE2] p-1">
          <button
            type="button"
            onClick={() => onChangePeriodMode('week')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              periodMode === 'week'
                ? 'bg-[#FFFDF9] text-[#26201B] shadow-sm'
                : 'text-[#6B6056] hover:text-[#26201B]'
            }`}
          >
            За седмицата
          </button>
          <button
            type="button"
            onClick={() => onChangePeriodMode('month')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              periodMode === 'month'
                ? 'bg-[#FFFDF9] text-[#26201B] shadow-sm'
                : 'text-[#6B6056] hover:text-[#26201B]'
            }`}
          >
            За месеца
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportCollage()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[#3A5A40]" />
            {exporting ? 'Подготвям...' : 'Свали колаж (PNG)'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] transition-colors whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5 text-[#6B6056]" />
            Печат / PDF
          </button>
        </div>
      </div>

      {/* Main Scrapbook Notebook Sheet */}
      <section className="notebook-sheet rounded-xl border border-[#E2D8C7] overflow-hidden">
        <div className="notebook-holes" aria-hidden="true">
          {Array.from({ length: 10 }).map((_, i) => (
            <span key={i} className="notebook-hole" />
          ))}
        </div>

        <div className="pl-[34px] sm:pl-[68px] pr-3.5 sm:pr-8 py-5 sm:py-7 space-y-7 sm:space-y-8">
          {/* Header & quiet summary */}
          <div className="border-b border-[#E2D8C7] pb-4 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-medium text-[#8B7D6E]">
                Спомен-колаж · {periodMode === 'week' ? 'седмица' : 'месец'}
              </p>
              <h2 className="font-display italic text-2xl sm:text-3xl font-semibold text-[#26201B] capitalize">
                {periodLabel}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B6056]">
              <span>
                <span className="font-mono-tabular font-semibold text-[#26201B]">
                  {periodStats.doneTasks}/{periodStats.totalTasks}
                </span>{' '}
                задачи
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <span className="font-mono-tabular font-semibold text-[#26201B]">
                  {periodStats.photoItems.length}
                </span>{' '}
                снимки
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <span className="font-mono-tabular font-semibold text-[#26201B]">
                  {periodStats.quoteItems.length}
                </span>{' '}
                цитата
              </span>
            </div>
          </div>

          {/* 1. Photo Polaroid Collage */}
          <div className="space-y-3">
            <h3 className="font-display italic text-lg font-semibold text-[#26201B]">
              Снимки от дните
            </h3>
            {periodStats.photoItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#D5C9B8] bg-[#FAF7F2]/60 p-6 text-center space-y-1.5">
                <Camera className="h-5 w-5 text-[#8B7D6E] mx-auto" />
                <p className="text-xs text-[#6B6056]">
                  Няма качени снимки за този период. Можеш да добавяш снимка на деня в „Днес“ — ще се съберат тук автоматично.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-1">
                {periodStats.photoItems.map((item, idx) => {
                  const tilt =
                    idx % 3 === 0 ? 'sm:-rotate-[1deg]' : idx % 3 === 1 ? 'sm:rotate-[0.9deg]' : 'sm:-rotate-[0.4deg]';
                  return (
                    <button
                      key={item.date}
                      type="button"
                      onClick={() => setLightboxPhoto(item)}
                      className={`group bg-[#FFFDF9] border border-[#E2D8C7] p-2.5 pb-4 rounded-md shadow-sm text-left transition-transform duration-200 hover:rotate-0 hover:scale-[1.01] ${tilt}`}
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-sm bg-[#F2ECE2]">
                        <img
                          src={item.dataUrl}
                          alt={item.caption || `Снимка от ${formatShortDate(item.date)}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="pt-2.5 px-1 space-y-0.5">
                        <p className="text-[11px] font-mono-tabular text-[#8B7D6E]">
                          {formatShortDate(item.date)}
                        </p>
                        <p className="text-xs text-[#26201B] line-clamp-2 min-h-[1rem]">
                          {item.caption || 'Тихо съхранен миг'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Good Moments */}
          <div className="space-y-3 pt-2 border-t border-dashed border-[#D5C9B8]">
            <h3 className="font-display italic text-lg font-semibold text-[#26201B]">
              Хубави моменти от вечерите
            </h3>
            {periodStats.bestMoments.length === 0 ? (
              <p className="text-xs text-[#6B6056] leading-relaxed">
                Записвай по един хубав момент в „Край на деня“ и ще се събират тук като малък дневник.
              </p>
            ) : (
              <ul className="divide-y divide-[#E2D8C7]/80">
                {periodStats.bestMoments.map((w) => (
                  <li key={w.date} className="py-2.5 space-y-0.5">
                    <p className="text-[11px] font-mono-tabular text-[#8B7D6E]">
                      {formatShortDate(w.date)}
                    </p>
                    <p className="text-sm text-[#26201B] leading-snug">{w.goodMoment}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 3. Saved Quotes & Fortunes */}
          <div className="space-y-3 pt-2 border-t border-dashed border-[#D5C9B8]">
            <h3 className="font-display italic text-lg font-semibold text-[#26201B]">
              Цитати и късметчета
            </h3>
            {periodStats.quoteItems.length === 0 ? (
              <p className="text-xs text-[#6B6056]">
                Все още няма запазени цитати за този период.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {periodStats.quoteItems.map((q) => (
                  <article
                    key={q.date}
                    className="rounded-lg border border-[#E6DDD0] bg-[#FAF7F2]/75 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#8B7D6E]">
                      <span className="font-mono-tabular">{formatShortDate(q.date)}</span>
                      <Quote className="h-3.5 w-3.5" />
                    </div>
                    <p className="font-display italic text-[15px] text-[#26201B] leading-relaxed">
                      „{q.quote}“
                    </p>
                    <p className="text-xs text-[#6B6056]">— {q.author}</p>
                    {q.fortune && (
                      <p className="text-xs text-[#8F6023] pt-1 border-t border-[#E6DDD0]">
                        {q.fortune}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Lightbox for viewing a memory photo closely */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#26201B]/65 p-4 print:hidden"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="max-w-lg w-full rounded-xl bg-[#FFFDF9] border border-[#E2D8C7] p-4 space-y-3 shadow-xl animate-soft-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#6B6056]">
                {formatBulgarianDate(lightboxPhoto.date)}
              </p>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Затвори"
                className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#6B6056] hover:bg-[#F2ECE2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={lightboxPhoto.dataUrl}
              alt={lightboxPhoto.caption || 'Спомен'}
              className="w-full max-h-[65vh] object-contain rounded-lg bg-[#F2ECE2]"
            />
            {lightboxPhoto.caption && (
              <p className="text-sm text-[#26201B] leading-relaxed">{lightboxPhoto.caption}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
