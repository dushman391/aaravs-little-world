interface MemoryCardArtProps {
  readonly artKey: string;
  readonly accentColor?: string;
  readonly className?: string;
}

/**
 * Repo-safe flat-storybook SVG illustrations matching the placeholder toy keys
 * referenced in docs/port-specs/{memory-match,sleepy-stars}.md.
 * Real private image packs stay in R2 and never live in this repo.
 */
export function MemoryCardArt({
  artKey,
  accentColor = "#F6B93B",
  className = "toy3d-img",
}: MemoryCardArtProps) {
  switch (artKey) {
    // Sleepy Stars props
    case "cloud":
      return (
        <svg viewBox="0 0 100 80" className={className} aria-hidden="true">
          <g fill="#E3ECF8">
            <circle cx="30" cy="48" r="18" />
            <circle cx="52" cy="36" r="22" />
            <circle cx="72" cy="48" r="16" />
            <rect x="28" y="42" width="46" height="24" rx="12" />
          </g>
          <ellipse cx="52" cy="58" rx="30" ry="7" fill="#C4D4EB" opacity=".5" />
        </svg>
      );
    case "airplane":
      return (
        <svg viewBox="0 0 100 60" className={className} aria-hidden="true">
          <path d="M10 34L22 14h10l-4 18z" fill="#A9BCD6" />
          <path d="M12 34h62q18 0 20 8-4 6-20 6H24q-12 0-12-8z" fill="#CBD9EC" />
          <path d="M40 30l18-16h12L58 32z" fill="#9FB5D1" />
          <path d="M36 42l14 14h10L50 40z" fill="#93AAC7" />
          <circle cx="54" cy="38" r="2.6" fill="#465D82" />
          <circle cx="64" cy="38" r="2.6" fill="#465D82" />
          <circle cx="74" cy="38" r="2.6" fill="#465D82" />
        </svg>
      );
    case "moon":
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="sleepyMoonGrad" cx="38%" cy="34%" r="68%">
              <stop offset="0" stopColor="#FFF1BA" />
              <stop offset="0.7" stopColor="#F6CD6E" />
              <stop offset="1" stopColor="#DDA847" />
            </radialGradient>
          </defs>
          <path
            d="M62 12a38 38 0 1 0 24 67A31 31 0 1 1 62 12z"
            fill="url(#sleepyMoonGrad)"
          />
          <circle cx="31" cy="34" r="4.2" fill="#E3B353" opacity=".42" />
          <circle cx="22" cy="48" r="2.8" fill="#E3B353" opacity=".36" />
          <path
            d="M23 51q4 3.5 8 0"
            fill="none"
            stroke="#6E4E1B"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="21.5" cy="57.5" r="3.2" fill="#F29CB0" opacity=".48" />
          <path
            d="M25.5 63.5q5 4 10 0"
            fill="none"
            stroke="#6E4E1B"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      );

    // Animals theme (16)
    case "elephant":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="14" cy="30" rx="11" ry="15" fill="#7B879B" />
          <ellipse cx="50" cy="30" rx="11" ry="15" fill="#7B879B" />
          <ellipse cx="14" cy="31" rx="6" ry="9" fill="#E8B4BC" opacity=".7" />
          <ellipse cx="50" cy="31" rx="6" ry="9" fill="#E8B4BC" opacity=".7" />
          <circle cx="32" cy="31" r="18" fill="#8D99AE" />
          <path
            d="M32 36q0 14 10 15"
            fill="none"
            stroke="#8D99AE"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <circle cx="25" cy="27" r="2.6" fill="#1F2937" />
          <circle cx="39" cy="27" r="2.6" fill="#1F2937" />
        </svg>
      );
    case "dog":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="14" cy="34" rx="8" ry="15" fill="#8A5A34" transform="rotate(14 14 34)" />
          <ellipse cx="50" cy="34" rx="8" ry="15" fill="#8A5A34" transform="rotate(-14 50 34)" />
          <circle cx="32" cy="33" r="19" fill="#C98A55" />
          <ellipse cx="32" cy="40" rx="10" ry="8" fill="#F2DFC6" />
          <circle cx="25" cy="28" r="2.6" fill="#1F2937" />
          <circle cx="39" cy="28" r="2.6" fill="#1F2937" />
          <ellipse cx="32" cy="37" rx="4" ry="3" fill="#2B1D14" />
          <path d="M29 44q3 4 6 0" fill="#E86F7A" />
        </svg>
      );
    case "cat":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="14,28 18,9 30,22" fill="#D98B5F" />
          <polygon points="50,28 46,9 34,22" fill="#D98B5F" />
          <polygon points="17,24 20,14 27,22" fill="#F6B8C6" />
          <polygon points="47,24 44,14 37,22" fill="#F6B8C6" />
          <circle cx="32" cy="36" r="19" fill="#E39B71" />
          <circle cx="25" cy="33" r="2.5" fill="#1F2937" />
          <circle cx="39" cy="33" r="2.5" fill="#1F2937" />
          <circle cx="32" cy="39" r="3" fill="#F28482" />
          <path d="M12 37h11M12 42h10M41 37h11M42 42h10" stroke="#FFF4EA" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "cow":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 18q-6-10 2-10M46 18q6-10-2-10" stroke="#D9C7A3" strokeWidth="4" fill="none" strokeLinecap="round" />
          <ellipse cx="12" cy="24" rx="8" ry="5" fill="#3D3D3D" transform="rotate(-18 12 24)" />
          <ellipse cx="52" cy="24" rx="8" ry="5" fill="#3D3D3D" transform="rotate(18 52 24)" />
          <circle cx="32" cy="34" r="19" fill="#FAF6EC" />
          <circle cx="22" cy="25" r="7" fill="#3D3D3D" />
          <ellipse cx="32" cy="43" rx="14" ry="9" fill="#F7C4CC" />
          <circle cx="27" cy="43" r="2" fill="#8C4F59" />
          <circle cx="37" cy="43" r="2" fill="#8C4F59" />
          <circle cx="24" cy="30" r="2.5" fill="#1F2937" />
          <circle cx="40" cy="30" r="2.5" fill="#1F2937" />
        </svg>
      );
    case "lion":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="25" fill="#D97228" />
          <circle cx="17" cy="18" r="7" fill="#F6B93B" />
          <circle cx="47" cy="18" r="7" fill="#F6B93B" />
          <circle cx="32" cy="33" r="16" fill="#F6B93B" />
          <circle cx="26" cy="30" r="2.5" fill="#1F2937" />
          <circle cx="38" cy="30" r="2.5" fill="#1F2937" />
          <polygon points="32,34 28,38 36,38" fill="#5C3D2E" />
          <path d="M27 42q5 4 10 0" fill="none" stroke="#5C3D2E" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case "pig":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="14,26 16,10 29,20" fill="#E8849E" />
          <polygon points="50,26 48,10 35,20" fill="#E8849E" />
          <circle cx="32" cy="35" r="19" fill="#F7B2C4" />
          <ellipse cx="32" cy="40" rx="10" ry="7" fill="#E8849E" />
          <circle cx="28" cy="40" r="2" fill="#8C3E52" />
          <circle cx="36" cy="40" r="2" fill="#8C3E52" />
          <circle cx="24" cy="29" r="2.4" fill="#1F2937" />
          <circle cx="40" cy="29" r="2.4" fill="#1F2937" />
        </svg>
      );
    case "monkey":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="11" cy="32" r="8" fill="#9A6A44" />
          <circle cx="53" cy="32" r="8" fill="#9A6A44" />
          <circle cx="11" cy="32" r="4.5" fill="#E8C7A1" />
          <circle cx="53" cy="32" r="4.5" fill="#E8C7A1" />
          <circle cx="32" cy="33" r="19" fill="#8D5B36" />
          <path d="M20 33a8 8 0 0 1 12-4 8 8 0 0 1 12 4c0 9-5 15-12 15s-12-6-12-15z" fill="#E8C7A1" />
          <circle cx="26" cy="31" r="2.4" fill="#1F2937" />
          <circle cx="38" cy="31" r="2.4" fill="#1F2937" />
          <path d="M26 41q6 5 12 0" fill="none" stroke="#6E4427" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case "duck":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="19" fill="#FFD93D" />
          <path d="M28 15q4-8 8 0" fill="none" stroke="#E0A800" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="44" cy="39" rx="11" ry="6" fill="#F28C3C" />
          <circle cx="27" cy="29" r="3" fill="#1F2937" />
          <circle cx="28" cy="28" r="1" fill="#FFFFFF" />
          <circle cx="20" cy="37" r="4" fill="#F9A8BC" opacity=".6" />
        </svg>
      );
    case "sheep":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <g fill="#F5F0E6">
            <circle cx="20" cy="20" r="11" />
            <circle cx="32" cy="16" r="12" />
            <circle cx="44" cy="20" r="11" />
            <circle cx="15" cy="32" r="10" />
            <circle cx="49" cy="32" r="10" />
            <circle cx="22" cy="44" r="10" />
            <circle cx="42" cy="44" r="10" />
          </g>
          <ellipse cx="32" cy="36" rx="14" ry="15" fill="#46494F" />
          <circle cx="27" cy="33" r="2.5" fill="#FFFFFF" />
          <circle cx="37" cy="33" r="2.5" fill="#FFFFFF" />
          <path d="M28 42q4 3 8 0" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "horse":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="18,22 21,6 30,18" fill="#7B4B2A" />
          <polygon points="46,22 43,6 34,18" fill="#7B4B2A" />
          <path d="M28 12q14 0 18 14-8-2-16-2z" fill="#3D2618" />
          <rect x="19" y="18" width="26" height="36" rx="13" fill="#8D5B36" />
          <ellipse cx="32" cy="45" rx="11" ry="8" fill="#CFA47E" />
          <circle cx="27" cy="45" r="1.8" fill="#3D2618" />
          <circle cx="37" cy="45" r="1.8" fill="#3D2618" />
          <circle cx="25" cy="29" r="2.5" fill="#1F2937" />
          <circle cx="39" cy="29" r="2.5" fill="#1F2937" />
        </svg>
      );
    case "bear":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="17" cy="18" r="8" fill="#8C5E3C" />
          <circle cx="47" cy="18" r="8" fill="#8C5E3C" />
          <circle cx="17" cy="18" r="4" fill="#C9A27E" />
          <circle cx="47" cy="18" r="4" fill="#C9A27E" />
          <circle cx="32" cy="35" r="20" fill="#8C5E3C" />
          <ellipse cx="32" cy="40" rx="10" ry="7.5" fill="#C9A27E" />
          <circle cx="25" cy="31" r="2.5" fill="#1F2937" />
          <circle cx="39" cy="31" r="2.5" fill="#1F2937" />
          <circle cx="32" cy="37" r="3" fill="#2B1D14" />
        </svg>
      );
    case "panda":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="17" cy="18" r="8" fill="#2B2E33" />
          <circle cx="47" cy="18" r="8" fill="#2B2E33" />
          <circle cx="32" cy="35" r="20" fill="#FAF8F3" />
          <ellipse cx="23" cy="32" rx="6" ry="7" fill="#2B2E33" transform="rotate(-18 23 32)" />
          <ellipse cx="41" cy="32" rx="6" ry="7" fill="#2B2E33" transform="rotate(18 41 32)" />
          <circle cx="24" cy="32" r="2.2" fill="#FFFFFF" />
          <circle cx="40" cy="32" r="2.2" fill="#FFFFFF" />
          <ellipse cx="32" cy="41" rx="4" ry="2.8" fill="#2B2E33" />
        </svg>
      );
    case "owl":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="14,18 20,8 26,18" fill="#7D6B91" />
          <polygon points="38,18 44,8 50,18" fill="#7D6B91" />
          <ellipse cx="32" cy="35" rx="20" ry="22" fill="#7D6B91" />
          <ellipse cx="32" cy="44" rx="13" ry="12" fill="#C7BDD4" />
          <circle cx="24" cy="29" r="7.5" fill="#FFFFFF" />
          <circle cx="40" cy="29" r="7.5" fill="#FFFFFF" />
          <circle cx="24" cy="29" r="3.2" fill="#1F2937" />
          <circle cx="40" cy="29" r="3.2" fill="#1F2937" />
          <polygon points="32,33 27,40 37,40" fill="#F4A261" />
        </svg>
      );
    case "fox":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="12,30 16,8 30,22" fill="#E67E45" />
          <polygon points="52,30 48,8 34,22" fill="#E67E45" />
          <polygon points="15,24 18,13 26,21" fill="#2E2623" />
          <polygon points="49,24 46,13 38,21" fill="#2E2623" />
          <path d="M12 34c0-10 9-16 20-16s20 6 20 16c0 12-12 20-20 20S12 46 12 34z" fill="#E67E45" />
          <path d="M12 36q12 2 20 18-16-2-20-18zM52 36q-12 2-20 18 16-2 20-18z" fill="#FAF6EE" />
          <circle cx="24" cy="33" r="2.6" fill="#1F2937" />
          <circle cx="40" cy="33" r="2.6" fill="#1F2937" />
          <circle cx="32" cy="49" r="3.4" fill="#2E2623" />
        </svg>
      );
    case "frog":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="21" cy="20" r="8" fill="#57B84B" />
          <circle cx="43" cy="20" r="8" fill="#57B84B" />
          <ellipse cx="32" cy="38" rx="22" ry="16" fill="#57B84B" />
          <ellipse cx="32" cy="44" rx="14" ry="8" fill="#A8E09A" />
          <circle cx="21" cy="20" r="4" fill="#FFFFFF" />
          <circle cx="43" cy="20" r="4" fill="#FFFFFF" />
          <circle cx="21" cy="20" r="2" fill="#1F2937" />
          <circle cx="43" cy="20" r="2" fill="#1F2937" />
          <path d="M22 40q10 7 20 0" fill="none" stroke="#1B4332" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "bee":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="22" cy="22" rx="10" ry="13" fill="#DDF3FF" opacity=".9" transform="rotate(-24 22 22)" />
          <ellipse cx="42" cy="22" rx="10" ry="13" fill="#DDF3FF" opacity=".9" transform="rotate(24 42 22)" />
          <ellipse cx="32" cy="37" rx="18" ry="14" fill="#FFD93D" />
          <rect x="20" y="25" width="6" height="24" rx="3" fill="#2E2623" />
          <rect x="31" y="23" width="6" height="28" rx="3" fill="#2E2623" />
          <circle cx="44" cy="34" r="2.4" fill="#1F2937" />
        </svg>
      );

    // Sea friends theme (12)
    case "dolphin":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M12 40c2-16 18-24 32-18 8 4 12 10 14 14-8 2-12 2-18 0-8 10-20 12-28 4z" fill="#5FA8D3" />
          <path d="M26 22l4-10 8 10z" fill="#3E7CB1" />
          <path d="M12 40l-7 8 2-10-4-8z" fill="#3E7CB1" />
          <circle cx="44" cy="30" r="2.4" fill="#1F2937" />
        </svg>
      );
    case "whale":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 38c0-14 12-20 26-20 12 0 18 7 18 17 0 8-6 13-16 13H22c-7 0-12-4-12-10z" fill="#3E7CB1" />
          <path d="M16 44q14 6 28-2" fill="none" stroke="#BDEBFF" strokeWidth="4" strokeLinecap="round" />
          <path d="M50 38l10-8v16z" fill="#2A5C8A" />
          <circle cx="23" cy="33" r="2.8" fill="#FFFFFF" />
          <path d="M28 16q-3-7-8-6M32 16q3-7 8-6" fill="none" stroke="#74C0FC" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "shark":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M8 38c6-12 18-16 30-16l16 12c-8 10-22 14-34 12z" fill="#6C889C" />
          <path d="M28 22l6-12 7 12z" fill="#516B7E" />
          <path d="M8 38l-4-12 6 8-2 12z" fill="#516B7E" />
          <circle cx="43" cy="31" r="2.3" fill="#1F2937" />
          <path d="M36 40l3-3 3 3 3-3" fill="none" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );
    case "crab":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 32L10 22M46 32l8-10" stroke="#C93B2E" strokeWidth="5" strokeLinecap="round" />
          <circle cx="13" cy="20" r="7" fill="#E4573D" />
          <circle cx="51" cy="20" r="7" fill="#E4573D" />
          <path d="M14 44l-6 6M22 47l-4 7M42 47l4 7M50 44l6 6" stroke="#C93B2E" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="32" cy="38" rx="18" ry="13" fill="#E4573D" />
          <circle cx="26" cy="34" r="2.6" fill="#FFFFFF" />
          <circle cx="38" cy="34" r="2.6" fill="#FFFFFF" />
          <circle cx="26" cy="34" r="1.2" fill="#1F2937" />
          <circle cx="38" cy="34" r="1.2" fill="#1F2937" />
        </svg>
      );
    case "octopus":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="26" r="16" fill="#9B72CF" />
          <path d="M16 40q-4 12 4 14M25 41q-1 13 5 13M39 41q1 13-5 13M48 40q4 12-4 14" fill="none" stroke="#8558BC" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="26" cy="25" r="3" fill="#FFFFFF" />
          <circle cx="38" cy="25" r="3" fill="#FFFFFF" />
          <circle cx="26.5" cy="25" r="1.5" fill="#1F2937" />
          <circle cx="38.5" cy="25" r="1.5" fill="#1F2937" />
        </svg>
      );
    case "turtle":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="51" cy="32" r="7" fill="#69DB7C" />
          <circle cx="20" cy="48" r="5" fill="#69DB7C" />
          <circle cx="40" cy="48" r="5" fill="#69DB7C" />
          <ellipse cx="30" cy="34" rx="18" ry="14" fill="#3F9D63" />
          <path d="M20 34l10-8 10 8-10 8z" fill="#2B7A4B" opacity=".55" />
          <circle cx="53" cy="30" r="1.8" fill="#1F2937" />
        </svg>
      );
    case "fish":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 32L6 18q6 14 0 28z" fill="#D96C1E" />
          <path d="M16 32Q28 14 48 18q10 4 12 14-2 10-12 14-20 4-32-14z" fill="#F28C3C" />
          <circle cx="46" cy="28" r="3" fill="#FFFFFF" />
          <circle cx="47" cy="28" r="1.6" fill="#1F2937" />
        </svg>
      );
    case "starfish":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 7l7 16 17 2-12 12 3 17-15-8-15 8 3-17L8 25l17-2z" fill="#F2843B" />
          <circle cx="27" cy="32" r="2.3" fill="#1F2937" />
          <circle cx="37" cy="32" r="2.3" fill="#1F2937" />
          <path d="M28 38q4 3 8 0" fill="none" stroke="#8A3E12" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "jellyfish":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M20 36q-2 10 2 18M28 36q2 10-2 18M36 36q-2 10 2 18M44 36q2 10-2 18" fill="none" stroke="#E88DB8" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M14 36a18 18 0 0 1 36 0z" fill="#F2A4C7" />
          <circle cx="26" cy="27" r="2.2" fill="#1F2937" />
          <circle cx="38" cy="27" r="2.2" fill="#1F2937" />
        </svg>
      );
    case "squid":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M22 40q-4 10 0 16M30 40v17M38 40v17M42 40q4 10 0 16" stroke="#D96682" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <polygon points="32,6 16,28 48,28" fill="#EE7E99" />
          <rect x="20" y="24" width="24" height="18" rx="9" fill="#EE7E99" />
          <circle cx="27" cy="33" r="2.4" fill="#1F2937" />
          <circle cx="37" cy="33" r="2.4" fill="#1F2937" />
        </svg>
      );
    case "pufferfish":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <g fill="#E0A834">
            <circle cx="14" cy="32" r="4" />
            <circle cx="50" cy="32" r="4" />
            <circle cx="32" cy="14" r="4" />
            <circle cx="32" cy="50" r="4" />
            <circle cx="19" cy="19" r="3.5" />
            <circle cx="45" cy="19" r="3.5" />
            <circle cx="19" cy="45" r="3.5" />
            <circle cx="45" cy="45" r="3.5" />
          </g>
          <circle cx="32" cy="32" r="18" fill="#F4C95D" />
          <circle cx="26" cy="29" r="2.5" fill="#1F2937" />
          <circle cx="38" cy="29" r="2.5" fill="#1F2937" />
          <circle cx="32" cy="37" r="2.5" fill="#C97D28" />
        </svg>
      );
    case "seal":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="36" rx="20" ry="16" fill="#99A9B5" />
          <ellipse cx="32" cy="42" rx="11" ry="7" fill="#D4DCE2" />
          <circle cx="25" cy="31" r="2.6" fill="#1F2937" />
          <circle cx="39" cy="31" r="2.6" fill="#1F2937" />
          <circle cx="32" cy="39" r="3" fill="#2F3B44" />
          <path d="M16 41h9M39 41h9" stroke="#2F3B44" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    // Yummy food theme (11)
    case "apple":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 22c-10-4-18 4-18 15 0 11 8 18 18 16 10 2 18-5 18-16 0-11-8-19-18-15z" fill="#E4573D" />
          <ellipse cx="24" cy="32" rx="4" ry="8" fill="#FFFFFF" opacity=".24" transform="rotate(-12 24 32)" />
          <path d="M32 19V11" stroke="#6B4423" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="39" cy="14" rx="6" ry="3.5" fill="#57B84B" transform="rotate(-22 39 14)" />
        </svg>
      );
    case "watermelon":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M8 26a24 24 0 0 0 48 0z" fill="#3F9D63" />
          <path d="M12 26a20 20 0 0 0 40 0z" fill="#F2F7E9" />
          <path d="M15 26a17 17 0 0 0 34 0z" fill="#F25C69" />
          <circle cx="24" cy="34" r="2" fill="#2B1D14" />
          <circle cx="32" cy="38" r="2" fill="#2B1D14" />
          <circle cx="40" cy="34" r="2" fill="#2B1D14" />
        </svg>
      );
    case "pineapple":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M24 22l-4-12 8 8 4-10 4 10 8-8-4 12z" fill="#3F9D63" />
          <ellipse cx="32" cy="39" rx="15" ry="17" fill="#F6B93B" />
          <path d="M20 32l24 14M20 46l24-14" stroke="#D98F1E" strokeWidth="2.5" opacity=".6" />
        </svg>
      );
    case "bscake":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="30" y="14" width="4" height="12" rx="2" fill="#74C0FC" />
          <circle cx="32" cy="11" r="4" fill="#FFD93D" />
          <rect x="14" y="26" width="36" height="26" rx="8" fill="#F7C4D2" />
          <path d="M14 34q6 6 12 0t12 0 12 0v-8H14z" fill="#FFF8EE" />
          <rect x="14" y="42" width="36" height="5" fill="#E88DB8" />
        </svg>
      );
    case "cookie":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="21" fill="#C88E56" />
          <circle cx="24" cy="24" r="3.4" fill="#4A2C1D" />
          <circle cx="40" cy="26" r="3.2" fill="#4A2C1D" />
          <circle cx="28" cy="39" r="3.4" fill="#4A2C1D" />
          <circle cx="41" cy="40" r="2.8" fill="#4A2C1D" />
          <circle cx="34" cy="30" r="2.4" fill="#4A2C1D" />
        </svg>
      );
    case "egg":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M14 38c-4-12 8-22 20-20s20 12 16 24-20 16-30 8c-4-3-4-8-6-12z" fill="#FFFDF8" stroke="#E5DEC9" strokeWidth="2.5" />
          <circle cx="33" cy="34" r="10" fill="#FFD043" />
          <circle cx="30" cy="30" r="2.5" fill="#FFF7D6" opacity=".8" />
        </svg>
      );
    case "milk":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="20,20 32,10 44,20" fill="#5FA8D3" />
          <rect x="20" y="20" width="24" height="34" rx="4" fill="#F8FBFF" stroke="#B7D6EB" strokeWidth="2.5" />
          <rect x="20" y="34" width="24" height="10" fill="#5FA8D3" opacity=".85" />
        </svg>
      );
    case "carrot":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M45 17l4-8M49 21l8-4M47 19l8-10" stroke="#47A845" strokeWidth="4" strokeLinecap="round" />
          <path d="M15 49L42 16l9 9-33 27q-4 2-3-3z" fill="#F28C3C" />
        </svg>
      );
    case "jam":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="20" y="13" width="24" height="9" rx="3" fill="#E9D8A6" />
          <rect x="17" y="21" width="30" height="33" rx="9" fill="#C93B4E" />
          <rect x="21" y="32" width="22" height="13" rx="3" fill="#FFF8EE" />
          <circle cx="32" cy="38.5" r="3.5" fill="#C93B4E" />
        </svg>
      );
    case "yogurt":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 24h32l-4 30H20z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2.5" />
          <path d="M14 24q18-10 36 0z" fill="#F4A4B8" />
          <circle cx="32" cy="39" r="5" fill="#F4A4B8" />
        </svg>
      );
    case "lemonade":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M36 22l8-12" stroke="#E4573D" strokeWidth="4" strokeLinecap="round" />
          <path d="M18 22h28l-4 32H22z" fill="#FFF8DC" stroke="#E2E8F0" strokeWidth="2" />
          <path d="M20 30h24l-3 22H23z" fill="#FFE066" />
          <circle cx="44" cy="24" r="6" fill="#FFD93D" stroke="#F4A261" strokeWidth="2" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="20" fill={accentColor} />
          <circle cx="25" cy="28" r="2.8" fill="#1F2937" />
          <circle cx="39" cy="28" r="2.8" fill="#1F2937" />
          <path d="M25 38q7 6 14 0" fill="none" stroke="#1F2937" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
  }
}
