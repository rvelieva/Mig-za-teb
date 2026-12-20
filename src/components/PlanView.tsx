import React, { useState } from 'react';
import { Loader2, Trash2, Check, ArrowRight } from 'lucide-react';
import {
  AIPlannedTask,
  CalendarEventItem,
  EnergyLevel,
  PomodoroMode,
  TaskPriority,
} from '../types';
import {
  CATEGORY_LABELS,
  ENERGY_OPTIONS,
  POMODORO_MODES,
  PRIORITY_META,
  formatTimeSlot,
} from '../lib/storage';

interface PlanViewProps {
  energyLevel: EnergyLevel;
  pomodoroMode: PomodoroMode;
  onChangePomodoroMode: (mode: PomodoroMode) => void;
  calendarEvents: CalendarEventItem[];
  onApplyPlan: (tasks: AIPlannedTask[]) => void;
}

const EXAMPLE_PROMPTS = [
  'Имам презентация по PR в четвъртък, трябва да довърша слайдовете, да измисля 3 идеи за социални мрежи, фитнес и кафе с екипа в 18 ч.',
  'Трябва да напиша прессъобщение за упражнението, да преговоря по медиен анализ и да напазарувам за вкъщи.',
  'Имам свободна събота за подготовка по комуникационна стратегия, ама не знам откъде да започна.',
];

export const PlanView: React.FC<PlanViewProps> = ({
  energyLevel,
  pomodoroMode,
  onChangePomodoroMode,
  calendarEvents,
  onApplyPlan,
}) => {
  const [brainDump, setBrainDump] = useState('');
  const [startHour, setStartHour] = useState(() => {
    const h = new Date().getHours();
    return Math.min(20, Math.max(8, h + 1));
  });
  const [availableHours, setAvailableHours] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [draftTasks, setDraftTasks] = useState<AIPlannedTask[]>([]);
  const [recommendedMode, setRecommendedMode] = useState<PomodoroMode | null>(null);

  const energyLabel = ENERGY_OPTIONS.find((e) => e.id === energyLevel)?.label ?? 'Добре съм';

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brainDump.trim()) {
      setError('Напиши поне една задача или тема, за да ти сглобя план.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/plan-day', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brainDump,
          startHour,
          availableHours,
          energyLevel,
          pomodoroMode,
          calendarEvents: calendarEvents.map((ev) => ({
            title: ev.title,
            startHour: ev.startHour,
            durationMinutes: ev.durationMinutes,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Грешка при планирането.');
      setComment(data.comment || '');
      setDraftTasks(Array.isArray(data.tasks) ? data.tasks : []);
      if (data.recommendedPomodoro) {
        setRecommendedMode(data.recommendedPomodoro as PomodoroMode);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не успяхме да генерираме план.');
    } finally {
      setLoading(false);
    }
  };

  const updateDraft = (index: number, patch: Partial<AIPlannedTask>) => {
    setDraftTasks((prev) => prev.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  };

  const removeDraft = (index: number) => {
    setDraftTasks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleApply = () => {
    if (draftTasks.length === 0) return;
    onApplyPlan(draftTasks);
    setDraftTasks([]);
    setComment('');
    setBrainDump('');
  };

  return (
    <div className="space-y-6 animate-soft-in max-w-5xl">
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-[#6B6056]">
          AI помощ за деня · Енергия: {energyLabel}
          {calendarEvents.length > 0 ? ` · ${calendarEvents.length} заети часа от Google Calendar` : ''}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#26201B]">
          От мисли към спокоен план
        </h1>
        <p className="text-sm text-[#6B6056] max-w-2xl">
          Напиши свободно какво ти се върти в главата. Ще го подредя по приоритет, часове и кратки сесии за фокус, без да застъпва събитията ти в Google Calendar.
        </p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] p-4 sm:p-6 space-y-5"
      >
        <div className="space-y-2">
          <label htmlFor="brain-dump" className="block text-xs font-semibold text-[#26201B]">
            Какво имаш за днес?
          </label>
          <textarea
            id="brain-dump"
            rows={4}
            value={brainDump}
            onChange={(e) => setBrainDump(e.target.value)}
            placeholder="Напиши задачи, изпити, лекции, тренировки или просто „трябва да уча по статистика, ама ми се спи“..."
            className="w-full rounded-lg border border-[#D5C9B8] bg-[#FAF7F2] p-3.5 sm:p-4 text-base sm:text-sm text-[#26201B] leading-relaxed placeholder:text-[#6B6056]/70 focus:border-[#3A5A40] focus:outline-none resize-y"
          />
          <div className="flex flex-wrap gap-2 pt-1">
            {EXAMPLE_PROMPTS.map((ex, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setBrainDump(ex)}
                className="text-left text-xs text-[#6B6056] hover:text-[#3A5A40] underline decoration-[#D5C9B8] underline-offset-4 transition-colors"
              >
                Пример {idx + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-4 border-t border-[#E6DDD0]">
          <label className="space-y-2 text-xs font-semibold text-[#26201B]">
            <span>Начален час</span>
            <select
              value={startHour}
              onChange={(e) => setStartHour(Number(e.target.value))}
              className="w-full rounded-lg border border-[#D5C9B8] bg-[#FAF7F2] px-3 py-2.5 sm:py-2 text-base sm:text-sm font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
            >
              {Array.from({ length: 16 }, (_, i) => i + 7).map((h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-2 text-xs font-semibold text-[#26201B]">
            <span className="flex items-center justify-between">
              <span>Свободни часове</span>
              <span className="font-mono-tabular text-[#3A5A40]">{availableHours} ч</span>
            </span>
            <input
              type="range"
              min={1}
              max={12}
              value={availableHours}
              onChange={(e) => setAvailableHours(Number(e.target.value))}
              className="cozy-range w-full mt-2"
            />
          </label>

          <div className="space-y-2 text-xs font-semibold text-[#26201B]">
            <span>Фокус ритъм (работа / почивка)</span>
            <div className="inline-flex w-full items-center gap-1 rounded-lg bg-[#F2ECE2] p-1">
              {(Object.keys(POMODORO_MODES) as PomodoroMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangePomodoroMode(mode)}
                  className={`flex-1 rounded-md py-1.5 text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap ${
                    pomodoroMode === mode
                      ? 'bg-[#FFFDF9] text-[#26201B] shadow-sm'
                      : 'text-[#6B6056] hover:text-[#26201B]'
                  }`}
                >
                  {mode} мин
                </button>
              ))}
            </div>
            <p className="text-[11px] font-normal leading-relaxed text-[#6B6056]">
              {POMODORO_MODES[pomodoroMode].summary}{' '}
              {POMODORO_MODES[pomodoroMode].whenToUse}
            </p>
          </div>
        </div>

        {error && <p className="text-xs text-[#9E4B4B]">{error}</p>}

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto min-h-[46px] sm:min-h-0 inline-flex items-center justify-center gap-2 rounded-lg bg-[#3A5A40] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Подреждам деня ти...' : 'Сглоби план'}
          </button>
        </div>
      </form>

      {/* AI Generated Preview */}
      {draftTasks.length > 0 && (
        <section className="rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] p-6 space-y-5 animate-soft-in">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-medium text-[#3A5A40]">
                Предложение за деня
                {recommendedMode
                  ? ` · препоръчано: ${POMODORO_MODES[recommendedMode].focusMin} мин фокус / ${POMODORO_MODES[recommendedMode].breakMin} мин почивка`
                  : ''}
              </p>
              <h2 className="font-display text-xl font-semibold text-[#26201B]">
                Прегледай и коригирай преди добавяне
              </h2>
              {comment && (
                <p className="text-sm text-[#6B6056] leading-relaxed">{comment}</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleApply}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 rounded-lg bg-[#3A5A40] px-4 py-2.5 text-sm sm:text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors whitespace-nowrap shrink-0"
            >
              <Check className="h-4 w-4" />
              Добави в Днес ({draftTasks.length})
            </button>
          </div>

          <div className="divide-y divide-[#E6DDD0] border-t border-[#E6DDD0]">
            {draftTasks.map((t, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-center gap-3 py-3.5"
              >
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={t.startHour}
                    onChange={(e) => updateDraft(idx, { startHour: Number(e.target.value) })}
                    className="rounded-md border border-[#E6DDD0] bg-[#FAF7F2] px-2 py-1 text-xs font-mono-tabular text-[#26201B]"
                  >
                    {Array.from({ length: 18 }, (_, i) => i + 6).map((h) => (
                      <option key={h} value={h}>
                        {formatTimeSlot(h, t.startMinute)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={t.priority}
                    onChange={(e) => updateDraft(idx, { priority: e.target.value as TaskPriority })}
                    className={`rounded-md border border-[#E6DDD0] bg-[#FAF7F2] px-2 py-1 text-xs font-semibold ${PRIORITY_META[t.priority].colorClass}`}
                  >
                    <option value="top">Приоритет</option>
                    <option value="important">Важно</option>
                    <option value="optional">По-късно</option>
                  </select>
                </div>

                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={t.title}
                    onChange={(e) => updateDraft(idx, { title: e.target.value })}
                    className="w-full bg-transparent text-base sm:text-sm font-medium text-[#26201B] focus:outline-none"
                  />
                  <p className="text-xs text-[#6B6056]">
                    {CATEGORY_LABELS[t.category]} · {t.durationMinutes} мин
                    {t.pomodoroCount > 0 ? ` · ${t.pomodoroCount} фокус` : ''}
                    {t.note ? ` · ${t.note}` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeDraft(idx)}
                  title="Премахни блока"
                  className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#6B6056] hover:bg-[#F6E7E7] hover:text-[#9E4B4B] shrink-0 self-end sm:self-center"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#3A5A40] hover:underline underline-offset-4"
            >
              Добави всички в днешния лист
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
