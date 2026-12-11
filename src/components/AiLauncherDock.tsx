import { Plus, Sparkles, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MODE_THEMES } from '../data/defaults';
import type { CustomAiTool, ModeThemeMeta, WorkspaceMode } from '../types/dashboard';
import { detectAiToolFromUrl, getAllAiTools } from '../utils/aiTools';
import { navigateToUrl } from '../utils/search';
import { AiToolIcon } from './AiToolIcon';
import { CuteWalkingRobot } from './CuteWalkingRobot';

interface AiLauncherDockProps {
  activeMode: WorkspaceMode;
  theme?: ModeThemeMeta;
  customizeMode?: boolean;
  customAiTools: CustomAiTool[];
  onAddCustomAi: (tool: CustomAiTool) => void;
  onRemoveCustomAi: (toolId: string) => void;
  onVisitSite?: (site: { title: string; url: string }) => void;
}

export function AiLauncherDock({
  activeMode,
  theme: customTheme,
  customizeMode = false,
  customAiTools,
  onAddCustomAi,
  onRemoveCustomAi,
  onVisitSite,
}: AiLauncherDockProps) {
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [linkInput, setLinkInput] = useState('');
  const [customNameInput, setCustomNameInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const linkInputRef = useRef<HTMLInputElement>(null);
  const theme = customTheme ?? MODE_THEMES[activeMode];

  const allAiTools = useMemo(() => getAllAiTools(customAiTools), [customAiTools]);
  const detectedPreview = useMemo(() => detectAiToolFromUrl(linkInput), [linkInput]);

  useEffect(() => {
    if (customizeMode) {
      setOpen(false);
      setAdding(false);
      setError(null);
    }
  }, [customizeMode]);

  // Close dock when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setAdding(false);
        setError(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (adding) {
          setAdding(false);
          setError(null);
        } else {
          setOpen(false);
        }
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, adding]);

  useEffect(() => {
    if (adding) {
      window.setTimeout(() => linkInputRef.current?.focus(), 30);
    }
  }, [adding]);

  const handleConfirmAdd = () => {
    const detected = detectAiToolFromUrl(linkInput);
    if (!detected) {
      setError('Enter a valid AI website link (e.g. poe.com, chat.mistral.ai).');
      return;
    }

    const finalName = customNameInput.trim() || detected.name;
    const duplicate = allAiTools.find(
      (item) => item.url.replace(/\/+$/, '').toLowerCase() === detected.url.replace(/\/+$/, '').toLowerCase(),
    );
    if (duplicate) {
      setError(`${duplicate.name} is already in your AI dock.`);
      return;
    }

    const newTool: CustomAiTool = {
      id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: finalName,
      url: detected.url,
      faviconUrl: detected.faviconUrl,
      accentHex: detected.accentHex,
    };

    onAddCustomAi(newTool);
    setLinkInput('');
    setCustomNameInput('');
    setError(null);
    setAdding(false);
  };

  return (
    <div
      ref={containerRef}
      data-ai-dock-open={open ? 'true' : 'false'}
      className="pointer-events-auto relative flex items-center"
    >
      {/* Spherical "AI" Trigger Button */}
      <button
        type="button"
        onClick={() => {
          if (customizeMode) return;
          setOpen((prev) => {
            const next = !prev;
            if (!next) {
              setAdding(false);
              setError(null);
            }
            return next;
          });
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={open ? 'Close AI launcher' : 'Open AI launcher'}
        title={open ? 'Close AI tools' : 'Open AI tools'}
        className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-[13px] font-semibold tracking-wide text-white transition-all duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/80"
        style={{
          background:
            'radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.36) 0%, rgba(148, 197, 255, 0.16) 36%, rgba(15, 23, 42, 0.72) 76%, rgba(5, 8, 18, 0.9) 100%)',
          backdropFilter: 'blur(18px) saturate(165%)',
          WebkitBackdropFilter: 'blur(18px) saturate(165%)',
          border: `1px solid ${open ? theme.accentBorder : 'rgba(255, 255, 255, 0.28)'}`,
          boxShadow: open
            ? `inset 0 2px 4px rgba(255, 255, 255, 0.42), inset 0 -4px 8px rgba(0, 0, 0, 0.55), 0 0 0 1px ${theme.accentBorder}, 0 10px 26px rgba(0, 0, 0, 0.45), 0 0 22px ${theme.accentGlowRgba}`
            : 'inset 0 2px 4px rgba(255, 255, 255, 0.38), inset 0 -4px 8px rgba(0, 0, 0, 0.55), 0 10px 24px rgba(0, 0, 0, 0.42)',
        }}
      >
        <span className="drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">AI</span>
      </button>

      {/* Stretching Right-Hand Side Horizontal AI Bar */}
      <div
        role="menu"
        aria-label="AI tools launcher"
        aria-hidden={!open}
        className={`glass-panel nocturne-scroll absolute top-1/2 left-full ml-2.5 flex h-11 w-max max-w-[calc(100vw-112px)] -translate-y-1/2 origin-left items-center gap-1 overflow-x-auto rounded-full border border-white/[0.15] px-2 shadow-[0_16px_42px_rgba(0,0,0,0.55)] transition-all duration-200 ease-out ${
          open
            ? 'pointer-events-auto translate-x-0 scale-x-100 opacity-100'
            : 'pointer-events-none -translate-x-3 scale-x-90 opacity-0'
        }`}
      >
        {allAiTools.map((tool) => (
          <div key={tool.id} className="group/ai relative flex shrink-0 items-center">
            <button
              type="button"
              role="menuitem"
              tabIndex={open ? 0 : -1}
              onClick={() => {
                onVisitSite?.({ title: tool.name, url: tool.url });
                navigateToUrl(tool.url);
              }}
              title={`Open ${tool.name}`}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-slate-100 transition-all duration-150 whitespace-nowrap shrink-0 hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                tool.isCustom ? 'pr-6' : ''
              }`}
            >
              <AiToolIcon tool={tool} size={16} />
              <span>{tool.name}</span>
            </button>

            {tool.isCustom && (
              <button
                type="button"
                tabIndex={open ? 0 : -1}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveCustomAi(tool.id);
                }}
                aria-label={`Remove ${tool.name}`}
                title={`Remove ${tool.name}`}
                className="absolute right-1 flex h-5 w-5 items-center justify-center rounded-full text-slate-400 opacity-70 transition-all duration-150 hover:bg-rose-500/20 hover:text-rose-300 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
        ))}

        {/* Divider + Add AI button at the right end */}
        <span className="mx-0.5 h-5 w-px shrink-0 bg-white/[0.12]" aria-hidden="true" />
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          onClick={() => {
            setAdding((prev) => !prev);
            setError(null);
          }}
          aria-expanded={adding}
          aria-label="Add AI tool"
          title="Add another AI tool"
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-slate-200 transition-all duration-150 whitespace-nowrap hover:bg-white/[0.14] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
          style={
            adding
              ? {
                  backgroundColor: theme.accentSoftBg,
                  boxShadow: `inset 0 0 0 1px ${theme.accentBorder}`,
                }
              : undefined
          }
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add AI</span>
        </button>
      </div>

      {/* Add Custom AI Popover (translucent frosted glass with walking cute robot perched on top) */}
      {open && adding && (
        <div
          role="dialog"
          aria-label="Add custom AI tool"
          className="glass-search font-inter absolute bottom-full left-0 z-50 mb-3 w-[316px] overflow-visible rounded-2xl p-3.5 sm:w-[356px]"
          style={{
            boxShadow:
              'inset 0 1px 0 rgba(255, 255, 255, 0.36), inset 0 -1px 0 rgba(255, 255, 255, 0.08), 0 22px 54px rgba(0, 0, 0, 0.44)',
          }}
        >
          {/* Small cute autonomous robot walking across the top of the box */}
          <CuteWalkingRobot accentHex={theme.accentHex} />

          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="add-custom-ai-url"
              className="text-xs font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
            >
              Add an AI tool
            </label>
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setLinkInput('');
                setCustomNameInput('');
                setError(null);
              }}
              aria-label="Cancel adding AI tool"
              className="flex h-6 w-6 items-center justify-center rounded-lg text-white/75 transition-colors hover:bg-white/[0.14] hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2.5 space-y-2">
            <input
              id="add-custom-ai-url"
              ref={linkInputRef}
              type="text"
              value={linkInput}
              onChange={(e) => {
                setLinkInput(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleConfirmAdd();
                }
              }}
              placeholder="Paste AI link (e.g. chat.mistral.ai, poe.com)"
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-xl border border-white/[0.22] bg-white/[0.08] px-3 py-2 text-xs text-white placeholder:text-white/65 backdrop-blur-md transition-colors focus:border-sky-300/75 focus:bg-white/[0.12] focus:outline-none"
            />

            <div className="flex items-center gap-1.5">
              <input
                id="add-custom-ai-name"
                type="text"
                value={customNameInput}
                onChange={(e) => setCustomNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleConfirmAdd();
                  }
                }}
                placeholder={
                  detectedPreview ? `Name (detected: ${detectedPreview.name})` : 'Name (optional)'
                }
                aria-label="AI tool name"
                autoComplete="off"
                className="w-full rounded-xl border border-white/[0.2] bg-white/[0.08] px-3 py-1.5 text-xs text-white placeholder:text-white/65 backdrop-blur-md transition-colors focus:border-sky-300/75 focus:bg-white/[0.12] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleConfirmAdd}
                className="inline-flex h-[32px] shrink-0 items-center justify-center rounded-xl px-3.5 text-xs font-medium text-white backdrop-blur-md transition-all hover:brightness-115 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
                style={{
                  backgroundColor: theme.accentSoftBg,
                  boxShadow: `inset 0 0 0 1px ${theme.accentBorder}`,
                }}
              >
                Add
              </button>
            </div>

            {detectedPreview && (
              <div className="flex items-center gap-2 rounded-xl border border-white/[0.16] bg-white/[0.09] px-2.5 py-1.5 backdrop-blur-md">
                <AiToolIcon
                  tool={{
                    id: 'preview',
                    name: customNameInput.trim() || detectedPreview.name,
                    accentHex: detectedPreview.accentHex,
                    faviconUrl: detectedPreview.faviconUrl,
                    isCustom: true,
                  }}
                  size={16}
                />
                <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
                  <span className="truncate text-xs font-medium text-white">
                    {customNameInput.trim() || detectedPreview.name}
                  </span>
                  <span className="truncate text-[10px] text-white/70">
                    {detectedPreview.hostname}
                  </span>
                </div>
                <Sparkles
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: theme.accentHex }}
                  aria-hidden="true"
                />
              </div>
            )}

            {error && (
              <p className="text-[11px] text-rose-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
