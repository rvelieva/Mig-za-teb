import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { formatBulgarianDate } from '../lib/storage';

interface WelcomeScreenProps {
  dateKey: string;
  taskCount: number;
  doneCount: number;
  userName: string;
  onSaveUserName: (name: string) => void;
  onEnter: () => void;
}

const WELCOME_IMAGE = '/src/assets/images/morning_desk_hero_1797696241525.jpg';

function getTimeOfDayGreeting(hour: number, userName: string) {
  const cleanName = userName.trim();
  const suffix = cleanName ? `, ${cleanName}` : '';
  if (hour >= 5 && hour < 12) {
    return {
      greeting: `Добро утро${suffix}!`,
      line: 'Открадни си миг за теб.',
      subtitle: 'Подреди деня си спокойно — задачи, фокус и малко време без шум.',
      cta: 'Започни деня',
    };
  }
  if (hour >= 12 && hour < 18) {
    return {
      greeting: `Добър ден${suffix}!`,
      line: 'Открадни си миг за теб.',
      subtitle: 'Вземи си дъх за минута и подреди остатъка от деня на спокойствие.',
      cta: 'Продължи',
    };
  }
  if (hour >= 18 && hour < 22) {
    return {
      greeting: `Добър вечер${suffix}!`,
      line: 'Открадни си миг за теб.',
      subtitle: 'Виж как мина денят и си остави спокойна вечер.',
      cta: 'Отвори деня',
    };
  }
  return {
    greeting: `Спокойна нощ${suffix}.`,
    line: 'Открадни си миг за теб.',
    subtitle: 'Ако още си будна — нахвърляй набързо плана за утре и лягай да почиваш.',
    cta: 'Влез в Миг за теб',
  };
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  dateKey,
  taskCount,
  doneCount,
  userName,
  onSaveUserName,
  onEnter,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [exiting, setExiting] = useState(false);
  const [nameInput, setNameInput] = useState(userName);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const copy = getTimeOfDayGreeting(now.getHours(), userName || nameInput);
  const timeText = now.toLocaleTimeString('bg-BG', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleEnter = () => {
    if (exiting) return;
    if (!userName && nameInput.trim()) {
      onSaveUserName(nameInput.trim());
    }
    setExiting(true);
    window.setTimeout(onEnter, 240);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#FAF7F2] px-5 py-8 transition-all duration-300 ${
        exiting ? 'opacity-0 scale-[1.01] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 rounded-2xl border border-[#E6DDD0] bg-[#FFFDF9] overflow-hidden animate-soft-in">
        {/* Visual Side */}
        <div className="md:col-span-5 relative h-56 md:h-auto min-h-[220px] bg-[#F2ECE2]">
          <img
            src={WELCOME_IMAGE}
            alt="Спокойно бюро с кафе и отворен бележник"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#26201B]/45 via-transparent to-transparent md:hidden" />
          <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-[#FFFDF9] md:hidden">
            <span className="font-display text-base font-semibold">Миг за теб</span>
            <span className="font-mono-tabular">{timeText}</span>
          </div>
        </div>

        {/* Copy Side */}
        <div className="md:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
          <div className="hidden md:flex items-center justify-between text-xs text-[#6B6056]">
            <span className="font-display text-base font-semibold text-[#26201B]">
              Миг за теб
            </span>
            <span className="font-mono-tabular">{timeText}</span>
          </div>

          <div className="space-y-4">
            <p className="text-xs font-medium text-[#6B6056]">
              {formatBulgarianDate(dateKey)}
              {taskCount > 0 ? ` · ${doneCount}/${taskCount} задачи за днес` : ''}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#26201B] leading-[1.12] tracking-tight text-balance">
              {copy.greeting}
              <span className="block italic font-medium text-[#3A5A40] mt-1">
                {copy.line}
              </span>
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#6B6056] max-w-md">
              {copy.subtitle}
            </p>
          </div>

          <div className="space-y-4 pt-2">
            {!userName && (
              <label className="block max-w-xs space-y-1">
                <span className="text-xs font-medium text-[#6B6056]">
                  Как да ти казвам? (по желание)
                </span>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleEnter();
                  }}
                  placeholder="напр. Мария"
                  maxLength={32}
                  className="w-full rounded-none border-b border-[#CBBCA6] bg-transparent px-0.5 py-2 text-base sm:text-sm text-[#26201B] placeholder:text-[#6B6056]/60 focus:border-[#3A5A40] focus:outline-none"
                />
              </label>
            )}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleEnter}
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#3A5A40] px-6 py-3 text-sm font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors whitespace-nowrap"
              >
                {copy.cta}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
