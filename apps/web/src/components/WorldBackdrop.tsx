export function WorldBackdrop() {
  return (
    <div className="world-backdrop" aria-hidden="true">
      {/* Shared compact 3D gradients & specular highlights for all 10 place icons */}
      <svg className="world-svg-defs" width="0" height="0" focusable="false">
        <defs>
          <radialGradient id="hw-gloss" cx="32%" cy="24%" r="68%">
            <stop offset="0" stopColor="#fff" stopOpacity="0.92" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hw-gold" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stopColor="#fff3b0" />
            <stop offset="0.48" stopColor="#ffd154" />
            <stop offset="1" stopColor="#df921e" />
          </linearGradient>
          <linearGradient id="hw-coral" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor="#ffab91" />
            <stop offset="0.52" stopColor="#f06e50" />
            <stop offset="1" stopColor="#c4452f" />
          </linearGradient>
          <linearGradient id="hw-teal" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor="#72e4d8" />
            <stop offset="0.55" stopColor="#26a69a" />
            <stop offset="1" stopColor="#166f69" />
          </linearGradient>
          <linearGradient id="hw-blue" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor="#78cbff" />
            <stop offset="0.55" stopColor="#2985e2" />
            <stop offset="1" stopColor="#1955a3" />
          </linearGradient>
          <linearGradient id="hw-purple" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor="#c6bcff" />
            <stop offset="0.52" stopColor="#7e6be8" />
            <stop offset="1" stopColor="#4f3db0" />
          </linearGradient>
          <linearGradient id="hw-mint" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor="#9bf0be" />
            <stop offset="0.52" stopColor="#49bb81" />
            <stop offset="1" stopColor="#278355" />
          </linearGradient>
          <linearGradient id="hw-pink" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor="#ffb3d1" />
            <stop offset="0.52" stopColor="#e26a9c" />
            <stop offset="1" stopColor="#a93c6a" />
          </linearGradient>
          <linearGradient id="hw-orange" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor="#ffca85" />
            <stop offset="0.52" stopColor="#f38236" />
            <stop offset="1" stopColor="#bf5514" />
          </linearGradient>
          <linearGradient id="hw-cream" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fffdf7" />
            <stop offset="1" stopColor="#e9ddc7" />
          </linearGradient>
          <linearGradient id="hw-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8ce8ff" />
            <stop offset="1" stopColor="#2393cc" />
          </linearGradient>
          <linearGradient id="hw-sky-hills-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a5e4be" />
            <stop offset="1" stopColor="#6dc499" />
          </linearGradient>
          <linearGradient id="hw-hills-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8ce077" />
            <stop offset="0.58" stopColor="#5ec26b" />
            <stop offset="1" stopColor="#429b58" />
          </linearGradient>
          <linearGradient id="hw-hills-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6cd26a" />
            <stop offset="1" stopColor="#3a924d" />
          </linearGradient>
          <linearGradient id="hw-path" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff1cf" />
            <stop offset="1" stopColor="#e8c98e" />
          </linearGradient>
          <linearGradient id="hw-pond" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#77e0fb" />
            <stop offset="0.48" stopColor="#2fb2e7" />
            <stop offset="1" stopColor="#1982bc" />
          </linearGradient>
        </defs>
      </svg>

      {/* Sky glow, seamless twilight wash & distant twinkling stars */}
      <div className="world-layer world-layer--sky">
        <div className="world-twilight" />
        <span className="world-star world-star--1" />
        <span className="world-star world-star--2" />
        <span className="world-star world-star--3" />
        <span className="world-star world-star--4" />
        <span className="world-star world-star--5" />
        <span className="world-sun-wrap">
          <span className="world-sun-rays" />
          <span className="world-sun-core" />
        </span>
      </div>

      {/* Back clouds (slow parallax) */}
      <div className="world-layer world-layer--clouds-back">
        <svg className="world-cloud world-cloud--b1" viewBox="0 0 180 68">
          <path d="M26 56h128a20 20 0 0 0 2-40 28 28 0 0 0-50-6 34 34 0 0 0-60 12A18 18 0 0 0 26 56z" fill="#fff" opacity=".76" />
          <path d="M24 56h132a18 18 0 0 0 16-10H8a18 18 0 0 0 16 10z" fill="#e5f2ff" opacity=".6" />
        </svg>
        <svg className="world-cloud world-cloud--b2" viewBox="0 0 160 60">
          <path d="M22 50h116a18 18 0 0 0 2-36 25 25 0 0 0-45-4 28 28 0 0 0-52 10A16 16 0 0 0 22 50z" fill="#fff" opacity=".72" />
        </svg>
      </div>

      {/* Front fluffy 3D clouds */}
      <div className="world-layer world-layer--clouds-front">
        <svg className="world-cloud world-cloud--f1" viewBox="0 0 200 76">
          <path d="M32 64h136a22 22 0 0 0 2-44 30 30 0 0 0-54-8 38 38 0 0 0-66 16A20 20 0 0 0 32 64z" fill="#fff" />
          <path d="M28 64h144a20 20 0 0 0 18-12H10a20 20 0 0 0 18 12z" fill="#e7f3ff" />
        </svg>
        <svg className="world-cloud world-cloud--f2" viewBox="0 0 150 58">
          <path d="M24 48h102a17 17 0 0 0 2-34 22 22 0 0 0-40-5 27 27 0 0 0-48 11A15 15 0 0 0 24 48z" fill="#fff" opacity=".92" />
          <path d="M22 48h106a15 15 0 0 0 13-9H9a15 15 0 0 0 13 9z" fill="#dcecff" opacity=".8" />
        </svg>
      </div>

      {/* Distant misty rolling hills */}
      <div className="world-layer world-layer--hills-far">
        <svg viewBox="0 0 1440 460" preserveAspectRatio="none" className="world-land-svg">
          <path d="M0 185 Q240 72 520 132 T1060 98 T1440 165 V460 H0Z" fill="url(#hw-sky-hills-far)" />
          <path d="M0 192 Q240 80 520 140 T1060 106 T1440 173" fill="none" stroke="#c8f4d7" strokeWidth="6" opacity=".62" />
        </svg>
      </div>

      {/* Midground lush rolling hills & continuous storybook footpath */}
      <div className="world-layer world-layer--hills-mid">
        <svg viewBox="0 0 1440 500" preserveAspectRatio="none" className="world-land-svg">
          <path d="M0 168 Q220 92 480 128 Q720 48 960 124 Q1210 96 1440 162 V500 H0Z" fill="url(#hw-hills-mid)" />
          <path d="M0 174 Q220 98 480 134 Q720 54 960 130 Q1210 102 1440 168" fill="none" stroke="#baf09b" strokeWidth="5" opacity=".48" />
          {/* Gentle winding footpath sweeping continuously off-canvas left and bottom-right */}
          <path
            d="M-30 215 C180 180 280 278 520 262 C760 246 920 198 1120 246 C1250 278 1230 375 1170 510"
            fill="none"
            stroke="url(#hw-path)"
            strokeWidth="44"
            strokeLinecap="round"
            opacity=".76"
          />
          <path
            d="M-30 215 C180 180 280 278 520 262 C760 246 920 198 1120 246 C1250 278 1230 375 1170 510"
            fill="none"
            stroke="#fffaf0"
            strokeWidth="26"
            strokeLinecap="round"
            strokeDasharray="1 58"
            opacity=".48"
          />
        </svg>

        {/* Unstretched rounded hilltop trees & shrubs */}
        <span className="world-tree world-tree--left" />
        <span className="world-tree world-tree--right" />
        <span className="world-shrub world-shrub--1" />
        <span className="world-shrub world-shrub--2" />
      </div>

      {/* Foreground pond bay & sunny meadow bank */}
      <div className="world-layer world-layer--front">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="world-land-svg">
          <path d="M0 104 Q340 42 740 94 T1440 68 V320 H0Z" fill="url(#hw-hills-front)" />
          <path
            d="M-30 140 Q200 94 490 106 T920 156 Q990 226 835 320 H-30Z"
            fill="#d9f5a8"
            opacity=".5"
          />
          <path
            d="M-24 152 Q204 106 486 118 T898 164 Q964 230 816 320 H-24Z"
            fill="url(#hw-pond)"
          />
          <path
            d="M72 192 Q240 170 430 184 M510 224 Q650 208 770 222 M190 258 Q330 242 470 254"
            fill="none"
            stroke="#cff7ff"
            strokeWidth="6"
            strokeLinecap="round"
            opacity=".62"
          />
        </svg>

        {/* Crisp round lily pads & cheerful daisies (CSS circles so never stretched) */}
        <span className="world-lily world-lily--1" />
        <span className="world-lily world-lily--2" />
        <span className="world-daisy world-daisy--1" />
        <span className="world-daisy world-daisy--2" />
        <span className="world-daisy world-daisy--3" />
        <span className="world-daisy world-daisy--4" />
        <span className="world-daisy world-daisy--5" />
      </div>
    </div>
  );
}
