import { ImagePlus, Link2, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { MODE_THEMES } from '../data/defaults';
import type { ModeThemeMeta, ShortcutItem, WorkspaceMode } from '../types/dashboard';
import { validateShortcutInput } from '../utils/shortcuts';
import { compressImageFileToDataUrl } from '../utils/storage';
import { ShortcutIcon } from './ShortcutIcon';

interface ShortcutModalProps {
  open: boolean;
  mode: 'add' | 'edit';
  activeWorkspaceMode: WorkspaceMode;
  theme?: ModeThemeMeta;
  initialShortcut: ShortcutItem | null;
  onClose: () => void;
  onSave: (payload: { name: string; url: string; customIcon?: string }) => void;
  onDelete?: (shortcut: ShortcutItem) => void;
}

type IconTab = 'auto' | 'url' | 'upload';

export function ShortcutModal({
  open,
  mode,
  activeWorkspaceMode,
  theme: customTheme,
  initialShortcut,
  onClose,
  onSave,
  onDelete,
}: ShortcutModalProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [customIcon, setCustomIcon] = useState('');
  const [iconTab, setIconTab] = useState<IconTab>('auto');
  const [errors, setErrors] = useState<{ name?: string; url?: string; icon?: string }>({});
  const [uploadError, setUploadError] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const theme = customTheme ?? MODE_THEMES[activeWorkspaceMode];

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialShortcut) {
      setName(initialShortcut.name);
      setUrl(initialShortcut.url);
      setCustomIcon(initialShortcut.customIcon ?? '');
      if (initialShortcut.customIcon?.startsWith('data:image/')) {
        setIconTab('upload');
      } else if (initialShortcut.customIcon) {
        setIconTab('url');
      } else {
        setIconTab('auto');
      }
    } else {
      setName('');
      setUrl('');
      setCustomIcon('');
      setIconTab('auto');
    }
    setErrors({});
    setUploadError(null);

    const timer = window.setTimeout(() => {
      if (mode === 'edit' && initialShortcut && !initialShortcut.url.trim()) {
        urlInputRef.current?.focus();
      } else {
        nameInputRef.current?.focus();
      }
    }, 30);
    return () => window.clearTimeout(timer);
  }, [open, mode, initialShortcut]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const effectiveIcon = iconTab === 'auto' ? '' : customIcon;

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 128, 0.9);
      setCustomIcon(dataUrl);
      setIconTab('upload');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to process icon image.');
    } finally {
      event.target.value = '';
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const validation = validateShortcutInput({
      name,
      url,
      customIcon: effectiveIcon,
      allowEmptyUrl: false,
    });

    if (!validation.valid) {
      setErrors({
        name: validation.nameError,
        url: validation.urlError,
        icon: validation.iconError,
      });
      return;
    }

    onSave({
      name: name.trim(),
      url: validation.normalizedUrl,
      customIcon: effectiveIcon.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcut-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="shortcut-modal-title"
              className="font-display text-lg font-medium tracking-tight text-white"
            >
              {mode === 'add' ? 'Add shortcut' : 'Edit shortcut'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Saved to {theme.label} mode
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcut dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Live preview */}
        <div className="mt-5 flex items-center gap-3.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
          <ShortcutIcon
            shortcut={{
              name: name || 'Shortcut',
              url,
              customIcon: effectiveIcon || undefined,
              glyph: initialShortcut?.glyph ?? 'globe',
              accent: initialShortcut?.accent ?? theme.accentHex,
            }}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">
              {name.trim() || 'Shortcut preview'}
            </p>
            <p className="truncate text-xs text-slate-400">
              {url.trim() || 'Website URL not set yet'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="shortcut-name-input" className="block text-xs font-medium text-slate-300">
              Name
            </label>
            <input
              ref={nameInputRef}
              id="shortcut-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="e.g. GitHub, Steam, Netflix"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
            />
            {errors.name && (
              <p role="alert" className="mt-1 text-xs text-rose-400">
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="shortcut-url-input" className="block text-xs font-medium text-slate-300">
              Website URL
            </label>
            <input
              ref={urlInputRef}
              id="shortcut-url-input"
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (errors.url) setErrors((prev) => ({ ...prev, url: undefined }));
              }}
              placeholder="https://example.com"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
            />
            {errors.url && (
              <p role="alert" className="mt-1 text-xs text-rose-400">
                {errors.url}
              </p>
            )}
          </div>

          {/* Icon source selector */}
          <div>
            <span className="block text-xs font-medium text-slate-300">Icon</span>
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-slate-950/60 p-1">
              <button
                type="button"
                onClick={() => {
                  setIconTab('auto');
                  setErrors((prev) => ({ ...prev, icon: undefined }));
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  iconTab === 'auto'
                    ? 'bg-white/12 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Auto</span>
              </button>
              <button
                type="button"
                onClick={() => setIconTab('url')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  iconTab === 'url'
                    ? 'bg-white/12 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Icon URL</span>
              </button>
              <button
                type="button"
                onClick={() => setIconTab('upload')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  iconTab === 'upload'
                    ? 'bg-white/12 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload</span>
              </button>
            </div>

            {iconTab === 'url' && (
              <input
                type="text"
                aria-label="Custom icon URL"
                value={customIcon.startsWith('data:image/') ? '' : customIcon}
                onChange={(e) => {
                  setCustomIcon(e.target.value);
                  if (errors.icon) setErrors((prev) => ({ ...prev, icon: undefined }));
                }}
                placeholder="https://example.com/icon.png"
                className="mt-2.5 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
              />
            )}

            {iconTab === 'upload' && (
              <div className="mt-2.5 flex items-center gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.1] hover:text-white"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Choose icon image</span>
                </button>
                {customIcon.startsWith('data:image/') && (
                  <button
                    type="button"
                    onClick={() => setCustomIcon('')}
                    className="text-xs text-slate-400 hover:text-rose-300"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}

            {(errors.icon || uploadError) && (
              <p role="alert" className="mt-1 text-xs text-rose-400">
                {errors.icon || uploadError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            {mode === 'edit' && initialShortcut && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(initialShortcut)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/15 hover:text-rose-200 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-medium text-white transition-all hover:brightness-110 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                style={{
                  backgroundColor: theme.accentSoftBg,
                  boxShadow: `inset 0 0 0 1px ${theme.accentBorder}`,
                }}
              >
                {mode === 'add' ? 'Add shortcut' : 'Save changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
