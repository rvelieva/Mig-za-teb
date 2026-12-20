import React, { useState } from 'react';
import { Loader2, Plus, RefreshCw } from 'lucide-react';
import { WheelIdea } from '../types';

interface IdeasViewProps {
  ideas: WheelIdea[];
  onSaveIdeas: (ideas: WheelIdea[]) => void;
  onAddIdeaToToday: (idea: WheelIdea) => void;
}

const IDEAS_IMAGE = '/src/assets/images/ideas_break_art_1797696242690.jpg';

const WHEEL_COLORS = [
  '#E8EFE8',
  '#F6ECDB',
  '#EFE7DA',
  '#DCE6DC',
  '#F0DEC1',
  '#E6DDD0',
];

const DURATIONS = ['15 мин', '30 мин', '1–2 ч'];
const LOCATIONS = ['вкъщи', 'навън', 'в уни'];
const BUDGETS = ['без пари', 'малко', 'почерпка'];
const COMPANIES = ['сама', 'с компания'];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeSlice(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export const IdeasView: React.FC<IdeasViewProps> = ({
  ideas,
  onSaveIdeas,
  onAddIdeaToToday,
}) => {
  const [duration, setDuration] = useState('30 мин');
  const [location, setLocation] = useState('вкъщи');
  const [budget, setBudget] = useState('без пари');
  const [company, setCompany] = useState('сама');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [selectedIdea, setSelectedIdea] = useState<WheelIdea | null>(null);
  const [addedTitle, setAddedTitle] = useState<string | null>(null);

  const generateIdeas = async () => {
    setLoading(true);
    setError(null);
    setSelectedIdea(null);
    try {
      const res = await fetch('/api/ai/boredom-ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ duration, location, budget, company }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Грешка при зареждането на идеи.');
      const list: WheelIdea[] = Array.isArray(data.ideas) ? data.ideas.slice(0, 6) : [];
      onSaveIdeas(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не успяхме да заредим идеи.');
    } finally {
      setLoading(false);
    }
  };

  const handleSpin = () => {
    if (spinning || ideas.length < 2) return;
    setSpinning(true);
    setSelectedIdea(null);
    setAddedTitle(null);

    const sliceAngle = 360 / ideas.length;
    const winningIndex = Math.floor(Math.random() * ideas.length);
    const centerOfSlice = winningIndex * sliceAngle + sliceAngle / 2;
    const targetMod = (360 - centerOfSlice) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const nextRotation = rotation + 360 * 5 + delta;
    setRotation(nextRotation);

    window.setTimeout(() => {
      setSpinning(false);
      setSelectedIdea(ideas[winningIndex]);
    }, 3400);
  };

  const handleAdd = (idea: WheelIdea) => {
    onAddIdeaToToday(idea);
    setAddedTitle(idea.title);
  };

  const wheelSize = 320;
  const center = wheelSize / 2;
  const radius = 148;
  const sliceAngle = ideas.length > 0 ? 360 / ideas.length : 60;

  return (
    <div className="space-y-6 animate-soft-in max-w-5xl">
      <section className="overflow-hidden rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-7 p-6 flex flex-col justify-center space-y-2">
          <p className="text-xs font-medium text-[#6B6056]">Против скука</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#26201B]">
            Колело с идеи
          </h1>
          <p className="text-sm text-[#6B6056] max-w-lg">
            Избери колко време имаш и къде си. AI ще ти подбере 6 свежи идеи, а ти само завърти.
          </p>
        </div>
        <div className="hidden md:block md:col-span-5 relative min-h-[160px] bg-[#F2ECE2]">
          <img
            src={IDEAS_IMAGE}
            alt="Студентска почивка до прозорец със слушалки и кафе"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Filters */}
        <section className="lg:col-span-5 rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] p-5 sm:p-6 space-y-5">
          {[
            { label: 'Време', options: DURATIONS, value: duration, set: setDuration },
            { label: 'Място', options: LOCATIONS, value: location, set: setLocation },
            { label: 'Бюджет', options: BUDGETS, value: budget, set: setBudget },
            { label: 'С кого', options: COMPANIES, value: company, set: setCompany },
          ].map((group) => (
            <div key={group.label} className="space-y-2">
              <p className="text-xs font-semibold text-[#26201B]">{group.label}</p>
              <div className="flex flex-wrap gap-1 rounded-lg bg-[#F2ECE2] p-1">
                {group.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => group.set(opt)}
                    className={`flex-1 min-w-[78px] min-h-[38px] sm:min-h-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      group.value === opt
                        ? 'bg-[#FFFDF9] text-[#26201B] shadow-sm'
                        : 'text-[#6B6056] hover:text-[#26201B]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {error && <p className="text-xs text-[#9E4B4B]">{error}</p>}

          <button
            type="button"
            onClick={generateIdeas}
            disabled={loading}
            className="w-full min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 rounded-lg bg-[#3A5A40] px-4 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            {loading ? 'Подбирам идеи...' : ideas.length > 0 ? 'Обнови 6-те идеи' : 'Зареди 6 идеи'}
          </button>
        </section>

        {/* Wheel */}
        <section className="lg:col-span-7 rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] p-6 flex flex-col items-center gap-5">
          {ideas.length === 0 ? (
            <div className="py-16 text-center space-y-3 max-w-sm">
              <p className="font-display text-lg font-semibold text-[#26201B]">
                Колелото чака идеи
              </p>
              <p className="text-sm text-[#6B6056]">
                Избери филтрите вляво и натисни „Зареди 6 идеи“, за да го завъртиш.
              </p>
            </div>
          ) : (
            <>
              <div className="relative flex items-center justify-center">
                {/* Pointer at top */}
                <div
                  className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-[#26201B]"
                  aria-hidden="true"
                />

                <div
                  className="rounded-full border border-[#D5C9B8] bg-[#FFFDF9] p-1"
                  style={{
                    transform: `rotate(${rotation}deg)`,
                    transition: spinning
                      ? 'transform 3.3s cubic-bezier(0.16, 0.85, 0.2, 1)'
                      : 'none',
                  }}
                >
                  <svg viewBox={`0 0 ${wheelSize} ${wheelSize}`} className="w-[268px] h-[268px] sm:w-[320px] sm:h-[320px]">
                    {ideas.map((idea, idx) => {
                      const start = idx * sliceAngle;
                      const end = start + sliceAngle;
                      const mid = start + sliceAngle / 2;
                      const labelPos = polarToCartesian(center, center, radius * 0.62, mid);
                      const short = idea.shortLabel.length > 16
                        ? idea.shortLabel.slice(0, 15) + '…'
                        : idea.shortLabel;

                      return (
                        <g key={idx}>
                          <path
                            d={describeSlice(center, center, radius, start, end)}
                            fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                            stroke="#FFFDF9"
                            strokeWidth="2.5"
                          />
                          <text
                            x={labelPos.x}
                            y={labelPos.y}
                            fill="#26201B"
                            fontSize="12"
                            fontWeight="600"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${mid - 90}, ${labelPos.x}, ${labelPos.y})`}
                          >
                            {short}
                          </text>
                        </g>
                      );
                    })}
                    <circle cx={center} cy={center} r="36" fill="#FFFDF9" stroke="#D5C9B8" strokeWidth="1.5" />
                  </svg>
                </div>

                <button
                  type="button"
                  onClick={handleSpin}
                  disabled={spinning}
                  className="absolute inset-0 m-auto h-[68px] w-[68px] rounded-full bg-[#26201B] text-xs font-semibold text-[#FFFDF9] hover:bg-[#3A5A40] transition-colors disabled:opacity-80"
                >
                  {spinning ? '...' : 'Завърти'}
                </button>
              </div>

              {selectedIdea && (
                <div className="w-full rounded-lg border border-[#3A5A40]/25 bg-[#E8EFE8]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-soft-in">
                  <div className="space-y-1">
                    <p className="text-xs font-mono-tabular text-[#3A5A40] font-medium">
                      Избрано · {selectedIdea.durationMinutes} мин
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[#26201B]">
                      {selectedIdea.title}
                    </h3>
                    <p className="text-sm text-[#6B6056]">{selectedIdea.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAdd(selectedIdea)}
                    disabled={addedTitle === selectedIdea.title}
                    className="w-full sm:w-auto min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3A5A40] px-4 py-2 text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {addedTitle === selectedIdea.title ? 'Добавено' : 'Добави в Днес'}
                  </button>
                </div>
              )}

              <div className="w-full border-t border-[#E6DDD0] pt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 text-xs">
                {ideas.map((idea, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedIdea(idea)}
                    className="text-left py-1.5 text-[#6B6056] hover:text-[#26201B] transition-colors truncate"
                  >
                    <span className="font-mono-tabular mr-2 text-[#C2883A]">0{i + 1}.</span>
                    <span className="font-medium text-[#26201B]">{idea.title}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
