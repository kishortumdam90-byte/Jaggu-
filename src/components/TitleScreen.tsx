import React, { useEffect } from 'react';
import { Film, Heart, Menu, Play } from 'lucide-react';

interface TitleScreenProps {
  onStart: (mode: 'auto' | 'movie') => void;
  onOpenMenu?: () => void;
  offlineSummary?: string;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onOpenMenu,
  offlineSummary,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart('auto');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] md:p-10 [@media(max-height:520px)]:p-3">
      <div className="flex flex-col items-center pt-4 md:pt-8 [@media(max-height:520px)]:pt-0">
        <div
          className="pointer-events-auto flex flex-col items-center text-center"
          style={{ textShadow: '0 2px 18px rgba(45, 28, 18, 0.28)' }}
        >
          <svg
            viewBox="0 0 560 112"
            className="h-20 w-auto md:h-28 [@media(max-height:520px)]:h-14"
            role="img"
            aria-label="Motka and Motki"
          >
            <defs>
              <linearGradient id="mmHeartGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#ff748f" />
                <stop offset="100%" stopColor="#d9385a" />
              </linearGradient>
              <filter id="mmSoftShadow" x="-10%" y="-10%" width="120%" height="130%">
                <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#3b2216" floodOpacity="0.28" />
              </filter>
            </defs>
            <g filter="url(#mmSoftShadow)">
              <text
                x="118"
                y="74"
                textAnchor="middle"
                fill="#fffaf4"
                stroke="#5d3b29"
                strokeWidth="7"
                paintOrder="stroke fill"
                style={{
                  fontFamily: "'Bricolage Grotesque', sans-serif",
                  fontSize: '58px',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                }}
              >
                Motka
              </text>
              <path
                d="M280 86 C272 80 245 61 245 41 C245 27 256 18 267 18 C274 18 278 23 280 27 C282 23 286 18 293 18 C304 18 315 27 315 41 C315 61 288 80 280 86 Z"
                fill="url(#mmHeartGrad)"
                stroke="#fffaf4"
                strokeWidth="4"
              />
              <text
                x="442"
                y="74"
                textAnchor="middle"
                fill="#fffaf4"
                stroke="#5d3b29"
                strokeWidth="7"
                paintOrder="stroke fill"
                style={{
                  fontFamily: "'Bricolage Grotesque', sans-serif",
                  fontSize: '58px',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                }}
              >
                Motki
              </text>
            </g>
          </svg>
          <p className="mt-1 text-sm font-semibold tracking-wide text-[#fff8f0] md:text-base [@media(max-height:520px)]:mt-0.5 [@media(max-height:520px)]:text-xs">
            दो AI किरदार · VOICE UNIVERSE 5.0 — बोलो, चलाओ, जियो
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 pb-2 md:pb-5 [@media(max-height:520px)]:gap-2 [@media(max-height:520px)]:pb-1">
        {offlineSummary && (
          <div className="pointer-events-auto max-w-md rounded-xl border border-[#e7d4be] bg-[#fff8f0]/95 px-4 py-2 text-center text-xs font-medium text-[#5c4030] shadow-md [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-1 [@media(max-height:520px)]:text-[11px]">
            <Heart className="mr-1.5 inline h-3.5 w-3.5 text-[#d9536f]" />
            {offlineSummary}
          </div>
        )}

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 [@media(max-height:520px)]:gap-2">
          <button
            type="button"
            onClick={() => onStart('auto')}
            className="flex cursor-pointer items-center gap-2 rounded-full border-2 border-[#fff7ee] bg-[#c8624d] px-7 py-3 text-sm font-semibold text-white shadow-lg transition-transform duration-150 hover:scale-[1.03] hover:bg-[#b55440] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:text-base [@media(max-height:520px)]:px-5 [@media(max-height:520px)]:py-2 [@media(max-height:520px)]:text-xs"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Start World</span>
          </button>

          <button
            type="button"
            onClick={() => onStart('movie')}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-[#e8d5c0] bg-[#fff8f0]/95 px-6 py-3 text-sm font-semibold text-[#4d3426] shadow-md transition-transform duration-150 hover:scale-[1.03] hover:bg-white active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c8624d] [@media(max-height:520px)]:px-5 [@media(max-height:520px)]:py-2 [@media(max-height:520px)]:text-xs"
          >
            <Film className="h-4 w-4 text-[#c8624d]" />
            <span>Movie Mode</span>
          </button>

          {onOpenMenu && (
            <button
              type="button"
              onClick={onOpenMenu}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-[#e8d5c0] bg-[#fff8f0]/95 px-5 py-3 text-sm font-semibold text-[#4d3426] shadow-md transition-transform duration-150 hover:scale-[1.03] hover:bg-white active:scale-[0.98] [@media(max-height:520px)]:px-4 [@media(max-height:520px)]:py-2 [@media(max-height:520px)]:text-xs"
            >
              <Menu className="h-4 w-4 text-[#c8624d]" />
              <span>Main Menu (19)</span>
            </button>
          )}
        </div>

        <p
          className="text-xs font-medium text-[#fff9f2] [@media(max-height:520px)]:hidden"
          style={{ textShadow: '0 1px 6px rgba(32, 20, 12, 0.7)' }}
        >
          Drag Orbit · Scroll Zoom · Click Character · H Hide Dock · Esc Menu
        </p>
      </div>
    </div>
  );
};
