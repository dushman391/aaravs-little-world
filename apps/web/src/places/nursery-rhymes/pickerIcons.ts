import type { RhymeId } from "@alw/shared";

/**
 * Recreated-original 100x100 inline SVG mini-scenes matching the signature
 * elements and colours in docs/port-specs/nursery-rhymes-part1.md.
 */
export const RHYME_PICKER_ICONS: Readonly<Record<RhymeId, string>> = {
  twinkle:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#243a75"/>` +
    `<circle cx="74" cy="24" r="14" fill="#f6b93b"/>` +
    `<path d="M74 9l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#ffd93d"/>` +
    `<circle cx="70" cy="23" r="1.6" fill="#5b4a1f"/><circle cx="78" cy="23" r="1.6" fill="#5b4a1f"/>` +
    `<path d="M70 28q4 3 8 0" stroke="#5b4a1f" stroke-width="1.6" fill="none" stroke-linecap="round"/>` +
    `<path d="M16 96V48a28 28 0 0 1 46 0v48z" fill="#9a8468"/>` +
    `<path d="M24 92V50a20 20 0 0 1 30 0v42z" fill="#f7c948"/>` +
    `<circle cx="34" cy="58" r="7" fill="#f6c391"/><path d="M27 65h14v18H27z" fill="#c22e3a"/>` +
    `<ellipse cx="52" cy="70" rx="9" ry="7" fill="#fbf7ec"/><circle cx="57" cy="63" r="5.5" fill="#fbf7ec"/>` +
    `<ellipse cx="82" cy="70" rx="9" ry="12" fill="#c99a5e"/><circle cx="82" cy="56" r="8" fill="#e8cfa0"/>` +
    `<path d="M62 84Q78 78 96 72" stroke="#8a5a34" stroke-width="5" stroke-linecap="round" fill="none"/>` +
    `</svg>`,

  humpty:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#bfe3f2"/>` +
    `<rect x="0" y="54" width="100" height="46" fill="#8a7358"/>` +
    `<ellipse cx="14" cy="66" rx="15" ry="11" fill="#c94f42"/><ellipse cx="42" cy="66" rx="16" ry="11" fill="#3e7cb1"/>` +
    `<ellipse cx="72" cy="66" rx="16" ry="11" fill="#f6b93b"/><ellipse cx="94" cy="66" rx="14" ry="11" fill="#9b59b6"/>` +
    `<ellipse cx="22" cy="86" rx="16" ry="11" fill="#57b84b"/><ellipse cx="54" cy="86" rx="17" ry="11" fill="#e5638c"/>` +
    `<ellipse cx="84" cy="86" rx="16" ry="11" fill="#d9b87e"/>` +
    `<ellipse cx="48" cy="40" rx="18" ry="23" fill="#f7d774"/>` +
    `<path d="M32 48h32v10H32z" fill="#3c4a7a"/><path d="M40 48l8-4 8 4-8 4z" fill="#d92b20"/>` +
    `<circle cx="42" cy="36" r="2.2" fill="#2b1c12"/><circle cx="54" cy="36" r="2.2" fill="#2b1c12"/>` +
    `<path d="M42 42q6 5 12 0" stroke="#8a3b2e" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    `<g transform="translate(76 22) rotate(26)"><ellipse cx="0" cy="4" rx="13" ry="4" fill="#c98a3a"/><path d="M-8 4l3-11h10l3 11z" fill="#e0a44a"/></g>` +
    `</svg>`,

  jackjill:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#a8d4ea"/>` +
    `<path d="M0 100L0 68Q42 32 70 28Q88 26 100 54V100Z" fill="#a9c62e"/>` +
    `<path d="M16 98Q40 68 70 36" stroke="#e3c493" stroke-width="18" fill="none" stroke-linecap="round"/>` +
    `<rect x="64" y="24" width="22" height="16" rx="3" fill="#8a7a62"/>` +
    `<path d="M58 24l17-14 17 14z" fill="#d92b20"/>` +
    `<ellipse cx="32" cy="46" rx="10" ry="12" fill="#e85d10"/>` +
    `<circle cx="32" cy="54" r="9" fill="#f8cfa5"/><path d="M22 64l20 0 5 24H17z" fill="#35a3ae"/>` +
    `<circle cx="64" cy="54" r="9" fill="#f6c391"/><path d="M56 64h16v22H56z" fill="#3c4a7a"/>` +
    `<rect x="42" y="70" width="14" height="15" rx="3" fill="#d81b74"/>` +
    `</svg>`,

  buckle:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#bfe3f2"/>` +
    `<rect x="0" y="54" width="100" height="46" fill="#a9c62e"/>` +
    `<path d="M6 42h8v20H6zM22 42h8v20h-8zM38 42h8v20h-8zM54 42h8v20h-8zM70 42h8v20h-8zM86 42h8v20h-8z" fill="#e5638c"/>` +
    `<text x="20" y="30" font-size="22" font-weight="900" fill="#d92b20" font-family="Comic Sans MS,cursive">1</text>` +
    `<text x="72" y="30" font-size="22" font-weight="900" fill="#3e7cb1" font-family="Comic Sans MS,cursive">2</text>` +
    `<circle cx="52" cy="44" r="9" fill="#f2b98a"/><path d="M39 40q13-16 26 0z" fill="#c98a3a"/>` +
    `<rect x="44" y="53" width="16" height="22" rx="4" fill="#2c5a9e"/>` +
    `<path d="M40 76q18-10 34 0q6 14-18 14q-20 0-16-14z" fill="#d92b20"/>` +
    `<ellipse cx="22" cy="76" rx="11" ry="9" fill="#fbf7ec"/><circle cx="31" cy="69" r="5.5" fill="#fbf7ec"/>` +
    `</svg>`,

  spider:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#a8d4ea"/>` +
    `<rect x="0" y="0" width="28" height="100" fill="#c94f42"/>` +
    `<rect x="30" y="0" width="16" height="72" fill="#9aa3ad"/>` +
    `<ellipse cx="56" cy="86" rx="30" ry="9" fill="#7fd4f7"/>` +
    `<path d="M62 12l-4 12M78 16l-4 12M88 30l-4 12M54 34l-4 12" stroke="#eef6fc" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M46 52l-16-8M46 58l-18 2M46 64l-14 12M74 52l16-8M74 58l18 2M74 64l14 12" stroke="#5d4037" stroke-width="4" stroke-linecap="round"/>` +
    `<circle cx="60" cy="56" r="16" fill="#6d4c41"/>` +
    `<ellipse cx="54" cy="52" rx="4.5" ry="6" fill="#fff"/><ellipse cx="66" cy="52" rx="4.5" ry="6" fill="#fff"/>` +
    `<circle cx="54" cy="52" r="2.2" fill="#2b1c12"/><circle cx="66" cy="52" r="2.2" fill="#2b1c12"/>` +
    `</svg>`,

  teddy:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#f2d8b8"/>` +
    `<ellipse cx="50" cy="82" rx="38" ry="12" fill="#c94f42"/>` +
    `<circle cx="34" cy="28" r="9" fill="#b98a5e"/><circle cx="66" cy="28" r="9" fill="#b98a5e"/>` +
    `<ellipse cx="50" cy="64" rx="22" ry="22" fill="#b98a5e"/>` +
    `<ellipse cx="50" cy="66" rx="13" ry="14" fill="#e8cfa0"/>` +
    `<circle cx="50" cy="36" r="18" fill="#b98a5e"/>` +
    `<ellipse cx="50" cy="42" rx="9" ry="7" fill="#e8cfa0"/>` +
    `<circle cx="44" cy="33" r="2.3" fill="#2b1c12"/><circle cx="56" cy="33" r="2.3" fill="#2b1c12"/>` +
    `<circle cx="50" cy="40" r="3" fill="#4a2e1b"/>` +
    `<path d="M40 52l10 4 10-4-10 8z" fill="#d92b20"/>` +
    `<text x="74" y="28" font-size="18" font-weight="900" fill="#7fb8d9" font-family="Comic Sans MS,cursive">Z</text>` +
    `</svg>`,

  bus:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#a8d4ea"/>` +
    `<rect x="0" y="68" width="100" height="32" fill="#5d666f"/>` +
    `<path d="M10 68V34q0-10 12-10h52q16 0 16 20v24z" fill="#f7b731"/>` +
    `<rect x="16" y="30" width="16" height="18" rx="3" fill="#bfe9f7"/>` +
    `<rect x="37" y="30" width="16" height="18" rx="3" fill="#bfe9f7"/>` +
    `<rect x="58" y="30" width="14" height="18" rx="3" fill="#bfe9f7"/>` +
    `<circle cx="24" cy="41" r="4.5" fill="#f2c29b"/><circle cx="45" cy="41" r="4.5" fill="#8a5a3c"/>` +
    `<rect x="74" y="42" width="11" height="26" fill="#e8a51f"/>` +
    `<path d="M12 56h76" stroke="#c94f42" stroke-width="5"/>` +
    `<circle cx="28" cy="70" r="11" fill="#2e3440"/><circle cx="28" cy="70" r="5" fill="#c9d4dc"/>` +
    `<circle cx="72" cy="70" r="11" fill="#2e3440"/><circle cx="72" cy="70" r="5" fill="#c9d4dc"/>` +
    `<path d="M74 32l8 16M84 32l-4 16" stroke="#37423c" stroke-width="2.5"/>` +
    `</svg>`,

  headshoulders:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#a8d4ea"/>` +
    `<circle cx="80" cy="20" r="11" fill="#ffd93d"/>` +
    `<rect x="0" y="72" width="100" height="28" fill="#93c23a"/>` +
    `<path d="M36 46L18 22M64 46L82 22" stroke="#f2c29b" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M40 68L34 88M60 68L66 88" stroke="#2c5a9e" stroke-width="9" stroke-linecap="round"/>` +
    `<rect x="34" y="42" width="32" height="28" rx="6" fill="#e4573d"/>` +
    `<circle cx="50" cy="26" r="15" fill="#f2c29b"/>` +
    `<path d="M36 24q14-18 28 0z" fill="#3a2417"/>` +
    `<circle cx="45" cy="26" r="2" fill="#2b1c12"/><circle cx="55" cy="26" r="2" fill="#2b1c12"/>` +
    `<path d="M45 33q5 4 10 0" stroke="#8a3b2e" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    `</svg>`,

  mary:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#bfe3f2"/>` +
    `<path d="M0 100V62Q50 52 100 62V100Z" fill="#a9c62e"/>` +
    `<path d="M20 98Q52 72 78 60" stroke="#e3c493" stroke-width="14" fill="none" stroke-linecap="round"/>` +
    `<rect x="64" y="34" width="28" height="26" fill="#e8dcc4"/>` +
    `<path d="M60 36l18-16 18 16z" fill="#c94f42"/>` +
    `<circle cx="32" cy="40" r="10" fill="#f2c29b"/><circle cx="32" cy="28" r="6" fill="#5d3a24"/>` +
    `<path d="M22 50h20l6 28H16z" fill="#3e7cb1"/>` +
    `<circle cx="62" cy="70" r="11" fill="#fbf7ec"/><circle cx="72" cy="68" r="9" fill="#fbf7ec"/>` +
    `<ellipse cx="78" cy="66" rx="7" ry="6" fill="#6d5a4a"/>` +
    `</svg>`,

  macdonald:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#a8d4ea"/>` +
    `<rect x="0" y="64" width="100" height="36" fill="#a9c62e"/>` +
    `<path d="M8 68V38l22-16 22 16v30z" fill="#c94f42"/>` +
    `<rect x="20" y="48" width="20" height="20" fill="#a83a2a"/><path d="M20 48l20 20M40 48L20 68" stroke="#fff6ea" stroke-width="2.5"/>` +
    `<ellipse cx="72" cy="70" rx="16" ry="11" fill="#fbf7ec"/><ellipse cx="66" cy="68" rx="6" ry="5" fill="#8a5a34"/>` +
    `<rect x="78" y="54" width="12" height="12" rx="4" fill="#fbf7ec"/><ellipse cx="84" cy="64" rx="7" ry="4" fill="#f2a7bb"/>` +
    `<circle cx="46" cy="46" r="9" fill="#f2b98a"/><path d="M32 42h28l-6-9H38z" fill="#e8c96a"/>` +
    `<rect x="38" y="55" width="16" height="22" fill="#2c5a9e"/>` +
    `</svg>`,

  johnny:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#f7e3c2"/>` +
    `<path d="M4 12Q50 28 96 12" stroke="#8a5a34" stroke-width="2" fill="none"/>` +
    `<path d="M16 15l8 12 8-10z" fill="#e4573d"/><path d="M44 20l8 12 8-12z" fill="#f6b93b"/><path d="M72 17l8 11 8-13z" fill="#57b84b"/>` +
    `<circle cx="70" cy="46" r="12" fill="#c68642"/><path d="M62 50q8-4 16 0" stroke="#241812" stroke-width="4" stroke-linecap="round"/>` +
    `<rect x="58" y="58" width="24" height="32" rx="5" fill="#4e7a5a"/>` +
    `<circle cx="28" cy="54" r="10" fill="#d99a68"/><rect x="18" y="64" width="20" height="26" rx="5" fill="#f6b93b"/>` +
    `<rect x="40" y="68" width="16" height="18" rx="4" fill="#eaf6fc" stroke="#bde0f5" stroke-width="2"/>` +
    `<rect x="38" y="64" width="20" height="6" rx="2" fill="#e4573d"/>` +
    `<path d="M36 58l14-10" stroke="#b6bec7" stroke-width="4" stroke-linecap="round"/>` +
    `</svg>`,

  rain:
    `<svg viewBox="0 0 100 100" aria-hidden="true">` +
    `<rect width="100" height="100" rx="18" fill="#9db2c6"/>` +
    `<rect x="46" y="18" width="54" height="66" fill="#c9a877"/>` +
    `<path d="M42 22l58-10v14L42 36z" fill="#c22e3a"/>` +
    `<path d="M6 88C2 62 12 42 26 30C34 52 28 72 18 90z" fill="#57ad3e"/>` +
    `<circle cx="42" cy="46" r="11" fill="#f2c29b"/><rect x="30" y="56" width="24" height="22" rx="5" fill="#f2c41c"/>` +
    `<ellipse cx="74" cy="56" rx="11" ry="8" fill="#f49b42"/><circle cx="65" cy="49" r="7" fill="#f49b42"/>` +
    `<rect x="0" y="62" width="100" height="8" rx="4" fill="#f06292"/>` +
    `<rect x="10" y="68" width="7" height="24" fill="#e91e8c"/><rect x="32" y="68" width="7" height="24" fill="#e91e8c"/>` +
    `<rect x="54" y="68" width="7" height="24" fill="#e91e8c"/><rect x="76" y="68" width="7" height="24" fill="#e91e8c"/>` +
    `<path d="M18 12l-5 14M44 8l-5 14M72 28l-5 14M28 40l-5 14" stroke="#eaf6fc" stroke-width="3" stroke-linecap="round"/>` +
    `</svg>`,
};
