import type {
  HabitItem,
  TodoItem,
  WidgetDataState,
  WidgetId,
  WidgetPlacement,
  WorkspaceMode,
} from '../types/dashboard';

export interface WidgetMeta {
  id: WidgetId;
  name: string;
  description: string;
  defaultWidth: number;
  defaultHeight: number;
  defaultX: number;
  defaultY: number;
}

export const WIDGET_CATALOG: readonly WidgetMeta[] = [
  {
    id: 'notepad',
    name: 'Notepad',
    description: 'Sticky frosted-glass notes you can place anywhere on screen',
    defaultWidth: 276,
    defaultHeight: 230,
    defaultX: 96,
    defaultY: 112,
  },
  {
    id: 'todo',
    name: 'To-Do List',
    description: 'Interactive task checklist with live progress counter',
    defaultWidth: 280,
    defaultHeight: 270,
    defaultX: 1090,
    defaultY: 112,
  },
  {
    id: 'pomodoro',
    name: 'Focus Timer',
    description: 'Pomodoro timer with 25m focus and 5m / 15m break sessions',
    defaultWidth: 248,
    defaultHeight: 224,
    defaultX: 1120,
    defaultY: 416,
  },
  {
    id: 'habits',
    name: 'Daily Habits',
    description: 'Track everyday routines like hydration, reading, and deep work',
    defaultWidth: 268,
    defaultHeight: 244,
    defaultX: 96,
    defaultY: 376,
  },
  {
    id: 'countdown',
    name: 'Event Countdown',
    description: 'Live countdown to your next exam, launch, or getaway',
    defaultWidth: 268,
    defaultHeight: 164,
    defaultX: 1096,
    defaultY: 668,
  },
  {
    id: 'quote',
    name: 'Daily Quote',
    description: 'Quiet inspiration or your personal mantra pinned on screen',
    defaultWidth: 292,
    defaultHeight: 152,
    defaultX: 96,
    defaultY: 654,
  },
];

export const WIDGET_IDS: readonly WidgetId[] = WIDGET_CATALOG.map((w) => w.id);

export const DEFAULT_WIDGET_PLACEMENTS: Record<WidgetId, WidgetPlacement> = {
  notepad: { enabled: false, x: 96, y: 112, minimized: false },
  todo: { enabled: false, x: 1090, y: 112, minimized: false },
  pomodoro: { enabled: false, x: 1120, y: 416, minimized: false },
  habits: { enabled: false, x: 96, y: 376, minimized: false },
  countdown: { enabled: false, x: 1096, y: 668, minimized: false },
  quote: { enabled: false, x: 96, y: 654, minimized: false },
};

export function createDefaultWidgetPlacements(): Record<WidgetId, WidgetPlacement> {
  return {
    notepad: { ...DEFAULT_WIDGET_PLACEMENTS.notepad },
    todo: { ...DEFAULT_WIDGET_PLACEMENTS.todo },
    pomodoro: { ...DEFAULT_WIDGET_PLACEMENTS.pomodoro },
    habits: { ...DEFAULT_WIDGET_PLACEMENTS.habits },
    countdown: { ...DEFAULT_WIDGET_PLACEMENTS.countdown },
    quote: { ...DEFAULT_WIDGET_PLACEMENTS.quote },
  };
}

export function createDefaultWidgetsByMode(): Record<
  WorkspaceMode,
  Record<WidgetId, WidgetPlacement>
> {
  return {
    working: createDefaultWidgetPlacements(),
    gaming: createDefaultWidgetPlacements(),
    chill: createDefaultWidgetPlacements(),
  };
}

export function syncWidgetsFromMode(
  widgetsByMode: Record<WorkspaceMode, Record<WidgetId, WidgetPlacement>>,
  sourceMode: WorkspaceMode,
): Record<WorkspaceMode, Record<WidgetId, WidgetPlacement>> {
  const cloneWidgets = (
    src: Record<WidgetId, WidgetPlacement>,
  ): Record<WidgetId, WidgetPlacement> =>
    WIDGET_IDS.reduce(
      (acc, id) => {
        acc[id] = { ...src[id] };
        return acc;
      },
      {} as Record<WidgetId, WidgetPlacement>,
    );

  const snapshot = widgetsByMode[sourceMode];
  return {
    working: cloneWidgets(snapshot),
    gaming: cloneWidgets(snapshot),
    chill: cloneWidgets(snapshot),
  };
}

export function updateModeWidgetPlacement(
  widgetsByMode: Record<WorkspaceMode, Record<WidgetId, WidgetPlacement>>,
  mode: WorkspaceMode,
  id: WidgetId,
  patch: Partial<WidgetPlacement>,
  syncAllModes = false,
): Record<WorkspaceMode, Record<WidgetId, WidgetPlacement>> {
  if (syncAllModes) {
    const merged: WidgetPlacement = {
      ...widgetsByMode[mode][id],
      ...patch,
    };
    return {
      working: { ...widgetsByMode.working, [id]: { ...merged } },
      gaming: { ...widgetsByMode.gaming, [id]: { ...merged } },
      chill: { ...widgetsByMode.chill, [id]: { ...merged } },
    };
  }
  return {
    ...widgetsByMode,
    [mode]: {
      ...widgetsByMode[mode],
      [id]: {
        ...widgetsByMode[mode][id],
        ...patch,
      },
    },
  };
}

export function resetModeWidgetPositions(
  widgetsByMode: Record<WorkspaceMode, Record<WidgetId, WidgetPlacement>>,
  mode: WorkspaceMode,
  syncAllModes = false,
): Record<WorkspaceMode, Record<WidgetId, WidgetPlacement>> {
  const resetSingle = (
    current: Record<WidgetId, WidgetPlacement>,
  ): Record<WidgetId, WidgetPlacement> => {
    const nextModeWidgets = { ...current };
    for (const item of WIDGET_CATALOG) {
      nextModeWidgets[item.id] = {
        ...current[item.id],
        x: DEFAULT_WIDGET_PLACEMENTS[item.id].x,
        y: DEFAULT_WIDGET_PLACEMENTS[item.id].y,
        width: undefined,
        minimized: false,
      };
    }
    return nextModeWidgets;
  };

  if (syncAllModes) {
    const syncedReset = resetSingle(widgetsByMode[mode]);
    return {
      working: { ...syncedReset },
      gaming: { ...syncedReset },
      chill: { ...syncedReset },
    };
  }
  return {
    ...widgetsByMode,
    [mode]: resetSingle(widgetsByMode[mode]),
  };
}

export const DEFAULT_WIDGET_DATA: WidgetDataState = {
  notepadText: '',
  notepadTint: 'glass',
  todos: [
    { id: 'todo-1', text: 'Review today’s top 3 priorities', done: false },
    { id: 'todo-2', text: 'Clear inbox & messages', done: false },
  ],
  habits: [
    { id: 'hab-1', label: 'Drink water', done: false },
    { id: 'hab-2', label: '45m deep focus', done: false },
    { id: 'hab-3', label: 'Read 15 pages', done: false },
    { id: 'hab-4', label: 'Stretch & walk', done: false },
  ],
  countdownTitle: 'New Year',
  countdownDate: '2027-01-01',
  quoteIndex: 0,
  customQuote: '',
};

export interface QuoteEntry {
  text: string;
  author: string;
}

export const CURATED_QUOTES: readonly QuoteEntry[] = [
  {
    text: 'Simplicity is about subtracting the obvious and adding the meaningful.',
    author: 'John Maeda',
  },
  {
    text: 'How we spend our days is, of course, how we spend our lives.',
    author: 'Annie Dillard',
  },
  {
    text: 'Focus is a matter of deciding what things you are not going to do.',
    author: 'John Carmack',
  },
  {
    text: 'Make it work, make it right, make it fast.',
    author: 'Kent Beck',
  },
  {
    text: 'Small consistent steps compound faster than occasional bursts.',
    author: 'James Clear',
  },
  {
    text: 'Quiet the noise so the signal can breathe.',
    author: 'Nocturne',
  },
];

export function clampWidgetPosition(
  x: number,
  y: number,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
  margin = 12,
): { x: number; y: number } {
  const maxX = Math.max(margin, viewportWidth - width - margin);
  const maxY = Math.max(margin, viewportHeight - Math.min(height, 140) - margin);
  return {
    x: Math.round(Math.min(maxX, Math.max(margin, x))),
    y: Math.round(Math.min(maxY, Math.max(margin, y))),
  };
}

export function createTodoItem(text: string): TodoItem | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  return {
    id: `todo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    text: trimmed,
    done: false,
  };
}

export function toggleTodoItem(list: TodoItem[], id: string): TodoItem[] {
  return list.map((item) => (item.id === id ? { ...item, done: !item.done } : item));
}

export function removeTodoItem(list: TodoItem[], id: string): TodoItem[] {
  return list.filter((item) => item.id !== id);
}

export function createHabitItem(label: string): HabitItem | null {
  const trimmed = label.trim();
  if (!trimmed) return null;
  return {
    id: `hab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: trimmed,
    done: false,
  };
}

export function formatPomodoroTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export function computeCountdownParts(targetDateIso: string, nowMs: number): CountdownParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(targetDateIso.trim());
  if (!match) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const targetMs = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    0,
    0,
    0,
    0,
  ).getTime();

  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isPast: false };
}

export function pickNextQuoteIndex(currentIndex: number): number {
  if (CURATED_QUOTES.length <= 1) return 0;
  return (Math.max(0, currentIndex) + 1) % CURATED_QUOTES.length;
}
