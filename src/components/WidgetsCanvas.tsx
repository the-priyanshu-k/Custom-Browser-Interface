import {
  CalendarClock,
  Check,
  CheckSquare,
  Flame,
  Pause,
  Play,
  Plus,
  Quote,
  RefreshCw,
  RotateCcw,
  StickyNote,
  Timer,
  Trash2,
} from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { MODE_THEMES } from '../data/defaults';
import type {
  ModeThemeMeta,
  WidgetDataState,
  WidgetId,
  WidgetPlacement,
  WorkspaceMode,
} from '../types/dashboard';
import {
  CURATED_QUOTES,
  WIDGET_CATALOG,
  computeCountdownParts,
  createHabitItem,
  createTodoItem,
  formatPomodoroTime,
  pickNextQuoteIndex,
  removeTodoItem,
  toggleTodoItem,
} from '../utils/widgets';
import { DraggableWidgetFrame } from './DraggableWidgetFrame';

interface WidgetsCanvasProps {
  activeMode: WorkspaceMode;
  theme?: ModeThemeMeta;
  now: Date;
  customizeMode?: boolean;
  widgets: Record<WidgetId, WidgetPlacement>;
  widgetData: WidgetDataState;
  onUpdatePlacement: (id: WidgetId, patch: Partial<WidgetPlacement>) => void;
  onUpdateWidgetData: (updater: (prev: WidgetDataState) => WidgetDataState) => void;
}

type PomodoroMode = 'focus' | 'short' | 'long';
const POMODORO_SECONDS: Record<PomodoroMode, number> = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

function PomodoroContent({ accentHex }: { accentHex: string }) {
  const [pomoMode, setPomoMode] = useState<PomodoroMode>('focus');
  const [remaining, setRemaining] = useState(POMODORO_SECONDS.focus);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  const total = POMODORO_SECONDS[pomoMode];
  const progress = total > 0 ? (total - remaining) / total : 0;
  const r = 44;
  const c = 2 * Math.PI * r;
  const dashOffset = c * (1 - progress);

  const selectMode = (next: PomodoroMode) => {
    setPomoMode(next);
    setRunning(false);
    setRemaining(POMODORO_SECONDS[next]);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-1 rounded-lg bg-black/25 p-1">
        {(
          [
            { id: 'focus', label: 'Focus' },
            { id: 'short', label: '5m' },
            { id: 'long', label: '15m' },
          ] as const
        ).map((tab) => {
          const active = pomoMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectMode(tab.id)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                active ? 'bg-white/15 text-white' : 'text-slate-300/75 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="relative mt-3 flex h-[108px] w-[108px] items-center justify-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={accentHex}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 50 50)"
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>
        <span className="font-mono text-2xl font-semibold text-white tabular-nums">
          {formatPomodoroTime(remaining)}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-medium text-white transition-colors"
          style={{
            backgroundColor: running ? 'rgba(255,255,255,0.14)' : `${accentHex}38`,
            boxShadow: `inset 0 0 0 1px ${accentHex}66`,
          }}
        >
          {running ? (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{remaining === 0 ? 'Restart' : 'Start'}</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setRemaining(POMODORO_SECONDS[pomoMode]);
          }}
          aria-label="Reset focus timer"
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-slate-200 transition-colors hover:bg-white/[0.14]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function WidgetsCanvas({
  activeMode,
  theme: customTheme,
  now,
  customizeMode = false,
  widgets,
  widgetData,
  onUpdatePlacement,
  onUpdateWidgetData,
}: WidgetsCanvasProps) {
  const theme = customTheme ?? MODE_THEMES[activeMode];
  const [order, setOrder] = useState<WidgetId[]>([
    'notepad',
    'todo',
    'pomodoro',
    'habits',
    'countdown',
    'quote',
  ]);
  const [newTodo, setNewTodo] = useState('');
  const [newHabit, setNewHabit] = useState('');
  const [editingCountdown, setEditingCountdown] = useState(false);

  const bringToFront = (id: WidgetId) => {
    setOrder((prev) => {
      if (prev[prev.length - 1] === id) return prev;
      return [...prev.filter((w) => w !== id), id];
    });
  };

  const getZIndex = (id: WidgetId) => 35 + order.indexOf(id);
  const widthFor = (id: WidgetId) =>
    widgets[id]?.width ?? WIDGET_CATALOG.find((item) => item.id === id)?.defaultWidth ?? 276;

  const handleAddTodo = (event: FormEvent) => {
    event.preventDefault();
    const created = createTodoItem(newTodo);
    if (!created) return;
    onUpdateWidgetData((prev) => ({
      ...prev,
      todos: [...prev.todos, created],
    }));
    setNewTodo('');
  };

  const handleAddHabit = (event: FormEvent) => {
    event.preventDefault();
    const created = createHabitItem(newHabit);
    if (!created) return;
    onUpdateWidgetData((prev) => ({
      ...prev,
      habits: [...prev.habits, created],
    }));
    setNewHabit('');
  };

  const notepadWordCount = widgetData.notepadText.trim()
    ? widgetData.notepadText.trim().split(/\s+/).length
    : 0;

  const todosDone = widgetData.todos.filter((t) => t.done).length;
  const habitsDone = widgetData.habits.filter((h) => h.done).length;
  const countdown = computeCountdownParts(widgetData.countdownDate, now.getTime());
  const currentQuote =
    CURATED_QUOTES[widgetData.quoteIndex % CURATED_QUOTES.length] ?? CURATED_QUOTES[0];

  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      {/* 1. NOTEPAD WIDGET */}
      {widgets.notepad.enabled && (
        <DraggableWidgetFrame
          id="notepad"
          title="Notepad"
          icon={<StickyNote className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />}
          x={widgets.notepad.x}
          y={widgets.notepad.y}
          width={widthFor('notepad')}
          minimized={Boolean(widgets.notepad.minimized)}
          zIndex={getZIndex('notepad')}
          customizeHighlight={customizeMode}
          accentHex={theme.accentHex}
          onMove={(x, y) => onUpdatePlacement('notepad', { x, y })}
          onResize={(width) => onUpdatePlacement('notepad', { width })}
          onFocus={() => bringToFront('notepad')}
          onToggleMinimize={() =>
            onUpdatePlacement('notepad', { minimized: !widgets.notepad.minimized })
          }
          onClose={() => onUpdatePlacement('notepad', { enabled: false })}
        >
          <textarea
            value={widgetData.notepadText}
            onChange={(e) =>
              onUpdateWidgetData((prev) => ({ ...prev, notepadText: e.target.value }))
            }
            placeholder="Jot down quick thoughts, links, or ideas..."
            aria-label="Notepad text"
            rows={6}
            className="nocturne-scroll w-full resize-none rounded-xl bg-black/20 p-2.5 text-xs leading-relaxed text-slate-100 placeholder:text-slate-400/80 focus:outline-none focus:ring-1 focus:ring-white/25"
          />
          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-300/70">
            <span className="tabular-nums">
              {notepadWordCount} {notepadWordCount === 1 ? 'word' : 'words'}
            </span>
            {widgetData.notepadText.trim().length > 0 && (
              <button
                type="button"
                onClick={() => onUpdateWidgetData((prev) => ({ ...prev, notepadText: '' }))}
                className="text-slate-300/80 transition-colors hover:text-rose-300"
              >
                Clear
              </button>
            )}
          </div>
        </DraggableWidgetFrame>
      )}

      {/* 2. TO-DO LIST WIDGET */}
      {widgets.todo.enabled && (
        <DraggableWidgetFrame
          id="todo"
          title="To-Do List"
          icon={<CheckSquare className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />}
          x={widgets.todo.x}
          y={widgets.todo.y}
          width={widthFor('todo')}
          minimized={Boolean(widgets.todo.minimized)}
          zIndex={getZIndex('todo')}
          customizeHighlight={customizeMode}
          accentHex={theme.accentHex}
          onMove={(x, y) => onUpdatePlacement('todo', { x, y })}
          onResize={(width) => onUpdatePlacement('todo', { width })}
          onFocus={() => bringToFront('todo')}
          onToggleMinimize={() => onUpdatePlacement('todo', { minimized: !widgets.todo.minimized })}
          onClose={() => onUpdatePlacement('todo', { enabled: false })}
          headerExtra={
            <span className="mr-1 font-mono text-[11px] text-slate-300/80 tabular-nums">
              {todosDone}/{widgetData.todos.length}
            </span>
          }
        >
          <form onSubmit={handleAddTodo} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
              placeholder="Add a task..."
              aria-label="New to-do task"
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/25 px-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-sky-400/60 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Add to-do task"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>

          <ul className="nocturne-scroll mt-3 max-h-[180px] space-y-1.5 overflow-y-auto pr-0.5">
            {widgetData.todos.length === 0 ? (
              <li className="py-3 text-center text-xs text-slate-400">
                All clear — add a task above.
              </li>
            ) : (
              widgetData.todos.map((item) => (
                <li
                  key={item.id}
                  className="group flex items-center gap-2 rounded-xl bg-black/20 px-2.5 py-1.5"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.done}
                    aria-label={`Mark "${item.text}" ${item.done ? 'incomplete' : 'complete'}`}
                    onClick={() =>
                      onUpdateWidgetData((prev) => ({
                        ...prev,
                        todos: toggleTodoItem(prev.todos, item.id),
                      }))
                    }
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors"
                    style={{
                      borderColor: item.done ? theme.accentHex : 'rgba(255,255,255,0.32)',
                      backgroundColor: item.done ? theme.accentHex : 'transparent',
                    }}
                  >
                    {item.done && <Check className="h-3 w-3 stroke-[3] text-slate-950" />}
                  </button>
                  <span
                    className={`min-w-0 flex-1 truncate text-xs ${
                      item.done ? 'text-slate-400 line-through' : 'text-slate-100'
                    }`}
                  >
                    {item.text}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateWidgetData((prev) => ({
                        ...prev,
                        todos: removeTodoItem(prev.todos, item.id),
                      }))
                    }
                    aria-label={`Delete task "${item.text}"`}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 opacity-0 transition-opacity hover:text-rose-300 group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </li>
              ))
            )}
          </ul>

          {todosDone > 0 && (
            <div className="mt-2.5 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onUpdateWidgetData((prev) => ({
                    ...prev,
                    todos: prev.todos.filter((t) => !t.done),
                  }))
                }
                className="text-[11px] text-slate-300/75 transition-colors hover:text-white"
              >
                Clear completed
              </button>
            </div>
          )}
        </DraggableWidgetFrame>
      )}

      {/* 3. POMODORO FOCUS TIMER WIDGET */}
      {widgets.pomodoro.enabled && (
        <DraggableWidgetFrame
          id="pomodoro"
          title="Focus Timer"
          icon={<Timer className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />}
          x={widgets.pomodoro.x}
          y={widgets.pomodoro.y}
          width={widthFor('pomodoro')}
          minimized={Boolean(widgets.pomodoro.minimized)}
          zIndex={getZIndex('pomodoro')}
          customizeHighlight={customizeMode}
          accentHex={theme.accentHex}
          onMove={(x, y) => onUpdatePlacement('pomodoro', { x, y })}
          onResize={(width) => onUpdatePlacement('pomodoro', { width })}
          onFocus={() => bringToFront('pomodoro')}
          onToggleMinimize={() =>
            onUpdatePlacement('pomodoro', { minimized: !widgets.pomodoro.minimized })
          }
          onClose={() => onUpdatePlacement('pomodoro', { enabled: false })}
        >
          <PomodoroContent accentHex={theme.accentHex} />
        </DraggableWidgetFrame>
      )}

      {/* 4. DAILY HABITS WIDGET */}
      {widgets.habits.enabled && (
        <DraggableWidgetFrame
          id="habits"
          title="Daily Habits"
          icon={<Flame className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />}
          x={widgets.habits.x}
          y={widgets.habits.y}
          width={widthFor('habits')}
          minimized={Boolean(widgets.habits.minimized)}
          zIndex={getZIndex('habits')}
          customizeHighlight={customizeMode}
          accentHex={theme.accentHex}
          onMove={(x, y) => onUpdatePlacement('habits', { x, y })}
          onResize={(width) => onUpdatePlacement('habits', { width })}
          onFocus={() => bringToFront('habits')}
          onToggleMinimize={() =>
            onUpdatePlacement('habits', { minimized: !widgets.habits.minimized })
          }
          onClose={() => onUpdatePlacement('habits', { enabled: false })}
          headerExtra={
            <span className="mr-1 font-mono text-[11px] text-slate-300/80 tabular-nums">
              {habitsDone}/{widgetData.habits.length}
            </span>
          }
        >
          {/* Progress bar */}
          <div className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/12">
            <div
              className="h-full rounded-full transition-[width] duration-300"
              style={{
                width: `${widgetData.habits.length ? (habitsDone / widgetData.habits.length) * 100 : 0}%`,
                backgroundColor: theme.accentHex,
              }}
            />
          </div>

          <div className="space-y-1.5">
            {widgetData.habits.map((habit) => (
              <div
                key={habit.id}
                className="group flex items-center justify-between gap-2 rounded-xl bg-black/20 px-2.5 py-1.5"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={habit.done}
                  onClick={() =>
                    onUpdateWidgetData((prev) => ({
                      ...prev,
                      habits: prev.habits.map((h) =>
                        h.id === habit.id ? { ...h, done: !h.done } : h,
                      ),
                    }))
                  }
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors"
                    style={{
                      borderColor: habit.done ? theme.accentHex : 'rgba(255,255,255,0.32)',
                      backgroundColor: habit.done ? theme.accentHex : 'transparent',
                    }}
                  >
                    {habit.done && <Check className="h-2.5 w-2.5 stroke-[3] text-slate-950" />}
                  </span>
                  <span
                    className={`truncate text-xs ${
                      habit.done ? 'text-slate-300 line-through' : 'text-slate-100'
                    }`}
                  >
                    {habit.label}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateWidgetData((prev) => ({
                      ...prev,
                      habits: prev.habits.filter((h) => h.id !== habit.id),
                    }))
                  }
                  aria-label={`Remove habit ${habit.label}`}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 opacity-0 transition-opacity hover:text-rose-300 group-hover:opacity-100"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddHabit} className="mt-2.5 flex items-center gap-1.5">
            <input
              type="text"
              value={newHabit}
              onChange={(e) => setNewHabit(e.target.value)}
              placeholder="Add habit..."
              aria-label="Add daily habit"
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/25 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-sky-400/60 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Save habit"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white hover:bg-white/20"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </DraggableWidgetFrame>
      )}

      {/* 5. EVENT COUNTDOWN WIDGET */}
      {widgets.countdown.enabled && (
        <DraggableWidgetFrame
          id="countdown"
          title="Countdown"
          icon={<CalendarClock className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />}
          x={widgets.countdown.x}
          y={widgets.countdown.y}
          width={widthFor('countdown')}
          minimized={Boolean(widgets.countdown.minimized)}
          zIndex={getZIndex('countdown')}
          customizeHighlight={customizeMode}
          accentHex={theme.accentHex}
          onMove={(x, y) => onUpdatePlacement('countdown', { x, y })}
          onResize={(width) => onUpdatePlacement('countdown', { width })}
          onFocus={() => bringToFront('countdown')}
          onToggleMinimize={() =>
            onUpdatePlacement('countdown', { minimized: !widgets.countdown.minimized })
          }
          onClose={() => onUpdatePlacement('countdown', { enabled: false })}
          headerExtra={
            <button
              type="button"
              onClick={() => setEditingCountdown((prev) => !prev)}
              className="mr-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {editingCountdown ? 'Done' : 'Edit'}
            </button>
          }
        >
          {editingCountdown ? (
            <div className="space-y-2">
              <input
                type="text"
                value={widgetData.countdownTitle}
                onChange={(e) =>
                  onUpdateWidgetData((prev) => ({ ...prev, countdownTitle: e.target.value }))
                }
                placeholder="Event name"
                aria-label="Countdown event title"
                className="w-full rounded-xl border border-white/15 bg-black/30 px-2.5 py-1.5 text-xs text-white focus:border-sky-400/60 focus:outline-none"
              />
              <input
                type="date"
                value={widgetData.countdownDate}
                onChange={(e) =>
                  onUpdateWidgetData((prev) => ({ ...prev, countdownDate: e.target.value }))
                }
                aria-label="Countdown target date"
                className="w-full rounded-xl border border-white/15 bg-black/30 px-2.5 py-1.5 text-xs text-white focus:border-sky-400/60 focus:outline-none"
              />
            </div>
          ) : (
            <div>
              <p className="truncate text-xs font-medium text-slate-200">
                {widgetData.countdownTitle || 'Upcoming event'}
              </p>
              {countdown.isPast ? (
                <p className="mt-2 text-xs text-slate-300">Date reached — click Edit to set next.</p>
              ) : (
                <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center">
                  {[
                    { value: countdown.days, label: 'Days' },
                    { value: countdown.hours, label: 'Hrs' },
                    { value: countdown.minutes, label: 'Min' },
                    { value: countdown.seconds, label: 'Sec' },
                  ].map((unit) => (
                    <div key={unit.label} className="rounded-xl bg-black/25 py-2">
                      <div
                        className="font-mono text-base font-semibold leading-none tabular-nums"
                        style={{ color: unit.label === 'Days' ? theme.accentHex : '#ffffff' }}
                      >
                        {String(unit.value).padStart(2, '0')}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">{unit.label}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </DraggableWidgetFrame>
      )}

      {/* 6. DAILY QUOTE WIDGET */}
      {widgets.quote.enabled && (
        <DraggableWidgetFrame
          id="quote"
          title="Daily Quote"
          icon={<Quote className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />}
          x={widgets.quote.x}
          y={widgets.quote.y}
          width={widthFor('quote')}
          minimized={Boolean(widgets.quote.minimized)}
          zIndex={getZIndex('quote')}
          customizeHighlight={customizeMode}
          accentHex={theme.accentHex}
          onMove={(x, y) => onUpdatePlacement('quote', { x, y })}
          onResize={(width) => onUpdatePlacement('quote', { width })}
          onFocus={() => bringToFront('quote')}
          onToggleMinimize={() =>
            onUpdatePlacement('quote', { minimized: !widgets.quote.minimized })
          }
          onClose={() => onUpdatePlacement('quote', { enabled: false })}
          headerExtra={
            <button
              type="button"
              onClick={() =>
                onUpdateWidgetData((prev) => ({
                  ...prev,
                  quoteIndex: pickNextQuoteIndex(prev.quoteIndex),
                }))
              }
              aria-label="Next quote"
              title="Next quote"
              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-300/80 transition-colors hover:bg-white/[0.12] hover:text-white"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
            </button>
          }
        >
          <p className="text-[13px] leading-relaxed font-normal text-white/95">
            “{currentQuote.text}”
          </p>
          <p className="mt-2 text-xs text-slate-300/75">— {currentQuote.author}</p>
        </DraggableWidgetFrame>
      )}
    </div>
  );
}
