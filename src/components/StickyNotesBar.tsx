import React, { useMemo, useState } from 'react';
import { Plus, Trash2, CalendarClock, Loader2, Check } from 'lucide-react';
import { StickyNote, StickyTone } from '../types';
import {
  STICKY_TONE_STYLES,
  daysUntilDate,
  formatShortDate,
  shiftDateKey,
} from '../lib/storage';

interface StickyNotesBarProps {
  todayKey: string;
  notes: StickyNote[];
  onAddNote: (input: {
    title: string;
    dueDate: string;
    tone: StickyTone;
    note?: string;
  }) => void;
  onDeleteNote: (id: string) => void;
  onBreakdownNote: (note: StickyNote) => Promise<void>;
}

const TONES: StickyTone[] = ['butter', 'sage', 'blush', 'sand'];

function formatCountdown(daysLeft: number): { label: string; colorClass: string } {
  if (daysLeft < 0) {
    const abs = Math.abs(daysLeft);
    return {
      label: abs === 1 ? 'Преди 1 ден' : `Преди ${abs} дни`,
      colorClass: 'text-[#6B6056]',
    };
  }
  if (daysLeft === 0) {
    return { label: 'Днес е срокът', colorClass: 'text-[#9E4B4B] font-semibold' };
  }
  if (daysLeft === 1) {
    return { label: 'Остава 1 ден', colorClass: 'text-[#9E4B4B] font-semibold' };
  }
  if (daysLeft <= 4) {
    return { label: `Остават ${daysLeft} дни`, colorClass: 'text-[#8F6023] font-semibold' };
  }
  return { label: `Остават ${daysLeft} дни`, colorClass: 'text-[#2F4934] font-semibold' };
}

export const StickyNotesBar: React.FC<StickyNotesBarProps> = ({
  todayKey,
  notes,
  onAddNote,
  onDeleteNote,
  onBreakdownNote,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(() => shiftDateKey(todayKey, 4));
  const [tone, setTone] = useState<StickyTone>('butter');
  const [extraNote, setExtraNote] = useState('');
  const [breakingId, setBreakingId] = useState<string | null>(null);

  const sortedNotes = useMemo(() => {
    return [...notes].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [notes]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;
    onAddNote({
      title: title.trim(),
      dueDate,
      tone,
      note: extraNote.trim() || undefined,
    });
    setTitle('');
    setExtraNote('');
    setDueDate(shiftDateKey(todayKey, 4));
    setFormOpen(false);
  };

  const handleBreak = async (note: StickyNote) => {
    setBreakingId(note.id);
    try {
      await onBreakdownNote(note);
    } finally {
      setBreakingId(null);
    }
  };

  return (
    <section className="space-y-3 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="font-display italic text-lg font-semibold text-[#26201B]">
            Важни срокове
          </h2>
          {sortedNotes.length > 0 && (
            <span className="text-xs font-mono-tabular text-[#6B6056]">
              {sortedNotes.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5 text-[#3A5A40]" />
          {formOpen ? 'Затвори' : 'Залепи срок'}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[#E2D8C7] bg-[#FFFDF9] p-4 space-y-3 animate-soft-in"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <label className="sm:col-span-5 space-y-1 text-[11px] font-medium text-[#6B6056]">
              <span>Какъв е срокът?</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="напр. Презентация по PR"
                required
                className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-3 py-2.5 sm:py-2 text-base sm:text-xs text-[#26201B] placeholder:text-[#6B6056]/65 focus:border-[#3A5A40] focus:outline-none"
              />
            </label>

            <label className="sm:col-span-3 space-y-1 text-[11px] font-medium text-[#6B6056]">
              <span>Кога е?</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-2.5 py-2.5 sm:py-2 text-base sm:text-xs font-mono-tabular text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
              />
            </label>

            <label className="sm:col-span-4 space-y-1 text-[11px] font-medium text-[#6B6056]">
              <span>Бележка (по желание)</span>
              <input
                type="text"
                value={extraNote}
                onChange={(e) => setExtraNote(e.target.value)}
                placeholder="напр. 10 слайда + примери"
                className="w-full rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-3 py-2.5 sm:py-2 text-base sm:text-xs text-[#26201B] placeholder:text-[#6B6056]/65 focus:border-[#3A5A40] focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-[#6B6056]">Цвят на листчето:</span>
              <div className="flex items-center gap-2">
                {TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    title={STICKY_TONE_STYLES[t].label}
                    aria-label={STICKY_TONE_STYLES[t].label}
                    style={{ backgroundColor: STICKY_TONE_STYLES[t].swatch }}
                    className={`h-8 w-8 sm:h-6 sm:w-6 rounded-full border transition-transform ${
                      tone === t
                        ? 'border-[#26201B] scale-110'
                        : 'border-[#CBBCA6] hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3A5A40] px-4 py-2 text-sm sm:text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors whitespace-nowrap"
            >
              Залепи
            </button>
          </div>
        </form>
      )}

      {sortedNotes.length === 0 && !formOpen ? (
        <div className="rounded-xl border border-dashed border-[#D5C9B8] bg-[#FFFDF9]/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[#6B6056]">
            Нямаш залепени срокове. Сложи бележка за изпит или презентация и тя ще отброява дните до датата.
          </p>
        </div>
      ) : sortedNotes.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          {sortedNotes.map((item, idx) => {
            const style = STICKY_TONE_STYLES[item.tone];
            const daysLeft = daysUntilDate(item.dueDate, todayKey);
            const countdown = formatCountdown(daysLeft);
            const tiltClass =
              idx % 3 === 0 ? 'lg:-rotate-[0.7deg]' : idx % 3 === 1 ? 'lg:rotate-[0.6deg]' : 'lg:-rotate-[0.3deg]';

            return (
              <article
                key={item.id}
                className={`sticky-note relative rounded-lg border p-4 pt-5 flex flex-col justify-between gap-3 transition-transform duration-200 hover:rotate-0 hover:-translate-y-0.5 ${style.bg} ${style.border} ${tiltClass}`}
              >
                {/* Small masking tape piece on top */}
                <span
                  aria-hidden="true"
                  className={`absolute -top-2 left-1/2 -translate-x-1/2 h-4 w-14 rounded-[2px] ${style.tape} backdrop-blur-[1px] border border-[#26201B]/5`}
                />

                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-xs ${countdown.colorClass}`}>
                      {countdown.label} · {formatShortDate(item.dueDate)}
                    </p>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(item.id)}
                      title="Махни бележката"
                      aria-label={`Махни ${item.title}`}
                      className="inline-flex h-8 w-8 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded text-[#6B6056] hover:bg-[#26201B]/10 hover:text-[#9E4B4B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <h3 className="font-display text-base font-semibold text-[#26201B] leading-snug">
                    {item.title}
                  </h3>

                  {item.note && (
                    <p className="text-xs text-[#544A40] leading-relaxed">{item.note}</p>
                  )}
                </div>

                <div className="pt-2 border-t border-[#26201B]/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={breakingId === item.id || daysLeft < 0}
                    onClick={() => void handleBreak(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F4934] hover:underline underline-offset-2 disabled:opacity-50 whitespace-nowrap"
                  >
                    {breakingId === item.id ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Подреждам...
                      </>
                    ) : item.brokenDownAt ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Подреди наново
                      </>
                    ) : (
                      <>
                        <CalendarClock className="h-3.5 w-3.5" />
                        Подреди по дни
                      </>
                    )}
                  </button>
                  {item.brokenDownAt && (
                    <span className="text-[11px] text-[#6B6056]">В графика</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
};
