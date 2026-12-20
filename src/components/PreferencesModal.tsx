import React, { useEffect, useState } from 'react';
import { X, Check } from 'lucide-react';
import { NotebookTheme } from '../types';
import { NOTEBOOK_THEMES } from '../lib/storage';

interface PreferencesModalProps {
  open: boolean;
  userName: string;
  notebookTheme: NotebookTheme;
  onClose: () => void;
  onSaveUserName: (name: string) => void;
  onChangeTheme: (theme: NotebookTheme) => void;
}

export const PreferencesModal: React.FC<PreferencesModalProps> = ({
  open,
  userName,
  notebookTheme,
  onClose,
  onSaveUserName,
  onChangeTheme,
}) => {
  const [nameDraft, setNameDraft] = useState(userName);

  useEffect(() => {
    if (open) {
      setNameDraft(userName);
    }
  }, [open, userName]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveUserName(nameDraft.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#26201B]/40 p-0 sm:p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-2xl sm:rounded-xl border border-[#E6DDD0] bg-[#FFFDF9] px-5 pt-3 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-5 animate-sheet-up sm:animate-soft-in"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-[#D5C9B8] sm:hidden" aria-hidden="true" />

        <div className="flex items-start justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-[#6B6056]">Лична настройка</p>
            <h3 className="font-display italic text-2xl font-semibold text-[#26201B]">
              Твоята тетрадка
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Затвори"
            className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#6B6056] hover:bg-[#F2ECE2] hover:text-[#26201B]"
          >
            <X className="h-5 w-5 sm:h-4 sm:w-4" />
          </button>
        </div>

        {/* Name */}
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#26201B]">Как да ти казвам?</span>
          <input
            type="text"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="Малкото ти име (по желание)"
            maxLength={32}
            className="w-full rounded-lg border border-[#D5C9B8] bg-[#FAF7F2] px-3.5 py-2.5 text-base sm:text-sm text-[#26201B] placeholder:text-[#6B6056]/70 focus:border-[#3A5A40] focus:outline-none"
          />
          <p className="text-[11px] text-[#6B6056]">
            Ще го ползвам за поздрава сутрин, в чата и в късметчетата ти.
          </p>
        </label>

        {/* Notebook Paper Color */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#26201B]">Цвят на тетрадката</p>
          <div className="grid grid-cols-3 gap-2.5">
            {NOTEBOOK_THEMES.map((theme) => {
              const active = notebookTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onChangeTheme(theme.id)}
                  className={`relative rounded-xl border p-2.5 text-left transition-all space-y-2 ${
                    active
                      ? 'border-[#3A5A40] ring-1 ring-[#3A5A40]/25 bg-[#FAF7F2]'
                      : 'border-[#E6DDD0] bg-[#FFFDF9] hover:border-[#CBBCA6]'
                  }`}
                >
                  {/* Mini lined sheet swatch */}
                  <div
                    className="relative h-12 w-full overflow-hidden rounded-md border border-[#26201B]/10"
                    style={{ backgroundColor: theme.sheetColor }}
                  >
                    <span
                      className="absolute inset-y-0 left-3 w-px opacity-55"
                      style={{ backgroundColor: theme.lineColor }}
                      aria-hidden="true"
                    />
                    <div className="absolute inset-x-0 top-3 h-px bg-[#26201B]/10" />
                    <div className="absolute inset-x-0 top-6 h-px bg-[#26201B]/10" />
                    <div className="absolute inset-x-0 top-9 h-px bg-[#26201B]/10" />
                    {active && (
                      <span className="absolute right-1.5 top-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#3A5A40] text-[#FFFDF9]">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#26201B] leading-tight">
                      {theme.label}
                    </p>
                    <p className="text-[10px] text-[#6B6056] leading-tight mt-0.5">
                      {theme.hint}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] sm:min-h-0 rounded-lg border border-[#D5C9B8] px-4 py-2 text-xs font-semibold text-[#26201B] hover:bg-[#F2ECE2] transition-colors"
          >
            Отказ
          </button>
          <button
            type="submit"
            className="min-h-[42px] sm:min-h-0 rounded-lg bg-[#3A5A40] px-5 py-2 text-xs font-semibold text-[#FFFDF9] hover:bg-[#2F4934] transition-colors"
          >
            Запази
          </button>
        </div>
      </form>
    </div>
  );
};
