import React, { useMemo, useState } from 'react';
import { Plus, Trash2, BookOpen } from 'lucide-react';
import { ClassKind, RecurringClass } from '../types';
import {
  CLASS_KIND_LABELS,
  WEEKDAY_FULL_BG,
  formatTimeSlot,
} from '../lib/storage';

interface RecurringClassesViewProps {
  classes: RecurringClass[];
  onAddClass: (input: Omit<RecurringClass, 'id'>) => void;
  onDeleteClass: (id: string) => void;
}

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

export const RecurringClassesView: React.FC<RecurringClassesViewProps> = ({
  classes,
  onAddClass,
  onDeleteClass,
}) => {
  const [title, setTitle] = useState('');
  const [weekday, setWeekday] = useState(1);
  const [startHour, setStartHour] = useState(9);
  const [startMinute, setStartMinute] = useState(0);
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [kind, setKind] = useState<ClassKind>('lecture');
  const [room, setRoom] = useState('');

  const groupedByDay = useMemo(() => {
    const map: Record<number, RecurringClass[]> = {};
    WEEKDAYS.forEach((d) => {
      map[d] = [];
    });
    classes.forEach((c) => {
      if (!map[c.weekday]) map[c.weekday] = [];
      map[c.weekday].push(c);
    });
    WEEKDAYS.forEach((d) => {
      map[d].sort((a, b) => a.startHour * 60 + a.startMinute - (b.startHour * 60 + b.startMinute));
    });
    return map;
  }, [classes]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddClass({
      title: title.trim(),
      weekday,
      startHour,
      startMinute,
      durationMinutes,
      kind,
      room: room.trim() || undefined,
    });
    setTitle('');
    setRoom('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Add Recurring Class Form */}
      <section className="lg:col-span-5 notebook-sheet rounded-xl border border-[#E2D8C7] overflow-hidden">
        <div className="notebook-holes" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="notebook-hole" />
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="pl-[34px] sm:pl-[66px] pr-3.5 sm:pr-6 py-5 sm:py-6 space-y-4"
        >
          <div className="space-y-1 border-b border-[#E2D8C7] pb-3">
            <p className="text-[11px] font-medium text-[#8B7D6E]">
              Повтаряща се програма
            </p>
            <h2 className="font-display italic text-xl font-semibold text-[#26201B]">
              Добави лекция или упражнение
            </h2>
            <p className="text-xs text-[#6B6056] leading-relaxed">
              Въведи го веднъж — автоматично се появява всяка седмица в графика за деня и в календара.
            </p>
          </div>

          <label className="block space-y-1 text-[11px] font-medium text-[#6B6056]">
            <span>Предмет</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="напр. Връзки с обществеността"
              required
              className="w-full rounded-none border-b border-[#CBBCA6] bg-transparent px-1 py-2.5 sm:py-2 text-base sm:text-sm text-[#26201B] placeholder:text-[#6B6056]/65 focus:border-[#3A5A40] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3 text-[11px] font-medium text-[#6B6056]">
            <label className="space-y-1">
              <span>Ден от седмицата</span>
              <select
                value={weekday}
                onChange={(e) => setWeekday(Number(e.target.value))}
                className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-2.5 py-2.5 sm:py-2 text-sm sm:text-xs text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
              >
                {WEEKDAYS.map((d) => (
                  <option key={d} value={d}>
                    {WEEKDAY_FULL_BG[d]}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span>Вид занятие</span>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as ClassKind)}
                className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-2.5 py-2.5 sm:py-2 text-sm sm:text-xs text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
              >
                <option value="lecture">Лекция</option>
                <option value="exercise">Упражнение</option>
                <option value="seminar">Семинар</option>
                <option value="other">Занятие</option>
              </select>
            </label>

            <label className="space-y-1">
              <span>Начален час</span>
              <select
                value={`${startHour}:${startMinute}`}
                onChange={(e) => {
                  const [h, m] = e.target.value.split(':').map(Number);
                  setStartHour(h);
                  setStartMinute(m);
                }}
                className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-2.5 py-2.5 sm:py-2 text-sm sm:text-xs font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
              >
                {Array.from({ length: 15 }, (_, i) => i + 7).flatMap((h) => [
                  <option key={`${h}:0`} value={`${h}:0`}>
                    {formatTimeSlot(h, 0)}
                  </option>,
                  <option key={`${h}:30`} value={`${h}:30`}>
                    {formatTimeSlot(h, 30)}
                  </option>,
                ])}
              </select>
            </label>

            <label className="space-y-1">
              <span>Продължителност</span>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-2.5 py-2.5 sm:py-2 text-sm sm:text-xs font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
              >
                <option value={45}>45 мин</option>
                <option value={60}>1 час</option>
                <option value={90}>1 ч и 30 мин</option>
                <option value={120}>2 часа</option>
                <option value={180}>3 часа</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1 text-[11px] font-medium text-[#6B6056]">
            <span>Зала или линк (по желание)</span>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="напр. Зала 214 / Онлайн"
              className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-3 py-2.5 sm:py-2 text-base sm:text-xs text-[#26201B] placeholder:text-[#6B6056]/65 focus:border-[#3A5A40] focus:outline-none"
            />
          </label>

          <button
            type="submit"
            className="w-full min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3A5A40] px-4 py-2.5 text-sm sm:text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Запази в седмичната програма
          </button>
        </form>
      </section>

      {/* Right: Saved Weekly Timetable */}
      <section className="lg:col-span-7 space-y-4">
        {classes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D5C9B8] bg-[#FFFDF9] p-10 text-center space-y-2">
            <BookOpen className="h-6 w-6 text-[#8B7D6E] mx-auto" />
            <p className="font-display italic text-xl text-[#26201B]">
              Още нямаш добавени часове
            </p>
            <p className="text-sm text-[#6B6056] max-w-sm mx-auto">
              Добави лекциите и упражненията си от формата вляво, за да се появяват сами в „Днес“ и в „Напред“ всяка седмица.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {WEEKDAYS.map((d) => {
              const items = groupedByDay[d] ?? [];
              if (items.length === 0 && d >= 6) return null;

              return (
                <div
                  key={d}
                  className="rounded-xl border border-[#E2D8C7] bg-[#FFFDF9] p-4 space-y-2.5"
                >
                  <div className="flex items-baseline justify-between border-b border-[#E2D8C7] pb-2">
                    <h3 className="font-display italic text-base font-semibold text-[#26201B]">
                      {WEEKDAY_FULL_BG[d]}
                    </h3>
                    <span className="font-mono-tabular text-[11px] text-[#6B6056]">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-xs text-[#6B6056]/75 py-1">Свободен ден</p>
                  ) : (
                    <ul className="divide-y divide-[#E2D8C7]/75">
                      {items.map((cls) => (
                        <li
                          key={cls.id}
                          className="py-2 flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#26201B] leading-snug">
                              {cls.title}
                            </p>
                            <p className="text-[11px] text-[#6B6056]">
                              <span className="font-mono-tabular text-[#3A5A40] font-medium">
                                {formatTimeSlot(cls.startHour, cls.startMinute)}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span>{CLASS_KIND_LABELS[cls.kind]}</span>
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono-tabular">{cls.durationMinutes} мин</span>
                              {cls.room && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span>{cls.room}</span>
                                </>
                              )}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteClass(cls.id)}
                            title="Изтрий"
                            aria-label={`Изтрий ${cls.title}`}
                            className="inline-flex h-9 w-9 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded text-[#6B6056] hover:bg-[#F6E7E7] hover:text-[#9E4B4B]"
                          >
                            <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
