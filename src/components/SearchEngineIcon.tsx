import { Globe } from 'lucide-react';
import { useEffect, useState } from 'react';
import perplexityLogo from '../assets/ai/perplexity.svg';
import braveLogo from '../assets/browsers/brave.svg';
import chromeLogo from '../assets/browsers/chrome.svg';
import duckduckgoLogo from '../assets/browsers/duckduckgo.svg';
import ecosiaLogo from '../assets/browsers/ecosia.svg';
import edgeLogo from '../assets/browsers/edge.svg';
import firefoxLogo from '../assets/browsers/firefox.svg';
import googleLogo from '../assets/browsers/google.svg';
import operaLogo from '../assets/browsers/opera.svg';
import safariLogo from '../assets/browsers/safari.svg';
import yahooLogo from '../assets/browsers/yahoo.svg';
import youtubeLogo from '../assets/browsers/youtube.svg';
import type { SearchEngineOption } from '../utils/searchEngines';

const BUILT_IN_BROWSER_LOGOS: Record<string, string> = {
  google: googleLogo,
  chrome: chromeLogo,
  brave: braveLogo,
  firefox: firefoxLogo,
  edge: edgeLogo,
  duckduckgo: duckduckgoLogo,
  opera: operaLogo,
  yahoo: yahooLogo,
  ecosia: ecosiaLogo,
  youtube: youtubeLogo,
  safari: safariLogo,
  perplexity: perplexityLogo,
};

interface SearchEngineIconProps {
  engine: Pick<SearchEngineOption, 'id' | 'name' | 'accentHex' | 'faviconUrl' | 'isCustom'>;
  size?: number;
  className?: string;
}

export function SearchEngineIcon({ engine, size = 18, className = '' }: SearchEngineIconProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [engine.id, engine.faviconUrl]);

  if (!engine.isCustom && engine.id === 'shadow') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={`shrink-0 ${className}`}
        aria-hidden="true"
      >
        <path
          d="M7.6 9.5 9.1 4.8c.2-.7.9-1.1 1.6-.9l1.3.3 1.3-.3c.7-.2 1.4.2 1.6.9l1.5 4.7"
          fill="#e4e4e7"
        />
        <path
          d="M3.2 10.6c5.8-1.4 11.8-1.4 17.6 0"
          stroke="#e4e4e7"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx="8.3" cy="15.8" r="2.75" stroke="#e4e4e7" strokeWidth="1.8" />
        <circle cx="15.7" cy="15.8" r="2.75" stroke="#e4e4e7" strokeWidth="1.8" />
        <path d="M11.1 15.8h1.8" stroke="#e4e4e7" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  const builtInSrc = !engine.isCustom ? BUILT_IN_BROWSER_LOGOS[engine.id] : undefined;
  const resolvedSrc = builtInSrc ?? engine.faviconUrl ?? null;

  if (resolvedSrc && !imgFailed) {
    return (
      <img
        src={resolvedSrc}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`shrink-0 object-contain ${engine.isCustom ? 'rounded-sm' : ''} ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  const initial = engine.name.trim().charAt(0).toUpperCase();
  if (initial) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white ${className}`}
        style={{
          width: size,
          height: size,
          backgroundColor: engine.accentHex || '#38bdf8',
        }}
      >
        {initial}
      </span>
    );
  }

  return (
    <Globe
      style={{ width: size, height: size }}
      className={`shrink-0 text-slate-300 ${className}`}
      aria-hidden="true"
    />
  );
}
