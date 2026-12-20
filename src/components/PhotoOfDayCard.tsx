import React, { useEffect, useRef, useState } from 'react';
import { Camera, Trash2, Upload } from 'lucide-react';
import { DayPhoto } from '../types';
import { compressImageToDataUrl } from '../lib/imageUtils';
import { formatShortDate } from '../lib/storage';

interface PhotoOfDayCardProps {
  dateKey: string;
  photo: DayPhoto | null;
  onSavePhoto: (photo: DayPhoto) => void;
  onDeletePhoto: () => void;
}

export const PhotoOfDayCard: React.FC<PhotoOfDayCardProps> = ({
  dateKey,
  photo,
  onSavePhoto,
  onDeletePhoto,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [captionDraft, setCaptionDraft] = useState(photo?.caption || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCaptionDraft(photo?.caption || '');
  }, [photo?.date, photo?.caption]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Избери файл със снимка (JPG, PNG или WebP).');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file, 880, 0.72);
      onSavePhoto({
        date: dateKey,
        dataUrl,
        caption: captionDraft.trim(),
        createdAt: Date.now(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не успяхме да запазим снимката.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleCaptionBlur = () => {
    if (!photo) return;
    if (captionDraft.trim() !== photo.caption) {
      onSavePhoto({ ...photo, caption: captionDraft.trim() });
    }
  };

  return (
    <section className="rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-[#26201B]">
            Снимка от деня
          </h3>
          <p className="text-xs text-[#6B6056]">По желание · пази се само при теб</p>
        </div>
        {photo && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              title="Смени снимката"
              aria-label="Смени снимката"
              className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#6B6056] hover:bg-[#F2ECE2] hover:text-[#26201B] transition-colors"
            >
              <Upload className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onDeletePhoto}
              title="Премахни снимката"
              aria-label="Премахни снимката"
              className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#6B6056] hover:bg-[#F6E7E7] hover:text-[#9E4B4B] transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />

      {photo ? (
        <div className="rounded-lg bg-[#FAF7F2] p-2.5 pb-3 border border-[#E6DDD0] space-y-2.5 animate-soft-in">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-md bg-[#F2ECE2]">
            <img
              src={photo.dataUrl}
              alt={photo.caption || 'Снимка от деня'}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex items-center gap-2 px-0.5">
            <input
              type="text"
              value={captionDraft}
              onChange={(e) => setCaptionDraft(e.target.value)}
              onBlur={handleCaptionBlur}
              placeholder="Добави кратка бележка..."
              maxLength={80}
              className="flex-1 min-w-0 bg-transparent py-1 text-base sm:text-xs text-[#26201B] placeholder:text-[#6B6056]/70 focus:outline-none"
            />
            <span className="text-[11px] font-mono-tabular text-[#6B6056] whitespace-nowrap shrink-0">
              {formatShortDate(photo.date)}
            </span>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="w-full rounded-lg border border-dashed border-[#D5C9B8] bg-[#FAF7F2] py-5 px-4 flex flex-col items-center justify-center gap-1.5 text-center hover:border-[#3A5A40]/60 hover:bg-[#F2ECE2]/60 transition-colors disabled:opacity-60"
        >
          <Camera className="h-5 w-5 text-[#6B6056]" />
          <span className="text-xs font-semibold text-[#26201B]">
            {busy ? 'Качвам...' : 'Добави кадър от днес'}
          </span>
          <span className="text-[11px] text-[#6B6056]">
            Кафе, бележки или просто хубав момент
          </span>
        </button>
      )}

      {error && <p className="text-xs text-[#9E4B4B]">{error}</p>}
    </section>
  );
};
