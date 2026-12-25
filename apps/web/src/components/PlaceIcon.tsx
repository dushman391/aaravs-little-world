import type { PlaceId } from "@alw/shared";

interface PlaceIconProps {
  readonly placeId: PlaceId;
  readonly accentColor: string;
}

export function PlaceIcon({ placeId, accentColor }: PlaceIconProps) {
  switch (placeId) {
    case "nursery-rhymes":
      return (
        <svg viewBox="0 0 64 64" className="place-svg" aria-hidden="true">
          <path
            d="M26 44V19l22-5v24"
            fill="none"
            stroke={accentColor}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="45" r="7" fill={accentColor} />
          <circle cx="42" cy="39" r="7" fill={accentColor} />
          <circle cx="15" cy="20" r="3" fill="#FFD166" />
          <circle cx="53" cy="14" r="2.5" fill="#FFD166" />
        </svg>
      );
    case "go-fishing":
      return (
        <svg viewBox="0 0 64 64" className="place-svg" aria-hidden="true">
          <path
            d="M16 32c6-12 20-14 30-4l10-8v24l-10-8c-10 10-24 8-30-4z"
            fill={accentColor}
          />
          <circle cx="26" cy="30" r="3" fill="#FFFFFF" />
          <circle cx="25" cy="30" r="1.4" fill="#1F2937" />
          <path
            d="M10 48q8-4 16 0t16 0t14 0"
            fill="none"
            stroke="#5AB4E8"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "school-day":
      return (
        <svg viewBox="0 0 64 64" className="place-svg" aria-hidden="true">
          <path
            d="M18 28c0-9 6-15 14-15s14 6 14 15v21a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5V28z"
            fill={accentColor}
          />
          <path
            d="M25 16v-3a7 7 0 0 1 14 0v3"
            fill="none"
            stroke="#C27D14"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect x="23" y="34" width="18" height="12" rx="4" fill="#FFF8E5" />
          <circle cx="32" cy="27" r="3" fill="#FFFFFF" />
        </svg>
      );
    case "memory-match":
      return (
        <svg viewBox="0 0 64 64" className="place-svg" aria-hidden="true">
          <rect
            x="11"
            y="14"
            width="24"
            height="32"
            rx="6"
            fill={accentColor}
            transform="rotate(-8 23 30)"
          />
          <rect
            x="29"
            y="18"
            width="24"
            height="32"
            rx="6"
            fill="#A696F2"
            transform="rotate(8 41 34)"
          />
          <path
            d="M41 26l2.4 4.8 5.3.8-3.8 3.7.9 5.3L41 38l-4.8 2.6.9-5.3-3.8-3.7 5.3-.8z"
            fill="#FFD166"
          />
        </svg>
      );
    case "spinning-globe":
      return (
        <svg viewBox="0 0 64 64" className="place-svg" aria-hidden="true">
          <circle cx="32" cy="30" r="19" fill={accentColor} />
          <path
            d="M22 21c4 1 6 5 4 9s-6 4-7 8c-3-4-4-11 3-17zm16-5c5 2 9 7 9 13-3 1-6-1-8 1s-1 6-5 7c-2-4-1-9 2-12 2-2 1-6 2-9z"
            fill="#52B788"
          />
          <path
            d="M22 52h20M32 49v3"
            stroke="#64748B"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      );
    case "sleepy-stars":
      return (
        <svg viewBox="0 0 64 64" className="place-svg" aria-hidden="true">
          <path
            d="M39 14a18 18 0 1 0 11 32 14 14 0 1 1-11-32z"
            fill={accentColor}
          />
          <path
            d="M46 18l1.8 3.6 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z"
            fill="#FFD166"
          />
          <circle cx="52" cy="35" r="2.8" fill="#FFD166" />
        </svg>
      );
    case "write-letters":
      return (
        <svg viewBox="0 0 64 64" className="place-svg" aria-hidden="true">
          <path
            d="M15 47L26 17h4l11 30M19.5 37h17"
            fill="none"
            stroke={accentColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M44 45l10-20 5 2.5-10 20-5.5 2z"
            fill="#FFD166"
            stroke="#C27D14"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "sink-or-float":
      return (
        <svg viewBox="0 0 64 64" className="place-svg" aria-hidden="true">
          <path d="M16 36h32l-5 10H21z" fill={accentColor} />
          <path d="M32 14v20H20z" fill="#FFD166" />
          <path d="M34 18v16h10z" fill="#F2843B" />
          <path
            d="M10 50q11-5 22 0t22 0"
            fill="none"
            stroke="#5AB4E8"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      );
    case "picture-puzzle":
      return (
        <svg viewBox="0 0 64 64" className="place-svg" aria-hidden="true">
          <path
            d="M16 20h11a5 5 0 1 1 10 0h11v11a5 5 0 1 1 0 10v11H16V41a5 5 0 1 0 0-10V20z"
            fill={accentColor}
          />
          <circle cx="32" cy="36" r="5" fill="#ECF9F2" />
        </svg>
      );
    case "read-words":
      return (
        <svg viewBox="0 0 64 64" className="place-svg" aria-hidden="true">
          <path
            d="M12 19c7-2 14-1 20 3 6-4 13-5 20-3v28c-7-2-14-1-20 3-6-4-13-5-20-3V19z"
            fill={accentColor}
          />
          <path
            d="M32 22v28"
            stroke="#FFF3EA"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M18 27h8M18 34h8M38 27h8M38 34h8"
            stroke="#FFF3EA"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}
