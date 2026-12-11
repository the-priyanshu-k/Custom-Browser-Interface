import { useEffect, useState } from 'react';
import { BUILT_IN_WALLPAPERS, MODE_THEMES } from '../data/defaults';
import type { BackgroundSettings, ModeThemeMeta, WorkspaceMode } from '../types/dashboard';
import { resolveLiveSceneId } from '../utils/liveScenes';
import { loadCustomVideoBlob } from '../utils/videoStorage';
import { LiveBackgroundCanvas } from './LiveBackgroundCanvas';

interface BackgroundLayerProps {
  background: BackgroundSettings;
  activeMode: WorkspaceMode;
  theme?: ModeThemeMeta;
}

export function resolveWallpaperSrc(background: BackgroundSettings): string {
  if (background.mode === 'custom') {
    if (background.customImageDataUrl) return background.customImageDataUrl;
    if (background.customImageUrl) return background.customImageUrl;
  }
  const preset =
    BUILT_IN_WALLPAPERS.find((item) => item.id === background.presetId) ?? BUILT_IN_WALLPAPERS[0];
  return preset.src;
}

export function BackgroundLayer({
  background,
  activeMode,
  theme: customTheme,
}: BackgroundLayerProps) {
  const isLive = background.mode === 'live';
  const isVideo = background.mode === 'video';
  const liveSceneId = resolveLiveSceneId(background, activeMode);
  const imageSrc = resolveWallpaperSrc(background);
  const [imageError, setImageError] = useState(false);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState<boolean>(
    () => isVideo && Boolean(background.customVideoId),
  );
  const [videoError, setVideoError] = useState(false);
  const theme = customTheme ?? MODE_THEMES[activeMode];

  useEffect(() => {
    setImageError(false);
  }, [imageSrc]);

  useEffect(() => {
    if (!isVideo) {
      setVideoSrc(null);
      setVideoLoading(false);
      setVideoError(false);
      return;
    }

    let cancelled = false;
    let createdObjectUrl: string | null = null;
    setVideoError(false);

    if (background.customVideoId) {
      setVideoLoading(true);
      loadCustomVideoBlob(background.customVideoId)
        .then((blob) => {
          if (cancelled) return;
          if (!blob) {
            setVideoSrc(background.customVideoUrl ?? null);
            setVideoLoading(false);
            return;
          }
          createdObjectUrl = URL.createObjectURL(blob);
          setVideoSrc(createdObjectUrl);
          setVideoLoading(false);
        })
        .catch(() => {
          if (!cancelled) {
            setVideoSrc(background.customVideoUrl ?? null);
            setVideoLoading(false);
          }
        });
    } else if (background.customVideoUrl) {
      setVideoSrc(background.customVideoUrl);
      setVideoLoading(false);
    } else {
      setVideoSrc(null);
      setVideoLoading(false);
    }

    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [isVideo, background.customVideoId, background.customVideoUrl]);

  const showVideo = isVideo && Boolean(videoSrc) && !videoError;
  const showLiveFallback = isLive || (isVideo && !videoLoading && !showVideo);
  const scaleForBlur = background.blur > 0 ? 1.06 : 1;
  const hasFilter = background.brightness !== 100 || background.blur > 0;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050812]"
      data-background-mode={background.mode}
      aria-hidden="true"
    >
      {/* Fallback midnight atmospheric gradient (only needed for static/custom image wallpapers) */}
      {!showLiveFallback && !showVideo && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% 15%, rgba(24, 52, 98, 0.45), rgba(5, 8, 18, 1) 75%)',
          }}
        />
      )}

      {/* Custom looping video, live animated canvas, or full-bleed static/custom wallpaper */}
      {showVideo && videoSrc ? (
        <video
          key={videoSrc}
          src={videoSrc}
          data-testid="custom-background-video"
          autoPlay
          loop
          muted
          playsInline
          onError={() => setVideoError(true)}
          className="absolute inset-0 h-full w-full object-cover object-center transition-[filter,transform,opacity] duration-500 ease-out"
          style={
            hasFilter
              ? {
                  filter: `brightness(${background.brightness}%) blur(${background.blur}px)`,
                  transform: `scale(${scaleForBlur})`,
                }
              : undefined
          }
        />
      ) : showLiveFallback ? (
        <LiveBackgroundCanvas
          sceneId={liveSceneId}
          brightness={background.brightness}
          blur={background.blur}
        />
      ) : (
        !imageError &&
        imageSrc && (
          <img
            src={imageSrc}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="absolute inset-0 h-full w-full object-cover object-center transition-[filter,transform,opacity] duration-500 ease-out"
            style={{
              filter: `brightness(${background.brightness}%) blur(${background.blur}px)`,
              transform: `scale(${scaleForBlur})`,
            }}
          />
        )
      )}

      {/* Controlled dark overlay opacity */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          backgroundColor: '#03060f',
          opacity: background.overlayOpacity / 100,
        }}
      />

      {/* Subtle cinematic vignette ensuring effortless clock & search contrast */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{
          background:
            showLiveFallback || showVideo
              ? `radial-gradient(ellipse 52% 32% at 50% 48%, rgba(4, 7, 16, 0.2), transparent 70%), linear-gradient(180deg, rgba(4, 7, 16, 0.34) 0%, rgba(4, 7, 16, 0.02) 45%, rgba(4, 7, 16, 0.38) 100%)`
              : `radial-gradient(ellipse 68% 46% at 50% 0%, ${theme.accentGlowRgba}, transparent 68%), linear-gradient(180deg, rgba(4, 7, 16, 0.56) 0%, rgba(4, 7, 16, 0.12) 40%, rgba(4, 7, 16, 0.68) 100%)`,
        }}
      />
    </div>
  );
}
