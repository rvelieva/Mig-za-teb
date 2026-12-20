import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { CalendarEventItem, Task } from '../types';

export const CALENDAR_SCOPES = ['https://www.googleapis.com/auth/calendar.events'];

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
CALENDAR_SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
// Strictly in-memory token cache — never stored in localStorage or sessionStorage.
let cachedAccessToken: string | null = null;

export class CalendarAuthError extends Error {
  constructor(message = 'Сесията с Google Calendar изтече. Свържи се отново.') {
    super(message);
    this.name = 'CalendarAuthError';
  }
}

export function initCalendarAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthCleared?: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthCleared?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthCleared?.();
    }
  });
}

export async function connectGoogleCalendar(): Promise<{ user: User; accessToken: string }> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Не успяхме да вземем разрешение за Google Calendar.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function disconnectGoogleCalendar() {
  cachedAccessToken = null;
  await auth.signOut();
}

export function getCalendarAccessToken(): string | null {
  return cachedAccessToken;
}

export async function fetchTodayCalendarEvents(
  accessToken: string,
  dateKey: string
): Promise<CalendarEventItem[]> {
  const [y, m, d] = dateKey.split('-').map(Number);
  const start = new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
  const end = new Date(y, (m || 1) - 1, d || 1, 23, 59, 59, 999);

  const params = new URLSearchParams({
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '30',
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new CalendarAuthError();
  }
  if (!res.ok) {
    throw new Error('Не успяхме да заредим събитията от Google Calendar.');
  }

  const data = await res.json();
  const items = Array.isArray(data.items) ? data.items : [];

  return items
    .filter((item: any) => item.status !== 'cancelled')
    .map((item: any): CalendarEventItem => {
      const isAllDay = Boolean(item.start?.date && !item.start?.dateTime);
      const startIso = item.start?.dateTime || item.start?.date || start.toISOString();
      const endIso = item.end?.dateTime || item.end?.date || end.toISOString();
      const startDt = new Date(startIso);
      const endDt = new Date(endIso);
      const durationMinutes = isAllDay
        ? 60
        : Math.max(15, Math.round((endDt.getTime() - startDt.getTime()) / 60000));

      return {
        id: String(item.id),
        title: String(item.summary || 'Без заглавие'),
        startIso,
        endIso,
        startHour: isAllDay ? 8 : startDt.getHours(),
        startMinute: isAllDay ? 0 : startDt.getMinutes(),
        durationMinutes,
        htmlLink: item.htmlLink ? String(item.htmlLink) : undefined,
        isAllDay,
      };
    });
}

export async function createCalendarEvent(
  accessToken: string,
  task: Task,
  overrideStartHour?: number,
  overrideStartMinute?: number
): Promise<{ id: string; htmlLink?: string }> {
  const [y, m, d] = task.date.split('-').map(Number);
  const hour = overrideStartHour ?? task.startHour ?? 10;
  const minute = overrideStartMinute ?? task.startMinute ?? 0;

  const startDt = new Date(y, (m || 1) - 1, d || 1, hour, minute, 0, 0);
  const endDt = new Date(startDt.getTime() + Math.max(15, task.durationMinutes) * 60000);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Sofia';

  const body = {
    summary: task.title,
    description: [
      task.note || '',
      `Важност: ${task.priority === 'top' ? 'Приоритет' : task.priority === 'important' ? 'Важно' : 'Ако остане време'}`,
      task.pomodoroCount > 0 ? `Сесии за фокус: ${task.pomodoroCount}` : '',
      'Добавено от „Миг за теб“',
    ]
      .filter(Boolean)
      .join('\n'),
    start: { dateTime: startDt.toISOString(), timeZone },
    end: { dateTime: endDt.toISOString(), timeZone },
  };

  const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new CalendarAuthError();
  }
  if (!res.ok) {
    throw new Error('Не успяхме да добавим събитието в Google Calendar.');
  }

  const created = await res.json();
  return { id: String(created.id), htmlLink: created.htmlLink ? String(created.htmlLink) : undefined };
}
