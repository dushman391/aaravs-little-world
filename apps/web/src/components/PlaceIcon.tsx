import type { PlaceId } from "@alw/shared";

interface PlaceIconProps {
  readonly placeId: PlaceId;
  readonly accentColor: string;
}

/**
 * Chunky, tactile, original 3D-styled SVG icons for all 10 world places.
 * Reuses shared gradients declared in WorldBackdrop's SVG <defs> (hw-* IDs)
 * to keep the initial entry bundle lean and offline-instant.
 */
export function PlaceIcon({ placeId }: PlaceIconProps) {
  switch (placeId) {
    case "nursery-rhymes":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          {/* Open storybook 3D cover + thick cream pages */}
          <path d="M12 36c10-4 21-2 30 5 9-7 20-9 30-5v29c-10-4-21-2-30 5-9-7-20-9-30-5z" fill="#a83625" />
          <path d="M12 32c10-4 21-2 30 5 9-7 20-9 30-5v29c-10-4-21-2-30 5-9-7-20-9-30-5z" fill="url(#hw-coral)" />
          <path d="M16 34c9-3 18-1 26 5 8-6 17-8 26-5v22c-9-3-18-1-26 5-8-6-17-8-26-5z" fill="url(#hw-cream)" />
          <path d="M42 39v22" stroke="#cbbba0" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M22 44h11M22 50h9M51 44h11M51 50h9" stroke="#e0c2ad" strokeWidth="3" strokeLinecap="round" />
          {/* Glossy crescent moon rising above the book */}
          <path d="M49 11a14 14 0 1 0 10 24 11 11 0 1 1-10-24z" fill="url(#hw-gold)" />
          <ellipse cx="41" cy="20" rx="3" ry="5" fill="#fff" opacity=".45" transform="rotate(-18 41 20)" />
          {/* Tiny musical note + twinkle */}
          <path d="M62 28V14l9-3v13" fill="none" stroke="#6f4ad9" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="59" cy="29" r="4" fill="#7e6be8" />
          <circle cx="68" cy="25" r="4" fill="#7e6be8" />
          <path d="M22 15l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" fill="url(#hw-gold)" />
        </svg>
      );

    case "go-fishing":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          {/* Sparkling pond ripples */}
          <ellipse cx="42" cy="64" rx="31" ry="10" fill="url(#hw-water)" opacity=".55" />
          <ellipse cx="42" cy="63" rx="22" ry="6.5" fill="none" stroke="#e6fbff" strokeWidth="3" />
          {/* Jumping plump 3D fish */}
          <path d="M54 37l16-12c2 10 2 18 0 27L54 41z" fill="url(#hw-orange)" />
          <path d="M29 22c7-9 17-9 22 0z" fill="#f38236" />
          <path d="M13 38c6-16 28-20 42-6 4 4 4 10 0 14-14 14-36 10-42-8z" fill="url(#hw-teal)" />
          <path d="M15 39c5 11 22 14 35 6-12 2-26 0-35-6z" fill="#135d58" opacity=".4" />
          <ellipse cx="34" cy="29" rx="14" ry="5.5" fill="url(#hw-gloss)" opacity=".75" />
          {/* Fin, smile & bright eye */}
          <path d="M36 41c4 1 7 5 6 9-5 0-9-3-9-7z" fill="#72e4d8" />
          <circle cx="26" cy="34" r="6" fill="#fff" />
          <circle cx="24.5" cy="34" r="3" fill="#16324a" />
          <circle cx="23.4" cy="32.7" r="1.1" fill="#fff" />
          <path d="M16 40q4 3 8 0" fill="none" stroke="#135d58" strokeWidth="2.5" strokeLinecap="round" />
          {/* Water droplets */}
          <circle cx="18" cy="56" r="2.8" fill="#c7f6ff" />
          <circle cx="67" cy="55" r="2.4" fill="#c7f6ff" />
        </svg>
      );

    case "school-day":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          {/* Top handle loop */}
          <path d="M32 21v-5a10 10 0 0 1 20 0v5" fill="none" stroke="#c87b16" strokeWidth="6" strokeLinecap="round" />
          {/* Side shoulder straps */}
          <rect x="14" y="34" width="12" height="30" rx="6" fill="#c87b16" />
          <rect x="58" y="34" width="12" height="30" rx="6" fill="#c87b16" />
          {/* Main chunky 3D backpack body */}
          <rect x="20" y="21" width="44" height="51" rx="16" fill="#b86d11" />
          <rect x="20" y="17" width="44" height="50" rx="16" fill="url(#hw-gold)" />
          <ellipse cx="36" cy="27" rx="14" ry="6" fill="url(#hw-gloss)" opacity=".8" />
          {/* Upper flap seam */}
          <path d="M22 39c12 6 28 6 40 0" fill="none" stroke="#d98b1a" strokeWidth="3.5" strokeLinecap="round" />
          {/* Front rounded pocket */}
          <rect x="26" y="45" width="32" height="20" rx="8" fill="#d98b1a" />
          <rect x="26" y="42" width="32" height="20" rx="8" fill="url(#hw-cream)" />
          <path d="M30 49h24" stroke="#d9c6a3" strokeWidth="3" strokeLinecap="round" />
          <circle cx="42" cy="49" r="3.5" fill="url(#hw-coral)" />
          {/* Cute button badge */}
          <circle cx="42" cy="33" r="4.5" fill="#fff" />
          <circle cx="42" cy="33" r="2.3" fill="url(#hw-coral)" />
        </svg>
      );

    case "memory-match":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          {/* Back tilted 3D card (teal) */}
          <g transform="rotate(-11 32 42)">
            <rect x="13" y="18" width="36" height="48" rx="9" fill="#176a64" />
            <rect x="13" y="14" width="36" height="48" rx="9" fill="url(#hw-cream)" />
            <rect x="17" y="18" width="28" height="40" rx="6" fill="url(#hw-teal)" />
            <circle cx="31" cy="38" r="8" fill="#fff" opacity=".9" />
            <circle cx="31" cy="38" r="4" fill="#ffca85" />
          </g>
          {/* Front tilted 3D card (purple with gold star) */}
          <g transform="rotate(9 52 44)">
            <rect x="34" y="21" width="37" height="49" rx="9" fill="#46369b" />
            <rect x="34" y="16" width="37" height="49" rx="9" fill="url(#hw-cream)" />
            <rect x="38" y="20" width="29" height="41" rx="6" fill="url(#hw-purple)" />
            <ellipse cx="47" cy="27" rx="10" ry="4" fill="url(#hw-gloss)" opacity=".75" />
            <path d="M52.5 29l3.3 6.8 7.5 1.1-5.4 5.2 1.3 7.4-6.7-3.6-6.7 3.6 1.3-7.4-5.4-5.2 7.5-1.1z" fill="url(#hw-gold)" />
          </g>
        </svg>
      );

    case "spinning-globe":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          {/* Brass pedestal base */}
          <ellipse cx="42" cy="70" rx="19" ry="5.5" fill="#c47f17" />
          <ellipse cx="42" cy="67" rx="17" ry="4.8" fill="url(#hw-gold)" />
          <rect x="39" y="57" width="6" height="10" rx="3" fill="#c47f17" />
          {/* Tilted cradle arc */}
          <path d="M23 19a25 25 0 0 1 31 38" fill="none" stroke="url(#hw-gold)" strokeWidth="5.5" strokeLinecap="round" />
          {/* Glossy 3D sphere */}
          <circle cx="40" cy="36" r="23" fill="url(#hw-blue)" />
          <path d="M24 23c6 1 9 6 7 12s-7 5-8 11c-5-6-6-16 1-23z" fill="url(#hw-mint)" />
          <path d="M44 17c8 2 14 9 15 18-5 1-8-2-11 2s-2 9-7 11c-4-5-2-13 2-17 3-3 1-9 1-14z" fill="url(#hw-mint)" />
          {/* Equatorial sheen & specular crescent */}
          <ellipse cx="32" cy="24" rx="10" ry="5.5" fill="url(#hw-gloss)" transform="rotate(-24 32 24)" />
          <circle cx="28" cy="21" r="2.6" fill="#fff" opacity=".88" />
        </svg>
      );

    case "sleepy-stars":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          {/* Soft indigo cloud pillow */}
          <path d="M18 68h48a12 12 0 0 0 1-24 16 16 0 0 0-29-4 18 18 0 0 0-20 28z" fill="#6b77be" />
          <path d="M18 64h48a11 11 0 0 0 1-22 15 15 0 0 0-29-4 17 17 0 0 0-20 26z" fill="#e6ecff" />
          {/* Plump 3D golden crescent moon */}
          <path d="M45 12a24 24 0 1 0 16 42 19 19 0 1 1-16-42z" fill="#cf8a1d" />
          <path d="M45 10a24 24 0 1 0 16 42 19 19 0 1 1-16-42z" fill="url(#hw-gold)" />
          <ellipse cx="30" cy="22" rx="4.5" ry="9" fill="#fff" opacity=".48" transform="rotate(-20 30 22)" />
          {/* Sleepy closed eye & rosy cheek */}
          <path d="M27 36q3.5 2.6 7 0" fill="none" stroke="#7a5317" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="25.5" cy="41.5" r="2.6" fill="#ff9bb2" opacity=".55" />
          <path d="M30 45.5q3.5 2.4 7 0" fill="none" stroke="#7a5317" strokeWidth="2" strokeLinecap="round" />
          {/* Glowing chunky star friend */}
          <path d="M58 20l3 6.2 6.8 1-5 4.8 1.2 6.8-6-3.2-6 3.2 1.2-6.8-5-4.8 6.8-1z" fill="url(#hw-gold)" stroke="#fff8d6" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );

    case "write-letters":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          {/* Chunky 3D wooden letter block */}
          <rect x="12" y="25" width="42" height="43" rx="10" fill="#a93c6a" />
          <rect x="12" y="20" width="42" height="42" rx="10" fill="url(#hw-pink)" />
          <rect x="16" y="24" width="34" height="34" rx="7" fill="url(#hw-cream)" opacity=".92" />
          <path d="M25 50l8-20 8 20M27.8 43h10.4" fill="none" stroke="#c8437b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Tilted chunky 3D golden pencil */}
          <g transform="rotate(28 60 39)">
            <rect x="52" y="13" width="16" height="9" rx="4" fill="#ff8db0" />
            <rect x="52" y="20" width="16" height="5" fill="#d9e2ec" />
            <rect x="52" y="25" width="16" height="31" rx="2" fill="url(#hw-gold)" />
            <path d="M52 56h16l-8 14z" fill="#f5d7b0" />
            <path d="M57 65h6l-3 5z" fill="#334155" />
            <rect x="55" y="25" width="4" height="30" fill="#fff" opacity=".35" />
          </g>
        </svg>
      );

    case "sink-or-float":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          {/* Water waves */}
          <path d="M8 58q11-6 22 0t22 0t24 0v14H8z" fill="url(#hw-water)" opacity=".65" />
          {/* Chunky 3D sailboat */}
          <rect x="31" y="15" width="4" height="30" rx="2" fill="#8b5a2b" />
          <path d="M32 16v25H16z" fill="url(#hw-gold)" />
          <path d="M35 20v21h14z" fill="url(#hw-coral)" />
          <path d="M12 45h42l-7 14H19z" fill="#17549e" />
          <path d="M10 42h46l-5 10H15z" fill="url(#hw-blue)" />
          <path d="M16 45h34" stroke="#9ad8ff" strokeWidth="2.8" strokeLinecap="round" opacity=".7" />
          {/* Glossy floating beach ball */}
          <circle cx="64" cy="48" r="11.5" fill="url(#hw-cream)" />
          <path d="M64 36.5a11.5 11.5 0 0 1 9 18L64 48z" fill="url(#hw-coral)" />
          <path d="M64 36.5a11.5 11.5 0 0 0-9 18L64 48z" fill="url(#hw-gold)" />
          <circle cx="64" cy="48" r="3" fill="#fff" />
          <ellipse cx="60" cy="42" rx="4" ry="2.2" fill="#fff" opacity=".75" transform="rotate(-24 60 42)" />
          {/* Front wave ribbon */}
          <path d="M8 61q11-5 22 0t22 0t24 0" fill="none" stroke="#e6fbff" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case "picture-puzzle":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          {/* Extruded 3D side base */}
          <path
            d="M19 28h14a7 7 0 1 1 14 0h14v14a7 7 0 1 1 0 14v14H19V56a7 7 0 1 0 0-14V28z"
            fill="#1f6d47"
          />
          {/* Glossy chunky front face */}
          <path
            d="M19 23h14a7 7 0 1 1 14 0h14v14a7 7 0 1 1 0 14v14H19V51a7 7 0 1 0 0-14V23z"
            fill="url(#hw-mint)"
          />
          <ellipse cx="36" cy="30" rx="14" ry="5" fill="url(#hw-gloss)" opacity=".75" />
          {/* Recessed cheerful sun emblem */}
          <circle cx="40" cy="44" r="10" fill="#e6fbf0" />
          <path d="M40 37l2.2 4.5 5 .7-3.6 3.5.9 4.9-4.5-2.4-4.5 2.4.9-4.9-3.6-3.5 5-.7z" fill="url(#hw-gold)" />
        </svg>
      );

    case "read-words":
      return (
        <svg viewBox="0 0 84 84" className="place-svg" aria-hidden="true">
          {/* Floating colorful wooden word blocks above the open book */}
          <g transform="rotate(-10 27 23)">
            <rect x="17" y="13" width="20" height="20" rx="5" fill="#175a9e" />
            <rect x="17" y="10" width="20" height="20" rx="5" fill="url(#hw-blue)" />
            <text x="27" y="25" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff">A</text>
          </g>
          <g transform="rotate(8 55 21)">
            <rect x="45" y="11" width="20" height="20" rx="5" fill="#a83625" />
            <rect x="45" y="8" width="20" height="20" rx="5" fill="url(#hw-coral)" />
            <text x="55" y="23" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff">B</text>
          </g>
          {/* Thick open hardcover storybook */}
          <path d="M10 38c11-4 22-2 32 5 10-7 21-9 32-5v29c-11-4-22-2-32 5-10-7-21-9-32-5z" fill="#b44f12" />
          <path d="M10 34c11-4 22-2 32 5 10-7 21-9 32-5v29c-11-4-22-2-32 5-10-7-21-9-32-5z" fill="url(#hw-orange)" />
          <path d="M15 36c9-3 18-1 27 5 9-6 18-8 27-5v22c-9-3-18-1-27 5-9-6-18-8-27-5z" fill="url(#hw-cream)" />
          <path d="M42 41v22" stroke="#d5c2a3" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M21 46h12M21 52h10M51 46h12M51 52h10" stroke="#f0c89c" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}
