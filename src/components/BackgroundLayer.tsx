import { useEffect, useState } from 'react';
import { BUNDLED_MODE_VIDEOS } from '../data/bundledVideos';
import { MODE_THEMES } from '../data/defaults';
import type { BackgroundSettings, ModeThemeMeta, WorkspaceMode } from '../types/dashboard';
import { loadCustomVideoBlob } from '../utils/videoStorage';

interface BackgroundLayerProps {
  background: BackgroundSettings;
  activeMode: WorkspaceMode;
  theme?: ModeThemeMeta;
}

export function resolveWallpaperSrc(background: BackgroundSettings): string | null {
  if (background.mode === 'custom') {
    if (background.customImageDataUrl) return background.customImageDataUrl;
    if (background.customImageUrl) return background.customImageUrl;
  }
  return null;
}

export function BackgroundLayer({
  background,
  activeMode,
  theme: customTheme,
}: BackgroundLayerProps) {
  const isVideo = background.mode === 'video';
  const defaultModeVideoUrl = BUNDLED_MODE_VIDEOS[activeMode].url;
  const imageSrc = resolveWallpaperSrc(background);
  const [imageError, setImageError] = useState(false);
  const [videoSrc, setVideoSrc] = useState<string | null>(() =>
    isVideo && !background.customVideoId
      ? (background.customVideoUrl ?? defaultModeVideoUrl)
      : null,
  );
  const [videoError, setVideoError] = useState(false);
  const theme = customTheme ?? MODE_THEMES[activeMode];

  useEffect(() => {
    setImageError(false);
  }, [imageSrc]);

  useEffect(() => {
    if (!isVideo) {
      setVideoSrc(null);
      setVideoError(false);
      return;
    }

    let cancelled = false;
    let createdObjectUrl: string | null = null;
    setVideoError(false);

    if (background.customVideoId) {
      loadCustomVideoBlob(background.customVideoId)
        .then((blob) => {
          if (cancelled) return;
          if (!blob) {
            setVideoSrc(background.customVideoUrl ?? defaultModeVideoUrl);
            return;
          }
          createdObjectUrl = URL.createObjectURL(blob);
          setVideoSrc(createdObjectUrl);
        })
        .catch(() => {
          if (!cancelled) {
            setVideoSrc(background.customVideoUrl ?? defaultModeVideoUrl);
          }
        });
    } else {
      setVideoSrc(background.customVideoUrl ?? defaultModeVideoUrl);
    }

    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [isVideo, background.customVideoId, background.customVideoUrl, defaultModeVideoUrl]);

  const showCustomImage = !isVideo && Boolean(imageSrc) && !imageError;
  const effectiveVideoSrc = showCustomImage
    ? null
    : videoError
      ? defaultModeVideoUrl
      : (videoSrc ?? (isVideo && background.customVideoId ? null : defaultModeVideoUrl));
  const showVideo = !showCustomImage && Boolean(effectiveVideoSrc);
  const scaleForBlur = background.blur > 0 ? 1.06 : 1;
  const hasFilter = background.brightness !== 100 || background.blur > 0;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050812]"
      data-background-mode={showCustomImage ? 'custom' : 'video'}
      aria-hidden="true"
    >
      {/* Looping mode video wallpaper or user-uploaded custom image */}
      {showVideo && effectiveVideoSrc ? (
        <video
          key={effectiveVideoSrc}
          src={effectiveVideoSrc}
          data-testid="custom-background-video"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onError={() => {
            if (effectiveVideoSrc !== defaultModeVideoUrl) {
              setVideoError(true);
            }
          }}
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
      ) : showCustomImage && imageSrc ? (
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
      ) : null}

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
          background: showVideo
            ? `radial-gradient(ellipse 52% 32% at 50% 48%, rgba(4, 7, 16, 0.2), transparent 70%), linear-gradient(180deg, rgba(4, 7, 16, 0.34) 0%, rgba(4, 7, 16, 0.02) 45%, rgba(4, 7, 16, 0.38) 100%)`
            : `radial-gradient(ellipse 68% 46% at 50% 0%, ${theme.accentGlowRgba}, transparent 68%), linear-gradient(180deg, rgba(4, 7, 16, 0.56) 0%, rgba(4, 7, 16, 0.12) 40%, rgba(4, 7, 16, 0.68) 100%)`,
        }}
      />
    </div>
  );
}
