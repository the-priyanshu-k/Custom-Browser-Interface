import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import chatgptLogo from '../assets/ai/chatgpt.svg';
import claudeLogo from '../assets/ai/claude.svg';
import copilotLogo from '../assets/ai/copilot.svg';
import deepseekLogo from '../assets/ai/deepseek.svg';
import geminiLogo from '../assets/ai/gemini.svg';
import grokLogo from '../assets/ai/grok.svg';
import metaAiLogo from '../assets/ai/meta-ai.svg';
import perplexityLogo from '../assets/ai/perplexity.svg';
import type { AiToolOption } from '../utils/aiTools';

const BUILT_IN_AI_LOGOS: Record<string, string> = {
  chatgpt: chatgptLogo,
  gemini: geminiLogo,
  perplexity: perplexityLogo,
  claude: claudeLogo,
  deepseek: deepseekLogo,
  copilot: copilotLogo,
  grok: grokLogo,
  'meta-ai': metaAiLogo,
};

interface AiToolIconProps {
  tool: Pick<AiToolOption, 'id' | 'name' | 'accentHex' | 'faviconUrl' | 'isCustom'>;
  size?: number;
  className?: string;
}

export function AiToolIcon({ tool, size = 18, className = '' }: AiToolIconProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const builtInSrc = !tool.isCustom ? BUILT_IN_AI_LOGOS[tool.id] : undefined;
  const resolvedSrc = builtInSrc ?? tool.faviconUrl ?? null;

  if (resolvedSrc && !imgFailed) {
    return (
      <img
        src={resolvedSrc}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`shrink-0 object-contain ${tool.isCustom ? 'rounded-sm' : ''} ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  const initial = tool.name.trim().charAt(0).toUpperCase();
  if (initial) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white ${className}`}
        style={{
          width: size,
          height: size,
          backgroundColor: tool.accentHex || '#38bdf8',
        }}
      >
        {initial}
      </span>
    );
  }

  return (
    <Sparkles
      style={{ width: size, height: size }}
      className={`shrink-0 text-sky-300 ${className}`}
      aria-hidden="true"
    />
  );
}
