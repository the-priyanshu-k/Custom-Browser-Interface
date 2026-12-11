import {
  ArrowLeft,
  Check,
  Image as ImageIcon,
  Link2,
  Loader2,
  Lock,
  RotateCcw,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { MODE_ORDER, MODE_THEMES } from '../data/defaults';
import { ModeLogoIcon } from './ModeLogoIcon';
import { ClockSettingsView, ModeThemeColorView, SettingsHomeView } from './WidgetsSettingsTab';
import type {
  BackgroundSettings,
  DashboardSettings,
  SavedModeVideo,
  WorkspaceMode,
} from '../types/dashboard';
import { isLikelyUrl, normalizeUrl } from '../utils/search';
import { compressImageFileToDataUrl } from '../utils/storage';
import {
  buildBackgroundPatchFromSavedModeMedia,
  deleteCustomVideoBlob,
  hasSavedModeMedia,
  isProtectedDefaultVideoId,
  isSameModeDefaultBackground,
  isSupportedVideoFile,
  isTemporaryUploadedBackground,
  isVideoUrl,
  loadCustomVideoBlob,
  resolveBackgroundAfterRemovingUpload,
  saveCustomVideoBlob,
} from '../utils/videoStorage';

export type SettingsView = 'home' | 'clock' | 'appearance' | 'theme-color';

interface SettingsDrawerProps {
  open: boolean;
  initialView?: SettingsView;
  settings: DashboardSettings;
  storageError: string | null;
  onClose: () => void;
  onEnterCustomizeMode: () => void;
  onResetInterfaceLayout: () => void;
  onToggleSyncLayoutAcrossModes: (nextEnabled: boolean) => void;
  onUpdateSettings: (updater: (prev: DashboardSettings) => DashboardSettings) => void;
  onUpdateActiveBackground: (patch: Partial<BackgroundSettings>) => void;
  onResetCurrentMode: () => void;
  onResetAll: () => void;
}

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow({ id, label, description, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <label htmlFor={id} className="block cursor-pointer text-sm font-bold text-white">
          {label}
        </label>
        <p className="text-xs text-neutral-400">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
          checked
            ? 'border-white bg-white'
            : 'border-neutral-700 bg-[#262626]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full shadow transition-transform duration-200 ${
            checked ? 'translate-x-5.5 bg-black' : 'translate-x-1 bg-white'
          }`}
        />
      </button>
    </div>
  );
}

interface ModeVideoWallpaperCardProps {
  modeId: WorkspaceMode;
  video: SavedModeVideo | null;
  selected: boolean;
  onSelect: () => void;
  onUploadForSlot: () => void;
}

function ModeVideoWallpaperCard({
  modeId,
  video,
  selected,
  onSelect,
  onUploadForSlot,
}: ModeVideoWallpaperCardProps) {
  const meta = MODE_THEMES[modeId];
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!video) {
      setPreviewSrc(null);
      return;
    }
    let cancelled = false;
    let objectUrl: string | null = null;

    if (video.customVideoId) {
      loadCustomVideoBlob(video.customVideoId)
        .then((blob) => {
          if (cancelled) return;
          if (blob) {
            objectUrl = URL.createObjectURL(blob);
            setPreviewSrc(objectUrl);
          } else {
            setPreviewSrc(video.customVideoUrl ?? null);
          }
        })
        .catch(() => {
          if (!cancelled) setPreviewSrc(video.customVideoUrl ?? null);
        });
    } else if (video.customVideoUrl) {
      setPreviewSrc(video.customVideoUrl);
    } else {
      setPreviewSrc(null);
    }

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [video?.customVideoId, video?.customVideoUrl]);

  const isVideoEntry = Boolean(video && (video.customVideoId || video.customVideoUrl));
  const imagePreviewSrc = !isVideoEntry
    ? (video?.customImageDataUrl ?? video?.customImageUrl ?? null)
    : null;
  const hasMedia = hasSavedModeMedia(video);
  const subtitle = hasMedia
    ? (video?.customVideoName ??
      video?.customImageName ??
      (isVideoEntry ? 'Default video wallpaper' : 'Default image wallpaper'))
    : 'Upload video or image to set default';

  return (
    <div
      data-testid={`mode-wallpaper-card-${modeId}`}
      className={`group flex items-center gap-2 overflow-hidden rounded-xl border p-2 text-left transition-colors ${
        selected
          ? 'border-white bg-[#1c1c1c]'
          : 'border-neutral-800 bg-[#141414] hover:border-neutral-600 hover:bg-[#191919]'
      }`}
    >
      <button
        type="button"
        onClick={hasMedia ? onSelect : onUploadForSlot}
        className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-lg"
      >
        <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-neutral-800 bg-[#0a0a0a]">
          {previewSrc ? (
            <video
              src={previewSrc}
              muted
              loop
              autoPlay
              playsInline
              className="h-full w-full object-cover"
            />
          ) : imagePreviewSrc ? (
            <img
              src={imagePreviewSrc}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#1c1c1c] text-neutral-300">
              <ModeLogoIcon mode={modeId} className="h-4 w-4" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <ModeLogoIcon mode={modeId} className="h-3.5 w-3.5 shrink-0 text-white" />
            <p className="truncate text-xs font-bold text-white">{meta.label} wallpaper</p>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-neutral-400">{subtitle}</p>
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1.5 pr-0.5">
        {selected ? (
          <span
            title="Locked default active"
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-black"
          >
            <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
          </span>
        ) : hasMedia ? (
          <span
            title="Locked default — click to restore"
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-neutral-700 bg-[#181818] text-neutral-400"
          >
            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
          </span>
        ) : (
          <button
            type="button"
            onClick={onUploadForSlot}
            className="rounded-md border border-neutral-700 bg-[#1f1f1f] px-2 py-0.5 text-[10px] font-bold text-neutral-200 hover:border-white hover:text-white"
          >
            Upload
          </button>
        )}
      </div>
    </div>
  );
}

export function SettingsDrawer({
  open,
  initialView = 'home',
  settings,
  storageError,
  onClose,
  onEnterCustomizeMode,
  onResetInterfaceLayout,
  onToggleSyncLayoutAcrossModes,
  onUpdateSettings,
  onUpdateActiveBackground,
  onResetCurrentMode,
  onResetAll,
}: SettingsDrawerProps) {
  const activeMode = settings.activeMode;
  const activeBackground = settings.backgroundsByMode[activeMode];
  const theme = MODE_THEMES[activeMode];

  const [activeView, setActiveView] = useState<SettingsView>(initialView);
  const [customUrlInput, setCustomUrlInput] = useState(
    activeBackground.customVideoUrl ?? activeBackground.customImageUrl ?? '',
  );
  const [videoUploading, setVideoUploading] = useState(false);
  const [uploadTargetMode, setUploadTargetMode] = useState<WorkspaceMode | null>(null);
  const [bgError, setBgError] = useState<string | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setActiveView(initialView);
    }
  }, [open, initialView]);

  useEffect(() => {
    setCustomUrlInput(activeBackground.customVideoUrl ?? activeBackground.customImageUrl ?? '');
    setBgError(null);
  }, [activeMode, activeBackground.customImageUrl, activeBackground.customVideoUrl]);

  useEffect(() => {
    if (!open) {
      setConfirmResetAll(false);
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleWallpaperUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBgError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1920, 0.82);
      const hasDefault = hasSavedModeMedia(settings.savedModeVideos[activeMode]);
      if (!hasDefault) {
        onUpdateSettings((prev) => {
          const nextActiveBg = {
            ...prev.backgroundsByMode[activeMode],
            mode: 'custom' as const,
            customImageDataUrl: dataUrl,
            customImageUrl: undefined,
            customVideoId: undefined,
            customVideoUrl: undefined,
            customVideoName: undefined,
          };
          if (hasSavedModeMedia(prev.savedModeVideos[activeMode])) {
            return {
              ...prev,
              backgroundsByMode: {
                ...prev.backgroundsByMode,
                [activeMode]: nextActiveBg,
              },
            };
          }
          return {
            ...prev,
            savedModeVideos: {
              ...prev.savedModeVideos,
              [activeMode]: {
                customImageDataUrl: dataUrl,
                customImageName: file.name,
              },
            },
            backgroundsByMode: {
              ...prev.backgroundsByMode,
              [activeMode]: nextActiveBg,
            },
          };
        });
      } else {
        // Active mode default is permanently locked — save uploaded image as active background only
        onUpdateActiveBackground({
          mode: 'custom',
          customImageDataUrl: dataUrl,
          customImageUrl: undefined,
          customVideoId: undefined,
          customVideoUrl: undefined,
          customVideoName: undefined,
        });
      }
    } catch (err) {
      setBgError(err instanceof Error ? err.message : 'Unable to upload wallpaper.');
    } finally {
      event.target.value = '';
    }
  };

  const getModeVideoEntry = (modeId: WorkspaceMode): SavedModeVideo | null => {
    const saved = settings.savedModeVideos[modeId];
    if (saved && hasSavedModeMedia(saved)) {
      return saved;
    }
    const modeBg = settings.backgroundsByMode[modeId];
    if (modeBg.mode === 'video' && (modeBg.customVideoId || modeBg.customVideoUrl)) {
      return {
        customVideoId: modeBg.customVideoId,
        customVideoUrl: modeBg.customVideoUrl,
        customVideoName: modeBg.customVideoName,
      };
    }
    if (modeBg.mode === 'custom' && (modeBg.customImageDataUrl || modeBg.customImageUrl)) {
      return {
        customImageDataUrl: modeBg.customImageDataUrl,
        customImageUrl: modeBg.customImageUrl,
        customImageName: modeBg.customImageUrl ? undefined : `${MODE_THEMES[modeId].label} wallpaper`,
      };
    }
    return null;
  };

  const isVideoIdProtectedOrInUse = (
    videoId: string,
    ignoreActiveModeBg: WorkspaceMode,
  ): boolean => {
    if (isProtectedDefaultVideoId(videoId, settings.savedModeVideos)) {
      return true;
    }
    for (const m of MODE_ORDER) {
      if (m !== ignoreActiveModeBg && settings.backgroundsByMode[m].customVideoId === videoId) {
        return true;
      }
    }
    return false;
  };

  const handleVideoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const explicitSlotMode = uploadTargetMode;
    setUploadTargetMode(null);
    if (!file) return;
    setBgError(null);

    const targetMode = explicitSlotMode ?? activeMode;
    const isTargetDefaultLocked = hasSavedModeMedia(settings.savedModeVideos[targetMode]);

    // Allow initial write-once image upload only when target mode has no locked default yet
    if (file.type.startsWith('image/') && explicitSlotMode !== null && !isTargetDefaultLocked) {
      try {
        const dataUrl = await compressImageFileToDataUrl(file, 1920, 0.82);
        onUpdateSettings((prev) => {
          if (hasSavedModeMedia(prev.savedModeVideos[explicitSlotMode])) return prev;
          return {
            ...prev,
            savedModeVideos: {
              ...prev.savedModeVideos,
              [explicitSlotMode]: {
                customImageDataUrl: dataUrl,
                customImageName: file.name,
              },
            },
            backgroundsByMode: {
              ...prev.backgroundsByMode,
              [explicitSlotMode]: {
                ...prev.backgroundsByMode[explicitSlotMode],
                mode: 'custom',
                customImageDataUrl: dataUrl,
                customImageUrl: undefined,
                customVideoId: undefined,
                customVideoUrl: undefined,
                customVideoName: undefined,
              },
            },
          };
        });
      } catch (err) {
        setBgError(err instanceof Error ? err.message : 'Unable to save image background.');
      } finally {
        event.target.value = '';
      }
      return;
    }

    if (!isSupportedVideoFile(file)) {
      setBgError('Please select a valid video (MP4, WebM, MOV, or OGG).');
      event.target.value = '';
      return;
    }

    setVideoUploading(true);
    try {
      // Write-once lock: only populate savedModeVideos if this mode does NOT already have a locked default
      const settingInitialDefault = !isTargetDefaultLocked;
      const videoKey = settingInitialDefault
        ? `video-${targetMode}-${Date.now()}`
        : `temp-video-${activeMode}-${Date.now()}`;
      const previousTempId =
        !settingInitialDefault &&
        activeBackground.customVideoId &&
        isTemporaryUploadedBackground(activeBackground, settings.savedModeVideos)
          ? activeBackground.customVideoId
          : undefined;

      await saveCustomVideoBlob(videoKey, file);

      if (settingInitialDefault) {
        const newVideoEntry: SavedModeVideo = {
          customVideoId: videoKey,
          customVideoName: file.name,
          customVideoUrl: undefined,
        };

        onUpdateSettings((prev) => {
          if (hasSavedModeMedia(prev.savedModeVideos[targetMode])) {
            return {
              ...prev,
              backgroundsByMode: {
                ...prev.backgroundsByMode,
                [activeMode]: {
                  ...prev.backgroundsByMode[activeMode],
                  mode: 'video',
                  customVideoId: videoKey,
                  customVideoName: file.name,
                  customVideoUrl: undefined,
                  customImageDataUrl: undefined,
                  customImageUrl: undefined,
                },
              },
            };
          }
          return {
            ...prev,
            savedModeVideos: {
              ...prev.savedModeVideos,
              [targetMode]: newVideoEntry,
            },
            backgroundsByMode: {
              ...prev.backgroundsByMode,
              [targetMode]: {
                ...prev.backgroundsByMode[targetMode],
                mode: 'video',
                customVideoId: videoKey,
                customVideoName: file.name,
                customVideoUrl: undefined,
                customImageDataUrl: undefined,
                customImageUrl: undefined,
              },
            },
          };
        });
      } else {
        // Active mode default is permanently locked — save custom uploaded video separately without touching savedModeVideos
        onUpdateActiveBackground({
          mode: 'video',
          customVideoId: videoKey,
          customVideoName: file.name,
          customVideoUrl: undefined,
          customImageDataUrl: undefined,
          customImageUrl: undefined,
        });

        if (previousTempId && !isVideoIdProtectedOrInUse(previousTempId, activeMode)) {
          await deleteCustomVideoBlob(previousTempId);
        }
      }
    } catch (err) {
      setBgError(err instanceof Error ? err.message : 'Unable to save video background.');
    } finally {
      setVideoUploading(false);
      event.target.value = '';
    }
  };

  const handleRemoveTemporaryUpload = async () => {
    const tempVideoId =
      activeBackground.mode === 'video' &&
      activeBackground.customVideoId &&
      isTemporaryUploadedBackground(activeBackground, settings.savedModeVideos)
        ? activeBackground.customVideoId
        : undefined;

    // Always restore this mode's permanently locked default wallpaper — never touch savedModeVideos
    onUpdateActiveBackground(
      resolveBackgroundAfterRemovingUpload(activeMode, settings.savedModeVideos),
    );

    if (tempVideoId && !isVideoIdProtectedOrInUse(tempVideoId, activeMode)) {
      await deleteCustomVideoBlob(tempVideoId);
    }
  };

  const handleApplyWallpaperUrl = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = customUrlInput.trim();
    if (!isLikelyUrl(trimmed)) {
      setBgError('Enter a valid image or video URL starting with https://');
      return;
    }
    const normalized = normalizeUrl(trimmed);
    setBgError(null);
    const hasDefault = hasSavedModeMedia(settings.savedModeVideos[activeMode]);
    if (isVideoUrl(normalized)) {
      if (!hasDefault) {
        onUpdateSettings((prev) => {
          const nextActiveBg = {
            ...prev.backgroundsByMode[activeMode],
            mode: 'video' as const,
            customVideoUrl: normalized,
            customVideoId: undefined,
            customVideoName: undefined,
            customImageDataUrl: undefined,
            customImageUrl: undefined,
          };
          if (hasSavedModeMedia(prev.savedModeVideos[activeMode])) {
            return {
              ...prev,
              backgroundsByMode: {
                ...prev.backgroundsByMode,
                [activeMode]: nextActiveBg,
              },
            };
          }
          return {
            ...prev,
            savedModeVideos: {
              ...prev.savedModeVideos,
              [activeMode]: {
                customVideoUrl: normalized,
                customVideoId: undefined,
                customVideoName: undefined,
              },
            },
            backgroundsByMode: {
              ...prev.backgroundsByMode,
              [activeMode]: nextActiveBg,
            },
          };
        });
      } else {
        onUpdateActiveBackground({
          mode: 'video',
          customVideoUrl: normalized,
          customVideoId: undefined,
          customVideoName: undefined,
          customImageDataUrl: undefined,
          customImageUrl: undefined,
        });
      }
      return;
    }
    if (!hasDefault) {
      onUpdateSettings((prev) => {
        const nextActiveBg = {
          ...prev.backgroundsByMode[activeMode],
          mode: 'custom' as const,
          customImageUrl: normalized,
          customImageDataUrl: undefined,
          customVideoId: undefined,
          customVideoUrl: undefined,
          customVideoName: undefined,
        };
        if (hasSavedModeMedia(prev.savedModeVideos[activeMode])) {
          return {
            ...prev,
            backgroundsByMode: {
              ...prev.backgroundsByMode,
              [activeMode]: nextActiveBg,
            },
          };
        }
        return {
          ...prev,
          savedModeVideos: {
            ...prev.savedModeVideos,
            [activeMode]: {
              customImageUrl: normalized,
            },
          },
          backgroundsByMode: {
            ...prev.backgroundsByMode,
            [activeMode]: nextActiveBg,
          },
        };
      });
      return;
    }
    onUpdateActiveBackground({
      mode: 'custom',
      customImageUrl: normalized,
      customImageDataUrl: undefined,
      customVideoId: undefined,
      customVideoUrl: undefined,
      customVideoName: undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        data-testid="settings-drawer-panel"
        className="settings-mono nocturne-scroll flex h-full w-full max-w-[400px] flex-col overflow-y-auto border-l border-neutral-800 bg-[#0a0a0a] p-6 text-white shadow-[0_0_60px_rgba(0,0,0,0.85)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
          <div className="flex min-w-0 items-center gap-2.5">
            {activeView !== 'home' && (
              <button
                type="button"
                onClick={() => setActiveView('home')}
                aria-label="Back to settings"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-800 bg-[#141414] text-neutral-300 transition-colors hover:border-neutral-600 hover:bg-[#1f1f1f] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <div className="min-w-0">
              <h2
                id="settings-drawer-title"
                className="truncate text-lg font-bold tracking-tight text-white"
              >
                {activeView === 'clock'
                  ? 'Clock settings'
                  : activeView === 'theme-color'
                    ? 'Mode theme color'
                    : activeView === 'appearance'
                      ? 'Wallpapers & workspace'
                      : 'Settings'}
              </h2>
              <p className="truncate text-xs text-neutral-400">
                {activeView === 'clock'
                  ? 'Choose your clock style, color & display options'
                  : activeView === 'theme-color'
                    ? 'Customize logo, PM, date & accents per mode'
                    : activeView === 'appearance'
                      ? `Customizing ${theme.label} mode & workspace`
                      : `${theme.label} mode`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-[#1f1f1f] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {storageError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-neutral-600 bg-[#171717] px-3.5 py-2.5 text-xs text-neutral-100"
          >
            {storageError}
          </div>
        )}

        {activeView === 'home' && (
          <SettingsHomeView
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            onToggleSyncLayoutAcrossModes={onToggleSyncLayoutAcrossModes}
            onOpenClockSettings={() => setActiveView('clock')}
            onOpenThemeColorSettings={() => setActiveView('theme-color')}
            onEnterCustomizeMode={onEnterCustomizeMode}
            onOpenAppearanceSettings={() => setActiveView('appearance')}
            onResetInterfaceLayout={onResetInterfaceLayout}
          />
        )}

        {activeView === 'clock' && (
          <ClockSettingsView settings={settings} onUpdateSettings={onUpdateSettings} />
        )}

        {activeView === 'theme-color' && (
          <ModeThemeColorView settings={settings} onUpdateSettings={onUpdateSettings} />
        )}

        {activeView === 'appearance' && (
          <div className="mt-6 space-y-7 pb-6">
            {/* 1. Workspace Mode & Greeting */}
            <section aria-labelledby="settings-mode-heading">
              <h3 id="settings-mode-heading" className="text-xs font-bold text-white">
                Workspace mode
              </h3>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {MODE_ORDER.map((modeId) => {
                  const meta = MODE_THEMES[modeId];
                  const selected = activeMode === modeId;
                  return (
                    <button
                      key={modeId}
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          activeMode: modeId as WorkspaceMode,
                        }))
                      }
                      className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                        selected
                          ? 'border-white bg-white text-black'
                          : 'border-neutral-800 bg-[#141414] text-neutral-300 hover:border-neutral-600 hover:bg-[#1c1c1c] hover:text-white'
                      }`}
                    >
                      <ModeLogoIcon mode={modeId} className="h-[18px] w-[18px]" />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <label htmlFor="settings-name-input" className="block text-xs font-bold text-white">
                  Display name (optional)
                </label>
                <input
                  id="settings-name-input"
                  type="text"
                  value={settings.userName}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      userName: e.target.value,
                    }))
                  }
                  placeholder="Boss (shown in search bar)"
                  className="mt-1.5 w-full rounded-xl border border-neutral-800 bg-[#141414] px-3.5 py-2 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
                />
              </div>
            </section>

            {/* 2. Background & Wallpaper Studio */}
            <section aria-labelledby="settings-bg-heading" className="border-t border-neutral-800 pt-6">
              <div className="flex items-center justify-between">
                <h3 id="settings-bg-heading" className="text-xs font-bold text-white">
                  {theme.label} background
                </h3>
                <span className="text-[11px] text-neutral-400">Saved per mode</span>
              </div>

              {/* Mode Custom Video Wallpapers (Only the 3 Mode Wallpapers) */}
              <p className="mt-3 text-[11px] font-bold text-neutral-400">Mode wallpapers</p>
              <div className="mt-2 grid grid-cols-1 gap-2" data-testid="mode-wallpapers-list">
                {MODE_ORDER.map((modeId) => {
                  const mediaEntry = getModeVideoEntry(modeId);
                  const isSelected = isSameModeDefaultBackground(activeBackground, mediaEntry);

                  return (
                    <ModeVideoWallpaperCard
                      key={modeId}
                      modeId={modeId}
                      video={mediaEntry}
                      selected={isSelected}
                      onSelect={() => {
                        if (!mediaEntry) return;
                        onUpdateActiveBackground(buildBackgroundPatchFromSavedModeMedia(mediaEntry));
                      }}
                      onUploadForSlot={() => {
                        setUploadTargetMode(modeId);
                        videoInputRef.current?.click();
                      }}
                    />
                  );
                })}
              </div>

              {/* Upload custom image or looping video background */}
              <div className="mt-3.5 space-y-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleWallpaperUpload}
                  className="hidden"
                />
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/ogg,video/*,image/*"
                  onChange={handleVideoUpload}
                  className="hidden"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-800 bg-[#141414] px-3 py-2.5 text-xs font-bold text-white transition-colors hover:border-neutral-600 hover:bg-[#1f1f1f]"
                  >
                    <Upload className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                    <span>Upload image</span>
                  </button>
                  <button
                    type="button"
                    disabled={videoUploading}
                    onClick={() => videoInputRef.current?.click()}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-neutral-800 bg-[#141414] px-3 py-2.5 text-xs font-bold text-white transition-colors hover:border-neutral-600 hover:bg-[#1f1f1f] disabled:opacity-50"
                  >
                    {videoUploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-white" aria-hidden="true" />
                    ) : (
                      <Video className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                    )}
                    <span>{videoUploading ? 'Saving…' : 'Upload video'}</span>
                  </button>
                </div>

                {isTemporaryUploadedBackground(activeBackground, settings.savedModeVideos) && (
                  <div
                    data-testid="temporary-upload-bar"
                    className="flex items-center justify-between gap-2 rounded-xl border border-neutral-700 bg-[#181818] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {activeBackground.mode === 'video' ? (
                        <Video className="h-3.5 w-3.5 shrink-0 text-white" aria-hidden="true" />
                      ) : (
                        <ImageIcon className="h-3.5 w-3.5 shrink-0 text-white" aria-hidden="true" />
                      )}
                      <span className="truncate text-xs font-bold text-white">
                        {activeBackground.mode === 'video'
                          ? (activeBackground.customVideoName ??
                            activeBackground.customVideoUrl ??
                            'Custom uploaded video')
                          : (activeBackground.customImageUrl ?? 'Custom uploaded image')}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        data-testid="restore-mode-default-button"
                        onClick={() => void handleRemoveTemporaryUpload()}
                        className="rounded-md bg-white px-2 py-1 text-[10px] font-bold text-black transition-colors hover:bg-neutral-200 whitespace-nowrap"
                      >
                        Use default
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRemoveTemporaryUpload()}
                        aria-label="Remove uploaded wallpaper and restore mode default"
                        title="Remove upload and restore default wallpaper"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-neutral-300 transition-colors hover:bg-[#2a2a2a] hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                <form onSubmit={handleApplyWallpaperUrl} className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Link2
                      className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={customUrlInput}
                      onChange={(e) => {
                        setCustomUrlInput(e.target.value);
                        if (bgError) setBgError(null);
                      }}
                      placeholder="Paste image or video URL (.mp4/.webm)"
                      aria-label="Custom wallpaper image or video URL"
                      className="w-full rounded-xl border border-neutral-800 bg-[#141414] py-2 pr-3 pl-8 text-xs text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-neutral-700 bg-[#1c1c1c] px-3 text-xs font-bold text-white transition-colors hover:border-white hover:bg-white hover:text-black whitespace-nowrap"
                  >
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Apply</span>
                  </button>
                </form>

                {bgError && (
                  <p role="alert" className="text-xs text-neutral-200">
                    {bgError}
                  </p>
                )}
              </div>

              {/* Sliders: Brightness, Blur, Overlay Opacity */}
              <div className="mt-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="slider-brightness" className="text-neutral-200">
                      Brightness
                    </label>
                    <span className="tabular-nums text-neutral-400">
                      {activeBackground.brightness}%
                    </span>
                  </div>
                  <input
                    id="slider-brightness"
                    type="range"
                    min={30}
                    max={130}
                    value={activeBackground.brightness}
                    onChange={(e) =>
                      onUpdateActiveBackground({ brightness: Number(e.target.value) })
                    }
                    className="mt-2 w-full"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="slider-blur" className="text-neutral-200">
                      Background blur
                    </label>
                    <span className="tabular-nums text-neutral-400">
                      {activeBackground.blur}px
                    </span>
                  </div>
                  <input
                    id="slider-blur"
                    type="range"
                    min={0}
                    max={24}
                    value={activeBackground.blur}
                    onChange={(e) => onUpdateActiveBackground({ blur: Number(e.target.value) })}
                    className="mt-2 w-full"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="slider-overlay" className="text-neutral-200">
                      Overlay opacity
                    </label>
                    <span className="tabular-nums text-neutral-400">
                      {activeBackground.overlayOpacity}%
                    </span>
                  </div>
                  <input
                    id="slider-overlay"
                    type="range"
                    min={0}
                    max={85}
                    value={activeBackground.overlayOpacity}
                    onChange={(e) =>
                      onUpdateActiveBackground({ overlayOpacity: Number(e.target.value) })
                    }
                    className="mt-2 w-full"
                  />
                </div>
              </div>
            </section>

            {/* 3. Layout & Visibility */}
            <section aria-labelledby="settings-layout-heading" className="border-t border-neutral-800 pt-6">
              <h3 id="settings-layout-heading" className="text-xs font-bold text-white">
                Layout & visibility
              </h3>
              <div className="mt-2 divide-y divide-neutral-800">
                <ToggleRow
                  id="toggle-shortcuts"
                  label="Show shortcuts drawer"
                  description="Show the edge arrow tab to pop out your mode shortcuts"
                  checked={settings.showShortcuts}
                  onChange={(val) =>
                    onUpdateSettings((prev) => ({ ...prev, showShortcuts: val }))
                  }
                />
                <ToggleRow
                  id="toggle-bookmarks"
                  label="Show bookmarks"
                  description="Display the quick bookmarks bar at the top"
                  checked={settings.showBookmarks}
                  onChange={(val) =>
                    onUpdateSettings((prev) => ({ ...prev, showBookmarks: val }))
                  }
                />
                <ToggleRow
                  id="toggle-ai-dock"
                  label="Show AI launcher"
                  description="Spherical AI button in the bottom-left corner for quick AI access"
                  checked={settings.showAiDock}
                  onChange={(val) => onUpdateSettings((prev) => ({ ...prev, showAiDock: val }))}
                />
                <ToggleRow
                  id="toggle-seconds"
                  label="Show clock seconds"
                  description="Include live ticking seconds on the digital clock"
                  checked={settings.showSeconds}
                  onChange={(val) => onUpdateSettings((prev) => ({ ...prev, showSeconds: val }))}
                />
                {activeMode === 'gaming' && (
                  <ToggleRow
                    id="toggle-gaming-news"
                    label="Show gaming news"
                    description="Display the live rotating gaming news ticker and full feed"
                    checked={settings.showGamingNews}
                    onChange={(val) =>
                      onUpdateSettings((prev) => ({ ...prev, showGamingNews: val }))
                    }
                  />
                )}
                <ToggleRow
                  id="toggle-recent-sites"
                  label="Show recently visited sites"
                  description="Display the mode-specific recently visited sites button under the search bar"
                  checked={settings.showRecentSites}
                  onChange={(val) =>
                    onUpdateSettings((prev) => ({ ...prev, showRecentSites: val }))
                  }
                />
                <ToggleRow
                  id="toggle-clipboard-history"
                  label="Show clipboard history"
                  description="Display the shared copied text history button across every mode"
                  checked={settings.showClipboardHistory}
                  onChange={(val) =>
                    onUpdateSettings((prev) => ({ ...prev, showClipboardHistory: val }))
                  }
                />
                <ToggleRow
                  id="toggle-sync-layout-modes"
                  label="Lock layout & widgets across modes"
                  description="Keep draggable positions and added widgets (like To-Do) shared across Working, Gaming, and Chill"
                  checked={settings.syncLayoutAcrossModes}
                  onChange={(val) => onToggleSyncLayoutAcrossModes(val)}
                />
                <ToggleRow
                  id="toggle-focus"
                  label="Minimal focus mode"
                  description="Hide shortcuts, bookmarks, and AI launcher for zero distractions"
                  checked={settings.focusMode}
                  onChange={(val) => onUpdateSettings((prev) => ({ ...prev, focusMode: val }))}
                />
              </div>
            </section>

            {/* 4. Reset Controls */}
            <section className="border-t border-neutral-800 pt-6">
              <h3 className="text-xs font-bold text-white">Reset</h3>
              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onResetCurrentMode}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-800 bg-[#141414] px-3 py-2 text-xs font-bold text-neutral-200 transition-colors hover:border-neutral-600 hover:bg-[#1f1f1f] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset {theme.label} mode defaults</span>
                </button>

                {!confirmResetAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-700 bg-[#0f0f0f] px-3 py-2 text-xs font-bold text-neutral-300 transition-colors hover:border-white hover:bg-[#1c1c1c] hover:text-white"
                  >
                    <span>Reset entire dashboard</span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-white/40 bg-[#181818] p-2.5">
                    <span className="text-xs font-bold text-white">Reset all modes?</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmResetAll(false)}
                        className="rounded-lg px-2.5 py-1 text-xs text-neutral-300 hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onResetAll();
                          setConfirmResetAll(false);
                        }}
                        className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-black hover:bg-neutral-200"
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </aside>
    </div>
  );
}
