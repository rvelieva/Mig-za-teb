import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { EnergyLevel, PomodoroMode, ProgressState, Task } from '../types';
import { POMODORO_MODES, getLevelInfo } from '../lib/storage';
import { AmbientChannel, ambientEngine } from '../lib/ambientAudio';

interface FocusViewProps {
  tasks: Task[];
  selectedTaskId: string | null;
  onSelectTask: (id: string | null) => void;
  pomodoroMode: PomodoroMode;
  onChangeMode: (mode: PomodoroMode) => void;
  energyLevel: EnergyLevel;
  progress: ProgressState;
  onCompleteFocusSession: (minutes: number) => void;
}

const AMBIENT_CHANNELS: Array<{ id: AmbientChannel; label: string; hint: string }> = [
  { id: 'rain', label: 'Дъжд', hint: 'Мек ромон на прозореца' },
  { id: 'brown', label: 'Кафяв шум', hint: 'Дълбок фон за учене' },
  { id: 'cafe', label: 'Кафене', hint: 'Топъл приглушен шум' },
  { id: 'white', label: 'Бял шум', hint: 'Неутрално изолиране' },
];

export const FocusView: React.FC<FocusViewProps> = ({
  tasks,
  selectedTaskId,
  onSelectTask,
  pomodoroMode,
  onChangeMode,
  energyLevel,
  progress,
  onCompleteFocusSession,
}) => {
  const modeCfg = POMODORO_MODES[pomodoroMode];
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(modeCfg.focusMin * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [pepTalk, setPepTalk] = useState('');
  const [volumes, setVolumes] = useState<Record<AmbientChannel, number>>({
    rain: 0,
    brown: 0,
    white: 0,
    cafe: 0,
  });

  const activeTasks = tasks.filter((t) => !t.done);
  const currentTask = tasks.find((t) => t.id === selectedTaskId) ?? activeTasks[0] ?? null;
  const levelInfo = getLevelInfo(progress.xp);

  // Sync duration when mode or phase changes while stopped
  useEffect(() => {
    setIsRunning(false);
    setSecondsLeft((phase === 'focus' ? modeCfg.focusMin : modeCfg.breakMin) * 60);
  }, [pomodoroMode, phase, modeCfg.focusMin, modeCfg.breakMin]);

  // Countdown tick
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setIsRunning(false);
          ambientEngine.playGentleBell();
          if (phase === 'focus') {
            onCompleteFocusSession(modeCfg.focusMin);
            void fetchPepTalk('break');
            setPhase('break');
          } else {
            void fetchPepTalk('start');
            setPhase('focus');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, phase, modeCfg.focusMin]);

  const fetchPepTalk = async (nextPhase: 'start' | 'break') => {
    try {
      const res = await fetch('/api/ai/focus-pep-talk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phase: nextPhase,
          taskTitle: currentTask?.title || 'учене',
          energyLevel,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.message) setPepTalk(data.message);
    } catch {
      // Quiet optional nudge
    }
  };

  const handleToggleRun = () => {
    const next = !isRunning;
    setIsRunning(next);
    if (next && !pepTalk && phase === 'focus') {
      void fetchPepTalk('start');
    }
  };

  const handleVolume = (ch: AmbientChannel, val: number) => {
    setVolumes((prev) => ({ ...prev, [ch]: val }));
    ambientEngine.setVolume(ch, val);
  };

  const handleMuteAll = () => {
    ambientEngine.stopAll();
    setVolumes({ rain: 0, brown: 0, white: 0, cafe: 0 });
  };

  const totalSec = (phase === 'focus' ? modeCfg.focusMin : modeCfg.breakMin) * 60;
  const pct = totalSec > 0 ? Math.max(0, Math.min(1, (totalSec - secondsLeft) / totalSec)) : 0;
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const anyAudioOn = Object.values(volumes).some((v) => v > 0);

  return (
    <div className="space-y-6 animate-soft-in max-w-5xl">
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-[#6B6056]">
          Ритъм за фокус · {progress.focusSessionsToday} {progress.focusSessionsToday === 1 ? 'сесия' : 'сесии'} днес · {progress.focusMinutesToday} мин
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#26201B]">
          Време за фокус
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Timer */}
        <section className="lg:col-span-7 rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] p-4 sm:p-8 flex flex-col items-center gap-5 sm:gap-6">
          <div className="w-full max-w-md flex flex-col items-center gap-2.5">
            <div className="grid grid-cols-3 w-full sm:w-auto sm:inline-flex items-center gap-1 rounded-lg bg-[#F2ECE2] p-1">
              {(Object.keys(POMODORO_MODES) as PomodoroMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeMode(m)}
                  className={`min-h-[40px] sm:min-h-0 rounded-md px-2 sm:px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    pomodoroMode === m
                      ? 'bg-[#FFFDF9] text-[#26201B] shadow-sm'
                      : 'text-[#6B6056] hover:text-[#26201B]'
                  }`}
                >
                  {POMODORO_MODES[m].label}
                </button>
              ))}
            </div>
            <p className="text-center text-xs leading-relaxed text-[#6B6056]">
              <span className="font-medium text-[#26201B]">{modeCfg.summary}</span>{' '}
              {modeCfg.whenToUse} Таймерът звънва тихо и сам сменя работа и почивка.
            </p>
          </div>

          <div className="relative flex items-center justify-center">
            <svg viewBox="0 0 260 260" className="w-[228px] h-[228px] sm:w-[260px] sm:h-[260px] -rotate-90">
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke="#F2ECE2"
                strokeWidth="10"
              />
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke={phase === 'focus' ? '#3A5A40' : '#C2883A'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-semibold text-[#6B6056]">
                {phase === 'focus' ? 'Фокус' : 'Почивка'}
              </span>
              <span className="mt-1 font-mono-tabular text-5xl font-medium text-[#26201B] tracking-tight">
                {mins}:{secs}
              </span>
              {currentTask && phase === 'focus' && (
                <span className="mt-2 max-w-[180px] truncate text-xs text-[#6B6056]">
                  {currentTask.title}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSecondsLeft((phase === 'focus' ? modeCfg.focusMin : modeCfg.breakMin) * 60)}
              title="Рестартирай"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] text-[#6B6056] hover:bg-[#F2ECE2] hover:text-[#26201B] transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleRun}
              className={`inline-flex h-12 items-center gap-2.5 rounded-lg px-7 text-sm font-semibold text-[#FFFDF9] transition-colors ${
                phase === 'focus'
                  ? 'bg-[#3A5A40] hover:bg-[#2F4934]'
                  : 'bg-[#C2883A] hover:bg-[#AA752E]'
              }`}
            >
              {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isRunning ? 'Пауза' : 'Старт'}
            </button>

            <button
              type="button"
              onClick={() => setPhase((p) => (p === 'focus' ? 'break' : 'focus'))}
              title="Превключи към почивка/фокус"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] text-[#6B6056] hover:bg-[#F2ECE2] hover:text-[#26201B] transition-colors"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>

          <div className="w-full max-w-sm space-y-1.5">
            <label className="text-xs font-medium text-[#6B6056]">Активна задача</label>
            <select
              value={currentTask?.id || ''}
              onChange={(e) => onSelectTask(e.target.value || null)}
              className="w-full rounded-lg border border-[#D5C9B8] bg-[#FAF7F2] px-3 py-2.5 sm:py-2 text-base sm:text-sm text-[#26201B] focus:border-[#3A5A40] focus:outline-none"
            >
              {activeTasks.length === 0 ? (
                <option value="">Свободен фокус</option>
              ) : (
                activeTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))
              )}
            </select>
          </div>

          {pepTalk && (
            <p className="w-full rounded-lg bg-[#E8EFE8]/70 border border-[#3A5A40]/20 px-4 py-3 text-center text-sm text-[#26201B]">
              {pepTalk}
            </p>
          )}
        </section>

        {/* Right: Ambient Audio Mixer + Discreet Level Progress */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#26201B]">
                  Звуци за фон
                </h2>
                <p className="text-xs text-[#6B6056]">Създай си уютна атмосфера · работи и без интернет</p>
              </div>
              <button
                type="button"
                onClick={handleMuteAll}
                disabled={!anyAudioOn}
                title="Спри всички звуци"
                className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#6B6056] hover:bg-[#F2ECE2] disabled:opacity-40"
              >
                {anyAudioOn ? <Volume2 className="h-4 w-4 text-[#3A5A40]" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </div>

            <div className="space-y-4 pt-1">
              {AMBIENT_CHANNELS.map((ch) => (
                <div key={ch.id} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-semibold text-[#26201B]">{ch.label}</span>
                    <span className="font-mono-tabular text-[#6B6056]">
                      {Math.round(volumes[ch.id] * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={volumes[ch.id]}
                    onChange={(e) => handleVolume(ch.id, Number(e.target.value))}
                    className="cozy-range w-full"
                    aria-label={ch.label}
                  />
                  <p className="text-[11px] text-[#6B6056]">{ch.hint}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] p-5 space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-xs text-[#6B6056]">Твоят ритъм</p>
                <p className="font-display text-lg font-semibold text-[#26201B]">{levelInfo.name}</p>
              </div>
              <span className="font-mono-tabular text-xs text-[#6B6056]">
                {progress.xp} точки · {progress.streak} {progress.streak === 1 ? 'пореден ден' : 'поредни дни'}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2ECE2]">
              <div
                className="h-full rounded-full bg-[#3A5A40] transition-all duration-300"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
            {levelInfo.nextName && (
              <p className="text-xs text-[#6B6056]">
                Следваща стъпка: {levelInfo.nextName} ({levelInfo.nextXp} точки)
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
