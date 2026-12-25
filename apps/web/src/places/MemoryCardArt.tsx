interface MemoryCardArtProps {
  readonly artKey: string;
  readonly accentColor: string;
}

export function MemoryCardArt({ artKey, accentColor }: MemoryCardArtProps) {
  switch (artKey) {
    // Animals theme
    case "lion":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#E67700" />
          <circle cx="32" cy="32" r="16" fill={accentColor} />
          <circle cx="26" cy="29" r="2.5" fill="#1F2937" />
          <circle cx="38" cy="29" r="2.5" fill="#1F2937" />
          <polygon points="32,33 28,37 36,37" fill="#5C3D2E" />
          <path d="M27 40q5 4 10 0" fill="none" stroke="#5C3D2E" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case "owl":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <ellipse cx="32" cy="35" rx="20" ry="21" fill={accentColor} />
          <circle cx="24" cy="29" r="7" fill="#FFFFFF" />
          <circle cx="40" cy="29" r="7" fill="#FFFFFF" />
          <circle cx="24" cy="29" r="3" fill="#1F2937" />
          <circle cx="40" cy="29" r="3" fill="#1F2937" />
          <polygon points="32,34 28,40 36,40" fill="#FAB005" />
        </svg>
      );
    case "bear":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <circle cx="17" cy="18" r="8" fill={accentColor} />
          <circle cx="47" cy="18" r="8" fill={accentColor} />
          <circle cx="32" cy="35" r="20" fill={accentColor} />
          <ellipse cx="32" cy="40" rx="10" ry="7" fill="#E6CCB2" />
          <circle cx="25" cy="31" r="2.5" fill="#1F2937" />
          <circle cx="39" cy="31" r="2.5" fill="#1F2937" />
          <circle cx="32" cy="37" r="3" fill="#2B1D14" />
        </svg>
      );
    case "cat":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <polygon points="14,28 18,10 30,22" fill={accentColor} />
          <polygon points="50,28 46,10 34,22" fill={accentColor} />
          <circle cx="32" cy="36" r="19" fill={accentColor} />
          <circle cx="25" cy="33" r="2.5" fill="#FFFFFF" />
          <circle cx="39" cy="33" r="2.5" fill="#FFFFFF" />
          <circle cx="32" cy="39" r="2.8" fill="#FFD6E7" />
          <path d="M13 38h10M41 38h10" stroke="#FFF0F6" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "frog":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <circle cx="21" cy="20" r="8" fill={accentColor} />
          <circle cx="43" cy="20" r="8" fill={accentColor} />
          <ellipse cx="32" cy="38" rx="22" ry="16" fill={accentColor} />
          <circle cx="21" cy="20" r="4" fill="#FFFFFF" />
          <circle cx="43" cy="20" r="4" fill="#FFFFFF" />
          <circle cx="21" cy="20" r="2" fill="#1F2937" />
          <circle cx="43" cy="20" r="2" fill="#1F2937" />
          <path d="M22 40q10 8 20 0" fill="none" stroke="#1B4332" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "duck":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <circle cx="32" cy="34" r="19" fill={accentColor} />
          <ellipse cx="44" cy="38" rx="11" ry="6" fill="#FD7E14" />
          <circle cx="27" cy="29" r="3" fill="#1F2937" />
          <circle cx="28" cy="28" r="1" fill="#FFFFFF" />
        </svg>
      );

    // Sea theme
    case "whale":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <path d="M10 38c0-14 12-20 26-20 12 0 18 7 18 17 0 8-6 13-16 13H22c-7 0-12-4-12-10z" fill={accentColor} />
          <path d="M50 38l10-8v16z" fill={accentColor} />
          <circle cx="23" cy="33" r="2.8" fill="#FFFFFF" />
          <path d="M28 16q-3-7-8-6M32 16q3-7 8-6" fill="none" stroke="#74C0FC" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "octopus":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <circle cx="32" cy="26" r="16" fill={accentColor} />
          <path d="M16 40q-4 12 4 14M25 41q-1 13 5 13M39 41q1 13-5 13M48 40q4 12-4 14" fill="none" stroke={accentColor} strokeWidth="5" strokeLinecap="round" />
          <circle cx="26" cy="25" r="3" fill="#FFFFFF" />
          <circle cx="38" cy="25" r="3" fill="#FFFFFF" />
        </svg>
      );
    case "turtle":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <ellipse cx="30" cy="34" rx="18" ry="14" fill={accentColor} />
          <circle cx="51" cy="32" r="7" fill="#69DB7C" />
          <circle cx="53" cy="30" r="1.8" fill="#1F2937" />
          <circle cx="20" cy="48" r="5" fill="#69DB7C" />
          <circle cx="40" cy="48" r="5" fill="#69DB7C" />
        </svg>
      );
    case "crab":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <ellipse cx="32" cy="38" rx="18" ry="13" fill={accentColor} />
          <circle cx="15" cy="21" r="7" fill={accentColor} />
          <circle cx="49" cy="21" r="7" fill={accentColor} />
          <circle cx="26" cy="34" r="2.6" fill="#FFFFFF" />
          <circle cx="38" cy="34" r="2.6" fill="#FFFFFF" />
        </svg>
      );
    case "starfish":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <path d="M32 8l7 16 17 2-12 12 3 17-15-8-15 8 3-17L8 26l17-2z" fill={accentColor} />
          <circle cx="27" cy="32" r="2.3" fill="#1F2937" />
          <circle cx="37" cy="32" r="2.3" fill="#1F2937" />
        </svg>
      );
    case "shell":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <path d="M12 40c0-14 9-24 20-24s20 10 20 24l-12 10H24z" fill={accentColor} />
          <path d="M32 16v34M22 20l6 30M42 20l-6 30" stroke="#FFF0F6" strokeWidth="2.4" />
        </svg>
      );

    // Yummy theme
    case "apple":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <path d="M32 22c-10-4-18 4-18 15 0 11 8 18 18 16 10 2 18-5 18-16 0-11-8-19-18-15z" fill={accentColor} />
          <path d="M32 19V11" stroke="#5C3D2E" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="39" cy="14" rx="6" ry="3.5" fill="#40C057" transform="rotate(-22 39 14)" />
        </svg>
      );
    case "banana":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <path d="M16 44c14 6 32-4 34-26 3 16-6 34-24 36-5 1-9-3-10-10z" fill={accentColor} />
          <circle cx="50" cy="18" r="3" fill="#5C3D2E" />
        </svg>
      );
    case "berry":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <path d="M32 54c-12-6-18-18-16-28 2-8 10-10 16-8 6-2 14 0 16 8 2 10-4 22-16 28z" fill={accentColor} />
          <path d="M22 18l10 5 10-5-5-6-5 4-5-4z" fill="#40C057" />
          <circle cx="26" cy="30" r="2" fill="#FFE066" />
          <circle cx="38" cy="30" r="2" fill="#FFE066" />
          <circle cx="32" cy="40" r="2" fill="#FFE066" />
        </svg>
      );
    case "carrot":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <path d="M18 48L44 16l8 8-26 26z" fill={accentColor} />
          <path d="M46 16l4-8M50 20l8-4M48 18l8-10" stroke="#40C057" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case "cookie":
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <circle cx="32" cy="32" r="21" fill={accentColor} />
          <circle cx="24" cy="24" r="3.2" fill="#4A2C1D" />
          <circle cx="40" cy="26" r="3.2" fill="#4A2C1D" />
          <circle cx="28" cy="39" r="3.2" fill="#4A2C1D" />
          <circle cx="41" cy="40" r="2.8" fill="#4A2C1D" />
        </svg>
      );
    case "melon":
    default:
      return (
        <svg viewBox="0 0 64 64" className="memory-art" aria-hidden="true">
          <path d="M10 38a22 22 0 0 0 44 0z" fill={accentColor} />
          <path d="M14 38a18 18 0 0 0 36 0z" fill="#FF6B6B" />
          <circle cx="26" cy="44" r="2" fill="#1F2937" />
          <circle cx="32" cy="47" r="2" fill="#1F2937" />
          <circle cx="38" cy="44" r="2" fill="#1F2937" />
        </svg>
      );
  }
}
