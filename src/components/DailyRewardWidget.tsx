import React, { useEffect, useRef, useState } from 'react';
import { Gift, Check, Pencil, RotateCcw } from 'lucide-react';
import { DailyReward, Task } from '../types';
import { REWARD_SUGGESTIONS } from '../lib/storage';

interface DailyRewardWidgetProps {
  dateKey: string;
  reward: DailyReward | null;
  todayTasks: Task[];
  onSaveReward: (label: string) => void;
  onClaimReward: () => void;
  onClearReward: () => void;
}

export const DailyRewardWidget: React.FC<DailyRewardWidgetProps> = ({
  dateKey,
  reward,
  todayTasks,
  onSaveReward,
  onClaimReward,
  onClearReward,
}) => {
  const [draft, setDraft] = useState(reward?.label ?? '');
  const [editing, setEditing] = useState(!reward);
  const [celebrate, setCelebrate] = useState(false);

  const topTasks = todayTasks.filter((t) => t.priority === 'top');
  const topDone = topTasks.filter((t) => t.done).length;
  const isUnlocked = topTasks.length > 0 && topDone === topTasks.length;
  const prevUnlockedRef = useRef(isUnlocked);

  useEffect(() => {
    setDraft(reward?.label ?? '');
    setEditing(!reward);
  }, [dateKey, reward]);

  useEffect(() => {
    if (isUnlocked && !prevUnlockedRef.current && reward && !reward.claimed) {
      setCelebrate(true);
      const t = window.setTimeout(() => setCelebrate(false), 1200);
      prevUnlockedRef.current = isUnlocked;
      return () => window.clearTimeout(t);
    }
    prevUnlockedRef.current = isUnlocked;
  }, [isUnlocked, reward]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSaveReward(draft.trim());
    setEditing(false);
  };

  const handleClaim = () => {
    setCelebrate(true);
    window.setTimeout(() => setCelebrate(false), 1200);
    onClaimReward();
  };

  return (
    <section
      className={`relative overflow-hidden rounded-xl border p-5 space-y-3 transition-colors print:hidden ${
        reward?.claimed
          ? 'border-[#3A5A40]/35 bg-[#E8EFE8]/75'
          : isUnlocked && reward
          ? 'border-[#C2883A]/55 bg-[#FCF4D9]/80'
          : 'border-[#E6DDD0] bg-[#FFFDF9]'
      }`}
    >
      {/* Subtle confetti burst on unlock / claim */}
      {celebrate && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-10" aria-hidden="true">
          {[
            { left: '22%', tx: '-34px', ty: '68px', rot: '220deg', bg: '#3A5A40' },
            { left: '38%', tx: '18px', ty: '82px', rot: '-190deg', bg: '#C2883A' },
            { left: '52%', tx: '-12px', ty: '74px', rot: '160deg', bg: '#9E4B4B' },
            { left: '66%', tx: '28px', ty: '78px', rot: '-210deg', bg: '#3A5A40' },
            { left: '78%', tx: '-20px', ty: '64px', rot: '140deg', bg: '#C2883A' },
          ].map((p, idx) => (
            <span
              key={idx}
              style={
                {
                  left: p.left,
                  top: '14px',
                  '--tx': p.tx,
                  '--ty': p.ty,
                  '--rot': p.rot,
                  backgroundColor: p.bg,
                } as React.CSSProperties
              }
              className="animate-confetti absolute h-2 w-2 rounded-sm"
            />
          ))}
        </div>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gift
            className={`h-4 w-4 shrink-0 ${
              reward?.claimed
                ? 'text-[#3A5A40]'
                : isUnlocked && reward
                ? 'text-[#8F6023]'
                : 'text-[#6B6056]'
            }`}
          />
          <div>
            <h3 className="font-display text-base font-semibold text-[#26201B] leading-tight">
              Малка награда
            </h3>
            <p className="text-xs text-[#6B6056]">
              Отключва се след задачите с „Приоритет“
            </p>
          </div>
        </div>

        {reward && !editing && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setEditing(true)}
              title="Смени наградата"
              className="inline-flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded-md text-[#6B6056] hover:bg-[#26201B]/5 hover:text-[#26201B]"
            >
              <Pencil className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClearReward}
              title="Изчисти"
              className="inline-flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded-md text-[#6B6056] hover:bg-[#26201B]/5 hover:text-[#9E4B4B]"
            >
              <RotateCcw className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            </button>
          </div>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Какво ще си подариш днес?"
              className="flex-1 min-w-0 rounded-md border border-[#E2D8C7] bg-[#FAF7F2] px-3 py-2.5 sm:py-2 text-base sm:text-xs text-[#26201B] placeholder:text-[#6B6056]/65 focus:border-[#3A5A40] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[44px] sm:min-h-0 rounded-lg bg-[#3A5A40] px-4 sm:px-3.5 py-2 text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors whitespace-nowrap shrink-0"
            >
              Запази
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {REWARD_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setDraft(s);
                  onSaveReward(s);
                  setEditing(false);
                }}
                className="rounded-md border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#6B6056] hover:border-[#3A5A40]/40 hover:text-[#26201B] transition-colors whitespace-nowrap"
              >
                {s}
              </button>
            ))}
          </div>
        </form>
      ) : reward ? (
        <div className="space-y-3">
          <p className="font-display italic text-lg text-[#26201B] leading-snug">
            {reward.label}
          </p>

          {topTasks.length === 0 ? (
            <p className="text-xs text-[#6B6056]">
              Отбележи поне 1 задача като <span className="font-semibold text-[#9E4B4B]">„Приоритет“</span>, за да започнеш отброяването.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#6B6056]">
                <span>
                  {reward.claimed
                    ? 'Взета днес — заслужи си я'
                    : isUnlocked
                    ? 'Готово! Отключена е'
                    : `${topDone} от ${topTasks.length} с „Приоритет“ готови`}
                </span>
                <span className="font-mono-tabular">
                  {Math.round((topDone / Math.max(1, topTasks.length)) * 100)}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#26201B]/10">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    reward.claimed || isUnlocked ? 'bg-[#3A5A40]' : 'bg-[#C2883A]'
                  }`}
                  style={{ width: `${Math.round((topDone / Math.max(1, topTasks.length)) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {isUnlocked && !reward.claimed && (
            <button
              type="button"
              onClick={handleClaim}
              className="w-full min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3A5A40] px-4 py-2.5 sm:py-2 text-sm sm:text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors"
            >
              <Check className="h-4 w-4" />
              Вземи наградата си
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
};
