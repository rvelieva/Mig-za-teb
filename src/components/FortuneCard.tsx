import React, { useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, Eye } from 'lucide-react';
import { DailySpark } from '../types';
import { formatBulgarianDate } from '../lib/storage';
import { downloadFortuneStoryPng } from '../lib/imageUtils';

interface FortuneCardProps {
  spark: DailySpark | null;
  loading: boolean;
  error: string | null;
  onReveal: () => void;
  onRefresh: () => void;
}

const FORTUNE_IMAGE = '/src/assets/images/fortune_card_art_1797696243403.jpg';

export const FortuneCard: React.FC<FortuneCardProps> = ({
  spark,
  loading,
  error,
  onReveal,
  onRefresh,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isScratching, setIsScratching] = useState(false);
  const [scratchPct, setScratchPct] = useState(0);

  // Draw the tactile warm cream-gold scratch foil when spark is not yet revealed.
  useEffect(() => {
    if (!spark || spark.revealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(260, Math.round(rect.width || 340));
    const height = 148;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#E8DCC8');
    grad.addColorStop(0.5, '#D8C5A6');
    grad.addColorStop(1, '#E5D5BA');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle paper grain dots
    ctx.fillStyle = 'rgba(255, 253, 249, 0.35)';
    for (let i = 0; i < 160; i++) {
      ctx.fillRect(Math.random() * width, Math.random() * height, 2, 2);
    }

    ctx.fillStyle = '#574B3E';
    ctx.font = '600 13px "Manrope", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Плъзни тук, за да отвориш късметчето', width / 2, height / 2 - 4);
    ctx.fillStyle = '#756656';
    ctx.font = '400 12px "Manrope", system-ui, sans-serif';
    ctx.fillText('или натисни бутона отдолу', width / 2, height / 2 + 18);
    setScratchPct(0);
  }, [spark?.date, spark?.revealed]);

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !spark || spark.revealed) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();

    // Estimate cleared percentage
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const total = pixels.length / 4;
    for (let i = 3; i < pixels.length; i += 16) {
      if (pixels[i] < 128) cleared++;
    }
    const pct = Math.min(100, Math.round((cleared / (total / 4)) * 100));
    setScratchPct(pct);
    if (pct >= 42) {
      onReveal();
    }
  };

  const handleDownload = () => {
    if (!spark) return;
    downloadFortuneStoryPng({
      dateLabel: formatBulgarianDate(spark.date),
      quote: spark.quote,
      quoteAuthor: spark.quoteAuthor,
      fortune: spark.fortune,
    });
  };

  return (
    <section className="rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] overflow-hidden">
      <div className="relative h-28 w-full bg-[#F2ECE2] overflow-hidden">
        <img
          src={FORTUNE_IMAGE}
          alt="Ръчно изработена кремава карта и еспресо"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#26201B]/65 via-[#26201B]/20 to-transparent" />
        <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between">
          <div>
            <p className="text-xs font-medium text-[#FAF7F2]/90">Само за теб</p>
            <h2 className="font-display text-lg font-semibold text-[#FFFDF9] leading-tight">
              Цитат и късметче
            </h2>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Ново късметче"
            className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-[#FFFDF9]/90 text-[#26201B] hover:bg-[#FFFDF9] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="p-5 space-y-4">
        {loading && !spark && (
          <div className="space-y-3 animate-pulse">
            <div className="h-4 w-5/6 rounded bg-[#F2ECE2]" />
            <div className="h-4 w-2/3 rounded bg-[#F2ECE2]" />
            <div className="h-24 w-full rounded-lg bg-[#F2ECE2]" />
          </div>
        )}

        {error && !loading && (
          <div className="rounded-lg border border-[#9E4B4B]/25 bg-[#F6E7E7] p-3.5 text-sm text-[#7A3535]">
            <p>{error}</p>
            <button
              type="button"
              onClick={onRefresh}
              className="mt-2 text-xs font-semibold underline underline-offset-2"
            >
              Опитай пак
            </button>
          </div>
        )}

        {spark && (
          <>
            <div className="space-y-1.5">
              <p className="font-display text-[17px] leading-snug text-[#26201B] italic">
                „{spark.quote}“
              </p>
              <p className="text-xs text-[#6B6056]">— {spark.quoteAuthor}</p>
            </div>

            <div className="relative rounded-lg border border-[#E6DDD0] bg-[#F6ECDB]/75 p-4 min-h-[148px] flex flex-col justify-center overflow-hidden">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#8F6023]">Късметче за деня</p>
                <p className="text-sm font-medium leading-relaxed text-[#26201B]">
                  {spark.fortune}
                </p>
                <p className="text-xs text-[#6B6056] pt-1">
                  Малка идея · {spark.miniIdea}
                </p>
              </div>

              {!spark.revealed && (
                <canvas
                  ref={canvasRef}
                  onPointerDown={(e) => {
                    setIsScratching(true);
                    scratchAt(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (isScratching) scratchAt(e.clientX, e.clientY);
                  }}
                  onPointerUp={() => setIsScratching(false)}
                  onPointerLeave={() => setIsScratching(false)}
                  className="absolute inset-0 h-full w-full cursor-crosshair touch-none rounded-lg"
                />
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              {!spark.revealed ? (
                <button
                  type="button"
                  onClick={onReveal}
                  className="min-h-[42px] sm:min-h-0 inline-flex items-center gap-2 rounded-lg bg-[#3A5A40] px-4 py-2 text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors whitespace-nowrap shrink-0"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Отвори {scratchPct > 0 ? `(${scratchPct}%)` : ''}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="min-h-[42px] sm:min-h-0 inline-flex items-center gap-2 rounded-lg border border-[#D5C9B8] bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  Свали за стори
                </button>
              )}

              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="min-h-[40px] sm:min-h-0 px-2 text-xs font-medium text-[#6B6056] hover:text-[#26201B] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {loading ? 'Подбирам...' : 'Ново за днес'}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
};
