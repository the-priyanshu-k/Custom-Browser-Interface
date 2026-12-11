import { Bookmark, GripVertical, Plus, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { MODE_THEMES } from '../data/defaults';
import type { BookmarkItem, ModeThemeMeta, WorkspaceMode } from '../types/dashboard';
import { getFaviconUrl, isEmbeddedInIframe, isLikelyUrl, normalizeUrl } from '../utils/search';

interface BookmarksBarProps {
  bookmarks: BookmarkItem[];
  activeMode: WorkspaceMode;
  theme?: ModeThemeMeta;
  customizeMode?: boolean;
  isUsingChromeBookmarks: boolean;
  onAddBookmark: (title: string, url: string) => void;
  onRemoveBookmark: (bookmark: BookmarkItem) => void;
  onVisitSite?: (site: { title: string; url: string }) => void;
}

export function BookmarksBar({
  bookmarks,
  activeMode,
  theme: customTheme,
  customizeMode = false,
  isUsingChromeBookmarks,
  onAddBookmark,
  onRemoveBookmark,
  onVisitSite,
}: BookmarksBarProps) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [failedIcons, setFailedIcons] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (customizeMode) {
      setAdding(false);
      setError(null);
    }
  }, [customizeMode]);

  const openInNewTab = isEmbeddedInIframe();
  const theme = customTheme ?? MODE_THEMES[activeMode];

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanUrl = url.trim();
    if (!cleanTitle) {
      setError('Enter a bookmark title.');
      return;
    }
    if (!isLikelyUrl(cleanUrl)) {
      setError('Enter a valid URL (e.g. docs.google.com).');
      return;
    }
    onAddBookmark(cleanTitle, normalizeUrl(cleanUrl));
    setTitle('');
    setUrl('');
    setError(null);
    setAdding(false);
  };

  return (
    <nav
      aria-label="Bookmarks"
      className="w-fit max-w-full"
    >
      <div className="glass-surface flex flex-wrap items-center gap-x-1.5 gap-y-1.5 rounded-2xl px-3 py-2">
        <div
          data-bookmarks-drag-handle="true"
          title="Drag to move bookmarks bar"
          className="mr-1.5 flex cursor-grab touch-none select-none items-center gap-1.5 rounded-lg py-0.5 pl-0.5 pr-1 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.06] active:cursor-grabbing"
        >
          <GripVertical className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <Bookmark className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
          <span className="hidden sm:inline">Bookmarks</span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {bookmarks.length === 0 ? (
            <span className="px-2 text-xs text-slate-400">No bookmarks yet</span>
          ) : (
            bookmarks.map((bm) => {
              const favicon = getFaviconUrl(bm.url, 64);
              const showFavicon = favicon && !failedIcons[bm.id];
              return (
                <div
                  key={bm.id}
                  className="group inline-flex items-center rounded-lg transition-colors hover:bg-white/[0.08]"
                >
                  <a
                    href={bm.url}
                    target={openInNewTab ? '_blank' : '_self'}
                    rel="noopener noreferrer"
                    onClick={() => onVisitSite?.({ title: bm.title, url: bm.url })}
                    className="inline-flex items-center gap-1.5 py-1 pl-2 pr-1 text-xs text-slate-200/90 transition-colors hover:text-white whitespace-nowrap"
                  >
                    {showFavicon ? (
                      <img
                        src={favicon}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedIcons((prev) => ({
                            ...prev,
                            [bm.id]: true,
                          }))
                        }
                        className="h-3.5 w-3.5 rounded-sm object-contain"
                      />
                    ) : (
                      <Bookmark className="h-3 w-3 text-slate-400" aria-hidden="true" />
                    )}
                    <span className="max-w-[140px] truncate">{bm.title}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm)}
                    aria-label={`Remove bookmark ${bm.title}`}
                    className="mr-1 flex h-5 w-5 items-center justify-center rounded text-slate-400 opacity-0 transition-opacity hover:bg-white/10 hover:text-rose-300 group-hover:opacity-100 group-focus-within:opacity-100"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setAdding((prev) => !prev);
            setError(null);
          }}
          aria-expanded={adding}
          aria-label="Add bookmark"
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>

      {adding && (
        <form
          onSubmit={handleSubmit}
          className="glass-panel mt-2 flex flex-col gap-2 rounded-xl p-3 sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Title (e.g. Figma)"
            aria-label="Bookmark title"
            className="flex-1 rounded-lg border border-white/10 bg-slate-950/70 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
          />
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (error) setError(null);
            }}
            placeholder="URL (e.g. figma.com)"
            aria-label="Bookmark URL"
            className="flex-1 rounded-lg border border-white/10 bg-slate-950/70 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
          />
          <div className="flex items-center gap-1.5">
            <button
              type="submit"
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap"
              style={{
                backgroundColor: theme.accentSoftBg,
                boxShadow: `inset 0 0 0 1px ${theme.accentBorder}`,
              }}
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="rounded-lg px-2.5 py-1.5 text-xs text-slate-400 hover:text-white whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
          {error && (
            <p role="alert" className="text-xs text-rose-400 sm:ml-2">
              {error}
            </p>
          )}
        </form>
      )}
    </nav>
  );
}
