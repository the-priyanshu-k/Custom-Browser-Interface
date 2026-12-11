import type { WorkspaceMode } from '../types/dashboard';

export const MODE_SEARCH_WORDS: Record<WorkspaceMode, readonly string[]> = {
  working: ['Notes', 'GitHub', 'Docs', 'Gmail', 'Calendar'],
  gaming: ['Steam', 'COD', 'Valorant', 'Minecraft', 'Twitch'],
  chill: ['Movies', 'Songs', 'Anime', 'Podcasts', 'Netflix'],
};

export const TYPEWRITER_TIMING = {
  typeMs: 95,
  holdMs: 1350,
  deleteMs: 55,
  gapMs: 280,
} as const;

export type TypewriterPhase = 'typing' | 'holding' | 'deleting' | 'gap';

export interface TypewriterState {
  wordIndex: number;
  charCount: number;
  phase: TypewriterPhase;
}

export function getModeSearchWords(mode: WorkspaceMode): readonly string[] {
  return MODE_SEARCH_WORDS[mode];
}

export function formatSearchPrefix(userName?: string): string {
  const trimmed = userName?.trim();
  const who = trimmed && trimmed.length > 0 ? trimmed : 'Boss';
  return `Hi ${who}, Search for `;
}

export function createInitialTypewriterState(): TypewriterState {
  return {
    wordIndex: 0,
    charCount: 0,
    phase: 'typing',
  };
}

export function getTypewriterWordText(
  words: readonly string[],
  state: TypewriterState,
): string {
  if (words.length === 0) return '';
  const word = words[state.wordIndex % words.length] ?? '';
  return word.slice(0, Math.max(0, Math.min(state.charCount, word.length)));
}

export function getTypewriterDelayMs(state: TypewriterState): number {
  switch (state.phase) {
    case 'typing':
      return TYPEWRITER_TIMING.typeMs;
    case 'holding':
      return TYPEWRITER_TIMING.holdMs;
    case 'deleting':
      return TYPEWRITER_TIMING.deleteMs;
    case 'gap':
      return TYPEWRITER_TIMING.gapMs;
  }
}

export function stepTypewriterState(
  words: readonly string[],
  state: TypewriterState,
): TypewriterState {
  if (words.length === 0) {
    return createInitialTypewriterState();
  }

  const safeIndex = state.wordIndex % words.length;
  const currentWord = words[safeIndex] ?? '';

  if (state.phase === 'typing') {
    const nextCount = state.charCount + 1;
    if (nextCount >= currentWord.length) {
      return {
        wordIndex: safeIndex,
        charCount: currentWord.length,
        phase: 'holding',
      };
    }
    return {
      wordIndex: safeIndex,
      charCount: nextCount,
      phase: 'typing',
    };
  }

  if (state.phase === 'holding') {
    return {
      wordIndex: safeIndex,
      charCount: currentWord.length,
      phase: 'deleting',
    };
  }

  if (state.phase === 'deleting') {
    const nextCount = Math.max(0, state.charCount - 1);
    if (nextCount === 0) {
      return {
        wordIndex: safeIndex,
        charCount: 0,
        phase: 'gap',
      };
    }
    return {
      wordIndex: safeIndex,
      charCount: nextCount,
      phase: 'deleting',
    };
  }

  // phase === 'gap': advance to next word and wrap around cleanly
  return {
    wordIndex: (safeIndex + 1) % words.length,
    charCount: 0,
    phase: 'typing',
  };
}
