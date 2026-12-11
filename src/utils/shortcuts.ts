import type { ShortcutGlyphId, ShortcutItem } from '../types/dashboard';
import { isLikelyUrl, normalizeUrl } from './search';

export const REMOVED_DEFAULT_SHORTCUT_IDS = new Set([
  'work-image-to-3d',
  'work-ai-ppt',
  'work-i-am-neo',
  'game-deadshot',
  'game-online-games',
  'game-mod',
]);

export function pruneRemovedDefaultShortcuts(items: ShortcutItem[]): ShortcutItem[] {
  return items.filter((item) => !REMOVED_DEFAULT_SHORTCUT_IDS.has(item.id));
}

export interface ShortcutValidationResult {
  valid: boolean;
  nameError?: string;
  urlError?: string;
  iconError?: string;
  normalizedUrl: string;
}

export function validateShortcutInput(input: {
  name: string;
  url: string;
  customIcon?: string;
  allowEmptyUrl?: boolean;
}): ShortcutValidationResult {
  const name = input.name.trim();
  const rawUrl = input.url.trim();
  const customIcon = input.customIcon?.trim() ?? '';

  let nameError: string | undefined;
  let urlError: string | undefined;
  let iconError: string | undefined;
  let normalizedUrl = '';

  if (!name) {
    nameError = 'Enter a name for this shortcut.';
  } else if (name.length > 36) {
    nameError = 'Keep the shortcut name under 36 characters.';
  }

  if (!rawUrl) {
    if (!input.allowEmptyUrl) {
      urlError = 'Enter a website URL (for example, github.com).';
    }
  } else if (!isLikelyUrl(rawUrl)) {
    urlError = 'Enter a valid website address (for example, https://example.com).';
  } else {
    normalizedUrl = normalizeUrl(rawUrl);
  }

  if (customIcon) {
    const isDataImage = /^data:image\/(png|jpeg|jpg|webp|svg\+xml|gif|x-icon);base64,/i.test(
      customIcon,
    );
    const isHttpImage = /^https?:\/\/.+/i.test(customIcon);
    if (!isDataImage && !isHttpImage) {
      iconError = 'Icon must be a valid https:// URL or an uploaded image.';
    }
  }

  return {
    valid: !nameError && !urlError && !iconError,
    nameError,
    urlError,
    iconError,
    normalizedUrl,
  };
}

export function isShortcutPinned(item: ShortcutItem): boolean {
  return typeof item.pinnedOrder === 'number' && Number.isFinite(item.pinnedOrder);
}

export function sortShortcutsWithPins(list: ShortcutItem[]): ShortcutItem[] {
  const pinned: Array<{ item: ShortcutItem; index: number }> = [];
  const unpinned: ShortcutItem[] = [];

  list.forEach((item, index) => {
    if (isShortcutPinned(item)) {
      pinned.push({ item, index });
    } else {
      unpinned.push(item);
    }
  });

  pinned.sort((a, b) => {
    const diff = (a.item.pinnedOrder ?? 0) - (b.item.pinnedOrder ?? 0);
    return diff !== 0 ? diff : a.index - b.index;
  });

  return [...pinned.map((entry) => entry.item), ...unpinned];
}

export function toggleShortcutPin(list: ShortcutItem[], id: string): ShortcutItem[] {
  const target = list.find((item) => item.id === id);
  if (!target) return list;

  if (isShortcutPinned(target)) {
    const updated = list.map((item) =>
      item.id === id ? { ...item, pinnedOrder: undefined } : item,
    );
    return sortShortcutsWithPins(updated);
  }

  const maxOrder = list.reduce(
    (max, item) => (isShortcutPinned(item) ? Math.max(max, item.pinnedOrder!) : max),
    0,
  );

  const updated = list.map((item) =>
    item.id === id ? { ...item, pinnedOrder: maxOrder + 1 } : item,
  );
  return sortShortcutsWithPins(updated);
}

export function reorderShortcuts(
  list: ShortcutItem[],
  sourceId: string,
  targetId: string,
): ShortcutItem[] {
  if (sourceId === targetId) return list;
  const normalized = sortShortcutsWithPins(list);
  const fromIndex = normalized.findIndex((item) => item.id === sourceId);
  const toIndex = normalized.findIndex((item) => item.id === targetId);
  if (fromIndex === -1 || toIndex === -1) return list;

  const sourcePinned = isShortcutPinned(normalized[fromIndex]);
  const targetPinned = isShortcutPinned(normalized[toIndex]);
  if (sourcePinned !== targetPinned) {
    // Keep pinned and unpinned sections cleanly separated
    return normalized;
  }

  const next = [...normalized];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);

  if (sourcePinned) {
    let order = 1;
    return next.map((item) => (isShortcutPinned(item) ? { ...item, pinnedOrder: order++ } : item));
  }
  return next;
}

export function createShortcutItem(params: {
  name: string;
  url: string;
  customIcon?: string;
  glyph?: ShortcutGlyphId;
  accent?: string;
}): ShortcutItem {
  const id = `shortcut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    name: params.name.trim(),
    url: params.url.trim() ? normalizeUrl(params.url) : '',
    customIcon: params.customIcon?.trim() || undefined,
    glyph: params.glyph ?? 'globe',
    accent: params.accent ?? '#38bdf8',
  };
}

export function updateShortcutItem(
  list: ShortcutItem[],
  id: string,
  updates: Partial<Pick<ShortcutItem, 'name' | 'url' | 'customIcon' | 'glyph' | 'accent'>>,
): ShortcutItem[] {
  return list.map((item) => {
    if (item.id !== id) return item;
    return {
      ...item,
      name: updates.name !== undefined ? updates.name.trim() : item.name,
      url:
        updates.url !== undefined
          ? updates.url.trim()
            ? normalizeUrl(updates.url)
            : ''
          : item.url,
      customIcon:
        updates.customIcon !== undefined ? updates.customIcon.trim() || undefined : item.customIcon,
      glyph: updates.glyph ?? item.glyph,
      accent: updates.accent ?? item.accent,
    };
  });
}

export function removeShortcutItem(list: ShortcutItem[], id: string): ShortcutItem[] {
  return list.filter((item) => item.id !== id);
}
