export default function HelloMascot({ gender = 'female', className = '' }) {
  const isMale = gender === 'male';
  const uid = isMale ? 'hm' : 'hf';

  return (
    <svg
      viewBox="0 0 220 215"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Counselor waving hello"
    >
      <defs>
        <radialGradient id={`${uid}-skin`} cx="45%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#fde0c8" />
          <stop offset="65%" stopColor="#f3bd96" />
          <stop offset="100%" stopColor="#d9956b" />
        </radialGradient>
        <linearGradient id={`${uid}-skin-shade`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5c39e" />
          <stop offset="100%" stopColor="#d48d63" />
        </linearGradient>
        <linearGradient id={`${uid}-hair`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#3b2f2f" />
          <stop offset="50%" stopColor="#231c1c" />
          <stop offset="100%" stopColor="#141010" />
        </linearGradient>
        <linearGradient id={`${uid}-blazer`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2a4375" />
          <stop offset="55%" stopColor="#1b2e56" />
          <stop offset="100%" stopColor="#0f1c38" />
        </linearGradient>
        <linearGradient id={`${uid}-lapel`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#203663" />
          <stop offset="100%" stopColor="#0c1730" />
        </linearGradient>
        <linearGradient id={`${uid}-shirt`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
        <filter id={`${uid}-shadow`} x="-15%" y="-10%" width="130%" height="130%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#0f172a" floodOpacity="0.25" />
        </filter>
      </defs>

      <g filter={`url(#${uid}-shadow)`}>
        {/* Back Hair Layer (Female) */}
        {!isMale && (
          <path
            d="M 60 72 C 53 102, 54 130, 68 138 L 132 138 C 146 130, 147 102, 140 72 Z"
            fill={`url(#${uid}-hair)`}
          />
        )}

        {/* Relaxed Left Arm */}
        <path
          d="M 56 140 C 44 156, 40 185, 44 212 L 64 212 C 62 190, 63 166, 69 150 Z"
          fill={`url(#${uid}-blazer)`}
        />

        {/* Neck */}
        <rect x="89" y="110" width="22" height="24" rx="10" fill={`url(#${uid}-skin-shade)`} />
        <ellipse cx="100" cy="116" rx="12" ry="6" fill="#c77e57" opacity="0.35" />

        {/* Torso / Blazer Base */}
        <path
          d="M 54 142 C 58 128, 76 124, 100 124 C 124 124, 142 128, 146 142 L 152 214 L 48 214 Z"
          fill={`url(#${uid}-blazer)`}
        />

        {/* Crisp White Shirt V-Neck */}
        <polygon points="84,124 116,124 100,174" fill={`url(#${uid}-shirt)`} />
        {/* Shirt Collar Points */}
        <polygon points="84,124 98,136 88,142" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.8" />
        <polygon points="116,124 102,136 112,142" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.8" />

        {/* Counselor Tie (Male) */}
        {isMale && (
          <g>
            <polygon points="97,136 103,136 105,168 100,174 95,168" fill="#4f46e5" />
            <polygon points="95,132 105,132 102,138 98,138" fill="#3730a3" />
          </g>
        )}

        {/* Blazer Lapels */}
        <polygon points="84,124 72,136 80,152 99,176" fill={`url(#${uid}-lapel)`} />
        <polygon points="116,124 128,136 120,152 101,176" fill={`url(#${uid}-lapel)`} />

        {/* Counselor Badge Pin on Chest */}
        <rect x="115" y="154" width="16" height="9" rx="2.5" fill="#fbbf24" opacity="0.92" />
        <circle cx="119" cy="158.5" r="1.8" fill="#0f172a" />

        {/* Head & Face */}
        <circle cx="68" cy="79" r="7" fill={`url(#${uid}-skin-shade)`} />
        <circle cx="132" cy="79" r="7" fill={`url(#${uid}-skin-shade)`} />
        <ellipse cx="100" cy="77" rx="31" ry="36" fill={`url(#${uid}-skin)`} />

        {/* Soft Cheek Blush */}
        <ellipse cx="79" cy="87" rx="6.5" ry="3.8" fill="#fb7185" opacity="0.28" />
        <ellipse cx="121" cy="87" rx="6.5" ry="3.8" fill="#fb7185" opacity="0.28" />

        {/* Eyes (Blinking group) */}
        <g className="animate-mascot-blink">
          {/* Left Eye */}
          <ellipse cx="86.5" cy="74" rx="6.2" ry="7" fill="#ffffff" />
          <circle cx="87.2" cy="74.5" r="4.3" fill="#2c1810" />
          <circle cx="87.5" cy="74.8" r="2.2" fill="#090504" />
          <circle cx="88.8" cy="72.4" r="1.6" fill="#ffffff" />
          <path d="M 80 71 Q 86.5 66 93 71" fill="none" stroke="#1f1410" strokeWidth="1.6" strokeLinecap="round" />

          {/* Right Eye */}
          <ellipse cx="113.5" cy="74" rx="6.2" ry="7" fill="#ffffff" />
          <circle cx="112.8" cy="74.5" r="4.3" fill="#2c1810" />
          <circle cx="112.5" cy="74.8" r="2.2" fill="#090504" />
          <circle cx="114.2" cy="72.4" r="1.6" fill="#ffffff" />
          <path d="M 107 71 Q 113.5 66 120 71" fill="none" stroke="#1f1410" strokeWidth="1.6" strokeLinecap="round" />
        </g>

        {/* Expressive Eyebrows */}
        <path d="M 79 62 Q 86.5 58 93 61" fill="none" stroke="#231c1c" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M 107 61 Q 113.5 58 121 62" fill="none" stroke="#231c1c" strokeWidth="2.6" strokeLinecap="round" />

        {/* Friendly Nose */}
        <path d="M 99 77 C 102 82, 102 85, 98 86.5" fill="none" stroke="#c98057" strokeWidth="1.8" strokeLinecap="round" />

        {/* Cheerful Open "Hello!" Greeting Smile */}
        <path d="M 89 93 Q 100 97 111 93 C 111 103, 89 103, 89 93 Z" fill="#7f1d1d" />
        <path d="M 91 93.8 Q 100 96.5 109 93.8 Q 109 96.5 91 96.5 Z" fill="#ffffff" />
        <ellipse cx="100" cy="99.5" rx="5.5" ry="2.2" fill="#fb7185" />

        {/* Hair Front Styling */}
        {isMale ? (
          <path
            d="M 67 74 C 66 54, 78 36, 102 36 C 122 36, 134 50, 133 74 C 131 61, 124 54, 114 53 C 102 52, 86 58, 72 60 C 69 64, 68 69, 67 74 Z"
            fill={`url(#${uid}-hair)`}
          />
        ) : (
          <path
            d="M 66 76 C 64 52, 78 35, 101 35 C 124 35, 137 52, 134 76 C 131 58, 120 49, 106 49 C 94 49, 80 57, 70 66 Z"
            fill={`url(#${uid}-hair)`}
          />
        )}
        {/* Hair Gloss */}
        <path d="M 82 44 Q 102 38 120 46" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.16" />

        {/* Sleek Counselor Headset Mic */}
        <path d="M 66 75 C 63 45, 78 32, 100 32 C 122 32, 137 45, 134 75" fill="none" stroke="#334155" strokeWidth="3" />
        <rect x="61" y="71" width="7" height="16" rx="3.5" fill="#4f46e5" />
        <path d="M 64 84 Q 68 97 85 98" fill="none" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
        <circle cx="86" cy="98" r="2.6" fill="#4f46e5" />

        {/* Articulated Right Greeting Arm ("Hello!" Wave) */}
        <g>
          {/* Upper Sleeve: Shoulder (142, 146) -> Elbow (168, 136) */}
          <path
            d="M 140 134 L 170 128 C 176 127, 178 139, 170 144 L 140 156 Z"
            fill={`url(#${uid}-blazer)`}
          />

          {/* Elbow Joint Articulated Group (waves forearm + open palm smoothly!) */}
          <g className="animate-hello-forearm">
            {/* Forearm Sleeve: Elbow (168, 135) up to Wrist (179, 92) */}
            <path
              d="M 160 136 L 172 90 L 188 94 L 176 140 C 173 145, 161 143, 160 136 Z"
              fill={`url(#${uid}-blazer)`}
            />
            {/* White Shirt Cuff */}
            <rect
              x="171"
              y="84"
              width="17"
              height="9"
              rx="3"
              transform="rotate(14 179 88)"
              fill="#ffffff"
              stroke="#cbd5e1"
              strokeWidth="0.8"
            />

            {/* Wrist Joint Articulated Open-Palm Hand (Hello Wave!) */}
            <g className="animate-hello-wrist">
              {/* 5 Splayed Welcoming Fingers */}
              <rect x="163" y="64" width="6" height="17" rx="3" transform="rotate(-38 166 76)" fill={`url(#${uid}-skin)`} />
              <rect x="169" y="48" width="5.8" height="22" rx="2.9" transform="rotate(-12 172 62)" fill={`url(#${uid}-skin)`} />
              <rect x="176" y="44" width="6" height="25" rx="3" transform="rotate(2 179 60)" fill={`url(#${uid}-skin)`} />
              <rect x="183" y="46" width="5.8" height="24" rx="2.9" transform="rotate(12 186 60)" fill={`url(#${uid}-skin)`} />
              <rect x="189" y="52" width="5.4" height="19" rx="2.7" transform="rotate(22 191 64)" fill={`url(#${uid}-skin)`} />
              {/* Warm Open Palm */}
              <rect x="169" y="64" width="23" height="23" rx="10" fill={`url(#${uid}-skin)`} />
              {/* Subtle Palm Crease */}
              <path d="M 174 75 Q 181 72 188 76" fill="none" stroke="#c98057" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />

              {/* Dynamic Wave Motion Arcs Beside Fingers */}
              <path
                d="M 199 47 Q 206 54 203 63"
                fill="none"
                stroke="#4f46e5"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="animate-pulse"
              />
              <path
                d="M 205 44 Q 214 54 210 66"
                fill="none"
                stroke="#6366f1"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.7"
                className="animate-pulse"
              />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
