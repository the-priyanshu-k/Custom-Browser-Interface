import { Globe } from 'lucide-react';
import { useState } from 'react';
import type { SearchEngineOption } from '../utils/searchEngines';

interface SearchEngineIconProps {
  engine: Pick<SearchEngineOption, 'id' | 'name' | 'accentHex' | 'faviconUrl' | 'isCustom'>;
  size?: number;
  className?: string;
}

export function SearchEngineIcon({ engine, size = 18, className = '' }: SearchEngineIconProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!engine.isCustom) {
    switch (engine.id) {
      case 'shadow':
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

      case 'google':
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
              d="M21.8 12.23c0-.72-.06-1.42-.19-2.09H12v3.95h5.49a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.05-4.4 3.05-7.5Z"
              fill="#4285F4"
            />
            <path
              d="M12 22c2.76 0 5.07-.91 6.76-2.47l-3.3-2.56c-.92.61-2.09.98-3.46.98-2.66 0-4.91-1.8-5.72-4.21H2.87v2.64A10.2 10.2 0 0 0 12 22Z"
              fill="#34A853"
            />
            <path
              d="M6.28 13.74a6.12 6.12 0 0 1 0-3.48V7.62H2.87a10.2 10.2 0 0 0 0 8.76l3.41-2.64Z"
              fill="#FBBC05"
            />
            <path
              d="M12 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.06 2.99 14.75 2 12 2a10.2 10.2 0 0 0-9.13 5.62l3.41 2.64c.81-2.41 3.06-4.21 5.72-4.21Z"
              fill="#EA4335"
            />
          </svg>
        );

      case 'brave':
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
              d="M12 2.2 5.2 4.6 3.7 7.2l1.6 8.3c.3 1.4 1.2 2.7 2.4 3.5l4.3 2.8 4.3-2.8c1.2-.8 2.1-2.1 2.4-3.5l1.6-8.3-1.5-2.6L12 2.2Z"
              fill="#FB542B"
            />
            <path
              d="M12 2.2 18.8 4.6l1.5 2.6-1.6 8.3c-.3 1.4-1.2 2.7-2.4 3.5L12 21.8V2.2Z"
              fill="#FF2000"
              fillOpacity="0.35"
            />
            <path
              d="M8.1 8.4 12 6.8l3.9 1.6-.8 3.6-3.1 1.3-3.1-1.3-.8-3.6Zm1.4 6.1 2.5 1.1 2.5-1.1-.9 2.3-1.6 1-1.6-1-.9-2.3Z"
              fill="#FFFFFF"
            />
          </svg>
        );

      case 'firefox':
        return (
          <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            className={`shrink-0 ${className}`}
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9.5" fill="#7542E5" />
            <path
              d="M19.8 7.6c-1.4-2.5-4.3-4.6-7.6-4.9 1.6 1.1 2.4 2.6 2.1 4.2-.8-1.1-2.2-1.7-3.7-1.5-2.9.4-4.8 3.1-4.3 6 .4 2.4 2.5 4.2 5 4.3 2.7.1 5-1.7 5.5-4.2.2 2.6-1.1 5.1-3.4 6.4 3.9-.2 7.2-3 7.8-6.9.2-1.2 0-2.4-.4-3.4h-1Z"
              fill="#FF7139"
            />
            <path
              d="M18.9 8.2c-1.2-2.2-3.7-3.8-6.4-4 1.3 1 2 2.3 1.8 3.7 1.7.7 2.8 2.4 2.6 4.4-.2 2.3-2.1 4-4.5 4.1 2.9 1 6.3-.3 7.5-3.2.6-1.6.4-3.5-1-5Z"
              fill="#FFBD4F"
            />
          </svg>
        );

      case 'edge':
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
              d="M21 12.2c0-5-4-9.2-9-9.2-4.6 0-8.4 3.4-9 7.9 1.5-2.1 4-3.5 6.8-3.5 3.6 0 6.5 2.4 6.5 5.4 0 1.4-.7 2.7-1.9 3.6 3.8-.3 6.6-1.8 6.6-4.2Z"
              fill="#35C1F1"
            />
            <path
              d="M12.3 21.2c3.5 0 6.5-1.9 8.1-4.8-1.5.9-3.4 1.4-5.4 1.4-4.1 0-7.2-2.7-7.2-6 0-1.6.8-3.1 2.1-4.1-3.8.5-6.9 3.6-6.9 7.4 0 3.7 4.2 6.1 9.3 6.1Z"
              fill="#0078D7"
            />
            <path
              d="M11.6 15.6c-2.2 0-3.9-1.5-3.9-3.4 0-1.8 1.4-3.3 3.4-3.6-2.8.1-5.1 2.3-5.1 5 0 3.1 2.7 5.6 6.2 5.6 2.1 0 4-.8 5.4-2.1-1.7.5-3.9-.1-6-1.5Z"
              fill="#0C59A4"
            />
          </svg>
        );

      case 'duckduckgo':
        return (
          <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            className={`shrink-0 ${className}`}
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9.6" fill="#DE5833" />
            <path
              d="M9.4 17.8c-.4-1.8-.3-4.6.4-7.1.6-2 2.2-3.4 4.1-3.3 1.7.1 2.8 1.4 2.7 3.1-.1 1.3-.7 2.4-1.5 3.1.2 1.4.4 2.9.6 4.2H9.4Z"
              fill="#FFFFFF"
            />
            <path d="M14.7 11.4c1.6-.2 3 .1 3.4.8.3.6-.6 1.3-2.2 1.4l-1.5-.1.3-2.1Z" fill="#F5B700" />
            <circle cx="13.5" cy="10.2" r="0.9" fill="#1E293B" />
            <path d="M10.4 16.5 12 17.4l1.6-.9v2l-1.6-.9-1.6.9v-2Z" fill="#4EA64E" />
          </svg>
        );

      case 'opera':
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
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 2.4c-5.3 0-9.6 4.3-9.6 9.6s4.3 9.6 9.6 9.6 9.6-4.3 9.6-9.6S17.3 2.4 12 2.4Zm0 3.7c-2.3 0-4.1 2.6-4.1 5.9s1.8 5.9 4.1 5.9 4.1-2.6 4.1-5.9-1.8-5.9-4.1-5.9Z"
              fill="#FF1B2D"
            />
            <path
              d="M12 2.4c2.8 0 5.3 1.2 7 3.1-1.3-.8-2.8-1.3-4.4-1.3-3.5 0-6.3 3.5-6.3 7.8s2.8 7.8 6.3 7.8c1.6 0 3.1-.5 4.4-1.3-1.7 1.9-4.2 3.1-7 3.1-5.3 0-9.6-4.3-9.6-9.6S6.7 2.4 12 2.4Z"
              fill="#FF4B5C"
              fillOpacity="0.4"
            />
          </svg>
        );

      case 'yahoo':
        return (
          <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            className={`shrink-0 ${className}`}
            aria-hidden="true"
          >
            <rect x="2.4" y="2.4" width="19.2" height="19.2" rx="5.5" fill="#720E9E" />
            <path
              d="M7.2 8.4h2.5l2 4.3 2-4.3h2.4l-4.2 8.8H9.5l1.1-2.2-3.4-6.6Z"
              fill="#FFFFFF"
            />
            <circle cx="17.2" cy="15.3" r="1.35" fill="#FFFFFF" />
          </svg>
        );

      case 'ecosia':
        return (
          <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            className={`shrink-0 ${className}`}
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9.5" fill="#36ACB8" />
            <circle cx="15.5" cy="8.5" r="2.2" fill="#F6C343" />
            <path
              d="M6.5 15.5c1.5-3.4 4.7-5.5 8.5-5.2-.9 3.6-3.7 6.2-7.4 6.5l-1.1-1.3Z"
              fill="#5CB85C"
            />
            <path
              d="M7.5 16.5c2.2-1.8 4.4-3.1 6.7-3.8"
              stroke="#FFFFFF"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
        );

      case 'perplexity':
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
              d="M12 3v18M5.2 7.2 12 12l6.8-4.8M5.2 16.8 12 12l6.8 4.8M7.5 5.2v5.4M16.5 5.2v5.4M7.5 13.4v5.4M16.5 13.4v5.4"
              stroke="#20B8CD"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );

      case 'youtube':
        return (
          <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            className={`shrink-0 ${className}`}
            aria-hidden="true"
          >
            <rect x="2.2" y="5.2" width="19.6" height="13.6" rx="4.2" fill="#FF0000" />
            <path d="M10 9.2 15.6 12 10 14.8V9.2Z" fill="#FFFFFF" />
          </svg>
        );

      default:
        break;
    }
  }

  // Custom added browser / search engine logo via detected favicon with graceful fallback
  if (engine.faviconUrl && !imgFailed) {
    return (
      <img
        src={engine.faviconUrl}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`shrink-0 rounded-sm object-contain ${className}`}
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

  return <Globe style={{ width: size, height: size }} className={`shrink-0 text-slate-300 ${className}`} aria-hidden="true" />;
}
