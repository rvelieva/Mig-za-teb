import React, { useEffect, useRef, useState } from 'react';
import { X, Send, Loader2 } from 'lucide-react';
import { ChatAction, ChatMessage, EnergyLevel, Task } from '../types';

interface ChatDrawerProps {
  open: boolean;
  onClose: () => void;
  tasks: Task[];
  energyLevel: EnergyLevel;
  todayFocusMinutes: number;
  userName: string;
  onExecuteAction: (action: ChatAction) => void;
}

const STARTERS = [
  'Не мога да започна да уча, дай ми старт',
  'Претрупана съм, кое да хвана първо?',
  'Имам 20 мин пауза, какво да направя?',
];

export const ChatDrawer: React.FC<ChatDrawerProps> = ({
  open,
  onClose,
  tasks,
  energyLevel,
  todayFocusMinutes,
  userName,
  onExecuteAction,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: userName
        ? `Тук съм, ${userName}, ако закъсаш или искаш съвет как да подредиш деня си. Кажи какво ти тежи.`
        : 'Тук съм, ако закъсаш или искаш съвет как да подредиш деня си. Кажи какво ти тежи.',
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length !== 1 || prev[0].id !== 'welcome') return prev;
      const nextText = userName
        ? `Тук съм, ${userName}, ако закъсаш или искаш съвет как да подредиш деня си. Кажи какво ти тежи.`
        : 'Тук съм, ако закъсаш или искаш съвет как да подредиш деня си. Кажи какво ти тежи.';
      if (prev[0].text === nextText) return prev;
      return [{ ...prev[0], text: nextText }];
    });
  }, [userName]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  if (!open) return null;

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: Date.now(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/chat-buddy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          tasks: tasks.map((t) => ({ title: t.title, priority: t.priority, done: t.done })),
          energyLevel,
          todayFocusMinutes,
          userName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Грешка в чата.');
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'Разкажи ми малко повече, за да ти помогна по-добре.',
          actions: Array.isArray(data.actions) ? data.actions : [],
          timestamp: Date.now(),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Няма връзка в момента.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch justify-center sm:justify-end bg-[#26201B]/35 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        className="flex h-[90dvh] sm:h-full w-full sm:max-w-md flex-col rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-[#E6DDD0] bg-[#FAF7F2] shadow-xl animate-sheet-up sm:animate-soft-in overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-[#D5C9B8] sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between border-b border-[#E6DDD0] bg-[#FFFDF9] px-4 sm:px-5 py-3 sm:py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#26201B]">Чат</h2>
            <p className="text-xs text-[#6B6056]">Кратък съвет и бързи действия</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Затвори чата"
            className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-[#6B6056] hover:bg-[#F2ECE2] hover:text-[#26201B]"
          >
            <X className="h-5 w-5 sm:h-4 sm:w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#3A5A40] text-[#FFFDF9]'
                    : 'border border-[#E6DDD0] bg-[#FFFDF9] text-[#26201B]'
                }`}
              >
                {m.text}
              </div>
              {m.actions && m.actions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.actions.map((act, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onExecuteAction(act)}
                      className="rounded-lg border border-[#3A5A40]/30 bg-[#E8EFE8] px-3 py-1.5 text-xs font-semibold text-[#2F4934] hover:bg-[#3A5A40] hover:text-[#FFFDF9] transition-colors whitespace-nowrap"
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#6B6056]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Мисля...
            </div>
          )}

          {error && <p className="text-xs text-[#9E4B4B]">{error}</p>}
          <div ref={endRef} />
        </div>

        <div className="border-t border-[#E6DDD0] bg-[#FFFDF9] px-3.5 sm:px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] space-y-2.5">
          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendMessage(s)}
                  className="rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-2 sm:py-1.5 text-left text-[11px] font-medium text-[#6B6056] hover:border-[#3A5A40]/50 hover:text-[#26201B] transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Пиши тук..."
              className="flex-1 min-w-0 rounded-lg border border-[#D5C9B8] bg-[#FAF7F2] px-3.5 py-2.5 sm:py-2 text-base sm:text-sm text-[#26201B] placeholder:text-[#6B6056]/70 focus:border-[#3A5A40] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Изпрати съобщение"
              className="inline-flex h-11 w-11 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg bg-[#3A5A40] text-[#FFFDF9] hover:bg-[#2F4934] transition-colors disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
};
