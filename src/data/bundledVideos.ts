import type { SavedModeVideo, WorkspaceMode } from '../types/dashboard';

export interface BundledModeVideo {
  url: string;
  name: string;
}

const MODE_FILENAME_REGEX = /(?:^|\/)(working|gaming|chill)\.(mp4|webm|mov|m4v|ogv|ogg)$/i;

export function resolveBundledModeVideosFromMap(
  modules: Record<string, unknown>,
): Partial<Record<WorkspaceMode, BundledModeVideo>> {
  const result: Partial<Record<WorkspaceMode, BundledModeVideo>> = {};
  for (const [filePath, exported] of Object.entries(modules)) {
    if (typeof exported !== 'string' || !exported.trim()) continue;
    const match = MODE_FILENAME_REGEX.exec(filePath);
    if (!match) continue;
    const mode = match[1].toLowerCase() as WorkspaceMode;
    const filename = filePath.split('/').pop() ?? `${mode}.${match[2].toLowerCase()}`;
    if (!result[mode]) {
      result[mode] = {
        url: exported,
        name: filename,
      };
    }
  }
  return result;
}

export const BUNDLED_MODE_VIDEOS: Record<WorkspaceMode, BundledModeVideo> = {
  working: {
    url: './backgrounds/working.mp4',
    name: 'Working mode wallpaper.mp4',
  },
  gaming: {
    url: './backgrounds/gaming.mp4',
    name: 'Gaming mode wallpaper.mp4',
  },
  chill: {
    url: './backgrounds/chill.mp4',
    name: 'chill mode wallpaper.mp4',
  },
};

export function getBundledSavedModeVideos(): Record<WorkspaceMode, SavedModeVideo> {
  return {
    working: {
      customVideoUrl: BUNDLED_MODE_VIDEOS.working.url,
      customVideoName: BUNDLED_MODE_VIDEOS.working.name,
    },
    gaming: {
      customVideoUrl: BUNDLED_MODE_VIDEOS.gaming.url,
      customVideoName: BUNDLED_MODE_VIDEOS.gaming.name,
    },
    chill: {
      customVideoUrl: BUNDLED_MODE_VIDEOS.chill.url,
      customVideoName: BUNDLED_MODE_VIDEOS.chill.name,
    },
  };
}
