import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = 'gemini-helium';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const RATE_LIMIT_COOLDOWN_MS = 30 * 60 * 1000;

const modelCooldownUntil = new Map<string, number>();
const dailySparkCache = new Map<string, unknown>();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const SYSTEM_PERSONA = `Ти си AI помощничката в студентския уеб сайт „Миг за теб“.
Потребителката е 20-годишна студентка по Комуникационен мениджмънт (PR, медии, кампании, презентации, текстове, екипни проекти).
Говориш на български език, на „ти“, като близка, спокойна и умна приятелка.
Стил:
- Естествен, топъл, прост и ясен, с лек хумор и човешко отношение.
- Винаги се обръщай към нея в ЖЕНСКИ РОД (напр. „уморена“, „готова“, „претрупана“, „успяла“, „спокойна“) и говори за себе си в женски род.
- БЕЗ кринж, БЕЗ пресилени мемета, БЕЗ корпоративни клишета и БЕЗ излишни чуждици.
- Практична и честна — цениш баланса между учене, креативни проекти, почивка и реален студентски живот.
- Не използвай прекомерно емоджита (най-много 0–1 на отговор, по-добре 0).`;

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    const text = String(err || '').toLowerCase();
    return text.includes('429') || text.includes('rate limit') || text.includes('resource_exhausted') || text.includes('too_many_requests');
  }
  const e = err as { status?: number; code?: string | number; message?: string };
  if (e.status === 429 || e.code === 429 || e.code === 'too_many_requests' || e.code === 'RESOURCE_EXHAUSTED') {
    return true;
  }
  const msg = String(e.message || err).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('rate limit') ||
    msg.includes('resource_exhausted') ||
    msg.includes('too_many_requests')
  );
}

async function callStructuredAI<T>(params: {
  prompt: string;
  schema: Record<string, unknown>;
  systemExtra?: string;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
}): Promise<T> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Липсва GEMINI_API_KEY на сървъра. Провери Settings > Secrets.');
  }

  const now = Date.now();
  const candidates = [PRIMARY_MODEL, FALLBACK_MODEL];
  const available = candidates.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
  const modelsToTry = available.length > 0 ? available : [FALLBACK_MODEL];

  let lastError: unknown;

  for (const model of modelsToTry) {
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const interaction = await ai.interactions.create({
          model,
          input: params.prompt,
          system_instruction: params.systemExtra
            ? `${SYSTEM_PERSONA}\n\n${params.systemExtra}`
            : SYSTEM_PERSONA,
          generation_config:
            model === PRIMARY_MODEL && params.thinkingLevel
              ? { thinking_level: params.thinkingLevel }
              : undefined,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: params.schema,
          },
          store: false,
        });

        const raw = interaction.output_text?.trim();
        if (!raw) {
          throw new Error('AI върна празен отговор.');
        }
        return JSON.parse(raw) as T;
      } catch (err) {
        lastError = err;
        if (isRateLimitError(err)) {
          // Record cooldown so subsequent requests immediately skip the rate-limited model
          modelCooldownUntil.set(model, Date.now() + RATE_LIMIT_COOLDOWN_MS);
          break;
        }
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 450 * attempt));
        }
      }
    }
  }

  throw lastError;
}

function handleAIError(res: Response, err: unknown) {
  console.error('AI route error:', err);
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('GEMINI_API_KEY')) {
    res.status(500).json({ error: 'Провери ключа GEMINI_API_KEY в Settings > Secrets.' });
    return;
  }
  if (isRateLimitError(err)) {
    res.status(429).json({
      error:
        'Дневният безплатен лимит за AI заявки е изчерпан. Опитай отново по-късно или избери платен ключ в Settings > Secrets.',
    });
    return;
  }
  res.status(500).json({ error: 'Нещо се обърка при връзката с AI. Опитай пак след секунда.' });
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// 1. Daily quote + fortune cookie
app.post('/api/ai/daily-spark', async (req: Request, res: Response) => {
  try {
    const { date, energyLevel, userName = '', force = false } = req.body ?? {};
    const safeDate = String(date || new Date().toISOString().slice(0, 10));
    const safeEnergy = String(energyLevel || 'ok');
    const safeName = String(userName || '').trim().slice(0, 32);
    const cacheKey = `${safeDate}|${safeEnergy}|${safeName}`;

    if (!force && dailySparkCache.has(cacheKey)) {
      res.json(dailySparkCache.get(cacheKey));
      return;
    }

    const data = await callStructuredAI({
      prompt: `Дата: ${safeDate}.
Енергия в момента: ${safeEnergy}.${safeName ? `\nИмето ѝ е: ${safeName}.` : ''}
Генерирай много кратък, личен сутрешен цитат, късметче за деня и дребна идея за 20-годишна студентка по Комуникационен мениджмънт.
Изисквания:
- quote: кратък, топъл и личен цитат/мисъл, все едно приятелка ѝ го е написала на листче (само 6–12 думи, 1 кратко изречение, без клишета и без дълги речи).
- quoteAuthor: съвсем кратка лична бележка (напр. ${safeName ? `„За ${safeName} днес“` : '„За теб днес“'}, „От тетрадката“ или реален автор само ако цитатът е точен и кратък).
- fortune: кратко, лично и нежно късметче за деня (до 10–12 думи, 1 кратко изречение), което наистина може да ѝ се случи днес.${safeName ? ` Ако стои естествено, може веднъж да споменеш името ѝ (${safeName}).` : ''}
- miniIdea: конкретна дребна идея за нея (до 7–8 думи, напр. „Вземи си любимо кафе преди лекции.“).`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          quote: { type: 'string' },
          quoteAuthor: { type: 'string' },
          fortune: { type: 'string' },
          miniIdea: { type: 'string' },
        },
        required: ['quote', 'quoteAuthor', 'fortune', 'miniIdea'],
      },
    });
    dailySparkCache.set(cacheKey, data);
    res.json(data);
  } catch (err) {
    handleAIError(res, err);
  }
});

// 2. Brain dump -> prioritized day plan with time blocks & Pomodoro
app.post('/api/ai/plan-day', async (req: Request, res: Response) => {
  try {
    const {
      brainDump,
      startHour = 9,
      availableHours = 6,
      energyLevel = 'ok',
      pomodoroMode = '25/5',
      calendarEvents = [],
    } = req.body ?? {};

    if (!brainDump || typeof brainDump !== 'string' || !brainDump.trim()) {
      res.status(400).json({ error: 'Напиши поне една задача или мисъл, за да направя план.' });
      return;
    }

    const busyText =
      Array.isArray(calendarEvents) && calendarEvents.length > 0
        ? calendarEvents
            .map((e: { title?: string; startHour?: number; durationMinutes?: number }) =>
              `- ${e.title || 'Събитие'} (${e.startHour}:00, ~${e.durationMinutes || 60} мин)`
            )
            .join('\n')
        : 'Няма отчетени събития в календара.';

    const data = await callStructuredAI({
      prompt: `Тя ти дава хаотичен списък за деня:
"""${brainDump.trim().slice(0, 2000)}"""

Параметри:
- Начален час за планиране: ${Number(startHour)}:00
- Разполагаеми часове: ${Number(availableHours)} ч.
- Текуща енергия: ${String(energyLevel)} (sleepy = много ниска, coffee = събуждам се, ok = стабилна, zone = силна)
- Предпочитан ритъм за фокус: ${String(pomodoroMode)}
- Заети слотове от Google Calendar:
${busyText}

Направи реалистичен, подреден план за деня с часове и кратки сесии за фокус.
Правила:
- Не припокривай заетите слотове от календара.
- Ако има учене или изпит, разбий го на смислени блокове с ясна посока (напр. „Медиен анализ — преговор гл. 1–2“).
- Включи поне 1 кратка почивка, ако общото време е над 2 часа.
- Задачите трябва да са между 3 и 8 броя.
- priority е само: "top", "important" или "optional".
- category е само: "study", "personal", "project" или "break".
- startHour е цяло число между 6 и 23. startMinute е 0 или 30.
- durationMinutes е между 15 и 180.
- pomodoroCount е цяло число (0 за почивки, 1–4 за учене/работа).
- recommendedPomodoro е само: "15/3", "25/5" или "50/10".
- comment е 1–2 кратки, топли и естествени изречения като от приятелка, на „ти“ в женски род.`,
      thinkingLevel: 'medium',
      schema: {
        type: 'object',
        properties: {
          comment: { type: 'string' },
          recommendedPomodoro: { type: 'string', enum: ['15/3', '25/5', '50/10'] },
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                category: { type: 'string', enum: ['study', 'personal', 'project', 'break'] },
                priority: { type: 'string', enum: ['top', 'important', 'optional'] },
                durationMinutes: { type: 'integer' },
                pomodoroCount: { type: 'integer' },
                startHour: { type: 'integer' },
                startMinute: { type: 'integer' },
                note: { type: 'string' },
              },
              required: [
                'title',
                'category',
                'priority',
                'durationMinutes',
                'pomodoroCount',
                'startHour',
                'startMinute',
                'note',
              ],
            },
          },
        },
        required: ['comment', 'recommendedPomodoro', 'tasks'],
      },
    });
    res.json(data);
  } catch (err) {
    handleAIError(res, err);
  }
});

// 3. Breakdown a task into 3-5 subtasks
app.post('/api/ai/breakdown-task', async (req: Request, res: Response) => {
  try {
    const { title, category, durationMinutes } = req.body ?? {};
    if (!title || typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Липсва заглавие на задачата.' });
      return;
    }

    const data = await callStructuredAI({
      prompt: `Разбий тази задача на 3 до 5 малки, конкретни и лесни за започване стъпки:
Задача: "${title.trim().slice(0, 200)}"
Категория: ${String(category || 'study')}
Време: около ${Number(durationMinutes) || 45} мин.
Върни кратки формулировки (до 8 думи на стъпка) и 1 кратък, приятелски съвет как да започне без отлагане.`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          tip: { type: 'string' },
          subtasks: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['tip', 'subtasks'],
      },
    });
    res.json(data);
  } catch (err) {
    handleAIError(res, err);
  }
});

// 4. Boredom ideas for the spinning wheel (6 fresh options)
app.post('/api/ai/boredom-ideas', async (req: Request, res: Response) => {
  try {
    const { duration = '30 мин', location = 'вкъщи', budget = 'без пари', company = 'сама' } = req.body ?? {};

    const data = await callStructuredAI({
      prompt: `Дай точно 6 свежи, конкретни и НЕбанални идеи какво да прави 20-годишна студентка, когато ѝ е скучно.
Филтри:
- Свободно време: ${String(duration)}
- Място: ${String(location)}
- Бюджет: ${String(budget)}
- Компания: ${String(company)}

Избягвай клишета като „почисти си стаята“, „прочети книга“, „гледай Netflix“ или „медитирай“.
Всяка идея да има:
- shortLabel: 2–3 думи за сектора на колелото (много кратко!).
- title: ясно заглавие (до 7 думи).
- description: 1 кратко закачливо изречение как точно да го направи.
- durationMinutes: цяло число (15, 30, 45, 60 или 90).`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          ideas: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                shortLabel: { type: 'string' },
                title: { type: 'string' },
                description: { type: 'string' },
                durationMinutes: { type: 'integer' },
              },
              required: ['shortLabel', 'title', 'description', 'durationMinutes'],
            },
          },
        },
        required: ['ideas'],
      },
    });
    res.json(data);
  } catch (err) {
    handleAIError(res, err);
  }
});

// 5. Short Focus pep talk / break tip
app.post('/api/ai/focus-pep-talk', async (req: Request, res: Response) => {
  try {
    const { phase = 'start', taskTitle = 'учене', energyLevel = 'ok' } = req.body ?? {};
    const prompt =
      phase === 'break'
        ? `Току-що завърши сесия за фокус по "${String(taskTitle)}". Дай 1 кратко, топло изречение като от приятелка с конкретна идея за почивка без телефон.`
        : `Току-що пуска таймера за "${String(taskTitle)}". Енергия: ${String(energyLevel)}. Дай 1 кратко, спокойно и топло изречение за старт, в женски род, без надъхани речи.`;

    const data = await callStructuredAI({
      prompt,
      thinkingLevel: 'minimal',
      schema: {
        type: 'object',
        properties: {
          message: { type: 'string' },
        },
        required: ['message'],
      },
    });
    res.json(data);
  } catch (err) {
    handleAIError(res, err);
  }
});

// 6. Interactive Chat Buddy with clickable UI action suggestions
app.post('/api/ai/chat-buddy', async (req: Request, res: Response) => {
  try {
    const { messages = [], tasks = [], energyLevel = 'ok', todayFocusMinutes = 0, userName = '' } = req.body ?? {};
    const safeName = String(userName || '').trim().slice(0, 32);
    const recent = Array.isArray(messages)
      ? messages
          .slice(-8)
          .map((m: { role?: string; text?: string }) => `${m.role === 'user' ? safeName || 'Тя' : 'Миг за теб'}: ${String(m.text || '').slice(0, 500)}`)
          .join('\n')
      : '';

    const taskList = Array.isArray(tasks)
      ? tasks
          .slice(0, 10)
          .map((t: { title?: string; priority?: string; done?: boolean }) =>
            `- [${t.done ? 'x' : ' '}] ${t.title} (${t.priority})`
          )
          .join('\n')
      : 'Няма задачи.';

    const data = await callStructuredAI({
      prompt: `Контекст за деня:${safeName ? `\n- Име: ${safeName}` : ''}
- Енергия: ${String(energyLevel)}
- Фокус минути днес: ${Number(todayFocusMinutes) || 0}
- Текущи задачи:
${taskList || 'Няма задачи.'}

Разговор:
${recent}

Отговори кратко (2–4 изречения), топло, естествено, на „ти“ в женски род.${safeName ? ` Можеш естествено да се обръщаш към нея по име (${safeName}), когато подхожда.` : ''}
По желание добави до 2 интерактивни бутона за действие в actions:
- type може да е: "start_focus" (пусни фокус сесия), "add_break" (добави 10-мин почивка), "add_task" (добави нова задача), "open_ideas" (отвори колелото с идеи).
- label: много кратък текст за бутона (до 4 думи).
- payloadTitle: заглавие на задача/почивка (по желание).
- durationMinutes: цяло число (по желание, напр. 15, 25 или 10).`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          actions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', enum: ['start_focus', 'add_break', 'add_task', 'open_ideas'] },
                label: { type: 'string' },
                payloadTitle: { type: 'string' },
                durationMinutes: { type: 'integer' },
              },
              required: ['type', 'label'],
            },
          },
        },
        required: ['reply', 'actions'],
      },
    });
    res.json(data);
  } catch (err) {
    handleAIError(res, err);
  }
});

// 7. Evening wrap-up commentary
app.post('/api/ai/evening-wrap', async (req: Request, res: Response) => {
  try {
    const { completedCount = 0, totalCount = 0, focusMinutes = 0, goodMoment = '', userName = '' } = req.body ?? {};
    const safeName = String(userName || '').trim().slice(0, 32);

    const data = await callStructuredAI({
      prompt: `Обобщи деня на ${safeName ? `${safeName} (20-годишна студентка)` : '20-годишна студентка'} в 2 кратки, честни и топли изречения като от приятелка, на „ти“ в женски род (без изкуствен позитивизъм и без вина, ако не е свършила всичко).
Данни:
- Завършени задачи: ${Number(completedCount)} от ${Number(totalCount)}
- Минути във фокус: ${Number(focusMinutes)}
- Добър момент днес: "${String(goodMoment || '').slice(0, 300)}"`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          comment: { type: 'string' },
        },
        required: ['comment'],
      },
    });
    res.json(data);
  } catch (err) {
    handleAIError(res, err);
  }
});

// 8. Break down a deadline sticky note into day-by-day preparation steps
app.post('/api/ai/breakdown-deadline', async (req: Request, res: Response) => {
  try {
    const { title, dueDate, daysLeft = 3, note = '' } = req.body ?? {};
    if (!title || typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Липсва заглавие на срока.' });
      return;
    }

    const safeDaysLeft = Math.max(0, Math.min(30, Number(daysLeft) || 0));
    const desiredSteps = safeDaysLeft === 0 ? 2 : Math.min(6, Math.max(2, safeDaysLeft + 1));

    const data = await callStructuredAI({
      prompt: `Студентката има срок/изпит/презентация:
Заглавие: "${title.trim().slice(0, 180)}"
Крайна дата: ${String(dueDate || '')} (остават ${safeDaysLeft} дни)
Бележка: "${String(note || '').slice(0, 300)}"

Разбий подготовката на ${desiredSteps} конкретни, спокойни стъпки по дни (от днес до деня на срока).
Правила:
- dayOffset е цяло число между 0 (днес) и ${safeDaysLeft} (денят на срока). Подреди ги хронологично.
- Всяко заглавие е кратко и ясно (до 8 думи), съобразено със студентка по Комуникационен мениджмънт.
- durationMinutes е между 25 и 90.
- priority е само "top", "important" или "optional".
- category е само "study" или "project".
- tip е 1 кратко, спокойно изречение как да започне без паника.`,
      thinkingLevel: 'low',
      schema: {
        type: 'object',
        properties: {
          tip: { type: 'string' },
          steps: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                dayOffset: { type: 'integer' },
                title: { type: 'string' },
                durationMinutes: { type: 'integer' },
                priority: { type: 'string', enum: ['top', 'important', 'optional'] },
                category: { type: 'string', enum: ['study', 'project'] },
              },
              required: ['dayOffset', 'title', 'durationMinutes', 'priority', 'category'],
            },
          },
        },
        required: ['tip', 'steps'],
      },
    });
    res.json(data);
  } catch (err) {
    handleAIError(res, err);
  }
});

// 9. Monthly Achievements AI Analysis
app.post('/api/ai/monthly-achievements', async (req: Request, res: Response) => {
  try {
    const {
      monthLabel = '',
      completedTasks = [],
      unfinishedCount = 0,
      totalMinutes = 0,
      categoryCounts = {},
      streak = 0,
      userName = '',
    } = req.body ?? {};
    const safeName = String(userName || '').trim().slice(0, 32);

    if (!Array.isArray(completedTasks) || completedTasks.length === 0) {
      res.status(400).json({ error: 'Няма завършени задачи за този месец, които да анализирам.' });
      return;
    }

    const taskLines = completedTasks
      .slice(0, 60)
      .map((t: { title?: string; date?: string; category?: string; durationMinutes?: number }) =>
        `- ${t.date || ''} | ${t.title || ''} (${t.category || 'study'}, ${Number(t.durationMinutes) || 0} мин)`
      )
      .join('\n');

    const catSummary = Object.entries(categoryCounts as Record<string, number>)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');

    const data = await callStructuredAI({
      prompt: `Анализирай всички постигнати задачи за месец ${String(monthLabel)} на ${safeName ? `${safeName}, ` : ''}20-годишна студентка по Комуникационен мениджмънт.

Данни за месеца:
- Завършени задачи: ${completedTasks.length}
- Незавършени задачи: ${Number(unfinishedCount) || 0}
- Общо отделено време: ${Number(totalMinutes) || 0} мин
- По категории: ${catSummary || 'няма данни'}
- Поредни дни: ${Number(streak) || 0} дни

Завършени задачи:
${taskLines}

Направи искрен, топъл и проницателен месечен обзор на български език, на „ти“ (без клишета и без кринж).
Полета:
- headline: кратко, силно заглавие за месеца (до 9 думи).
- summary: 2–3 естествени изречения, които показват реално какво е постигнала.
- highlights: 3 до 5 конкретни победи от реалния ѝ списък (кратки изречения).
- strengths: 2 до 3 силни страни/навици, които личат от задачите ѝ.
- categoryInsight: 1–2 изречения къде е отишла основната ѝ енергия през месеца.
- gentleAdvice: 1 спокоен, практичен съвет за следващия месец.`,
      thinkingLevel: 'medium',
      schema: {
        type: 'object',
        properties: {
          headline: { type: 'string' },
          summary: { type: 'string' },
          highlights: {
            type: 'array',
            items: { type: 'string' },
          },
          strengths: {
            type: 'array',
            items: { type: 'string' },
          },
          categoryInsight: { type: 'string' },
          gentleAdvice: { type: 'string' },
        },
        required: [
          'headline',
          'summary',
          'highlights',
          'strengths',
          'categoryInsight',
          'gentleAdvice',
        ],
      },
    });

    res.json(data);
  } catch (err) {
    handleAIError(res, err);
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Миг за теб server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
