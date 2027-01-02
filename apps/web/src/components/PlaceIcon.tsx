import type { PlaceId } from "@alw/shared";

interface PlaceIconProps {
  readonly placeId: PlaceId;
  readonly accentColor: string;
}

/**
 * Shared SVG gradient definitions for the 10 circular toy-medallion icons.
 * Declared once inside the homepage so all 10 SVGs stay compact and offline-instant.
 */
export function PlaceIconDefs() {
  return (
    <svg className="world-svg-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="hw-gloss" cx="32%" cy="24%" r="68%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hw-gold" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#fff5ba" />
          <stop offset="0.5" stopColor="#ffd54f" />
          <stop offset="1" stopColor="#e5971c" />
        </linearGradient>
        <linearGradient id="hw-cream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf8" />
          <stop offset="1" stopColor="#ede2cc" />
        </linearGradient>
        <linearGradient id="hw-coral" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#ff9d82" />
          <stop offset="0.55" stopColor="#eb5e45" />
          <stop offset="1" stopColor="#b93a24" />
        </linearGradient>
        <linearGradient id="hw-teal" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#6ee5d8" />
          <stop offset="0.55" stopColor="#1ca898" />
          <stop offset="1" stopColor="#116c63" />
        </linearGradient>
        <linearGradient id="hw-blue" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#76ccff" />
          <stop offset="0.55" stopColor="#228fe0" />
          <stop offset="1" stopColor="#145aa1" />
        </linearGradient>
        <linearGradient id="hw-purple" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#c3b8ff" />
          <stop offset="0.55" stopColor="#7561e6" />
          <stop offset="1" stopColor="#4735a8" />
        </linearGradient>
        <linearGradient id="hw-mint" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#9cf2be" />
          <stop offset="0.55" stopColor="#41b87d" />
          <stop offset="1" stopColor="#237d4f" />
        </linearGradient>
        <linearGradient id="hw-pink" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#ffb4d2" />
          <stop offset="0.55" stopColor="#df6197" />
          <stop offset="1" stopColor="#a13564" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Original chunky, tactile 3D-styled SVG icons crafted for each circular place medallion.
 */
export function PlaceIcon({ placeId }: PlaceIconProps) {
  switch (placeId) {
    case "nursery-rhymes":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          <path d="M12 38c10-4 21-2 30 5 9-7 20-9 30-5v26c-10-4-21-2-30 5-9-7-20-9-30-5z" fill="#9a2f1e" />
          <path d="M12 34c10-4 21-2 30 5 9-7 20-9 30-5v26c-10-4-21-2-30 5-9-7-20-9-30-5z" fill="url(#hw-cream)" />
          <path d="M42 39v24" stroke="#cbbba0" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M20 45h12M20 51h9M52 45h12M52 51h9" stroke="#e5b9a6" strokeWidth="3" strokeLinecap="round" />
          <path d="M46 11a13 13 0 1 0 9 22 10 10 0 1 1-9-22z" fill="url(#hw-gold)" />
          <path d="M60 28V15l9-3v12" fill="none" stroke="#fff7d6" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="57" cy="29" r="3.8" fill="#ffe066" />
          <circle cx="66" cy="25" r="3.8" fill="#ffe066" />
        </svg>
      );

    case "go-fishing":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          <ellipse cx="42" cy="64" rx="28" ry="8" fill="#7be8ff" opacity=".45" />
          <ellipse cx="42" cy="63" rx="19" ry="5.5" fill="none" stroke="#e8fcff" strokeWidth="2.8" />
          <path d="M54 37l16-12c2 10 2 18 0 27L54 41z" fill="url(#hw-coral)" />
          <path d="M29 22c7-9 17-9 22 0z" fill="#ff9a52" />
          <path d="M13 38c6-16 28-20 42-6 4 4 4 10 0 14-14 14-36 10-42-8z" fill="url(#hw-gold)" />
          <ellipse cx="34" cy="29" rx="13" ry="5" fill="url(#hw-gloss)" opacity=".8" />
          <circle cx="26" cy="34" r="6" fill="#fff" />
          <circle cx="24.5" cy="34" r="3" fill="#16324a" />
          <circle cx="23.4" cy="32.7" r="1.1" fill="#fff" />
          <path d="M16 40q4 3 8 0" fill="none" stroke="#8a4b12" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case "school-day":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          <path d="M32 21v-5a10 10 0 0 1 20 0v5" fill="none" stroke="#b93a24" strokeWidth="6" strokeLinecap="round" />
          <rect x="15" y="34" width="11" height="28" rx="5.5" fill="#b93a24" />
          <rect x="58" y="34" width="11" height="28" rx="5.5" fill="#b93a24" />
          <rect x="20" y="21" width="44" height="50" rx="16" fill="#a8331e" />
          <rect x="20" y="17" width="44" height="49" rx="16" fill="url(#hw-coral)" />
          <ellipse cx="36" cy="27" rx="13" ry="5.5" fill="url(#hw-gloss)" opacity=".7" />
          <rect x="26" y="42" width="32" height="19" rx="8" fill="url(#hw-cream)" />
          <path d="M30 49h24" stroke="#d5c1a1" strokeWidth="3" strokeLinecap="round" />
          <circle cx="42" cy="49" r="3.5" fill="#228fe0" />
          <circle cx="42" cy="33" r="4" fill="#ffe066" />
        </svg>
      );

    case "memory-match":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          <g transform="rotate(-11 32 42)">
            <rect x="13" y="18" width="36" height="48" rx="9" fill="#126860" />
            <rect x="13" y="14" width="36" height="48" rx="9" fill="url(#hw-cream)" />
            <rect x="17" y="18" width="28" height="40" rx="6" fill="url(#hw-teal)" />
            <circle cx="31" cy="38" r="8" fill="#fff" opacity=".92" />
            <circle cx="31" cy="38" r="4" fill="#ffbe55" />
          </g>
          <g transform="rotate(9 52 44)">
            <rect x="34" y="21" width="37" height="49" rx="9" fill="#46369b" />
            <rect x="34" y="16" width="37" height="49" rx="9" fill="url(#hw-cream)" />
            <rect x="38" y="20" width="29" height="41" rx="6" fill="url(#hw-purple)" />
            <path d="M52.5 29l3.3 6.8 7.5 1.1-5.4 5.2 1.3 7.4-6.7-3.6-6.7 3.6 1.3-7.4-5.4-5.2 7.5-1.1z" fill="url(#hw-gold)" />
          </g>
        </svg>
      );

    case "spinning-globe":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          <ellipse cx="42" cy="70" rx="18" ry="5" fill="#b93a24" />
          <ellipse cx="42" cy="67" rx="16" ry="4.5" fill="url(#hw-coral)" />
          <rect x="39" y="57" width="6" height="10" rx="3" fill="#b93a24" />
          <path d="M23 19a25 25 0 0 1 31 38" fill="none" stroke="url(#hw-coral)" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="40" cy="36" r="23" fill="url(#hw-blue)" />
          <path d="M24 23c6 1 9 6 7 12s-7 5-8 11c-5-6-6-16 1-23z" fill="url(#hw-mint)" />
          <path d="M44 17c8 2 14 9 15 18-5 1-8-2-11 2s-2 9-7 11c-4-5-2-13 2-17 3-3 1-9 1-14z" fill="url(#hw-mint)" />
          <ellipse cx="32" cy="24" rx="10" ry="5" fill="url(#hw-gloss)" transform="rotate(-24 32 24)" />
        </svg>
      );

    case "sleepy-stars":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          <circle cx="20" cy="22" r="2.2" fill="#fff7cc" />
          <circle cx="68" cy="54" r="2" fill="#fff7cc" />
          <circle cx="64" cy="18" r="1.8" fill="#fff7cc" />
          <path d="M18 66h48a11 11 0 0 0 1-22 15 15 0 0 0-29-4 17 17 0 0 0-20 26z" fill="#526096" />
          <path d="M18 63h48a10 10 0 0 0 1-20 14 14 0 0 0-28-4 16 16 0 0 0-21 24z" fill="#dfe7ff" />
          <path d="M45 11a23 23 0 1 0 15 40 18 18 0 1 1-15-40z" fill="url(#hw-gold)" />
          <path d="M27 36q3.5 2.5 7 0" fill="none" stroke="#7a5317" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="25.5" cy="41" r="2.5" fill="#ff9bb2" opacity=".6" />
          <path d="M58 20l2.8 5.8 6.4 1-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-1z" fill="url(#hw-gold)" />
        </svg>
      );

    case "write-letters":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          <path d="M15 62c8-8 16 4 24-4s14 6 24-4" fill="none" stroke="#25354d" strokeWidth="3.4" strokeLinecap="round" />
          <rect x="14" y="18" width="36" height="36" rx="9" fill="url(#hw-pink)" />
          <rect x="18" y="22" width="28" height="28" rx="6" fill="url(#hw-cream)" />
          <path d="M26 44l6-16 6 16M28.2 38.5h7.6" fill="none" stroke="#c8437b" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <g transform="rotate(30 58 36)">
            <rect x="51" y="12" width="14" height="8" rx="3.5" fill="#ff7fa8" />
            <rect x="51" y="19" width="14" height="4.5" fill="#d8e3ee" />
            <rect x="51" y="23.5" width="14" height="27" fill="url(#hw-teal)" />
            <path d="M51 50.5h14l-7 12z" fill="#f5d7b0" />
            <path d="M55.5 58.5h5l-2.5 4z" fill="#25354d" />
          </g>
        </svg>
      );

    case "sink-or-float":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          <path d="M8 58q11-6 22 0t22 0t24 0v14H8z" fill="#8ce8ff" opacity=".5" />
          <rect x="31" y="15" width="4" height="30" rx="2" fill="#fffdf6" />
          <path d="M32 16v25H16z" fill="url(#hw-gold)" />
          <path d="M35 20v21h14z" fill="url(#hw-coral)" />
          <path d="M10 42h46l-6 11H16z" fill="url(#hw-cream)" />
          <circle cx="64" cy="48" r="11" fill="url(#hw-cream)" />
          <path d="M64 37a11 11 0 0 1 8.5 17.5L64 48z" fill="url(#hw-coral)" />
          <path d="M64 37a11 11 0 0 0-8.5 17.5L64 48z" fill="url(#hw-gold)" />
          <circle cx="64" cy="48" r="2.8" fill="#fff" />
          <path d="M8 61q11-5 22 0t22 0t24 0" fill="none" stroke="#e6fbff" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case "picture-puzzle":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          <path
            d="M19 28h14a7 7 0 1 1 14 0h14v14a7 7 0 1 1 0 14v14H19V56a7 7 0 1 0 0-14V28z"
            fill="#cf8a1d"
          />
          <path
            d="M19 23h14a7 7 0 1 1 14 0h14v14a7 7 0 1 1 0 14v14H19V51a7 7 0 1 0 0-14V23z"
            fill="url(#hw-gold)"
          />
          <circle cx="40" cy="44" r="9.5" fill="#fffdf6" />
          <path d="M40 37.5l2 4.2 4.6.6-3.3 3.2.8 4.6-4.1-2.2-4.1 2.2.8-4.6-3.3-3.2 4.6-.6z" fill="url(#hw-coral)" />
        </svg>
      );

    case "lines-patterns":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          <path d="M16 56L28 32L40 56L52 32L66 56" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 56L28 32L40 56L52 32L66 56" fill="none" stroke="#fffdf6" strokeWidth="4.4" strokeDasharray="1 8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 56L28 32L40 56" fill="none" stroke="url(#hw-gold)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="56" r="7" fill="url(#hw-cream)" />
          <circle cx="16" cy="56" r="4" fill="url(#hw-coral)" />
          <circle cx="40" cy="56" r="6.5" fill="url(#hw-gold)" stroke="#fff" strokeWidth="2.4" />
          <circle cx="66" cy="56" r="7" fill="url(#hw-cream)" />
          <circle cx="66" cy="56" r="4" fill="url(#hw-blue)" />
        </svg>
      );

    case "read-words":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          <g transform="rotate(-10 27 23)">
            <rect x="17" y="13" width="20" height="20" rx="5" fill="#145aa1" />
            <rect x="17" y="10" width="20" height="20" rx="5" fill="url(#hw-blue)" />
            <text x="27" y="25" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff">A</text>
          </g>
          <g transform="rotate(8 55 21)">
            <rect x="45" y="11" width="20" height="20" rx="5" fill="#c98512" />
            <rect x="45" y="8" width="20" height="20" rx="5" fill="url(#hw-gold)" />
            <text x="55" y="23" textAnchor="middle" fontSize="13" fontWeight="900" fill="#1e354f">B</text>
          </g>
          <path d="M10 38c11-4 22-2 32 5 10-7 21-9 32-5v27c-11-4-22-2-32 5-10-7-21-9-32-5z" fill="#d2c0a3" />
          <path d="M10 34c11-4 22-2 32 5 10-7 21-9 32-5v27c-11-4-22-2-32 5-10-7-21-9-32-5z" fill="url(#hw-cream)" />
          <path d="M42 39v24" stroke="#cbb898" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M20 45h12M20 51h9M52 45h12M52 51h9" stroke="#e4b49c" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}
