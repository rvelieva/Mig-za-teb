import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Award,
  Loader2,
  Download,
  Printer,
  Check,
  RefreshCw,
} from 'lucide-react';
import { MonthlyAchievementReport, Task, TaskCategory } from '../types';
import {
  CATEGORY_LABELS,
  formatBulgarianMonth,
  formatShortDate,
  getMonthKey,
  isEndOfMonth,
  shiftMonthKey,
} from '../lib/storage';
import { downloadAchievementsPng } from '../lib/imageUtils';

interface AchievementsViewProps {
  todayKey: string;
  tasks: Task[];
  reports: Record<string, MonthlyAchievementReport>;
  streak: number;
  analyzingMonthKey: string | null;
  onAnalyzeMonth: (monthKey: string) => Promise<void>;
}

const CATEGORIES: TaskCategory[] = ['study', 'project', 'personal', 'break'];

function formatHoursMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h <= 0) return `${m} мин`;
  if (m === 0) return `${h} ч`;
  return `${h} ч ${m} мин`;
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({
  todayKey,
  tasks,
  reports,
  streak,
  analyzingMonthKey,
  onAnalyzeMonth,
}) => {
  const currentMonthKey = getMonthKey(todayKey);
  const [selectedMonthKey, setSelectedMonthKey] = useState(currentMonthKey);

  const monthData = useMemo(() => {
    const monthTasks = tasks.filter((t) => getMonthKey(t.date) === selectedMonthKey);
    const completed = monthTasks
      .filter((t) => t.done)
      .sort((a, b) => b.date.localeCompare(a.date));
    const totalMinutes = completed.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);

    const catCounts: Record<TaskCategory, number> = {
      study: 0,
      project: 0,
      personal: 0,
      break: 0,
    };
    completed.forEach((t) => {
      catCounts[t.category] = (catCounts[t.category] ?? 0) + 1;
    });

    const topCategoryEntry = CATEGORIES.map((c) => ({ key: c, count: catCounts[c] })).sort(
      (a, b) => b.count - a.count
    )[0];

    return {
      monthTasks,
      completed,
      unfinishedCount: monthTasks.length - completed.length,
      totalMinutes,
      catCounts,
      topCategoryLabel:
        topCategoryEntry && topCategoryEntry.count > 0
          ? CATEGORY_LABELS[topCategoryEntry.key]
          : '—',
    };
  }, [tasks, selectedMonthKey]);

  const savedReport = reports[selectedMonthKey] ?? null;
  const monthLabel = formatBulgarianMonth(selectedMonthKey);
  const isAnalyzing = analyzingMonthKey === selectedMonthKey;
  const endOfCurrentMonth =
    selectedMonthKey === currentMonthKey && isEndOfMonth(todayKey);
  const hasNewCompletedSinceReport =
    savedReport !== null && monthData.completed.length !== savedReport.completedCount;

  const pastReports = useMemo(
    () =>
      Object.values(reports).sort((a, b) => b.monthKey.localeCompare(a.monthKey)),
    [reports]
  );

  const handleDownloadPng = () => {
    if (!savedReport) return;
    downloadAchievementsPng({
      monthLabel,
      headline: savedReport.headline,
      summary: savedReport.summary,
      highlights: savedReport.highlights,
      completedCount: monthData.completed.length,
      totalCount: monthData.monthTasks.length,
      totalMinutes: monthData.totalMinutes,
      gentleAdvice: savedReport.gentleAdvice,
    });
  };

  return (
    <div className="space-y-6 animate-soft-in max-w-5xl">
      {/* Header + Month Selector */}
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#6B6056]">
            Месечен AI преглед на всичко, което си свършила — сам се появява в края на месеца
          </p>
          <h1 className="font-display italic text-2xl sm:text-3xl font-semibold text-[#26201B]">
            Твоите постижения
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="flex flex-1 sm:flex-initial items-center justify-between gap-1 rounded-lg border border-[#E2D8C7] bg-[#FFFDF9] px-1 py-1">
            <button
              type="button"
              onClick={() => setSelectedMonthKey((prev) => shiftMonthKey(prev, -1))}
              aria-label="Предишен месец"
              className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-md text-[#6B6056] hover:bg-[#F2ECE2] hover:text-[#26201B]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-semibold text-[#26201B] capitalize whitespace-nowrap sm:min-w-[130px] text-center">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={() => setSelectedMonthKey((prev) => shiftMonthKey(prev, 1))}
              disabled={selectedMonthKey >= currentMonthKey}
              aria-label="Следващ месец"
              className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-md text-[#6B6056] hover:bg-[#F2ECE2] hover:text-[#26201B] disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {selectedMonthKey !== currentMonthKey && (
            <button
              type="button"
              onClick={() => setSelectedMonthKey(currentMonthKey)}
              className="min-h-[48px] sm:min-h-0 rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] whitespace-nowrap"
            >
              Текущ месец
            </button>
          )}
        </div>
      </div>

      {/* Main Notebook Sheet */}
      <section className="notebook-sheet rounded-xl border border-[#E2D8C7] overflow-hidden">
        <div className="notebook-holes" aria-hidden="true">
          {Array.from({ length: 10 }).map((_, i) => (
            <span key={i} className="notebook-hole" />
          ))}
        </div>

        <div className="pl-[34px] sm:pl-[68px] pr-3.5 sm:pr-8 py-5 sm:py-7 space-y-6 sm:space-y-7">
          {/* Top title & action bar */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-start justify-between gap-4 border-b border-[#E2D8C7] pb-4">
            <div className="space-y-1">
              <p className="text-[11px] font-medium text-[#8B7D6E] capitalize">
                Равносметка за {monthLabel}
                {endOfCurrentMonth ? ' · край на месеца' : ''}
              </p>
              <h2 className="font-display italic text-2xl font-semibold text-[#26201B]">
                {savedReport ? savedReport.headline : 'Какво постигна този месец'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto print:hidden">
              {monthData.completed.length > 0 && (
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => void onAnalyzeMonth(selectedMonthKey)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3A5A40] px-4 py-2.5 sm:py-2 text-sm sm:text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {isAnalyzing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : savedReport ? (
                    <RefreshCw className="h-3.5 w-3.5" />
                  ) : (
                    <Award className="h-3.5 w-3.5" />
                  )}
                  {isAnalyzing
                    ? 'Анализирам...'
                    : savedReport
                    ? 'Обнови анализа'
                    : 'Анализирай месеца с AI'}
                </button>
              )}

              {savedReport && (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="flex-1 sm:flex-initial inline-flex h-10 sm:h-9 items-center justify-center gap-1 rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5 text-[#3A5A40]" />
                    PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex-1 sm:flex-initial inline-flex h-10 sm:h-9 items-center justify-center gap-1 rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] whitespace-nowrap"
                  >
                    <Printer className="h-3.5 w-3.5 text-[#6B6056]" />
                    PDF
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Clean 4-column summary row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 border-b border-[#E2D8C7]/85 pb-5">
            <div>
              <p className="text-xs text-[#6B6056]">Завършени задачи</p>
              <p className="mt-1 font-mono-tabular text-2xl font-medium text-[#26201B]">
                {monthData.completed.length}
                <span className="text-sm text-[#6B6056]">/{monthData.monthTasks.length}</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B6056]">Отделено време</p>
              <p className="mt-1 font-mono-tabular text-2xl font-medium text-[#26201B]">
                {formatHoursMinutes(monthData.totalMinutes)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B6056]">Основен фокус</p>
              <p className="mt-1 text-base font-semibold text-[#3A5A40] leading-snug">
                {monthData.topCategoryLabel}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B6056]">Поредни дни</p>
              <p className="mt-1 font-mono-tabular text-2xl font-medium text-[#26201B]">
                {streak} <span className="text-sm text-[#6B6056]">д.</span>
              </p>
            </div>
          </div>

          {/* AI Analysis Content OR Prompt */}
          {isAnalyzing && !savedReport ? (
            <div className="py-10 text-center space-y-2.5">
              <Loader2 className="h-6 w-6 animate-spin text-[#3A5A40] mx-auto" />
              <p className="font-display italic text-lg text-[#26201B]">
                Преглеждам всичките ти отметнати задачи...
              </p>
              <p className="text-xs text-[#6B6056]">
                След секунда ще видиш твоя личен обзор за {monthLabel}.
              </p>
            </div>
          ) : monthData.completed.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Award className="h-6 w-6 text-[#8B7D6E] mx-auto" />
              <p className="font-display italic text-xl text-[#26201B]">
                Още няма отметнати задачи за {monthLabel}
              </p>
              <p className="text-sm text-[#6B6056] max-w-md mx-auto">
                Щом отметнеш задачи през месеца, тук ще виждаш личен AI обзор на постиженията си — а в края на месеца се прави и сам.
              </p>
            </div>
          ) : !savedReport ? (
            <div className="rounded-lg bg-[#F2ECE2]/55 border border-dashed border-[#D5C9B8] p-6 space-y-3 text-center">
              <p className="font-display italic text-xl text-[#26201B]">
                Имаш {monthData.completed.length} завършени задачи за {monthLabel}
              </p>
              <p className="text-xs text-[#6B6056] max-w-md mx-auto leading-relaxed">
                AI ще обобщи най-важните ти победи, силните ти страни и къде е отишла енергията ти. В последните дни на месеца анализът се генерира автоматично.
              </p>
            </div>
          ) : (
            <div className="space-y-7">
              {hasNewCompletedSinceReport && (
                <p className="text-xs text-[#8F6023] print:hidden">
                  Има нови отметнати задачи след последния анализ — натисни „Обнови анализа“, за да ги включа.
                </p>
              )}

              <p className="text-[15px] text-[#26201B] leading-relaxed max-w-3xl">
                {savedReport.summary}
              </p>

              {/* Highlights + Strengths */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2 border-t border-dashed border-[#D5C9B8]">
                <div className="lg:col-span-7 space-y-3">
                  <h3 className="font-display italic text-lg font-semibold text-[#26201B]">
                    Най-важните ти победи
                  </h3>
                  <ol className="space-y-2.5">
                    {savedReport.highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm text-[#26201B] leading-snug">
                        <span className="font-mono-tabular text-xs font-semibold text-[#8F6023] pt-0.5 shrink-0">
                          {idx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="lg:col-span-5 space-y-3">
                  <h3 className="font-display italic text-lg font-semibold text-[#26201B]">
                    Какво ти се получи добре
                  </h3>
                  <ul className="space-y-2.5">
                    {savedReport.strengths.map((s, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-[#26201B] leading-snug">
                        <Check className="h-4 w-4 text-[#3A5A40] shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Category energy distribution */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2 border-t border-dashed border-[#D5C9B8]">
                <div className="lg:col-span-7 space-y-3">
                  <h3 className="font-display italic text-lg font-semibold text-[#26201B]">
                    Къде отиде енергията ти
                  </h3>
                  <p className="text-sm text-[#544A40] leading-relaxed">
                    {savedReport.categoryInsight}
                  </p>
                  <div className="space-y-2.5 pt-1">
                    {CATEGORIES.map((cat) => {
                      const count = monthData.catCounts[cat];
                      const pct = Math.round((count / Math.max(1, monthData.completed.length)) * 100);
                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="font-medium text-[#26201B]">
                              {CATEGORY_LABELS[cat]}
                            </span>
                            <span className="font-mono-tabular text-[#6B6056]">
                              {count} · {pct}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFE7DA]">
                            <div
                              className="h-full rounded-full bg-[#3A5A40] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-2">
                  <h3 className="font-display italic text-lg font-semibold text-[#26201B]">
                    За следващия месец
                  </h3>
                  <p className="text-sm italic text-[#26201B] leading-relaxed rounded-lg bg-[#FCF4D9]/65 border border-[#E6D39A]/80 p-4">
                    {savedReport.gentleAdvice}
                  </p>
                  <p className="text-[11px] font-mono-tabular text-[#8B7D6E] pt-1">
                    Анализирано на{' '}
                    {new Date(savedReport.analyzedAt).toLocaleDateString('bg-BG', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Completed Tasks Archive */}
          {monthData.completed.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-dashed border-[#D5C9B8]">
              <h3 className="font-display italic text-lg font-semibold text-[#26201B]">
                Всички завършени задачи за {monthLabel}
              </h3>
              <ul className="divide-y divide-[#E2D8C7]/75">
                {monthData.completed.map((t) => (
                  <li key={t.id} className="py-2 flex items-baseline justify-between gap-3 text-sm">
                    <div className="min-w-0 flex items-baseline gap-2.5">
                      <span className="font-mono-tabular text-[11px] text-[#8B7D6E] shrink-0">
                        {formatShortDate(t.date)}
                      </span>
                      <span className="text-[#26201B] truncate">{t.title}</span>
                    </div>
                    <span className="text-xs text-[#6B6056] shrink-0 hidden sm:inline">
                      {CATEGORY_LABELS[t.category]} ·{' '}
                      <span className="font-mono-tabular">{t.durationMinutes} мин</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Past Reports Shelf */}
      {pastReports.length > 1 && (
        <section className="space-y-3 print:hidden">
          <h2 className="font-display italic text-lg font-semibold text-[#26201B]">
            Предишни месеци
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pastReports.map((r) => (
              <button
                key={r.monthKey}
                type="button"
                onClick={() => setSelectedMonthKey(r.monthKey)}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  selectedMonthKey === r.monthKey
                    ? 'border-[#3A5A40] bg-[#E8EFE8]/70'
                    : 'border-[#E2D8C7] bg-[#FFFDF9] hover:bg-[#F2ECE2]/60'
                }`}
              >
                <p className="text-[11px] font-medium text-[#8B7D6E] capitalize">
                  {formatBulgarianMonth(r.monthKey)} · {r.completedCount} готови
                </p>
                <p className="mt-1 font-display italic text-base font-semibold text-[#26201B] line-clamp-2">
                  {r.headline}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
