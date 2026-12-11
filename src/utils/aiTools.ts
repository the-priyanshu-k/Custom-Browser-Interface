import type { CustomAiTool } from '../types/dashboard';
import { extractHostname, getFaviconUrl, isLikelyUrl, normalizeUrl } from './search';

export interface AiToolOption {
  id: string;
  name: string;
  url: string;
  accentHex: string;
  isCustom?: boolean;
  faviconUrl?: string | null;
}

export const BUILT_IN_AI_TOOLS: AiToolOption[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com',
    accentHex: '#10A37F',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com',
    accentHex: '#4E86F7',
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    url: 'https://www.perplexity.ai',
    accentHex: '#20B8CD',
  },
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai',
    accentHex: '#D97757',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com',
    accentHex: '#4D6BFE',
  },
  {
    id: 'copilot',
    name: 'Copilot',
    url: 'https://copilot.microsoft.com',
    accentHex: '#38BDF8',
  },
  {
    id: 'grok',
    name: 'Grok',
    url: 'https://grok.com',
    accentHex: '#E2E8F0',
  },
  {
    id: 'meta-ai',
    name: 'Meta AI',
    url: 'https://www.meta.ai',
    accentHex: '#0082FB',
  },
];

interface KnownAiProvider {
  match: RegExp;
  name: string;
  accentHex: string;
}

const KNOWN_AI_PROVIDERS: KnownAiProvider[] = [
  { match: /(^|\.)chatgpt\.com$/i, name: 'ChatGPT', accentHex: '#10A37F' },
  { match: /(^|\.)openai\.com$/i, name: 'OpenAI', accentHex: '#10A37F' },
  { match: /^gemini\.google\.com$/i, name: 'Gemini', accentHex: '#4E86F7' },
  { match: /^notebooklm\.google\.com$/i, name: 'NotebookLM', accentHex: '#60A5FA' },
  { match: /^aistudio\.google\.com$/i, name: 'AI Studio', accentHex: '#4285F4' },
  { match: /(^|\.)perplexity\.ai$/i, name: 'Perplexity', accentHex: '#20B8CD' },
  { match: /(^|\.)claude\.ai$/i, name: 'Claude', accentHex: '#D97757' },
  { match: /(^|\.)deepseek\.com$/i, name: 'DeepSeek', accentHex: '#4D6BFE' },
  { match: /(^|\.)copilot\.microsoft\.com$/i, name: 'Copilot', accentHex: '#38BDF8' },
  { match: /(^|\.)grok\.com$/i, name: 'Grok', accentHex: '#E2E8F0' },
  { match: /(^|\.)meta\.ai$/i, name: 'Meta AI', accentHex: '#0082FB' },
  { match: /(^|\.)mistral\.ai$/i, name: 'Mistral', accentHex: '#F97316' },
  { match: /(^|\.)poe\.com$/i, name: 'Poe', accentHex: '#8B5CF6' },
  { match: /(^|\.)huggingface\.co$/i, name: 'Hugging Face', accentHex: '#FBBF24' },
  { match: /(^|\.)midjourney\.com$/i, name: 'Midjourney', accentHex: '#E2E8F0' },
  { match: /(^|\.)suno\.(com|ai)$/i, name: 'Suno', accentHex: '#F43F5E' },
  { match: /(^|\.)elevenlabs\.io$/i, name: 'ElevenLabs', accentHex: '#E2E8F0' },
  { match: /(^|\.)runwayml\.com$/i, name: 'Runway', accentHex: '#38BDF8' },
  { match: /(^|\.)leonardo\.ai$/i, name: 'Leonardo AI', accentHex: '#A855F7' },
  { match: /(^|\.)character\.ai$/i, name: 'Character.AI', accentHex: '#60A5FA' },
  { match: /(^|\.)gamma\.app$/i, name: 'Gamma', accentHex: '#818CF8' },
  { match: /(^|\.)v0\.dev$/i, name: 'v0', accentHex: '#E2E8F0' },
  { match: /(^|\.)cursor\.com$/i, name: 'Cursor', accentHex: '#38BDF8' },
  { match: /(^|\.)bolt\.new$/i, name: 'Bolt', accentHex: '#38BDF8' },
  { match: /(^|\.)lovable\.dev$/i, name: 'Lovable', accentHex: '#F43F5E' },
  { match: /(^|\.)phind\.com$/i, name: 'Phind', accentHex: '#38BDF8' },
  { match: /(^|\.)you\.com$/i, name: 'You.com', accentHex: '#6366F1' },
  { match: /(^|\.)pi\.ai$/i, name: 'Pi', accentHex: '#22C55E' },
  { match: /(^|\.)qwen\.ai$/i, name: 'Qwen', accentHex: '#6366F1' },
  { match: /(^|\.)kimi\.(ai|moonshot\.cn)$/i, name: 'Kimi', accentHex: '#38BDF8' },
];

function formatDomainName(hostname: string): string {
  const cleaned = hostname
    .replace(/^www\./i, '')
    .replace(/^chat\./i, '')
    .replace(/^app\./i, '');
  const parts = cleaned.split('.').filter(Boolean);
  const core = parts.length >= 2 ? parts[0] : cleaned;
  return core
    .split(/[-_]+/)
    .filter(Boolean)
    .map((segment) =>
      segment.toLowerCase() === 'ai'
        ? 'AI'
        : segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase(),
    )
    .join(' ');
}

export interface DetectedAiTool {
  name: string;
  url: string;
  hostname: string;
  faviconUrl: string | null;
  accentHex: string;
}

export function detectAiToolFromUrl(rawInput: string): DetectedAiTool | null {
  const trimmed = rawInput.trim();
  if (!trimmed || !isLikelyUrl(trimmed)) return null;

  const normalized = normalizeUrl(trimmed);
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return null;
  }

  const hostname = extractHostname(normalized) ?? parsed.hostname.replace(/^www\./i, '');
  if (!hostname || !hostname.includes('.')) {
    return null;
  }

  const known = KNOWN_AI_PROVIDERS.find((provider) => provider.match.test(hostname));
  const name = known?.name ?? (formatDomainName(hostname) || hostname);
  const accentHex = known?.accentHex ?? '#38bdf8';
  const faviconUrl = getFaviconUrl(`${parsed.protocol}//${parsed.hostname}`, 64);

  return {
    name,
    url: normalized,
    hostname,
    faviconUrl,
    accentHex,
  };
}

export function getAllAiTools(customTools: CustomAiTool[]): AiToolOption[] {
  const mappedCustom: AiToolOption[] = customTools.map((tool) => ({
    id: tool.id,
    name: tool.name,
    url: tool.url,
    accentHex: tool.accentHex ?? '#38bdf8',
    isCustom: true,
    faviconUrl: tool.faviconUrl ?? getFaviconUrl(tool.url, 64),
  }));

  return [...BUILT_IN_AI_TOOLS, ...mappedCustom];
}
