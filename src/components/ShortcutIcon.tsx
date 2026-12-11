import {
  BookOpen,
  Box,
  Code2,
  Crosshair,
  Film,
  Folder,
  Gamepad2,
  Globe,
  GraduationCap,
  Mail,
  MessageSquare,
  Music,
  Play,
  Presentation,
  ShoppingBag,
  Sparkles,
  Tv,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ShortcutGlyphId, ShortcutItem } from '../types/dashboard';
import { getFaviconUrl } from '../utils/search';

interface ShortcutIconProps {
  shortcut: Pick<ShortcutItem, 'name' | 'url' | 'customIcon' | 'glyph' | 'accent'>;
  size?: 'sm' | 'md';
}

const GLYPH_MAP: Record<ShortcutGlyphId, typeof Globe> = {
  globe: Globe,
  shopping: ShoppingBag,
  wrench: Wrench,
  sparkles: Sparkles,
  play: Play,
  presentation: Presentation,
  crosshair: Crosshair,
  gamepad: Gamepad2,
  graduation: GraduationCap,
  box: Box,
  film: Film,
  music: Music,
  mail: Mail,
  code: Code2,
  folder: Folder,
  book: BookOpen,
  tv: Tv,
  message: MessageSquare,
};

export function ShortcutIcon({ shortcut, size = 'md' }: ShortcutIconProps) {
  const autoFavicon = getFaviconUrl(shortcut.url);
  const primarySrc = shortcut.customIcon?.trim() || autoFavicon;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    setFailedSrc(null);
  }, [primarySrc]);

  const showImage = Boolean(primarySrc && failedSrc !== primarySrc);
  const Glyph = GLYPH_MAP[shortcut.glyph ?? 'globe'] ?? Globe;
  const accent = shortcut.accent ?? '#38bdf8';

  const containerSize = size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-11 w-11 rounded-xl';
  const imgSize = size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';
  const glyphSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-slate-900/75 ring-1 ring-white/10 transition-transform duration-200 ${containerSize}`}
    >
      {showImage && primarySrc ? (
        <img
          src={primarySrc}
          alt={`${shortcut.name} icon`}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(primarySrc)}
          className={`${imgSize} rounded object-contain`}
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center"
          style={{
            background: `radial-gradient(circle at 30% 25%, ${accent}28, rgba(15, 23, 42, 0.9))`,
          }}
        >
          <Glyph className={glyphSize} style={{ color: accent }} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
