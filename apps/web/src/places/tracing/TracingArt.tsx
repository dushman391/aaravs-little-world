import { MemoryCardArt } from "../MemoryCardArt.tsx";

interface TracingArtProps {
  readonly artKey: string;
  readonly className?: string;
}

/**
 * Reuses MemoryCardArt for all shared animals/foods/moon and supplies compact
 * original storybook SVGs for the remaining Write Letters animals and Read Words pictures.
 */
export function TracingArt({ artKey, className = "tracing-art-svg" }: TracingArtProps) {
  switch (artKey) {
    // Write Letters extra animals (12)
    case "alligator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M8 38q14-14 38-8l12 4-8 8H18q-10 0-10-4z" fill="#4CAF50" />
          <path d="M36 30l4 5 4-4 4 5 4-3" fill="none" stroke="#fff" strokeWidth="2.4" />
          <circle cx="24" cy="27" r="4.5" fill="#4CAF50" />
          <circle cx="24" cy="27" r="2.2" fill="#1F2937" />
          <path d="M12 42h38" stroke="#2E7D32" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "giraffe":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="27" y="28" width="11" height="28" rx="5" fill="#F6B93B" />
          <path d="M22 20l-4-8M42 20l4-8" stroke="#B7791F" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="32" cy="24" rx="13" ry="11" fill="#F6B93B" />
          <ellipse cx="32" cy="29" rx="7" ry="5" fill="#FCE5A8" />
          <circle cx="27" cy="21" r="2.3" fill="#1F2937" />
          <circle cx="37" cy="21" r="2.3" fill="#1F2937" />
          <circle cx="31" cy="40" r="3" fill="#B7791F" />
          <circle cx="34" cy="49" r="2.6" fill="#B7791F" />
        </svg>
      );
    case "iguana":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M14 26l4-6 4 6 4-6 4 6" fill="#3B873E" />
          <ellipse cx="32" cy="36" rx="20" ry="13" fill="#63C167" />
          <circle cx="42" cy="32" r="3" fill="#1F2937" />
          <path d="M14 42q-4 8 6 8" fill="none" stroke="#3B873E" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );
    case "koala":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="14" cy="26" r="10" fill="#9AA5B1" />
          <circle cx="50" cy="26" r="10" fill="#9AA5B1" />
          <circle cx="14" cy="26" r="5" fill="#E4E7EB" />
          <circle cx="50" cy="26" r="5" fill="#E4E7EB" />
          <circle cx="32" cy="36" r="18" fill="#9AA5B1" />
          <ellipse cx="32" cy="38" rx="5.5" ry="7.5" fill="#2D3748" />
          <circle cx="24" cy="31" r="2.3" fill="#1F2937" />
          <circle cx="40" cy="31" r="2.3" fill="#1F2937" />
        </svg>
      );
    case "narwhal":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M40 24L59 10 46 28z" fill="#FDE68A" />
          <ellipse cx="28" cy="36" rx="20" ry="13" fill="#70A1C7" />
          <path d="M10 36l-6-8v16z" fill="#4A7CA5" />
          <circle cx="36" cy="32" r="2.4" fill="#1F2937" />
        </svg>
      );
    case "quail":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M36 16q2-8 7-6" fill="none" stroke="#4A5568" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="32" cy="38" rx="18" ry="15" fill="#718096" />
          <circle cx="36" cy="25" r="10" fill="#5A6778" />
          <polygon points="45,25 53,27 45,30" fill="#F6AD55" />
          <circle cx="39" cy="23" r="2" fill="#fff" />
        </svg>
      );
    case "raccoon":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="15,24 18,9 29,20" fill="#718096" />
          <polygon points="49,24 46,9 35,20" fill="#718096" />
          <circle cx="32" cy="35" r="19" fill="#9AA5B1" />
          <rect x="14" y="27" width="36" height="11" rx="5.5" fill="#2D3748" />
          <circle cx="24" cy="32.5" r="2.5" fill="#fff" />
          <circle cx="40" cy="32.5" r="2.5" fill="#fff" />
          <circle cx="32" cy="43" r="3.2" fill="#2D3748" />
        </svg>
      );
    case "urchin":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 6l4 14 14-8-6 14 14 6-14 6 6 14-14-8-4 14-4-14-14 8 6-14-14-6 14-6-6-14 14 8z" fill="#6B46C1" />
          <circle cx="32" cy="32" r="14" fill="#805AD5" />
          <circle cx="27" cy="30" r="2.2" fill="#fff" />
          <circle cx="37" cy="30" r="2.2" fill="#fff" />
        </svg>
      );
    case "vole":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="19" cy="21" r="7" fill="#A07553" />
          <circle cx="45" cy="21" r="7" fill="#A07553" />
          <ellipse cx="32" cy="37" rx="18" ry="15" fill="#B58963" />
          <circle cx="26" cy="33" r="2.2" fill="#1F2937" />
          <circle cx="38" cy="33" r="2.2" fill="#1F2937" />
          <circle cx="32" cy="40" r="2.8" fill="#F687B3" />
        </svg>
      );
    case "xrayfish":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M14 32L4 19v26z" fill="#63B3ED" opacity=".7" />
          <ellipse cx="34" cy="32" rx="22" ry="14" fill="#BEE3F8" stroke="#3182CE" strokeWidth="2.5" />
          <path d="M22 32h22M28 24v16M35 23v18M42 25v14" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="47" cy="29" r="2.4" fill="#1F2937" />
        </svg>
      );
    case "yak":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 24q-10-6-8-16M46 24q10-6 8-16" fill="none" stroke="#E2E8F0" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="14" y="20" width="36" height="30" rx="12" fill="#5D4037" />
          <ellipse cx="32" cy="42" rx="10" ry="6" fill="#A1887F" />
          <circle cx="25" cy="32" r="2.3" fill="#fff" />
          <circle cx="39" cy="32" r="2.3" fill="#fff" />
        </svg>
      );
    case "zebra":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="34" rx="18" ry="19" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M19 23h26M16 31h10M38 31h10M21 39h22" stroke="#1F2937" strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="25" cy="30" r="2.3" fill="#1F2937" />
          <circle cx="39" cy="30" r="2.3" fill="#1F2937" />
          <ellipse cx="32" cy="46" rx="9" ry="6" fill="#374151" />
        </svg>
      );

    // Read Words color swatches & extra pictures
    case "swred":
    case "swblue":
    case "swgreen":
    case "swpink":
    case "swyellow": {
      const fill =
        artKey === "swred"
          ? "#D93A22"
          : artKey === "swblue"
            ? "#2E6FB0"
            : artKey === "swgreen"
              ? "#2F9E44"
              : artKey === "swpink"
                ? "#E0508C"
                : "#E8930C";
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill={fill} stroke="#fff" strokeWidth="4" />
          <ellipse cx="24" cy="22" rx="10" ry="6" fill="#fff" opacity=".32" transform="rotate(-22 24 22)" />
        </svg>
      );
    }
    case "eggs":
      return <MemoryCardArt artKey="egg" className={className} />;
    case "bsbus":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="18" width="52" height="28" rx="7" fill="#F6B93B" />
          <rect x="11" y="23" width="11" height="10" rx="2" fill="#BEE3F8" />
          <rect x="26" y="23" width="11" height="10" rx="2" fill="#BEE3F8" />
          <rect x="41" y="23" width="11" height="10" rx="2" fill="#BEE3F8" />
          <circle cx="18" cy="47" r="6.5" fill="#2D3748" />
          <circle cx="46" cy="47" r="6.5" fill="#2D3748" />
        </svg>
      );
    case "car":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M14 31l7-12h22l7 12z" fill="#63B3ED" />
          <rect x="6" y="30" width="52" height="16" rx="6" fill="#E4573D" />
          <circle cx="18" cy="47" r="6.5" fill="#2D3748" />
          <circle cx="46" cy="47" r="6.5" fill="#2D3748" />
        </svg>
      );
    case "sun":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="15" fill="#FFD93D" />
          <path d="M32 6v6M32 52v6M6 32h6M52 32h6M13 13l4 4M47 47l4 4M51 13l-4 4M17 47l-4 4" stroke="#F6AD55" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );
    case "bat":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M6 26q12-2 20 8 6-6 12 0 8-10 20-8-4 14-16 14l-10 6-10-6Q10 40 6 26z" fill="#4A5568" />
          <circle cx="29" cy="33" r="1.8" fill="#fff" />
          <circle cx="35" cy="33" r="1.8" fill="#fff" />
        </svg>
      );
    case "chicken":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M28 14q4-6 8 0" stroke="#E53E3E" strokeWidth="5" strokeLinecap="round" />
          <circle cx="32" cy="36" r="19" fill="#F6AD55" />
          <polygon points="48,34 57,37 48,40" fill="#ED8936" />
          <circle cx="39" cy="31" r="2.5" fill="#1F2937" />
        </svg>
      );
    case "cup":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M44 26h6a6 6 0 0 1 0 12h-6" fill="none" stroke="#3182CE" strokeWidth="5" />
          <path d="M16 20h30l-4 28a6 6 0 0 1-6 5H26a6 6 0 0 1-6-5z" fill="#63B3ED" />
        </svg>
      );
    case "hat":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="18" y="18" width="28" height="22" rx="6" fill="#7C6BD6" />
          <ellipse cx="32" cy="40" rx="25" ry="7" fill="#5A4BB5" />
          <rect x="18" y="33" width="28" height="5" fill="#F6B93B" />
        </svg>
      );
    case "bed":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="22" width="6" height="28" rx="2" fill="#8B5A2B" />
          <rect x="52" y="30" width="6" height="20" rx="2" fill="#8B5A2B" />
          <rect x="12" y="32" width="40" height="12" rx="3" fill="#63B3ED" />
          <rect x="12" y="28" width="14" height="7" rx="3" fill="#FFFDF8" />
        </svg>
      );
    case "bird":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="30" cy="36" rx="18" ry="14" fill="#4299E1" />
          <polygon points="46,31 56,34 46,37" fill="#F6AD55" />
          <circle cx="38" cy="31" r="2.5" fill="#1F2937" />
          <path d="M18 36q10-8 16 2" fill="#2B6CB0" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 6l7.8 16 17.6 2.5-12.7 12.4 3 17.5L32 46l-15.7 8.4 3-17.5L6.6 24.5 24.2 22z" fill="#FFD93D" stroke="#F6AD55" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case "ball":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#E4573D" />
          <path d="M12 20q20 12 40 0M12 44q20-12 40 0" fill="none" stroke="#fff" strokeWidth="4" />
        </svg>
      );
    default:
      return <MemoryCardArt artKey={artKey} className={className} />;
  }
}
