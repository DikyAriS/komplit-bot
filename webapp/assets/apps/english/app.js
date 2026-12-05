
// ==============================================================================
// 15B. SHEDAP ENGLISH - 99% AUTHENTIC DUOLINGO CORE SYSTEM V2
// ==============================================================================

(function() {

  // Duolingo Character AI Cast with Microsoft Azure Custom Neural Voice & Expression Engine
  const DUO_CHARACTERS = {
    duo: {
      name: 'Duo',
      role: 'Maskot Utama (AndrewMultilingual)',
      tag: '🦉 Duo',
      avatar: `<svg viewBox="0 0 120 130" class="w-full h-full filter drop-shadow-sm" fill="none">
        <ellipse cx="56" cy="74" rx="44" ry="46" fill="#58CC02"/>
        <ellipse cx="56" cy="82" rx="32" ry="34" fill="#89E219"/>
        <path d="M46 86 Q56 92 66 86" stroke="#46A302" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M50 96 Q56 100 62 96" stroke="#46A302" stroke-width="2" stroke-linecap="round" fill="none"/>
        <ellipse cx="14" cy="76" rx="8" ry="18" fill="#46A302" transform="rotate(-15 14 76)"/>
        <path d="M92 70 C106 58 114 50 118 42 C114 46 104 56 92 62 Z" fill="#46A302"/>
        <ellipse cx="96" cy="62" rx="8" ry="18" fill="#58CC02" transform="rotate(35 96 62)"/>
        <g class="duo-char-blink">
          <circle cx="42" cy="52" r="14" fill="#FFFFFF"/>
          <circle cx="74" cy="52" r="14" fill="#FFFFFF"/>
          <g class="duo-track-pupil">
            <circle cx="45" cy="52" r="7" fill="#4B4B4B"/>
            <circle cx="47" cy="50" r="2.5" fill="#FFFFFF"/>
          </g>
          <g class="duo-track-pupil">
            <circle cx="77" cy="52" r="7" fill="#4B4B4B"/>
            <circle cx="79" cy="50" r="2.5" fill="#FFFFFF"/>
          </g>
        </g>
        <polygon points="56,56 47,67 65,67" fill="#FF9600"/>
        <polygon points="56,71 50,67 62,67" fill="#E08500"/>
        <ellipse cx="44" cy="120" rx="9" ry="4" fill="#FF9600"/>
        <ellipse cx="70" cy="120" rx="9" ry="4" fill="#FF9600"/>
      </svg>`,
      speaking: `<svg viewBox="0 0 120 130" class="w-full h-full filter drop-shadow-sm" fill="none">
        <ellipse cx="56" cy="74" rx="44" ry="46" fill="#58CC02"/>
        <ellipse cx="56" cy="82" rx="32" ry="34" fill="#89E219"/>
        <ellipse cx="14" cy="76" rx="8" ry="18" fill="#46A302" transform="rotate(-15 14 76)"/>
        <ellipse cx="96" cy="62" rx="8" ry="18" fill="#58CC02" transform="rotate(35 96 62)"/>
        <g class="duo-char-blink">
          <circle cx="42" cy="52" r="14" fill="#FFFFFF"/>
          <circle cx="74" cy="52" r="14" fill="#FFFFFF"/>
          <g class="duo-track-pupil">
            <circle cx="45" cy="52" r="7" fill="#4B4B4B"/>
            <circle cx="47" cy="50" r="2.5" fill="#FFFFFF"/>
          </g>
          <g class="duo-track-pupil">
            <circle cx="77" cy="52" r="7" fill="#4B4B4B"/>
            <circle cx="79" cy="50" r="2.5" fill="#FFFFFF"/>
          </g>
        </g>
        <g class="duo-mouth-speaking" style="transform-origin: 56px 64px;">
          <polygon points="56,54 44,66 68,66" fill="#FF9600"/>
          <polygon points="56,76 48,66 64,66" fill="#E58500"/>
        </g>
        <ellipse cx="44" cy="120" rx="9" ry="4" fill="#FF9600"/>
        <ellipse cx="70" cy="120" rx="9" ry="4" fill="#FF9600"/>
      </svg>`,
      happy: `<svg viewBox="0 0 120 130" class="w-full h-full filter drop-shadow-sm duo-bounce" fill="none">
        <ellipse cx="56" cy="74" rx="44" ry="46" fill="#58CC02"/>
        <ellipse cx="56" cy="82" rx="32" ry="34" fill="#89E219"/>
        <path d="M33 52 Q43 40 53 52" stroke="#4B4B4B" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        <path d="M63 52 Q73 40 83 52" stroke="#4B4B4B" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        <polygon points="56,56 48,68 64,68" fill="#FF9600"/>
        <ellipse cx="14" cy="50" rx="8" ry="18" fill="#46A302" transform="rotate(-45 14 50)"/>
        <ellipse cx="98" cy="50" rx="8" ry="18" fill="#46A302" transform="rotate(45 98 50)"/>
        <ellipse cx="44" cy="120" rx="9" ry="4" fill="#FF9600"/>
        <ellipse cx="70" cy="120" rx="9" ry="4" fill="#FF9600"/>
      </svg>`,
      sad: `<svg viewBox="0 0 120 130" class="w-full h-full filter drop-shadow-sm" fill="none">
        <ellipse cx="56" cy="76" rx="44" ry="46" fill="#58CC02"/>
        <ellipse cx="56" cy="84" rx="32" ry="34" fill="#89E219"/>
        <circle cx="42" cy="54" r="13" fill="#FFFFFF"/>
        <circle cx="74" cy="54" r="13" fill="#FFFFFF"/>
        <circle cx="44" cy="56" r="6" fill="#4B4B4B"/>
        <circle cx="72" cy="56" r="6" fill="#4B4B4B"/>
        <path d="M36 60 C36 70 42 70 42 60 Q39 52 36 60 Z" fill="#63B3ED" class="animate-pulse"/>
        <path d="M80 60 C80 70 74 70 74 60 Q77 52 80 60 Z" fill="#63B3ED" class="animate-pulse"/>
        <polygon points="56,60 48,69 64,69" fill="#FF9600" transform="rotate(180 56 64)"/>
        <ellipse cx="16" cy="80" rx="8" ry="16" fill="#46A302" transform="rotate(15 16 80)"/>
        <ellipse cx="96" cy="80" rx="8" ry="16" fill="#46A302" transform="rotate(-15 96 80)"/>
        <ellipse cx="44" cy="122" rx="9" ry="4" fill="#FF9600"/>
        <ellipse cx="70" cy="122" rx="9" ry="4" fill="#FF9600"/>
      </svg>`
    },
    junior: {
      name: 'Junior',
      role: 'Anak Ceria (Ana)',
      tag: '👦 Junior',
      avatar: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M22 96 C32 86 88 86 98 96 L102 120 L18 120 Z" fill="#3182CE"/>
        <polygon points="60,94 52,106 68,106" fill="#EBF8FF"/>
        <circle cx="60" cy="58" r="34" fill="#FBD38D"/>
        <path d="M24 50 C24 28 96 28 96 50 Z" fill="#ED8936"/>
        <rect x="42" y="48" width="54" height="9" rx="4" fill="#DD6B20"/>
        <g class="duo-char-blink">
          <circle cx="48" cy="61" r="5" fill="#2D3748"/>
          <circle cx="72" cy="61" r="5" fill="#2D3748"/>
          <circle cx="50" cy="59" r="1.5" fill="#FFFFFF"/>
          <circle cx="74" cy="59" r="1.5" fill="#FFFFFF"/>
        </g>
        <circle cx="40" cy="69" r="1.5" fill="#C05621" opacity="0.6"/>
        <circle cx="44" cy="71" r="1.5" fill="#C05621" opacity="0.6"/>
        <circle cx="76" cy="71" r="1.5" fill="#C05621" opacity="0.6"/>
        <circle cx="80" cy="69" r="1.5" fill="#C05621" opacity="0.6"/>
        <path d="M50 74 Q60 84 70 74" stroke="#7B341E" stroke-width="3" stroke-linecap="round" fill="none"/>
      </svg>`,
      speaking: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M22 96 C32 86 88 86 98 96 L102 120 L18 120 Z" fill="#3182CE"/>
        <polygon points="60,94 52,106 68,106" fill="#EBF8FF"/>
        <circle cx="60" cy="58" r="34" fill="#FBD38D"/>
        <path d="M24 50 C24 28 96 28 96 50 Z" fill="#ED8936"/>
        <rect x="42" y="48" width="54" height="9" rx="4" fill="#DD6B20"/>
        <g class="duo-char-blink">
          <circle cx="48" cy="61" r="5" fill="#2D3748"/>
          <circle cx="72" cy="61" r="5" fill="#2D3748"/>
          <circle cx="50" cy="59" r="1.5" fill="#FFFFFF"/>
          <circle cx="74" cy="59" r="1.5" fill="#FFFFFF"/>
        </g>
        <g class="duo-mouth-speaking" style="transform-origin: 60px 76px;">
          <ellipse cx="60" cy="76" rx="9" ry="7" fill="#7B341E"/>
          <ellipse cx="60" cy="73" rx="6" ry="2.5" fill="#FFFFFF"/>
        </g>
      </svg>`,
      happy: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm duo-bounce" fill="none">
        <path d="M22 96 C32 86 88 86 98 96 L102 120 L18 120 Z" fill="#3182CE"/>
        <polygon points="60,94 52,106 68,106" fill="#EBF8FF"/>
        <circle cx="60" cy="58" r="34" fill="#FBD38D"/>
        <path d="M22 48 C22 26 96 26 96 48 Z" fill="#ED8936"/>
        <rect x="42" y="46" width="54" height="9" rx="4" fill="#DD6B20"/>
        <path d="M42 60 Q48 52 54 60" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <path d="M66 60 Q72 52 78 60" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <path d="M48 72 Q60 88 72 72 Z" fill="#7B341E"/>
        <rect x="54" y="72" width="12" height="4" rx="1" fill="#FFFFFF"/>
      </svg>`,
      sad: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M22 96 C32 86 88 86 98 96 L102 120 L18 120 Z" fill="#3182CE"/>
        <polygon points="60,94 52,106 68,106" fill="#EBF8FF"/>
        <circle cx="60" cy="60" r="34" fill="#FBD38D"/>
        <path d="M24 52 C24 30 96 30 96 52 Z" fill="#ED8936"/>
        <rect x="42" y="50" width="54" height="9" rx="4" fill="#DD6B20"/>
        <circle cx="48" cy="63" r="5" fill="#2D3748"/>
        <circle cx="72" cy="63" r="5" fill="#2D3748"/>
        <path d="M42 68 C42 76 48 76 48 68 Q45 60 42 68 Z" fill="#63B3ED" class="animate-bounce"/>
        <path d="M78 68 C78 76 72 76 72 68 Q75 60 78 68 Z" fill="#63B3ED" class="animate-bounce"/>
        <path d="M52 80 Q60 72 68 80" stroke="#7B341E" stroke-width="3" stroke-linecap="round" fill="none"/>
      </svg>`
    },
    zari: {
      name: 'Zari',
      role: 'Sahabat Penuh Energi (Aria)',
      tag: '🧕 Zari',
      avatar: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M18 92 C30 84 90 84 102 92 L106 120 L14 120 Z" fill="#B83280"/>
        <path d="M22 66 C22 28 98 28 98 66 C98 100 22 100 22 66 Z" fill="#D53F8C"/>
        <ellipse cx="60" cy="64" rx="26" ry="28" fill="#C67D5A"/>
        <path d="M34 56 C37 42 83 42 86 56 C86 74 34 74 34 56 Z" fill="#B83280" opacity="0.3"/>
        <g class="duo-char-blink">
          <path d="M46 58 Q52 52 58 58" stroke="#1A202C" stroke-width="3.5" stroke-linecap="round" fill="none"/>
          <path d="M62 58 Q68 52 74 58" stroke="#1A202C" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        </g>
        <path d="M48 72 Q60 88 72 72" fill="#9B2C2C"/>
        <path d="M52 73 Q60 78 68 73" fill="#FFFFFF"/>
      </svg>`,
      speaking: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M18 92 C30 84 90 84 102 92 L106 120 L14 120 Z" fill="#B83280"/>
        <path d="M22 66 C22 28 98 28 98 66 C98 100 22 100 22 66 Z" fill="#D53F8C"/>
        <ellipse cx="60" cy="64" rx="26" ry="28" fill="#C67D5A"/>
        <g class="duo-char-blink">
          <path d="M46 58 Q52 52 58 58" stroke="#1A202C" stroke-width="3.5" stroke-linecap="round" fill="none"/>
          <path d="M62 58 Q68 52 74 58" stroke="#1A202C" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        </g>
        <g class="duo-mouth-speaking" style="transform-origin: 60px 76px;">
          <ellipse cx="60" cy="76" rx="8" ry="7" fill="#9B2C2C"/>
          <rect x="54" y="72" width="12" height="3" fill="#FFFFFF"/>
        </g>
      </svg>`,
      happy: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm duo-bounce" fill="none">
        <path d="M18 92 C30 84 90 84 102 92 L106 120 L14 120 Z" fill="#B83280"/>
        <path d="M22 66 C22 28 98 28 98 66 C98 100 22 100 22 66 Z" fill="#D53F8C"/>
        <ellipse cx="60" cy="64" rx="26" ry="28" fill="#C67D5A"/>
        <polygon points="52,54 54,58 58,59 54,62 53,66 50,63 46,63 49,60 48,56 51,58" fill="#F6E05E"/>
        <polygon points="68,54 70,58 74,59 70,62 69,66 66,63 62,63 65,60 64,56 67,58" fill="#F6E05E"/>
        <path d="M46 72 Q60 90 74 72 Z" fill="#9B2C2C"/>
        <rect x="52" y="72" width="16" height="4" rx="1" fill="#FFFFFF"/>
      </svg>`,
      sad: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M18 92 C30 84 90 84 102 92 L106 120 L14 120 Z" fill="#B83280"/>
        <path d="M22 66 C22 28 98 28 98 66 C98 100 22 100 22 66 Z" fill="#D53F8C"/>
        <ellipse cx="60" cy="64" rx="26" ry="28" fill="#C67D5A"/>
        <path d="M46 54 Q52 60 58 54" stroke="#1A202C" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M62 54 Q68 60 74 54" stroke="#1A202C" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M50 78 Q60 72 70 78" stroke="#9B2C2C" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <circle cx="44" cy="70" r="3" fill="#63B3ED" class="animate-pulse"/>
      </svg>`
    },
    lily: {
      name: 'Lily',
      role: 'Remaja Keren & Santai (Jenny)',
      tag: '💜 Lily',
      avatar: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M18 92 C30 84 90 84 102 92 L106 120 L14 120 Z" fill="#44337A"/>
        <polygon points="60,90 52,104 68,104" fill="#553C9A"/>
        <path d="M24 62 C22 28 96 28 94 62 C94 92 82 100 24 92 Z" fill="#6B46C1"/>
        <circle cx="60" cy="62" r="30" fill="#FED7D7"/>
        <path d="M28 46 C40 56 55 43 60 53 C65 43 80 56 92 46 C90 30 30 30 28 46 Z" fill="#553C9A"/>
        <g class="duo-char-blink">
          <path d="M44 62 L56 62" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M64 62 L76 62" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="50" cy="64" r="2.5" fill="#4A5568"/>
          <circle cx="70" cy="64" r="2.5" fill="#4A5568"/>
        </g>
        <line x1="53" y1="76" x2="67" y2="76" stroke="#4A5568" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`,
      bored: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M22 65 C20 28 100 28 98 65 C98 95 85 105 22 95 Z" fill="#6B46C1"/>
        <circle cx="60" cy="64" r="32" fill="#FED7D7"/>
        <path d="M28 48 C40 58 55 45 60 55 C65 45 80 58 92 48 C90 32 30 32 28 48 Z" fill="#553C9A"/>
        <path d="M44 60 L56 60" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M64 60 L76 60" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="54" cy="58" r="3" fill="#2D3748"/>
        <circle cx="74" cy="58" r="3" fill="#2D3748"/>
        <line x1="52" y1="79" x2="68" y2="77" stroke="#4A5568" stroke-width="3" stroke-linecap="round"/>
      </svg>`,
      speaking: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M22 65 C20 28 100 28 98 65 C98 95 85 105 22 95 Z" fill="#6B46C1"/>
        <circle cx="60" cy="64" r="32" fill="#FED7D7"/>
        <path d="M28 48 C40 58 55 45 60 55 C65 45 80 58 92 48 C90 32 30 32 28 48 Z" fill="#553C9A"/>
        <path d="M44 64 L56 64" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M64 64 L76 64" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="50" cy="66" r="2.5" fill="#4A5568"/>
        <circle cx="70" cy="66" r="2.5" fill="#4A5568"/>
        <ellipse cx="60" cy="78" rx="5" ry="4" fill="#2D3748" class="duo-mouth-speaking"/>
      </svg>`,
      happy: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M22 65 C20 28 100 28 98 65 C98 95 85 105 22 95 Z" fill="#6B46C1"/>
        <circle cx="60" cy="64" r="32" fill="#FED7D7"/>
        <path d="M28 48 C40 58 55 45 60 55 C65 45 80 58 92 48 C90 32 30 32 28 48 Z" fill="#553C9A"/>
        <path d="M44 64 Q50 58 56 64" stroke="#2D3748" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M64 64 Q70 58 76 64" stroke="#2D3748" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M54 78 Q62 82 70 76" stroke="#4A5568" stroke-width="3" stroke-linecap="round" fill="none"/>
      </svg>`,
      sad: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M22 65 C20 28 100 28 98 65 C98 95 85 105 22 95 Z" fill="#6B46C1"/>
        <circle cx="60" cy="64" r="32" fill="#FED7D7"/>
        <path d="M28 48 C40 58 55 45 60 55 C65 45 80 58 92 48 C90 32 30 32 28 48 Z" fill="#553C9A"/>
        <path d="M44 66 L56 60" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M64 60 L76 66" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="50" cy="67" r="2.5" fill="#4A5568"/>
        <circle cx="70" cy="67" r="2.5" fill="#4A5568"/>
        <line x1="53" y1="81" x2="67" y2="81" stroke="#4A5568" stroke-width="3" stroke-linecap="round"/>
      </svg>`
    },
    oscar: {
      name: 'Oscar',
      role: 'Guru Teatrikal (Guy)',
      tag: '🎨 Oscar',
      avatar: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M18 94 C30 84 90 84 102 94 L106 120 L14 120 Z" fill="#742A2A"/>
        <path d="M36 90 C45 84 75 84 84 90 C88 104 32 104 36 90 Z" fill="#D69E2E"/>
        <path d="M28 55 C28 25 92 25 92 55 Z" fill="#1A202C"/>
        <ellipse cx="60" cy="64" rx="30" ry="34" fill="#FEEBC8"/>
        <g class="duo-char-blink">
          <path d="M42 50 Q50 44 56 52" stroke="#1A202C" stroke-width="3.5" stroke-linecap="round" fill="none"/>
          <path d="M64 54 Q70 48 78 54" stroke="#1A202C" stroke-width="3" stroke-linecap="round" fill="none"/>
          <circle cx="49" cy="59" r="3.5" fill="#1A202C"/>
          <circle cx="71" cy="59" r="3.5" fill="#1A202C"/>
        </g>
        <path d="M42 74 Q53 66 60 74 Q67 66 78 74 Q60 82 42 74 Z" fill="#2D3748"/>
      </svg>`,
      speaking: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M28 55 C28 25 92 25 92 55 Z" fill="#1A202C"/>
        <ellipse cx="60" cy="64" rx="30" ry="34" fill="#FEEBC8"/>
        <path d="M42 50 Q50 44 56 52" stroke="#1A202C" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <path d="M64 54 Q70 48 78 54" stroke="#1A202C" stroke-width="3" stroke-linecap="round" fill="none"/>
        <circle cx="49" cy="59" r="3.5" fill="#1A202C"/>
        <circle cx="71" cy="59" r="3.5" fill="#1A202C"/>
        <ellipse cx="60" cy="80" rx="8" ry="7" fill="#742A2A" class="duo-mouth-speaking"/>
        <path d="M42 74 Q53 66 60 74 Q67 66 78 74 Q60 82 42 74 Z" fill="#2D3748"/>
        <path d="M36 92 C45 86 75 86 84 92 C88 106 32 106 36 92 Z" fill="#D69E2E"/>
      </svg>`,
      dramatic: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm duo-shake" fill="none">
        <path d="M28 55 C28 25 92 25 92 55 Z" fill="#1A202C"/>
        <ellipse cx="60" cy="64" rx="30" ry="34" fill="#FEEBC8"/>
        <circle cx="48" cy="56" r="6" stroke="#1A202C" stroke-width="2" fill="#FFFFFF"/>
        <circle cx="72" cy="56" r="6" stroke="#1A202C" stroke-width="2" fill="#FFFFFF"/>
        <circle cx="48" cy="56" r="3" fill="#1A202C"/>
        <circle cx="72" cy="56" r="3" fill="#1A202C"/>
        <path d="M22 48 C25 40 38 42 38 52" stroke="#FEEBC8" stroke-width="7" stroke-linecap="round"/>
        <path d="M98 48 C95 40 82 42 82 52" stroke="#FEEBC8" stroke-width="7" stroke-linecap="round"/>
        <path d="M42 74 Q53 66 60 74 Q67 66 78 74 Q60 82 42 74 Z" fill="#2D3748"/>
        <ellipse cx="60" cy="82" rx="7" ry="5" fill="#742A2A"/>
      </svg>`,
      happy: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm duo-bounce" fill="none">
        <path d="M28 55 C28 25 92 25 92 55 Z" fill="#1A202C"/>
        <ellipse cx="60" cy="64" rx="30" ry="34" fill="#FEEBC8"/>
        <path d="M44 56 Q50 50 56 56" stroke="#1A202C" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M64 56 Q70 50 76 56" stroke="#1A202C" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M42 73 Q53 65 60 73 Q67 65 78 73 Q60 81 42 73 Z" fill="#2D3748"/>
        <path d="M48 78 Q60 90 72 78 Z" fill="#742A2A"/>
      </svg>`,
      sad: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M28 55 C28 25 92 25 92 55 Z" fill="#1A202C"/>
        <ellipse cx="60" cy="64" rx="30" ry="34" fill="#FEEBC8"/>
        <path d="M44 58 Q50 64 56 58" stroke="#1A202C" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M64 58 Q70 64 76 58" stroke="#1A202C" stroke-width="3" stroke-linecap="round" fill="none"/>
        <circle cx="49" cy="61" r="3" fill="#1A202C"/>
        <circle cx="71" cy="61" r="3" fill="#1A202C"/>
        <path d="M42 76 Q53 70 60 76 Q67 70 78 76 Q60 82 42 76 Z" fill="#2D3748"/>
      </svg>`
    },
    bea: {
      name: 'Bea',
      role: 'Wanita Cerdas & Ambisius (Ava)',
      tag: '💼 Bea',
      avatar: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M18 94 C30 84 90 84 102 94 L106 120 L14 120 Z" fill="#2B6CB0"/>
        <polygon points="60,92 52,106 68,106" fill="#FFFFFF"/>
        <circle cx="85" cy="42" r="16" fill="#744210"/>
        <circle cx="60" cy="64" r="32" fill="#ED8936" opacity="0.85"/>
        <path d="M30 50 C40 35 80 35 90 50 Z" fill="#744210"/>
        <circle cx="48" cy="62" r="11" stroke="#2D3748" stroke-width="2.5" fill="rgba(255,255,255,0.4)"/>
        <circle cx="72" cy="62" r="11" stroke="#2D3748" stroke-width="2.5" fill="rgba(255,255,255,0.4)"/>
        <line x1="59" y1="62" x2="61" y2="62" stroke="#2D3748" stroke-width="2.5"/>
        <g class="duo-char-blink">
          <circle cx="48" cy="62" r="3.5" fill="#1A202C"/>
          <circle cx="72" cy="62" r="3.5" fill="#1A202C"/>
        </g>
        <path d="M52 80 Q62 86 70 78" stroke="#744210" stroke-width="3" stroke-linecap="round" fill="none"/>
      </svg>`,
      speaking: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <circle cx="85" cy="42" r="16" fill="#744210"/>
        <circle cx="60" cy="64" r="32" fill="#ED8936" opacity="0.85"/>
        <path d="M30 50 C40 35 80 35 90 50 Z" fill="#744210"/>
        <circle cx="48" cy="62" r="11" stroke="#2D3748" stroke-width="2.5" fill="rgba(255,255,255,0.4)"/>
        <circle cx="72" cy="62" r="11" stroke="#2D3748" stroke-width="2.5" fill="rgba(255,255,255,0.4)"/>
        <line x1="59" y1="62" x2="61" y2="62" stroke="#2D3748" stroke-width="2.5"/>
        <circle cx="48" cy="62" r="3.5" fill="#1A202C"/>
        <circle cx="72" cy="62" r="3.5" fill="#1A202C"/>
        <ellipse cx="60" cy="80" rx="6" ry="5" fill="#744210" class="duo-mouth-speaking"/>
      </svg>`,
      happy: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm duo-bounce" fill="none">
        <circle cx="85" cy="42" r="16" fill="#744210"/>
        <circle cx="60" cy="64" r="32" fill="#ED8936" opacity="0.85"/>
        <path d="M30 50 C40 35 80 35 90 50 Z" fill="#744210"/>
        <circle cx="48" cy="62" r="11" stroke="#2D3748" stroke-width="2.5" fill="rgba(255,255,255,0.4)"/>
        <circle cx="72" cy="62" r="11" stroke="#2D3748" stroke-width="2.5" fill="rgba(255,255,255,0.4)"/>
        <line x1="59" y1="62" x2="61" y2="62" stroke="#2D3748" stroke-width="2.5"/>
        <path d="M44 62 Q48 58 52 62" stroke="#1A202C" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M68 62 Q72 58 76 62" stroke="#1A202C" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M50 78 Q60 90 70 78 Z" fill="#744210"/>
        <rect x="54" y="78" width="12" height="3" fill="#FFFFFF"/>
      </svg>`,
      sad: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <circle cx="85" cy="42" r="16" fill="#744210"/>
        <circle cx="60" cy="64" r="32" fill="#ED8936" opacity="0.85"/>
        <path d="M30 50 C40 35 80 35 90 50 Z" fill="#744210"/>
        <circle cx="48" cy="67" r="11" stroke="#2D3748" stroke-width="2.5" fill="rgba(255,255,255,0.4)"/>
        <circle cx="72" cy="67" r="11" stroke="#2D3748" stroke-width="2.5" fill="rgba(255,255,255,0.4)"/>
        <line x1="59" y1="67" x2="61" y2="67" stroke="#2D3748" stroke-width="2.5"/>
        <circle cx="48" cy="58" r="3.5" fill="#1A202C"/>
        <circle cx="72" cy="58" r="3.5" fill="#1A202C"/>
        <line x1="54" y1="81" x2="66" y2="81" stroke="#744210" stroke-width="3" stroke-linecap="round"/>
      </svg>`
    },
    eddy: {
      name: 'Eddy',
      role: 'Pelatih Olahraga Ceria (Eric)',
      tag: '🏃 Eddy',
      avatar: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M28 48 C28 24 92 24 92 48 Z" fill="#4A3728"/>
        <rect x="28" y="44" width="64" height="10" rx="3" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
        <ellipse cx="60" cy="66" rx="30" ry="34" fill="#FBD38D"/>
        <g class="duo-char-blink">
          <circle cx="48" cy="62" r="4" fill="#2D3748"/>
          <circle cx="72" cy="62" r="4" fill="#2D3748"/>
          <circle cx="50" cy="60" r="1.5" fill="#FFFFFF"/>
          <circle cx="74" cy="60" r="1.5" fill="#FFFFFF"/>
        </g>
        <ellipse cx="60" cy="79" rx="16" ry="12" fill="#E2E8F0" opacity="0.35"/>
        <path d="M50 78 Q60 86 70 78" stroke="#7B341E" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M26 96 C36 86 84 86 94 96 L98 120 L22 120 Z" fill="#E53E3E"/>
        <path d="M56 94 L56 120" stroke="#FFFFFF" stroke-width="3"/>
      </svg>`,
      speaking: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M28 48 C28 24 92 24 92 48 Z" fill="#4A3728"/>
        <rect x="28" y="44" width="64" height="10" rx="3" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
        <ellipse cx="60" cy="66" rx="30" ry="34" fill="#FBD38D"/>
        <circle cx="48" cy="62" r="4" fill="#2D3748"/>
        <circle cx="72" cy="62" r="4" fill="#2D3748"/>
        <ellipse cx="60" cy="80" rx="8" ry="7" fill="#7B341E" class="duo-mouth-speaking"/>
        <path d="M26 96 C36 86 84 86 94 96 L98 120 L22 120 Z" fill="#E53E3E"/>
        <path d="M56 94 L56 120" stroke="#FFFFFF" stroke-width="3"/>
      </svg>`,
      happy: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm duo-bounce" fill="none">
        <path d="M28 48 C28 24 92 24 92 48 Z" fill="#4A3728"/>
        <rect x="28" y="44" width="64" height="10" rx="3" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
        <ellipse cx="60" cy="66" rx="30" ry="34" fill="#FBD38D"/>
        <line x1="44" y1="62" x2="54" y2="62" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M68 62 Q74 56 80 62" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <path d="M48 76 Q60 92 72 76 Z" fill="#7B341E"/>
        <rect x="52" y="76" width="16" height="4" rx="1" fill="#FFFFFF"/>
        <path d="M26 96 C36 86 84 86 94 96 L98 120 L22 120 Z" fill="#E53E3E"/>
        <circle cx="98" cy="88" r="8" fill="#FBD38D"/>
        <rect x="96" y="76" width="5" height="12" rx="2" fill="#FBD38D"/>
      </svg>`,
      sad: `<svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-sm" fill="none">
        <path d="M28 48 C28 24 92 24 92 48 Z" fill="#4A3728"/>
        <rect x="28" y="44" width="64" height="10" rx="3" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
        <ellipse cx="60" cy="66" rx="30" ry="34" fill="#FBD38D"/>
        <circle cx="48" cy="63" r="4" fill="#2D3748"/>
        <circle cx="72" cy="63" r="4" fill="#2D3748"/>
        <path d="M88 44 C88 52 94 52 94 44 Q91 36 88 44 Z" fill="#63B3ED" class="animate-bounce"/>
        <path d="M52 82 Q60 76 68 82" stroke="#7B341E" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M26 96 C36 86 84 86 94 96 L98 120 L22 120 Z" fill="#E53E3E"/>
      </svg>`
    }
  };

  // Helper to render authentic Duolingo Hard Exercise Muscular Mascot with Karate Headband
  function getDuoHardModeAvatar() {
    return `<svg viewBox="0 0 130 130" class="w-full h-full filter drop-shadow-md duo-bounce select-none" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Duo Muscular Body (Solid & Broad) -->
      <ellipse cx="65" cy="76" rx="46" ry="46" fill="#58CC02"/>
      <ellipse cx="65" cy="84" rx="34" ry="34" fill="#89E219"/>
      <!-- Abdominal / Muscle Definition Lines -->
      <path d="M65 68 L65 106" stroke="#46A302" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M52 82 Q65 88 78 82" stroke="#46A302" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      <path d="M54 96 Q65 102 76 96" stroke="#46A302" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      
      <!-- Left Muscular Flexed Wing with Bicep Peak -->
      <g transform="rotate(-25 32 76)">
        <ellipse cx="28" cy="72" rx="14" ry="22" fill="#46A302"/>
        <ellipse cx="30" cy="70" rx="11" ry="18" fill="#58CC02"/>
        <path d="M22 66 Q28 58 35 68" stroke="#89E219" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      </g>
      
      <!-- Right Muscular Flexed Wing with Bicep Peak -->
      <g transform="rotate(25 98 76)">
        <ellipse cx="102" cy="72" rx="14" ry="22" fill="#46A302"/>
        <ellipse cx="100" cy="70" rx="11" ry="18" fill="#58CC02"/>
        <path d="M108 66 Q102 58 95 68" stroke="#89E219" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      </g>
      
      <!-- Red Karate Headband (Hachimaki) with Tied Ribbons -->
      <path d="M20 48 Q65 42 110 48 L112 58 Q65 52 18 58 Z" fill="#EA2B2B" stroke="#B91C1C" stroke-width="1.5"/>
      <path d="M110 52 C118 50 126 56 128 66 C124 64 120 62 114 60 Z" fill="#EA2B2B"/>
      <path d="M110 56 C120 60 126 72 124 82 C120 74 116 70 112 62 Z" fill="#B91C1C"/>
      <circle cx="65" cy="50" r="5" fill="#FFFFFF"/>
      <circle cx="65" cy="50" r="3.5" fill="#EA2B2B"/>
      
      <!-- Determined Warrior Eyes & Fierce Brows -->
      <path d="M36 50 L56 56" stroke="#2E6901" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M94 50 L74 56" stroke="#2E6901" stroke-width="4.5" stroke-linecap="round"/>
      <ellipse cx="48" cy="62" rx="12" ry="11" fill="#FFFFFF"/>
      <ellipse cx="82" cy="62" rx="12" ry="11" fill="#FFFFFF"/>
      <circle cx="51" cy="62" r="6" fill="#1E293B"/>
      <circle cx="79" cy="62" r="6" fill="#1E293B"/>
      <circle cx="53" cy="60" r="2" fill="#FFFFFF"/>
      <circle cx="81" cy="60" r="2" fill="#FFFFFF"/>
      
      <!-- Clenched Determined Warrior Beak -->
      <polygon points="65,66 56,76 74,76" fill="#FF9600"/>
      <polygon points="65,79 58,76 72,76" fill="#D97706"/>
      
      <!-- Dripping Sweat Droplets -->
      <path d="M28 58 C28 63 32 63 32 58 Q30 54 28 58 Z" fill="#38BDF8" class="animate-pulse"/>
      <path d="M98 56 C98 62 102 62 102 56 Q100 52 98 56 Z" fill="#38BDF8" class="animate-pulse"/>
      <path d="M60 40 C60 44 63 44 63 40 Q61.5 37 60 40 Z" fill="#38BDF8"/>
      
      <!-- Planted Stance Feet -->
      <ellipse cx="50" cy="122" rx="10" ry="4.5" fill="#FF9600"/>
      <ellipse cx="80" cy="122" rx="10" ry="4.5" fill="#FF9600"/>
    </svg>`;
  }

  // Helper to fetch dynamic character avatar with specific facial expressions
  function getCharacterAvatar(charKey, expression = 'idle') {
    const key = (charKey || 'duo').toLowerCase();
    if (expression === 'hard_mode' || (key === 'duo' && expression === 'hard_mode')) {
      return getDuoHardModeAvatar();
    }
    const char = DUO_CHARACTERS[key] || DUO_CHARACTERS.duo;
    let svg = char.avatar;
    if (expression === 'speaking' && char.speaking) svg = char.speaking;
    else if (expression === 'happy' && char.happy) svg = char.happy;
    else if (expression === 'sad' && char.sad) svg = char.sad;
    else if ((expression === 'bored' || expression === 'marah') && (char.bored || char.marah)) {
      svg = char.bored || char.marah;
    }
    else if (expression === 'dramatic' && char.dramatic) svg = char.dramatic;

    if (key === 'duo' && typeof DuoState !== 'undefined' && DuoState.data && DuoState.data.activeSkin === 'scholar') {
      const scholarOverlay = `
        <polygon points="56,22 18,34 56,46 94,34" fill="#1E293B" stroke="#0F172A" stroke-width="2"/>
        <rect x="38" y="38" width="36" height="12" rx="4" fill="#0F172A"/>
        <line x1="84" y1="36" x2="88" y2="52" stroke="#F59E0B" stroke-width="2"/>
        <circle cx="88" cy="54" r="3" fill="#F59E0B"/>
        <circle cx="43" cy="52" r="10" stroke="#0F172A" stroke-width="2" fill="none"/>
        <circle cx="73" cy="52" r="10" stroke="#0F172A" stroke-width="2" fill="none"/>
        <line x1="53" y1="52" x2="63" y2="52" stroke="#0F172A" stroke-width="2"/>
      `;
      svg = svg.replace('</svg>', scholarOverlay + '</svg>');
    }
    return svg;
  }

  // Helper to render half-body peeking 2D character over answer evaluation drawer
  function getCharacterPeekSvg(charKey, state = 'celebrate') {
    const key = (charKey || 'duo').toLowerCase();
    const baseColor = (key === 'lily' ? '#6B46C1' : (key === 'zari' ? '#D53F8C' : (key === 'junior' ? '#ED8936' : (key === 'eddy' ? '#E53E3E' : (key === 'oscar' ? '#D69E2E' : (key === 'bea' ? '#ED8936' : '#58CC02'))))));
    if (state === 'celebrate') {
      return `
        <svg viewBox="0 0 100 80" class="w-full h-full filter drop-shadow-md" fill="none">
          <ellipse cx="50" cy="52" rx="36" ry="32" fill="${baseColor}"/>
          <ellipse cx="50" cy="56" rx="24" ry="22" fill="#D7FFB8"/>
          <!-- Happy closed eyes ^ _ ^ -->
          <path d="M34 42 Q42 32 50 42" stroke="#4B4B4B" stroke-width="3.5" stroke-linecap="round" fill="none"/>
          <path d="M50 42 Q58 32 66 42" stroke="#4B4B4B" stroke-width="3.5" stroke-linecap="round" fill="none"/>
          <!-- Cheering beak / mouth -->
          <polygon points="50,46 42,54 58,54" fill="#FF9600"/>
          <!-- Arms / Wings waving high over drawer rim -->
          <ellipse cx="14" cy="30" rx="7" ry="14" fill="#46A302" transform="rotate(-30 14 30)"/>
          <ellipse cx="86" cy="30" rx="7" ry="14" fill="#46A302" transform="rotate(30 86 30)"/>
          <!-- Celebratory sparkles -->
          <polygon points="12,12 14,8 16,12 20,14 16,16 14,20 12,16 8,14" fill="#FFC800" class="animate-pulse"/>
          <polygon points="82,10 84,6 86,10 90,12 86,14 84,18 82,14 78,12" fill="#1CB0F6" class="animate-pulse"/>
        </svg>
      `;
    } else {
      return `
        <svg viewBox="0 0 100 80" class="w-full h-full filter drop-shadow-md" fill="none">
          <ellipse cx="50" cy="52" rx="36" ry="32" fill="${baseColor}"/>
          <ellipse cx="50" cy="56" rx="24" ry="22" fill="#FFDFE0"/>
          <!-- Sad drooping eyes with tears -->
          <circle cx="38" cy="44" r="7" fill="#4B4B4B"/>
          <circle cx="62" cy="44" r="7" fill="#4B4B4B"/>
          <!-- Teardrops streaming down -->
          <path d="M34 48 C34 56 39 56 39 48 Q36 42 34 48 Z" fill="#63B3ED" class="animate-bounce"/>
          <path d="M66 48 C66 56 61 56 61 48 Q64 42 66 48 Z" fill="#63B3ED" class="animate-bounce"/>
          <polygon points="50,48 44,55 56,55" fill="#FF9600" transform="rotate(180 50 51)"/>
          <!-- Paws gripping drawer edge -->
          <ellipse cx="26" cy="65" rx="7" ry="4" fill="#FF9600"/>
          <ellipse cx="74" cy="65" rx="7" ry="4" fill="#FF9600"/>
        </svg>
      `;
    }
  }

  // Update active question character expression in real-time
  window.updateActiveCharacterExpression = function(expression) {
    const avatar = document.getElementById('duo-question-character-avatar');
    if (!avatar || !currentLessonSession || !currentLessonSession.currentQuestion) return;
    const charKey = currentLessonSession.currentQuestion.character || 'duo';
    avatar.innerHTML = getCharacterAvatar(charKey, expression);
  };

  // Duo 60fps Vector & Lottie Animation Engine (Bodymovin GPU Accelerated)
  const DuoAnimEngine = {
    currentAnim: null,

    init() {
      // Duolingo 60fps GPU animation engine initialized
    },

    getLottieCelebrationData(isPerfect = false) {
      return {
        v: "5.7.4", fr: 60, ip: 0, op: 120, w: 280, h: 280, nm: "DuoCelebrate", ddd: 0, assets: [],
        layers: [
          {
            ddd: 0, ind: 1, ty: 4, nm: "Star1", sr: 1,
            ks: {
              o: { a: 1, k: [{t:0, s:[0]}, {t:20, s:[100]}, {t:60, s:[0]}, {t:80, s:[100]}, {t:120, s:[0]}] },
              r: { a: 1, k: [{t:0, s:[0]}, {t:120, s:[360]}] },
              p: { a: 0, k: [50, 45, 0] },
              a: { a: 0, k: [0, 0, 0] },
              s: { a: 1, k: [{t:0, s:[40,40,100]}, {t:30, s:[110,110,100]}, {t:60, s:[40,40,100]}, {t:90, s:[110,110,100]}, {t:120, s:[40,40,100]}] }
            },
            ao: 0,
            shapes: [
              { ty: "sr", sy: 1, p: {a:0, k:5}, pt: {a:0, k:5}, ir: {a:0, k:6}, is: {a:0, k:0}, or: {a:0, k:16}, os: {a:0, k:0}, nm: "Star" },
              { ty: "fl", c: {a:0, k:[1, 0.85, 0.2, 1]}, o: {a:0, k:100}, nm: "GoldFill" }
            ],
            ip: 0, op: 120, st: 0, bm: 0
          },
          {
            ddd: 0, ind: 2, ty: 4, nm: "Star2", sr: 1,
            ks: {
              o: { a: 1, k: [{t:10, s:[0]}, {t:40, s:[100]}, {t:80, s:[0]}, {t:100, s:[100]}, {t:120, s:[0]}] },
              r: { a: 1, k: [{t:0, s:[360]}, {t:120, s:[0]}] },
              p: { a: 0, k: [230, 40, 0] },
              a: { a: 0, k: [0, 0, 0] },
              s: { a: 1, k: [{t:0, s:[30,30,100]}, {t:40, s:[120,120,100]}, {t:80, s:[30,30,100]}, {t:120, s:[30,30,100]}] }
            },
            ao: 0,
            shapes: [
              { ty: "sr", sy: 1, p: {a:0, k:5}, pt: {a:0, k:5}, ir: {a:0, k:5}, is: {a:0, k:0}, or: {a:0, k:14}, os: {a:0, k:0}, nm: "Star" },
              { ty: "fl", c: {a:0, k:[0.11, 0.69, 0.96, 1]}, o: {a:0, k:100}, nm: "BlueFill" }
            ],
            ip: 0, op: 120, st: 0, bm: 0
          },
          {
            ddd: 0, ind: 3, ty: 4, nm: "Confetti1", sr: 1,
            ks: {
              o: { a: 1, k: [{t:0, s:[0]}, {t:15, s:[100]}, {t:90, s:[100]}, {t:120, s:[0]}] },
              r: { a: 1, k: [{t:0, s:[0]}, {t:120, s:[720]}] },
              p: { a: 1, k: [{t:0, s:[140, 140, 0]}, {t:60, s:[60, 70, 0]}, {t:120, s:[40, 190, 0]}] },
              a: { a: 0, k: [0, 0, 0] },
              s: { a: 0, k: [100, 100, 100] }
            },
            ao: 0,
            shapes: [
              { ty: "rc", p: {a:0, k:[0,0]}, s: {a:0, k:[10, 6]}, r: {a:0, k:2}, nm: "Rect" },
              { ty: "fl", c: {a:0, k:[0.81, 0.51, 1, 1]}, o: {a:0, k:100}, nm: "PurpleFill" }
            ],
            ip: 0, op: 120, st: 0, bm: 0
          },
          {
            ddd: 0, ind: 4, ty: 4, nm: "Confetti2", sr: 1,
            ks: {
              o: { a: 1, k: [{t:0, s:[0]}, {t:20, s:[100]}, {t:90, s:[100]}, {t:120, s:[0]}] },
              r: { a: 1, k: [{t:0, s:[0]}, {t:120, s:[-540]}] },
              p: { a: 1, k: [{t:0, s:[140, 140, 0]}, {t:60, s:[220, 60, 0]}, {t:120, s:[240, 180, 0]}] },
              a: { a: 0, k: [0, 0, 0] },
              s: { a: 0, k: [100, 100, 100] }
            },
            ao: 0,
            shapes: [
              { ty: "rc", p: {a:0, k:[0,0]}, s: {a:0, k:[12, 6]}, r: {a:0, k:2}, nm: "Rect" },
              { ty: "fl", c: {a:0, k:[1, 0.3, 0.3, 1]}, o: {a:0, k:100}, nm: "RedFill" }
            ],
            ip: 0, op: 120, st: 0, bm: 0
          },
          ...(isPerfect ? [{
            ddd: 0, ind: 5, ty: 4, nm: "GoldenCrown", sr: 1,
            ks: {
              o: { a: 0, k: 100 },
              r: { a: 1, k: [{t:0, s:[-3]}, {t:60, s:[3]}, {t:120, s:[-3]}] },
              p: { a: 1, k: [{t:0, s:[140, 62, 0]}, {t:60, s:[140, 48, 0]}, {t:120, s:[140, 62, 0]}] },
              a: { a: 0, k: [0, 0, 0] },
              s: { a: 1, k: [{t:0, s:[100, 100, 100]}, {t:60, s:[108, 108, 100]}, {t:120, s:[100, 100, 100]}] }
            },
            ao: 0,
            shapes: [
              {
                ty: "sh",
                ks: {
                  a: 0,
                  k: {
                    i: [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],
                    o: [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],
                    v: [[-35,-12], [-22,6], [0,-20], [22,6], [35,-12], [0,18]],
                    c: true
                  }
                },
                nm: "CrownPath"
              },
              { ty: "fl", c: {a:0, k:[1, 0.78, 0, 1]}, o: {a:0, k:100}, nm: "GoldFill" },
              { ty: "st", c: {a:0, k:[0.7, 0.45, 0, 1]}, o: {a:0, k:100}, w: 2.5, lc: 2, lj: 2, nm: "Stroke" }
            ],
            ip: 0, op: 120, st: 0, bm: 0
          }] : []),
          {
            ddd: 0, ind: 6, ty: 4, nm: "DuoBody", sr: 1,
            ks: {
              o: { a: 0, k: 100 },
              r: { a: 1, k: [{t:0, s:[0]}, {t:30, s:[-4]}, {t:90, s:[4]}, {t:120, s:[0]}] },
              p: { a: 1, k: [{t:0, s:[140, 155, 0]}, {t:60, s:[140, 125, 0]}, {t:120, s:[140, 155, 0]}] },
              a: { a: 0, k: [0, 0, 0] },
              s: { a: 1, k: [{t:0, s:[106, 94, 100]}, {t:60, s:[95, 108, 100]}, {t:120, s:[106, 94, 100]}] }
            },
            ao: 0,
            shapes: [
              { ty: "el", p: {a:0, k:[0, 0]}, s: {a:0, k:[92, 98]}, nm: "OuterEllipse" },
              { ty: "fl", c: {a:0, k:[0.345, 0.8, 0.008, 1]}, o: {a:0, k:100}, nm: "DuoGreen" },
              { ty: "el", p: {a:0, k:[0, 14]}, s: {a:0, k:[68, 70]}, nm: "BellyEllipse" },
              { ty: "fl", c: {a:0, k:[0.537, 0.886, 0.098, 1]}, o: {a:0, k:100}, nm: "DuoLightGreen" },
              {
                ty: "sh",
                ks: {
                  a: 0,
                  k: {
                    i: [[0,0],[0,0],[0,0]],
                    o: [[0,0],[0,0],[0,0]],
                    v: [[0, -4], [-16, 14], [16, 14]],
                    c: true
                  }
                },
                nm: "BeakPath"
              },
              { ty: "fl", c: {a:0, k:[1, 0.588, 0, 1]}, o: {a:0, k:100}, nm: "OrangeBeak" },
              {
                ty: "sh",
                ks: {
                  a: 0,
                  k: {
                    i: [[-4, -6], [0, 0]],
                    o: [[0, 0], [4, -6]],
                    v: [[-28, -8], [-8, -8]],
                    c: false
                  }
                },
                nm: "LeftEye"
              },
              { ty: "st", c: {a:0, k:[0.29, 0.29, 0.29, 1]}, o: {a:0, k:100}, w: 4.5, lc: 2, lj: 2, nm: "Stroke" },
              {
                ty: "sh",
                ks: {
                  a: 0,
                  k: {
                    i: [[-4, -6], [0, 0]],
                    o: [[0, 0], [4, -6]],
                    v: [[8, -8], [28, -8]],
                    c: false
                  }
                },
                nm: "RightEye"
              },
              { ty: "st", c: {a:0, k:[0.29, 0.29, 0.29, 1]}, o: {a:0, k:100}, w: 4.5, lc: 2, lj: 2, nm: "Stroke" }
            ],
            ip: 0, op: 120, st: 0, bm: 0
          }
        ]
      };
    },

    getLottieFailureData() {
      return {
        v: "5.7.4", fr: 60, ip: 0, op: 120, w: 240, h: 240, nm: "DuoCrying", ddd: 0, assets: [],
        layers: [
          {
            ddd: 0, ind: 1, ty: 4, nm: "TearLeft", sr: 1,
            ks: {
              o: { a: 1, k: [{t:0, s:[0]}, {t:20, s:[100]}, {t:100, s:[100]}, {t:120, s:[0]}] },
              r: { a: 0, k: 0 },
              p: { a: 1, k: [{t:0, s:[95, 125, 0]}, {t:120, s:[95, 195, 0]}] },
              a: { a: 0, k: [0, 0, 0] },
              s: { a: 1, k: [{t:0, s:[60,60,100]}, {t:60, s:[100,100,100]}, {t:120, s:[70,70,100]}] }
            },
            ao: 0,
            shapes: [
              { ty: "el", p: {a:0, k:[0, 0]}, s: {a:0, k:[10, 18]}, nm: "TearShape" },
              { ty: "fl", c: {a:0, k:[0.388, 0.702, 0.933, 1]}, o: {a:0, k:100}, nm: "TearBlue" }
            ],
            ip: 0, op: 120, st: 0, bm: 0
          },
          {
            ddd: 0, ind: 2, ty: 4, nm: "TearRight", sr: 1,
            ks: {
              o: { a: 1, k: [{t:15, s:[0]}, {t:35, s:[100]}, {t:110, s:[100]}, {t:120, s:[0]}] },
              r: { a: 0, k: 0 },
              p: { a: 1, k: [{t:0, s:[145, 125, 0]}, {t:120, s:[145, 195, 0]}] },
              a: { a: 0, k: [0, 0, 0] },
              s: { a: 1, k: [{t:0, s:[60,60,100]}, {t:60, s:[100,100,100]}, {t:120, s:[70,70,100]}] }
            },
            ao: 0,
            shapes: [
              { ty: "el", p: {a:0, k:[0, 0]}, s: {a:0, k:[10, 18]}, nm: "TearShape" },
              { ty: "fl", c: {a:0, k:[0.388, 0.702, 0.933, 1]}, o: {a:0, k:100}, nm: "TearBlue" }
            ],
            ip: 0, op: 120, st: 0, bm: 0
          },
          {
            ddd: 0, ind: 3, ty: 4, nm: "BrokenHeart", sr: 1,
            ks: {
              o: { a: 1, k: [{t:0, s:[70]}, {t:60, s:[100]}, {t:120, s:[70]}] },
              r: { a: 0, k: 0 },
              p: { a: 0, k: [120, 60, 0] },
              a: { a: 0, k: [0, 0, 0] },
              s: { a: 1, k: [{t:0, s:[90, 90, 100]}, {t:60, s:[105, 105, 100]}, {t:120, s:[90, 90, 100]}] }
            },
            ao: 0,
            shapes: [
              { ty: "el", p: {a:0, k:[-10, 0]}, s: {a:0, k:[26, 26]}, nm: "LeftLobe" },
              { ty: "fl", c: {a:0, k:[0.86, 0.15, 0.15, 1]}, o: {a:0, k:100}, nm: "Red" },
              { ty: "el", p: {a:0, k:[10, 0]}, s: {a:0, k:[26, 26]}, nm: "RightLobe" },
              { ty: "fl", c: {a:0, k:[0.86, 0.15, 0.15, 1]}, o: {a:0, k:100}, nm: "Red" }
            ],
            ip: 0, op: 120, st: 0, bm: 0
          },
          {
            ddd: 0, ind: 4, ty: 4, nm: "DuoSadBody", sr: 1,
            ks: {
              o: { a: 0, k: 100 },
              r: { a: 0, k: 0 },
              p: { a: 1, k: [{t:0, s:[120, 145, 0]}, {t:30, s:[120, 148, 0]}, {t:60, s:[120, 142, 0]}, {t:90, s:[120, 148, 0]}, {t:120, s:[120, 145, 0]}] },
              a: { a: 0, k: [0, 0, 0] },
              s: { a: 1, k: [{t:0, s:[100, 100, 100]}, {t:60, s:[103, 97, 100]}, {t:120, s:[100, 100, 100]}] }
            },
            ao: 0,
            shapes: [
              { ty: "el", p: {a:0, k:[0, 0]}, s: {a:0, k:[86, 90]}, nm: "Body" },
              { ty: "fl", c: {a:0, k:[0.345, 0.8, 0.008, 1]}, o: {a:0, k:100}, nm: "DuoGreen" },
              { ty: "el", p: {a:0, k:[0, 14]}, s: {a:0, k:[62, 64]}, nm: "Belly" },
              { ty: "fl", c: {a:0, k:[0.537, 0.886, 0.098, 1]}, o: {a:0, k:100}, nm: "BellyLight" },
              {
                ty: "sh",
                ks: {
                  a: 0,
                  k: {
                    i: [[0,0],[0,0],[0,0]],
                    o: [[0,0],[0,0],[0,0]],
                    v: [[0, 14], [-14, -2], [14, -2]],
                    c: true
                  }
                },
                nm: "SadBeak"
              },
              { ty: "fl", c: {a:0, k:[1, 0.588, 0, 1]}, o: {a:0, k:100}, nm: "OrangeBeak" },
              { ty: "el", p: {a:0, k:[-20, -10]}, s: {a:0, k:[22, 22]}, nm: "EyeL" },
              { ty: "fl", c: {a:0, k:[1, 1, 1, 1]}, o: {a:0, k:100}, nm: "White" },
              { ty: "el", p: {a:0, k:[-18, -8]}, s: {a:0, k:[10, 10]}, nm: "PupilL" },
              { ty: "fl", c: {a:0, k:[0.29, 0.29, 0.29, 1]}, o: {a:0, k:100}, nm: "Dark" },
              { ty: "el", p: {a:0, k:[20, -10]}, s: {a:0, k:[22, 22]}, nm: "EyeR" },
              { ty: "fl", c: {a:0, k:[1, 1, 1, 1]}, o: {a:0, k:100}, nm: "White" },
              { ty: "el", p: {a:0, k:[18, -8]}, s: {a:0, k:[10, 10]}, nm: "PupilR" },
              { ty: "fl", c: {a:0, k:[0.29, 0.29, 0.29, 1]}, o: {a:0, k:100}, nm: "Dark" }
            ],
            ip: 0, op: 120, st: 0, bm: 0
          }
        ]
      };
    },

    renderCelebration(container, isPerfect = false) {
      if (!container) return;
      if (this.currentAnim) {
        try { this.currentAnim.destroy(); } catch (e) {}
        this.currentAnim = null;
      }
      container.innerHTML = '';

      if (window.lottie && typeof window.lottie.loadAnimation === 'function') {
        try {
          const animData = this.getLottieCelebrationData(isPerfect);
          this.currentAnim = window.lottie.loadAnimation({
            container: container,
            renderer: 'svg',
            loop: true,
            autoplay: true,
            animationData: animData
          });
          return;
        } catch (err) {
          console.warn('[DuoLottie] Fallback ke SVG:', err);
        }
      }

      // Crisp SVG Fallback (Zero downtime)
      if (isPerfect) {
        container.innerHTML = `
          <div class="w-full h-full flex items-center justify-center duo-bounce">
            <svg viewBox="0 0 140 140" class="w-full h-full filter drop-shadow-xl" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="duoShadesGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#00D2FF"/><stop offset="35%" stop-color="#9055FF"/><stop offset="70%" stop-color="#FF0080"/><stop offset="100%" stop-color="#FFB800"/>
                </linearGradient>
                <linearGradient id="duoCrownGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stop-color="#FFE853"/><stop offset="100%" stop-color="#F59E0B"/>
                </linearGradient>
              </defs>
              <polygon points="18,22 22,12 26,22 36,25 26,29 22,39 18,29 8,25" fill="#FFFFFF" class="animate-pulse"/>
              <polygon points="118,20 121,11 125,20 134,22 125,25 121,34 118,25 109,22" fill="#FFFFFF" class="animate-pulse"/>
              <g filter="drop-shadow(0 2px 4px rgba(0,0,0,0.25))">
                <path d="M48 24 L56 34 L70 20 L84 34 L92 24 L90 42 L50 42 Z" fill="url(#duoCrownGrad)" stroke="#B45309" stroke-width="2" stroke-linejoin="round"/>
                <circle cx="48" cy="24" r="3.5" fill="#EF4444" stroke="#991B1B" stroke-width="1"/>
                <circle cx="70" cy="20" r="4" fill="#3B82F6" stroke="#1E40AF" stroke-width="1"/>
                <circle cx="92" cy="24" r="3.5" fill="#10B981" stroke="#065F46" stroke-width="1"/>
              </g>
              <ellipse cx="70" cy="76" rx="46" ry="48" fill="#58CC02"/>
              <ellipse cx="70" cy="83" rx="34" ry="35" fill="#89E219"/>
              <g filter="drop-shadow(0 3px 4px rgba(0,0,0,0.3))">
                <rect x="64" y="52" width="12" height="4" rx="2" fill="#0F172A"/>
                <path d="M32 50 Q52 48 64 52 L62 70 Q48 74 34 70 Z" fill="url(#duoShadesGold)" stroke="#0F172A" stroke-width="2.5"/>
                <path d="M76 52 Q88 48 108 50 L106 70 Q92 74 78 70 Z" fill="url(#duoShadesGold)" stroke="#0F172A" stroke-width="2.5"/>
              </g>
              <polygon points="70,68 60,80 80,80" fill="#FF9600"/>
              <polygon points="70,85 62,80 78,80" fill="#E58500"/>
              <ellipse cx="20" cy="56" rx="10" ry="20" fill="#46A302" transform="rotate(-40 20 56)"/>
              <ellipse cx="120" cy="56" rx="10" ry="20" fill="#46A302" transform="rotate(40 120 56)"/>
              <ellipse cx="56" cy="122" rx="10" ry="5" fill="#FF9600"/>
              <ellipse cx="84" cy="122" rx="10" ry="5" fill="#FF9600"/>
            </svg>
          </div>
        `;
      } else {
        container.innerHTML = `
          <div class="w-full h-full flex items-center justify-center duo-bounce">
            <svg viewBox="0 0 140 140" class="w-full h-full filter drop-shadow-xl" fill="none">
              <polygon points="20,25 24,15 28,25 38,28 28,32 24,42 20,32 10,28" fill="#FFC800" class="animate-pulse"/>
              <polygon points="115,20 118,12 122,20 130,22 122,25 118,33 115,25 107,22" fill="#1CB0F6" class="animate-pulse"/>
              <ellipse cx="70" cy="75" rx="46" ry="48" fill="#58CC02"/>
              <ellipse cx="70" cy="82" rx="34" ry="35" fill="#89E219"/>
              <path d="M42 58 Q53 46 64 58" stroke="#4B4B4B" stroke-width="5" stroke-linecap="round" fill="none"/>
              <path d="M76 58 Q87 46 98 58" stroke="#4B4B4B" stroke-width="5" stroke-linecap="round" fill="none"/>
              <polygon points="70,62 60,76 80,76" fill="#FF9600"/>
              <polygon points="70,82 62,76 78,76" fill="#E58500"/>
              <ellipse cx="22" cy="55" rx="10" ry="20" fill="#46A302" transform="rotate(-40 22 55)"/>
              <ellipse cx="118" cy="55" rx="10" ry="20" fill="#46A302" transform="rotate(40 118 55)"/>
              <ellipse cx="56" cy="120" rx="10" ry="5" fill="#FF9600"/>
              <ellipse cx="84" cy="120" rx="10" ry="5" fill="#FF9600"/>
            </svg>
          </div>
        `;
      }
    },

    renderFailure(container) {
      if (!container) return;
      if (this.currentAnim) {
        try { this.currentAnim.destroy(); } catch (e) {}
        this.currentAnim = null;
      }
      container.innerHTML = '';

      if (window.lottie && typeof window.lottie.loadAnimation === 'function') {
        try {
          const animData = this.getLottieFailureData();
          this.currentAnim = window.lottie.loadAnimation({
            container: container,
            renderer: 'svg',
            loop: true,
            autoplay: true,
            animationData: animData
          });
          return;
        } catch (err) {
          console.warn('[DuoLottie] Fallback ke SVG:', err);
        }
      }

      // Crisp SVG Fallback
      container.innerHTML = `
        <div class="w-full h-full flex items-center justify-center duo-bounce">
          <svg viewBox="0 0 120 120" class="w-full h-full filter drop-shadow-xl" fill="none">
            <ellipse cx="60" cy="70" rx="42" ry="44" fill="#58CC02"/>
            <ellipse cx="60" cy="76" rx="30" ry="32" fill="#89E219"/>
            <circle cx="48" cy="54" r="11" fill="#FFFFFF"/>
            <circle cx="72" cy="54" r="11" fill="#FFFFFF"/>
            <g class="duo-track-pupil">
              <circle cx="48" cy="55" r="5" fill="#4B4B4B"/>
            </g>
            <g class="duo-track-pupil">
              <circle cx="72" cy="55" r="5" fill="#4B4B4B"/>
            </g>
            <path d="M42 58 C42 68 47 68 47 58 Q44 50 42 58 Z" fill="#63B3ED" class="animate-pulse"/>
            <path d="M78 58 C78 68 73 68 73 58 Q75 50 78 58 Z" fill="#63B3ED" class="animate-pulse"/>
            <polygon points="60,56 52,65 68,65" fill="#FF9600" transform="rotate(180 60 60)"/>
            <ellipse cx="20" cy="74" rx="7" ry="14" fill="#46A302" transform="rotate(15 20 74)"/>
            <ellipse cx="100" cy="74" rx="7" ry="14" fill="#46A302" transform="rotate(-15 100 74)"/>
          </svg>
        </div>
      `;
    }
  };

  const DUO_ICONS = {
    "moon": `<svg viewBox="0 0 24 24" class="w-5 h-5 select-none fill-current" xmlns="http://www.w3.org/2000/svg"><path d="M12.3 2C12.2 2 12.1 2 12 2C6.5 2 2 6.5 2 12C2 17.5 6.5 22 12 22C17.1 22 21.3 18.2 21.9 13.3C22 12.6 21.3 12.1 20.7 12.3C19.7 12.6 18.6 12.8 17.5 12.8C12.8 12.8 9 9 9 4.3C9 3.2 9.2 2.1 9.5 1.1C9.7 0.5 9.2 -0.1 8.5 0C4.8 0.6 2 3.8 2 7.7"/></svg>`,
    "sun": `<svg viewBox="0 0 24 24" class="w-5 h-5 select-none fill-current text-amber-400" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="12" y1="21" x2="12" y2="23" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="1" y1="12" x2="3" y2="12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="21" y1="12" x2="23" y2="12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    "heart_super_holo": `<svg viewBox="0 0 32 30" class="w-5 h-5 select-none inline-block shrink-0 duo-super-heart-pulse filter drop-shadow-[0_0_8px_rgba(192,38,211,0.7)]" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="duoHoloHeartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#00D2FF"/>
      <stop offset="35%" stop-color="#9055FF"/>
      <stop offset="70%" stop-color="#FF0080"/>
      <stop offset="100%" stop-color="#FFB800"/>
    </linearGradient>
  </defs>
  <path d="M16 28.5 C16 28.5 2 20 2 10.5 C2 5.5 6 1.5 11 1.5 C13.5 1.5 15.5 2.8 16 4 C16.5 2.8 18.5 1.5 21 1.5 C26 1.5 30 5.5 30 10.5 C30 20 16 28.5 16 28.5 Z" fill="#7928CA"/>
  <path d="M16 27 C16 27 3 19 3 10 C3 5.5 6.5 2 11 2 C13.5 2 15.2 3.2 16 4.5 C16.8 3.2 18.5 2 21 2 C25.5 2 29 5.5 29 10 C29 19 16 27 16 27 Z" fill="url(#duoHoloHeartGrad)"/>
  <path d="M11.5 13 C9.5 13 8 14.5 8 16.5 C8 18.5 9.5 20 11.5 20 C13.5 20 14.5 18 16 16.5 C17.5 15 18.5 13 20.5 13 C22.5 13 24 14.5 24 16.5 C24 18.5 22.5 20 20.5 20 C18.5 20 17.5 18 16 16.5 C14.5 15 13.5 13 11.5 13 Z" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" fill="none"/>
  <ellipse cx="9" cy="8" rx="2" ry="3.5" transform="rotate(-30 9 8)" fill="#FFFFFF" opacity="0.75"/>
</svg>`,
    "avatar_super_duo": `<svg viewBox="0 0 100 100" class="w-12 h-12 select-none filter drop-shadow-md" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="duoShadesGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00D2FF"/>
      <stop offset="35%" stop-color="#9055FF"/>
      <stop offset="70%" stop-color="#FF0080"/>
      <stop offset="100%" stop-color="#FFB800"/>
    </linearGradient>
  </defs>
  <rect x="18" y="14" width="64" height="70" rx="32" fill="#58CC02"/>
  <ellipse cx="50" cy="60" rx="22" ry="22" fill="#D7FFB8"/>
  <path d="M14 42 C10 48 10 62 18 70 C17 58 16 48 14 42 Z" fill="#46A302"/>
  <path d="M86 42 C90 48 90 62 82 70 C83 58 84 48 86 42 Z" fill="#46A302"/>
  <path d="M22 34 Q50 30 78 34 L76 50 Q50 56 24 50 Z" fill="#131F24" stroke="#FFFFFF" stroke-width="1.6"/>
  <path d="M25 36 Q50 32 75 36 L73 48 Q50 53 27 48 Z" fill="url(#duoShadesGrad)"/>
  <polygon points="32,37 36,37 28,47 24,47" fill="#FFFFFF" opacity="0.8"/>
  <polygon points="40,36 43,36 37,48 34,48" fill="#FFFFFF" opacity="0.6"/>
  <polygon points="62,36 65,36 59,48 56,48" fill="#FFFFFF" opacity="0.6"/>
  <polygon points="45,52 55,52 50,62" fill="#FF9600"/>
  <ellipse cx="38" cy="85" rx="8" ry="4" fill="#FF9600"/>
  <ellipse cx="62" cy="85" rx="8" ry="4" fill="#FF9600"/>
</svg>`,
    "avatar_standard_duo": `<svg viewBox="0 0 100 100" class="w-12 h-12 select-none filter drop-shadow-md" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="18" y="14" width="64" height="70" rx="32" fill="#58CC02"/>
  <ellipse cx="50" cy="60" rx="22" ry="22" fill="#D7FFB8"/>
  <path d="M14 42 C10 48 10 62 18 70 C17 58 16 48 14 42 Z" fill="#46A302"/>
  <path d="M86 42 C90 48 90 62 82 70 C83 58 84 48 86 42 Z" fill="#46A302"/>
  <circle cx="36" cy="40" r="13" fill="#FFFFFF"/>
  <circle cx="64" cy="40" r="13" fill="#FFFFFF"/>
  <circle cx="38" cy="40" r="7" fill="#131F24"/>
  <circle cx="62" cy="40" r="7" fill="#131F24"/>
  <circle cx="36" cy="38" r="2.5" fill="#FFFFFF"/>
  <circle cx="60" cy="38" r="2.5" fill="#FFFFFF"/>
  <polygon points="45,49 55,49 50,59" fill="#FF9600"/>
  <ellipse cx="38" cy="85" rx="8" ry="4" fill="#FF9600"/>
  <ellipse cx="62" cy="85" rx="8" ry="4" fill="#FF9600"/>
</svg>`,
    "flame": `<svg viewBox="0 0 28 32" class="w-5 h-5 select-none inline-block shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M14 1C14 1 6 10 6 19C6 24.5 10 29 14 31C18 29 22 24.5 22 19C22 10 14 1 14 1Z" fill="#E08500"/>
  <path d="M14 2C14 2 6.5 10.5 6.5 19C6.5 24 10 28 14 30C18 28 21.5 24 21.5 19C21.5 10.5 14 2 14 2Z" fill="#FF9600"/>
  <path d="M14 11C14 11 9.5 17 9.5 22C9.5 25.5 11.5 28 14 29C16.5 28 18.5 25.5 18.5 22C18.5 17 14 11 14 11Z" fill="#FFD900"/>
  <ellipse cx="12" cy="14" rx="2" ry="4" transform="rotate(-15 12 14)" fill="#FFF3A8" opacity="0.8"/>
</svg>`,
    "flame_large": `<svg viewBox="0 0 28 32" class="w-16 h-16 select-none inline-block shrink-0 filter drop-shadow-lg" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M14 1C14 1 6 10 6 19C6 24.5 10 29 14 31C18 29 22 24.5 22 19C22 10 14 1 14 1Z" fill="#E08500"/>
  <path d="M14 2C14 2 6.5 10.5 6.5 19C6.5 24 10 28 14 30C18 28 21.5 24 21.5 19C21.5 10.5 14 2 14 2Z" fill="#FF9600"/>
  <path d="M14 11C14 11 9.5 17 9.5 22C9.5 25.5 11.5 28 14 29C16.5 28 18.5 25.5 18.5 22C18.5 17 14 11 14 11Z" fill="#FFD900"/>
  <ellipse cx="12" cy="14" rx="2" ry="4" transform="rotate(-15 12 14)" fill="#FFF3A8" opacity="0.8"/>
</svg>`,
    "gem": `<svg viewBox="0 0 32 32" class="w-5 h-5 select-none inline-block shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
  <polygon points="16,3 28,10 28,22 16,29 4,22 4,10" fill="#00A880"/>
  <polygon points="16,4 27,10.5 27,21.5 16,28 5,21.5 5,10.5" fill="#00CD9C"/>
  <polygon points="16,4 27,10.5 16,14 5,10.5" fill="#68EFE4"/>
  <polygon points="5,10.5 16,14 16,28 5,21.5" fill="#00B88C"/>
  <polygon points="16,14 27,10.5 27,21.5 16,28" fill="#009670"/>
  <polygon points="16,9 18,14 16,19 14,14" fill="#FFFFFF" opacity="0.9"/>
</svg>`,
    "gem_large": `<svg viewBox="0 0 32 32" class="w-16 h-16 select-none inline-block shrink-0 filter drop-shadow-lg" fill="none" xmlns="http://www.w3.org/2000/svg">
  <polygon points="16,3 28,10 28,22 16,29 4,22 4,10" fill="#00A880"/>
  <polygon points="16,4 27,10.5 27,21.5 16,28 5,21.5 5,10.5" fill="#00CD9C"/>
  <polygon points="16,4 27,10.5 16,14 5,10.5" fill="#68EFE4"/>
  <polygon points="5,10.5 16,14 16,28 5,21.5" fill="#00B88C"/>
  <polygon points="16,14 27,10.5 27,21.5 16,28" fill="#009670"/>
  <polygon points="16,9 18,14 16,19 14,14" fill="#FFFFFF" opacity="0.9"/>
</svg>`,
    "gem_mini": `<svg viewBox="0 0 32 32" class="w-3.5 h-3.5 select-none inline-block shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
  <polygon points="16,3 28,10 28,22 16,29 4,22 4,10" fill="#00A880"/>
  <polygon points="16,4 27,10.5 27,21.5 16,28 5,21.5 5,10.5" fill="#00CD9C"/>
  <polygon points="16,4 27,10.5 16,14 5,10.5" fill="#68EFE4"/>
  <polygon points="5,10.5 16,14 16,28 5,21.5" fill="#00B88C"/>
  <polygon points="16,14 27,10.5 27,21.5 16,28" fill="#009670"/>
  <polygon points="16,9 18,14 16,19 14,14" fill="#FFFFFF" opacity="0.9"/>
</svg>`,
    "heart": `<svg viewBox="0 0 32 30" class="w-5 h-5 select-none inline-block shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M16 28.5 C16 28.5 2 20 2 10.5 C2 5.5 6 1.5 11 1.5 C13.5 1.5 15.5 2.8 16 4 C16.5 2.8 18.5 1.5 21 1.5 C26 1.5 30 5.5 30 10.5 C30 20 16 28.5 16 28.5 Z" fill="#EA2B2B"/>
  <path d="M16 27 C16 27 3 19 3 10 C3 5.5 6.5 2 11 2 C13.5 2 15.2 3.2 16 4.5 C16.8 3.2 18.5 2 21 2 C25.5 2 29 5.5 29 10 C29 19 16 27 16 27 Z" fill="#FF4B4B"/>
  <path d="M7.5 6.5 C9 5 11 4.5 12.5 5 C10.5 5.5 8.5 7 8 9 C7.8 8.2 7.6 7.3 7.5 6.5 Z" fill="#FFFFFF" opacity="0.85"/>
  <ellipse cx="9" cy="8" rx="2" ry="3.5" transform="rotate(-30 9 8)" fill="#FFFFFF" opacity="0.65"/>
</svg>`,
    "heart_large": `<svg viewBox="0 0 32 30" class="w-16 h-16 select-none inline-block shrink-0 filter drop-shadow-lg" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M16 28.5 C16 28.5 2 20 2 10.5 C2 5.5 6 1.5 11 1.5 C13.5 1.5 15.5 2.8 16 4 C16.5 2.8 18.5 1.5 21 1.5 C26 1.5 30 5.5 30 10.5 C30 20 16 28.5 16 28.5 Z" fill="#EA2B2B"/>
  <path d="M16 27 C16 27 3 19 3 10 C3 5.5 6.5 2 11 2 C13.5 2 15.2 3.2 16 4.5 C16.8 3.2 18.5 2 21 2 C25.5 2 29 5.5 29 10 C29 19 16 27 16 27 Z" fill="#FF4B4B"/>
  <path d="M7.5 6.5 C9 5 11 4.5 12.5 5 C10.5 5.5 8.5 7 8 9 C7.8 8.2 7.6 7.3 7.5 6.5 Z" fill="#FFFFFF" opacity="0.85"/>
  <ellipse cx="9" cy="8" rx="2" ry="3.5" transform="rotate(-30 9 8)" fill="#FFFFFF" opacity="0.65"/>
</svg>`,
    "heart_mini": `<svg viewBox="0 0 32 30" class="w-3.5 h-3.5 select-none inline-block shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M16 28.5 C16 28.5 2 20 2 10.5 C2 5.5 6 1.5 11 1.5 C13.5 1.5 15.5 2.8 16 4 C16.5 2.8 18.5 1.5 21 1.5 C26 1.5 30 5.5 30 10.5 C30 20 16 28.5 16 28.5 Z" fill="#EA2B2B"/>
  <path d="M16 27 C16 27 3 19 3 10 C3 5.5 6.5 2 11 2 C13.5 2 15.2 3.2 16 4.5 C16.8 3.2 18.5 2 21 2 C25.5 2 29 5.5 29 10 C29 19 16 27 16 27 Z" fill="#FF4B4B"/>
  <ellipse cx="9" cy="8" rx="2" ry="3.5" transform="rotate(-30 9 8)" fill="#FFFFFF" opacity="0.65"/>
</svg>`,
    "heart_unlimited": `<svg viewBox="0 0 32 30" class="w-5 h-5 select-none inline-block shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M16 28.5 C16 28.5 2 20 2 10.5 C2 5.5 6 1.5 11 1.5 C13.5 1.5 15.5 2.8 16 4 C16.5 2.8 18.5 1.5 21 1.5 C26 1.5 30 5.5 30 10.5 C30 20 16 28.5 16 28.5 Z" fill="#C026D3"/>
  <path d="M16 27 C16 27 3 19 3 10 C3 5.5 6.5 2 11 2 C13.5 2 15.2 3.2 16 4.5 C16.8 3.2 18.5 2 21 2 C25.5 2 29 5.5 29 10 C29 19 16 27 16 27 Z" fill="#E879F9"/>
  <path d="M11.5 13 C9.5 13 8 14.5 8 16.5 C8 18.5 9.5 20 11.5 20 C13.5 20 14.5 18 16 16.5 C17.5 15 18.5 13 20.5 13 C22.5 13 24 14.5 24 16.5 C24 18.5 22.5 20 20.5 20 C18.5 20 17.5 18 16 16.5 C14.5 15 13.5 13 11.5 13 Z" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" fill="none"/>
</svg>`,
    "heart_broken": `<svg viewBox="0 0 32 30" class="w-14 h-14 select-none inline-block shrink-0 filter drop-shadow-md" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M16 28.5 C16 28.5 2 20 2 10.5 C2 5.5 6 1.5 11 1.5 C13.5 1.5 15.5 2.8 16 4 C16.5 2.8 18.5 1.5 21 1.5 C26 1.5 30 5.5 30 10.5 C30 20 16 28.5 16 28.5 Z" fill="#991B1B"/>
  <path d="M16 27 C16 27 3 19 3 10 C3 5.5 6.5 2 11 2 C13.5 2 15.2 3.2 16 4.5 C16.8 3.2 18.5 2 21 2 C25.5 2 29 5.5 29 10 C29 19 16 27 16 27 Z" fill="#DC2626"/>
  <polygon points="16,3 13,11 18,16 12,22 16,28 17,25 14,20 19,14 15,10 17,3" fill="#FFFFFF"/>
</svg>`,
    "flag_us": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none rounded-md overflow-hidden border border-slate-200 shadow-xs inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="24" height="24" fill="#FFFFFF"/>
  <rect y="0" width="24" height="3.5" fill="#BF0A30"/>
  <rect y="7" width="24" height="3.5" fill="#BF0A30"/>
  <rect y="14" width="24" height="3.5" fill="#BF0A30"/>
  <rect y="21" width="24" height="3" fill="#BF0A30"/>
  <rect width="11" height="13" fill="#002868"/>
  <circle cx="3" cy="3" r="0.75" fill="#FFFFFF"/>
  <circle cx="6" cy="3" r="0.75" fill="#FFFFFF"/>
  <circle cx="9" cy="3" r="0.75" fill="#FFFFFF"/>
  <circle cx="4.5" cy="6.5" r="0.75" fill="#FFFFFF"/>
  <circle cx="7.5" cy="6.5" r="0.75" fill="#FFFFFF"/>
  <circle cx="3" cy="10" r="0.75" fill="#FFFFFF"/>
  <circle cx="6" cy="10" r="0.75" fill="#FFFFFF"/>
  <circle cx="9" cy="10" r="0.75" fill="#FFFFFF"/>
</svg>`,
    "flag_us_large": `<svg viewBox="0 0 24 24" class="w-14 h-14 select-none rounded-xl overflow-hidden border-2 border-slate-200 shadow-md inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="24" height="24" fill="#FFFFFF"/>
  <rect y="0" width="24" height="3.5" fill="#BF0A30"/>
  <rect y="7" width="24" height="3.5" fill="#BF0A30"/>
  <rect y="14" width="24" height="3.5" fill="#BF0A30"/>
  <rect y="21" width="24" height="3" fill="#BF0A30"/>
  <rect width="11" height="13" fill="#002868"/>
  <circle cx="3" cy="3" r="0.75" fill="#FFFFFF"/>
  <circle cx="6" cy="3" r="0.75" fill="#FFFFFF"/>
  <circle cx="9" cy="3" r="0.75" fill="#FFFFFF"/>
  <circle cx="4.5" cy="6.5" r="0.75" fill="#FFFFFF"/>
  <circle cx="7.5" cy="6.5" r="0.75" fill="#FFFFFF"/>
  <circle cx="3" cy="10" r="0.75" fill="#FFFFFF"/>
  <circle cx="6" cy="10" r="0.75" fill="#FFFFFF"/>
  <circle cx="9" cy="10" r="0.75" fill="#FFFFFF"/>
</svg>`,
    "sound_on": `<svg viewBox="0 0 24 24" class="w-5 h-5 select-none fill-current" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 9V15H7L12 20V4L7 9H3Z"/>
  <path d="M16.5 12C16.5 10.2 15.5 8.7 14 7.9V16.1C15.5 15.3 16.5 13.8 16.5 12Z"/>
  <path d="M14 3.2V5.3C16.9 6.2 19 8.9 19 12C19 15.1 16.9 17.8 14 18.7V20.8C18 19.8 21 16.2 21 12C21 7.8 18 4.2 14 3.2Z"/>
</svg>`,
    "sound_off": `<svg viewBox="0 0 24 24" class="w-5 h-5 select-none fill-current" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 9V15H7L12 20V4L7 9H3Z"/>
  <line x1="16" y1="9" x2="22" y2="15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
  <line x1="22" y1="9" x2="16" y2="15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
</svg>`,
    "home_icon": `<svg viewBox="0 0 24 24" class="w-4 h-4 select-none fill-current" xmlns="http://www.w3.org/2000/svg">
  <path d="M10 20V14H14V20H19V12H22L12 3L2 12H5V20H10Z"/>
</svg>`,
    "nav_learn": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none fill-current" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 2.5L2 10.5V20.5C2 21.6 2.9 22.5 4 22.5H9V16.5C9 15.4 9.9 14.5 11 14.5H13C14.1 14.5 15 15.4 15 16.5V22.5H20C21.1 22.5 22 21.6 22 20.5V10.5L12 2.5Z"/>
  <path d="M18 4.5V2.5H15V6.9L18 4.5Z"/>
</svg>`,
    "nav_vocab": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none fill-current" xmlns="http://www.w3.org/2000/svg">
  <path d="M6 3C4.9 3 4 3.9 4 5V19C4 20.1 4.9 21 6 21H19C19.6 21 20 20.6 20 20V4C20 3.4 19.6 3 19 3H6ZM6 5H18V19H6C5.4 19 5 18.6 5 18V6C5 5.4 5.4 5 6 5Z"/>
  <path d="M8 7H16V9H8V7ZM8 11H16V13H8V11ZM8 15H13V17H8V15Z"/>
</svg>`,
    "nav_leaderboard": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none fill-current" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 2L4 5V11.5C4 16.5 7.4 21.2 12 22.5C16.6 21.2 20 16.5 20 11.5V5L12 2ZM12 4.2L18 6.5V11.5C18 15.3 15.5 19.1 12 20.3C8.5 19.1 6 15.3 6 11.5V6.5L12 4.2ZM12 7L13.5 10.5L17 11L14.5 13.5L15 17L12 15.2L9 17L9.5 13.5L7 11L10.5 10.5L12 7Z"/>
</svg>`,
    "nav_quests": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none fill-current" xmlns="http://www.w3.org/2000/svg">
  <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2.5" fill="none"/>
  <circle cx="12" cy="12" r="6" stroke="currentColor" stroke-width="2.5" fill="none"/>
  <circle cx="12" cy="12" r="2.5" fill="currentColor"/>
</svg>`,
    "nav_shop": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none fill-current" xmlns="http://www.w3.org/2000/svg">
  <path d="M4 4H20L19 9H5L4 4Z"/>
  <path d="M5 9V19C5 20.1 5.9 21 7 21H17C18.1 21 19 20.1 19 19V9H17V19H7V9H5Z"/>
  <path d="M2 9C2 10.7 3.3 12 5 12C6.7 12 8 10.7 8 9H10C10 10.7 11.3 12 13 12C14.7 12 16 10.7 16 9H18C18 10.7 19.3 12 21 12C22.7 12 24 10.7 24 9H22C22 7.3 20.7 6 19 6H5C3.3 6 2 7.3 2 9Z" fill-opacity="0.2"/>
</svg>`,
    "node_star": `<svg viewBox="0 0 24 24" class="w-8 h-8 select-none fill-white filter drop-shadow-sm" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 2L14.9 8.6L22 9.3L16.7 14L18.2 21L12 17.3L5.8 21L7.3 14L2 9.3L9.1 8.6L12 2Z"/>
</svg>`,
    "node_book": `<svg viewBox="0 0 24 24" class="w-8 h-8 select-none fill-white filter drop-shadow-sm" xmlns="http://www.w3.org/2000/svg">
  <path d="M19 2H6C4.3 2 3 3.3 3 5V19C3 20.7 4.3 22 6 22H19C19.6 22 20 21.6 20 21V3C20 2.4 19.6 2 19 2ZM18 20H6C5.4 20 5 19.6 5 19C5 18.4 5.4 18 6 18H18V20ZM18 16H6C4.9 16 4 16.9 4 18V5C4 4.4 4.4 4 5 4H18V16Z"/>
  <path d="M8 7H15V9H8V7ZM8 11H13V13H8V11Z"/>
</svg>`,
    "node_audio": `<svg viewBox="0 0 24 24" class="w-8 h-8 select-none fill-white filter drop-shadow-sm" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 2C6.5 2 2 6.5 2 12V19C2 20.7 3.3 22 5 22H8V14H4V12C4 7.6 7.6 4 12 4C16.4 4 20 7.6 20 12V14H16V22H19C20.7 22 22 20.7 22 19V12C22 6.5 17.5 2 12 2Z"/>
</svg>`,
    "node_dialogue": `<svg viewBox="0 0 24 24" class="w-8 h-8 select-none fill-white filter drop-shadow-sm" xmlns="http://www.w3.org/2000/svg">
  <path d="M20 2H4C2.9 2 2 2.9 2 4V22L6 18H20C21.1 18 22 17.1 22 16V4C22 2.9 21.1 2 20 2ZM18 14H6V12H18V14ZM18 10H6V8H18V10Z"/>
</svg>`,
    "node_chest": `<svg viewBox="0 0 32 30" class="w-9 h-9 select-none filter drop-shadow-md" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M4 11C4 7.5 7 5 16 5C25 5 28 7.5 28 11V13H4V11Z" fill="#A16207"/>
  <path d="M4 13H28V24C28 25.5 26.5 27 25 27H7C5.5 27 4 25.5 4 24V13Z" fill="#78350F"/>
  <rect x="8" y="5" width="3" height="22" fill="#EAB308"/>
  <rect x="21" y="5" width="3" height="22" fill="#EAB308"/>
  <rect x="4" y="12" width="24" height="2" fill="#CA8A04"/>
  <rect x="13.5" y="11" width="5" height="6" rx="1.5" fill="#FACC15" stroke="#713F12" stroke-width="1.2"/>
  <circle cx="16" cy="13.5" r="1" fill="#713F12"/>
</svg>`,
    "node_trophy": `<svg viewBox="0 0 32 32" class="w-9 h-9 select-none filter drop-shadow-md" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M8 5H24V14C24 18.5 20.5 22 16 22C11.5 22 8 18.5 8 14V5Z" fill="#FACC15"/>
  <path d="M10 5H22V14C22 17.3 19.3 20 16 20C12.7 20 10 17.3 10 14V5Z" fill="#FDE047"/>
  <path d="M8 8H4C3 8 2 9 2 10C2 12.5 4 14.5 6.5 14.5H8V8Z" fill="#EAB308"/>
  <path d="M24 8H28C29 8 30 9 30 10C30 12.5 28 14.5 25.5 14.5H24V8Z" fill="#EAB308"/>
  <rect x="14" y="22" width="4" height="5" fill="#EAB308"/>
  <path d="M9 27H23V29C23 29.5 22.5 30 22 30H10C9.5 30 9 29.5 9 29V27Z" fill="#A16207"/>
  <polygon points="16,9 17.2,12.5 21,12.5 18,14.5 19.2,18 16,16 12.8,18 14,14.5 11,12.5 14.8,12.5" fill="#CA8A04"/>
</svg>`,
    "lock": `<svg viewBox="0 0 24 24" class="w-7 h-7 select-none fill-current opacity-70" xmlns="http://www.w3.org/2000/svg">
  <path d="M18 8H17V6C17 3.24 14.76 1 12 1C9.24 1 7 3.24 7 6V8H6C4.9 8 4 8.9 4 10V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V10C20 8.9 19.1 8 18 8ZM9 6C9 4.34 10.34 3 12 3C13.66 3 15 4.34 15 6V8H9V6ZM12 17C10.9 17 10 16.1 10 15C10 13.9 10.9 13 12 13C13.1 13 14 13.9 14 15C14 16.1 13.1 17 12 17Z"/>
</svg>`,
    "check_bold": `<svg viewBox="0 0 24 24" class="w-7 h-7 select-none stroke-white" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none" xmlns="http://www.w3.org/2000/svg">
  <polyline points="20 6 9 17 4 12"/>
</svg>`,
    "cross_bold": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none stroke-white" stroke-width="3.5" stroke-linecap="round" fill="none" xmlns="http://www.w3.org/2000/svg">
  <line x1="18" y1="6" x2="6" y2="18"/>
  <line x1="6" y1="6" x2="18" y2="18"/>
</svg>`,
    "star_small": `<svg viewBox="0 0 24 24" class="w-3.5 h-3.5 select-none fill-amber-400 filter drop-shadow-xs inline-block" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 2L14.9 8.6L22 9.3L16.7 14L18.2 21L12 17.3L5.8 21L7.3 14L2 9.3L9.1 8.6L12 2Z"/>
</svg>`,
    "speaker": `<svg viewBox="0 0 24 24" class="w-5 h-5 select-none fill-current" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 9V15H7L12 20V4L7 9H3Z"/>
  <path d="M16.5 12C16.5 10.2 15.5 8.7 14 7.9V16.1C15.5 15.3 16.5 13.8 16.5 12Z"/>
  <path d="M14 3.2V5.3C16.9 6.2 19 8.9 19 12C19 15.1 16.9 17.8 14 18.7V20.8C18 19.8 21 16.2 21 12C21 7.8 18 4.2 14 3.2Z"/>
</svg>`,
    "turtle": `<svg viewBox="0 0 24 24" class="w-5 h-5 select-none fill-current" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 4C8.7 4 6 6.7 6 10C6 11.2 6.4 12.3 7 13.2V17C7 18.1 7.9 19 9 19H15C16.1 19 17 18.1 17 17V13.2C17.6 12.3 18 11.2 18 10C18 6.7 15.3 4 12 4ZM10 17H8V15.5C8.6 16.1 9.2 16.6 10 17ZM16 15.5V17H14C14.8 16.6 15.4 16.1 16 15.5ZM12 6C14.2 6 16 7.8 16 10H8C8 7.8 9.8 6 12 6Z"/>
  <circle cx="5" cy="11" r="1.5" fill="currentColor"/>
  <circle cx="19" cy="11" r="1.5" fill="currentColor"/>
</svg>`,
    "shop_freeze": `<svg viewBox="0 0 24 24" class="w-7 h-7 select-none fill-[#00CD9C]" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 2V22M2 12H22M4.93 4.93L19.07 19.07M4.93 19.07L19.07 4.93" stroke="#00CD9C" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="12" cy="12" r="3" fill="#68EFE4"/>
</svg>`,
    "shop_potion": `<svg viewBox="0 0 24 24" class="w-7 h-7 select-none fill-none" xmlns="http://www.w3.org/2000/svg">
  <path d="M9 2H15V6L19 14C20.5 17 18.5 21 15 21H9C5.5 21 3.5 17 5 14L9 6V2Z" fill="#A855F7" stroke="#7E22CE" stroke-width="1.5"/>
  <path d="M7 15C8 14 10 17 12 15C14 13 16 16 17 15" stroke="#F3E8FF" stroke-width="1.5" stroke-linecap="round"/>
  <circle cx="10" cy="18" r="1" fill="#FFFFFF"/>
  <circle cx="14" cy="17" r="1.5" fill="#FFFFFF" opacity="0.7"/>
  <rect x="8" y="1" width="8" height="2.5" rx="1" fill="#9333EA"/>
</svg>`,
    "shop_scholar": `<svg viewBox="0 0 24 24" class="w-8 h-8 select-none fill-amber-500" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 3L1 9L12 15L21 10.09V17H23V9L12 3ZM5 13.18V17.18C5 19.65 8.13 21.68 12 21.68C15.87 21.68 19 19.65 19 17.18V13.18L12 17L5 13.18Z"/>
</svg>`,
    "medal_gold": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none inline-block" xmlns="http://www.w3.org/2000/svg">
  <circle cx="12" cy="14" r="7" fill="#FFC800" stroke="#E5A500" stroke-width="1.5"/>
  <path d="M8 2L10 8H6L8 2Z" fill="#3B82F6"/>
  <path d="M16 2L14 8H18L16 2Z" fill="#EF4444"/>
  <path d="M12 11.5L13 13.5L15.2 13.7L13.5 15.2L14 17.4L12 16.2L10 17.4L10.5 15.2L8.8 13.7L11 13.5L12 11.5Z" fill="#FFFFFF"/>
</svg>`,
    "medal_silver": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none inline-block" xmlns="http://www.w3.org/2000/svg">
  <circle cx="12" cy="14" r="7" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
  <path d="M8 2L10 8H6L8 2Z" fill="#3B82F6"/>
  <path d="M16 2L14 8H18L16 2Z" fill="#EF4444"/>
  <text x="12" y="16.5" font-size="8" font-weight="bold" fill="#475569" text-anchor="middle">2</text>
</svg>`,
    "medal_bronze": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none inline-block" xmlns="http://www.w3.org/2000/svg">
  <circle cx="12" cy="14" r="7" fill="#FDBA74" stroke="#C2410C" stroke-width="1.5"/>
  <path d="M8 2L10 8H6L8 2Z" fill="#3B82F6"/>
  <path d="M16 2L14 8H18L16 2Z" fill="#EF4444"/>
  <text x="12" y="16.5" font-size="8" font-weight="bold" fill="#7C2D12" text-anchor="middle">3</text>
</svg>`,
    "league_shield": `<svg viewBox="0 0 24 24" class="w-14 h-14 select-none filter drop-shadow-md" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 2L4 5V11.5C4 16.5 7.4 21.2 12 22.5C16.6 21.2 20 16.5 20 11.5V5L12 2Z" fill="#00CD9C" stroke="#009670" stroke-width="1.5"/>
  <path d="M12 4.2L18 6.5V11.5C18 15.3 15.5 19.1 12 20.3C8.5 19.1 6 15.3 6 11.5V6.5L12 4.2Z" fill="#68EFE4" opacity="0.4"/>
  <path d="M12 7L13.5 10.5L17 11L14.5 13.5L15 17L12 15.2L9 17L9.5 13.5L7 11L10.5 10.5L12 7Z" fill="#FFFFFF"/>
</svg>`,
    "league_shield_mini": `<svg viewBox="0 0 24 24" class="w-4 h-4 select-none fill-current inline-block" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 2L4 5V11.5C4 16.5 7.4 21.2 12 22.5C16.6 21.2 20 16.5 20 11.5V5L12 2Z"/>
</svg>`,
    "badge_sprout": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none fill-[#58CC02]" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 22V13M12 13C12 7.5 17 5 21 5C21 9 18.5 14 12 13ZM12 13C12 8 8 6 3 7C3 11 6 15 12 13Z" stroke="#46A302" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`,
    "badge_streak": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 2C12 2 6 9 6 15C6 18.5 8.7 21 12 22C15.3 21 18 18.5 18 15C18 9 12 2 12 2Z" fill="#FF9600"/>
  <path d="M12 9C12 9 8.5 13.5 8.5 17C8.5 19 10 20.5 12 21C14 20.5 15.5 19 15.5 17C15.5 13.5 12 9 12 9Z" fill="#FFD900"/>
</svg>`,
    "badge_book": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none fill-[#1CB0F6]" xmlns="http://www.w3.org/2000/svg">
  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14z" fill="#1CB0F6"/>
  <path d="M6 3H20V5H6z" fill="#1899D6"/>
  <path d="M6 21H20V19H6A2 2 0 0 0 4 21h2z" fill="#DDF4FF"/>
</svg>`,
    "badge_target": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none fill-none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="12" cy="12" r="10" stroke="#EF4444" stroke-width="2.5"/>
  <circle cx="12" cy="12" r="6" stroke="#EF4444" stroke-width="2.5"/>
  <circle cx="12" cy="12" r="2.5" fill="#EF4444"/>
</svg>`,
    "badge_trophy": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none fill-[#FACC15]" xmlns="http://www.w3.org/2000/svg">
  <path d="M6 3H18V10C18 13.3 15.3 16 12 16C8.7 16 6 13.3 6 10V3Z"/>
  <path d="M6 5H3C2.4 5 2 5.4 2 6C2 8 3.5 9.5 5.5 9.5H6V5Z"/>
  <path d="M18 5H21C21.6 5 22 5.4 22 6C22 8 20.5 9.5 18.5 9.5H18V5Z"/>
  <rect x="10.5" y="16" width="3" height="4" fill="#EAB308"/>
  <rect x="7" y="20" width="10" height="2" rx="1" fill="#CA8A04"/>
</svg>`,
    "badge_crown": `<svg viewBox="0 0 24 24" class="w-6 h-6 select-none fill-[#F59E0B]" xmlns="http://www.w3.org/2000/svg">
  <path d="M5 19H19L20 9L15 13L12 5L9 13L4 9L5 19Z"/>
  <circle cx="12" cy="4" r="1.5" fill="#FCD34D"/>
  <circle cx="4" cy="8" r="1.5" fill="#FCD34D"/>
  <circle cx="20" cy="8" r="1.5" fill="#FCD34D"/>
  <rect x="5" y="19" width="14" height="2" rx="0.5" fill="#D97706"/>
</svg>`,
    "xp_bolt": `<svg viewBox="0 0 24 24" class="w-5 h-5 select-none fill-amber-500 inline-block" xmlns="http://www.w3.org/2000/svg">
  <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z"/>
</svg>`,
    "accuracy_target": `<svg viewBox="0 0 24 24" class="w-5 h-5 select-none inline-block" xmlns="http://www.w3.org/2000/svg">
  <circle cx="12" cy="12" r="9" stroke="#059669" stroke-width="2" fill="none"/>
  <circle cx="12" cy="12" r="5" stroke="#059669" stroke-width="2" fill="none"/>
  <circle cx="12" cy="12" r="2" fill="#059669"/>
</svg>`,
    "close_x": `<svg viewBox="0 0 24 24" class="w-5 h-5 select-none stroke-current" stroke-width="2.8" stroke-linecap="round" fill="none" xmlns="http://www.w3.org/2000/svg">
  <line x1="18" y1="6" x2="6" y2="18"/>
  <line x1="6" y1="6" x2="18" y2="18"/>
</svg>`,
    "guidebook_mini": `<svg viewBox="0 0 24 24" class="w-3.5 h-3.5 select-none fill-current inline-block" xmlns="http://www.w3.org/2000/svg">
  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14z"/>
</svg>`,
    "flashcard_icon": `<svg viewBox="0 0 24 24" class="w-4 h-4 select-none fill-none stroke-current inline-block" stroke-width="2" xmlns="http://www.w3.org/2000/svg">
  <rect x="3" y="3" width="13" height="17" rx="2"/>
  <rect x="8" y="7" width="13" height="14" rx="2"/>
</svg>`,
    "timer_icon": `<svg viewBox="0 0 24 24" class="w-3.5 h-3.5 select-none fill-none stroke-current inline-block" stroke-width="2" xmlns="http://www.w3.org/2000/svg">
  <circle cx="12" cy="12" r="9"/>
  <polyline points="12 7 12 12 15 15"/>
</svg>`,
    "trophy_mini": `<svg viewBox="0 0 24 24" class="w-4 h-4 select-none fill-amber-500 inline-block" xmlns="http://www.w3.org/2000/svg">
  <path d="M6 3H18V10C18 13.3 15.3 16 12 16C8.7 16 6 13.3 6 10V3Z"/>
</svg>`,
    "mic": `<svg viewBox="0 0 24 24" class="w-7 h-7 select-none fill-current" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 14C13.66 14 15 12.66 15 11V5C15 3.34 13.66 2 12 2C10.34 2 9 3.34 9 5V11C9 12.66 10.34 14 12 14Z"/>
  <path d="M19 11C19 14.53 16.39 17.44 13 17.93V21H11V17.93C7.61 17.44 5 14.53 5 11H7C7 13.76 9.24 16 12 16C14.76 16 17 13.76 17 11H19Z"/>
</svg>`,
  };

  // 1. Procedural Web Audio API Synthesizer & Authentic Duolingo Neural TTS Engine
  const DuoAudio = {
    ctx: null,
    ttsAnalyser: null,
    ttsSourceNode: null,
    lipSyncRaf: null,
    enabled: true,
    ttsAudio: null,
    preloadQueue: new Set(),
    audioBufferCache: new Map(),
    pendingFetches: new Map(),
    currentBufferSource: null,
    activeSpeakerElem: null,
    comboStep: 0,
    lastComboTime: 0,

    getComboPitchFactor(step = null) {
      const now = Date.now();
      if (step !== null && step !== undefined) {
        this.comboStep = Math.max(0, step);
      } else {
        // Reset if inactive for > 4.5 seconds
        if (this.lastComboTime && (now - this.lastComboTime > 4500)) {
          this.comboStep = 0;
        }
      }
      this.lastComboTime = now;

      // Authentic Duolingo Musical Major Scale Intervals (Do, Re, Mi, Fa, Sol, La, Ti, High Do...)
      // Semitones: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19]
      const semitones = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
      const idx = Math.min(this.comboStep, semitones.length - 1);
      const semitone = semitones[idx];
      return Math.pow(2, semitone / 12);
    },

    resetComboPitch() {
      this.comboStep = 0;
      this.lastComboTime = 0;
    },

    init() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && !this.ttsAnalyser) {
        try {
          this.ttsAnalyser = this.ctx.createAnalyser();
          this.ttsAnalyser.fftSize = 256;
          this.ttsAnalyser.smoothingTimeConstant = 0.35;
          this.ttsAnalyser.connect(this.ctx.destination);
        } catch (e) {}
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },

    // Authentic Duolingo Dull Thud Sound for Disabled Button Click (Item 2)
    playThud() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(130, t);
        osc.frequency.exponentialRampToValueAtTime(45, t + 0.08);

        gain.gain.setValueAtTime(0.28, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.1);
      } catch (e) {}
    },

    // Authentic Duolingo Pitch-Rising "Ding" for Matches & Combos (Item 1)
    playDing(step = null) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const pitchFactor = this.getComboPitchFactor(step);
        this.comboStep++;

        const t = this.ctx.currentTime;
        const bellFrequencies = [783.99 * pitchFactor, 1046.50 * pitchFactor];
        bellFrequencies.forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const osc2 = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t + idx * 0.04);

          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(freq * 2, t + idx * 0.04);

          gain.gain.setValueAtTime(0.24, t + idx * 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.04 + 0.38);

          osc.connect(gain);
          osc2.connect(gain);
          gain.connect(this.ctx.destination);

          osc.start(t + idx * 0.04);
          osc2.start(t + idx * 0.04);
          osc.stop(t + idx * 0.04 + 0.4);
          osc2.stop(t + idx * 0.04 + 0.4);
        });
      } catch (e) {}
    },

    // Crisp Duolingo Tactile Pop Bubble Tick
    playTap() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(680, t);
        osc.frequency.exponentialRampToValueAtTime(310, t + 0.025);
        gain.gain.setValueAtTime(0.24, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.035);
      } catch (e) {}
    },

    playPop() {
      if (!this.enabled) return;
      this.playTap();
    },

    // Soft Duolingo Reverse Pop for Tile Removal
    playTileRemove() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(460, t);
        osc.frequency.exponentialRampToValueAtTime(220, t + 0.03);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.04);

        if (window.Telegram?.WebApp?.HapticFeedback) {
          try {
            window.Telegram.WebApp.HapticFeedback.impactOccurred('light');
          } catch (e) {}
        }
      } catch (e) {}
    },

    // Authentic Duolingo Snappy Wooden Bubble "Bloop/Pop" Sound for Word Tiles (Item 3)
    playTileTap() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const oscTransient = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const gainTransient = this.ctx.createGain();

        // Primary resonant bubble bloop: fast upward frequency curve
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, t);
        osc.frequency.exponentialRampToValueAtTime(780, t + 0.015);
        osc.frequency.exponentialRampToValueAtTime(510, t + 0.045);

        gain.gain.setValueAtTime(0.28, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

        // High tactile woody click transient (8ms)
        oscTransient.type = 'triangle';
        oscTransient.frequency.setValueAtTime(1400, t);
        oscTransient.frequency.exponentialRampToValueAtTime(300, t + 0.008);
        gainTransient.gain.setValueAtTime(0.18, t);
        gainTransient.gain.exponentialRampToValueAtTime(0.001, t + 0.01);

        osc.connect(gain);
        oscTransient.connect(gainTransient);
        gain.connect(this.ctx.destination);
        gainTransient.connect(this.ctx.destination);

        osc.start(t);
        oscTransient.start(t);
        osc.stop(t + 0.055);
        oscTransient.stop(t + 0.012);

        // Tactile haptic feedback
        if (window.Telegram?.WebApp?.HapticFeedback) {
          try {
            window.Telegram.WebApp.HapticFeedback.impactOccurred('light');
          } catch (e) {}
        }
      } catch (e) {}
    },

    // Subtle Micro-Tick Audio for Odometer Rolling Numbers (Item 5)
    playMicroTick() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, t);
        osc.frequency.exponentialRampToValueAtTime(800, t + 0.008);
        gain.gain.setValueAtTime(0.035, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.009);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.01);
      } catch (e) {}
    },

    // Authentic Duolingo Sparkling Major Chime with Rising Pitch on Combo (Item 1)
    playCorrect(step = null) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const pitchFactor = this.getComboPitchFactor(step);
        this.comboStep++;

        const t = this.ctx.currentTime;
        const notes = [
          { f: 523.25 * pitchFactor, time: 0.00, dur: 0.38, gain: 0.24 }, // C5
          { f: 659.25 * pitchFactor, time: 0.07, dur: 0.38, gain: 0.26 }, // E5
          { f: 783.99 * pitchFactor, time: 0.14, dur: 0.42, gain: 0.28 }, // G5
          { f: 1046.50 * pitchFactor, time: 0.21, dur: 0.70, gain: 0.34 }, // C6 Bell
        ];
        notes.forEach(n => {
          const osc = this.ctx.createOscillator();
          const osc2 = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(n.f, t + n.time);

          // Subtle octave harmonic for shimmer
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(n.f * 2, t + n.time);

          gain.gain.setValueAtTime(n.gain, t + n.time);
          gain.gain.exponentialRampToValueAtTime(0.001, t + n.time + n.dur);

          osc.connect(gain);
          osc2.connect(gain);
          gain.connect(this.ctx.destination);

          osc.start(t + n.time);
          osc2.start(t + n.time);
          osc.stop(t + n.time + n.dur);
          osc2.stop(t + n.time + n.dur);
        });
      } catch (e) {}
    },

    // Authentic Duolingo Gentle Double Thud Buzzer (Warm, non-jarring low-frequency thumps)
    playWrong() {
      this.resetComboPitch();
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const thumps = [
          { time: 0.00, fStart: 145, fEnd: 85, dur: 0.18, vol: 0.36 },
          { time: 0.13, fStart: 120, fEnd: 70, dur: 0.24, vol: 0.38 }
        ];
        thumps.forEach(th => {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(th.fStart, t + th.time);
          osc.frequency.exponentialRampToValueAtTime(th.fEnd, t + th.time + th.dur);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(280, t + th.time);

          gain.gain.setValueAtTime(th.vol, t + th.time);
          gain.gain.exponentialRampToValueAtTime(0.001, t + th.time + th.dur);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.ctx.destination);

          osc.start(t + th.time);
          osc.stop(t + th.time + th.dur);
        });
      } catch (e) {}
    },

    // Gentle sad descending chime
    playHeartLost() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const notes = [659.25, 587.33, 523.25, 440.00];
        notes.forEach((freq, idx) => {
          const t = this.ctx.currentTime + (idx * 0.09);
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.24, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + 0.28);
        });
      } catch (e) {}
    },

    // Triumphant Brass Trumpet Fanfare (Long celebratory fanfare chord)
    playComplete() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const t0 = this.ctx.currentTime;
        const fanfareNotes = [
          { f: 392.00, t: 0.00, d: 0.12, g: 0.22 }, // G4
          { f: 392.00, t: 0.13, d: 0.12, g: 0.22 }, // G4
          { f: 392.00, t: 0.26, d: 0.12, g: 0.22 }, // G4
          { f: 523.25, t: 0.39, d: 0.36, g: 0.28 }, // C5
          { f: 659.25, t: 0.80, d: 0.14, g: 0.26 }, // E5
          { f: 783.99, t: 0.95, d: 0.14, g: 0.28 }, // G5
          { f: 1046.50, t: 1.10, d: 1.60, g: 0.34 }, // C6 high
          { f: 523.25, t: 1.10, d: 1.60, g: 0.22 }, // C5
          { f: 659.25, t: 1.10, d: 1.60, g: 0.24 }, // E5
          { f: 783.99, t: 1.10, d: 1.60, g: 0.26 }, // G5
        ];
        fanfareNotes.forEach(n => {
          const t = t0 + n.t;
          const osc = this.ctx.createOscillator();
          const osc2 = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(n.f, t);

          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(n.f * 2, t);

          gain.gain.setValueAtTime(n.g, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + n.d);

          osc.connect(gain);
          osc2.connect(gain);
          gain.connect(this.ctx.destination);

          osc.start(t);
          osc2.start(t);
          osc.stop(t + n.d + 0.05);
          osc2.stop(t + n.d + 0.05);
        });
      } catch (e) {}
    },

    playChest() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        [784, 988, 1175, 1568].forEach((freq, idx) => {
          const t = this.ctx.currentTime + (idx * 0.08);
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.25, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + 0.45);
        });
      } catch (e) {}
    },

    playCombo() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((freq, idx) => {
          const t = this.ctx.currentTime + (idx * 0.05);
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.22, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + 0.38);
        });
      } catch (e) {}
    },

    // Flying Loot Sparkle Chime (synthesized crystal arpeggio for gem & XP landing)
    playSparkleChime(index = 0) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const freqs = [880, 987.77, 1046.50, 1174.66, 1318.51, 1396.91, 1567.98, 1760];
        const freq = freqs[index % freqs.length] || 1046.50;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.08, t + 0.14);

        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.14);
      } catch (e) {}
    },

    // Holographic Super Duolingo Activation Celestial Shimmer
    playSuperShimmer() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const notes = [
          { f: 587.33, d: 0.00 }, // D5
          { f: 739.99, d: 0.07 }, // F#5
          { f: 880.00, d: 0.14 }, // A5
          { f: 1108.73, d: 0.21 }, // C#6
          { f: 1479.98, d: 0.28 }  // F#6
        ];
        notes.forEach(n => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(n.f, t + n.d);
          gain.gain.setValueAtTime(0.18, t + n.d);
          gain.gain.exponentialRampToValueAtTime(0.001, t + n.d + 0.45);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(t + n.d);
          osc.stop(t + n.d + 0.45);
        });
      } catch (e) {}
    },

    getAudioUrl(text, slow = false, character = 'duo') {
      const clean = text.replace(/<[^>]*>?/gm, '').trim();
      if (!clean) return null;
      const isSlow = slow ? '1' : '0';
      const charKey = (character || 'duo').toLowerCase();
      return `/api/duo/tts?text=${encodeURIComponent(clean)}&character=${charKey}&slow=${isSlow}`;
    },

    async loadAndDecodeBuffer(url) {
      if (!url) return null;
      if (this.audioBufferCache.has(url)) {
        return this.audioBufferCache.get(url);
      }
      if (this.pendingFetches.has(url)) {
        return this.pendingFetches.get(url);
      }
      this.init();
      if (!this.ctx) return null;

      const fetchPromise = (async () => {
        try {
          const resp = await fetch(url);
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const ab = await resp.arrayBuffer();
          const decoded = await new Promise((resolve, reject) => {
            const copy = ab.slice(0);
            const res = this.ctx.decodeAudioData(copy, resolve, reject);
            if (res && typeof res.then === 'function') {
              res.then(resolve).catch(reject);
            }
          });
          this.audioBufferCache.set(url, decoded);
          return decoded;
        } catch (e) {
          console.warn('[DuoAudio] Pre-decoding buffer error for:', url, e);
          return null;
        } finally {
          this.pendingFetches.delete(url);
        }
      })();

      this.pendingFetches.set(url, fetchPromise);
      return fetchPromise;
    },

    // Preload audio into memory buffer (RAM) silently for 0ms absolute latency (Item 1)
    preload(text, slow = false, character = 'duo') {
      if (!text) return;
      const url = this.getAudioUrl(text, slow, character);
      if (!url) return;
      if (this.preloadQueue.has(url) || this.audioBufferCache.has(url)) return;
      this.preloadQueue.add(url);
      this.loadAndDecodeBuffer(url).catch(() => {});
    },

    preloadQuestion(q) {
      if (!q) return;
      const charKey = q.character || 'duo';
      if (q.audioSentence) {
        this.preload(q.audioSentence, false, charKey);
        this.preload(q.audioSentence, true, charKey);
      }
      if (q.wordBank && Array.isArray(q.wordBank)) {
        // Defer word bank preloads cleanly so they don't flood concurrent requests or block UI
        const scheduleIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 100));
        scheduleIdle(() => {
          const topWords = q.wordBank.slice(0, 8);
          topWords.forEach((w, i) => {
            setTimeout(() => {
              if (currentLessonSession && currentLessonSession.currentQuestion === q) {
                this.preload(w, false, charKey);
              }
            }, i * 60);
          });
        });
      }
    },

    // Single Word Pronunciation (for Word Bank, Match pairs, Flashcards, Tooltips)
    speakWord(word, character = 'duo') {
      if (!word || !this.enabled) return;
      const cleanWord = word.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, '').trim();
      if (!cleanWord) return;
      this.speak(cleanWord, false, character);
    },

    // 1:1 Authentic Duolingo Neural Voice Engine with 0ms AudioBuffer Pre-decoding (Item 1)
    async speak(text, slow = false, character = 'duo', onEnd = null, targetElem = null) {
      if (!text || !this.enabled) return;
      this.init();

      const cleanText = text.replace(/<[^>]*>?/gm, '').trim();
      if (!cleanText) return;

      if (this.ctx && this.ctx.state === 'suspended') {
        try { await this.ctx.resume(); } catch (e) {}
      }

      // Stop previous playback cleanly (both BufferSource and Audio element)
      if (this.currentBufferSource) {
        try {
          this.currentBufferSource.onended = null;
          this.currentBufferSource.stop(0);
          this.currentBufferSource.disconnect();
        } catch (e) {}
        this.currentBufferSource = null;
      }
      if (this.ttsAudio) {
        try {
          this.ttsAudio.pause();
          this.ttsAudio.currentTime = 0;
          this.ttsAudio.onended = null;
          this.ttsAudio.onerror = null;
        } catch (e) {}
        this.ttsAudio = null;
      }
      this.stopLipSync();
      this.clearSpeakerAnimation();

      // Identify target button to animate
      let animBtn = targetElem;
      if (!animBtn) {
        if (slow) {
          animBtn = document.getElementById('duo-hero-turtle-btn') || document.getElementById('duo-question-turtle-btn');
        } else {
          animBtn = document.getElementById('duo-hero-speaker-btn') || document.getElementById('duo-question-speaker-btn');
        }
      }
      if (animBtn) {
        this.activeSpeakerElem = animBtn;
        animBtn.classList.add('duo-speaker-active');
      }

      if (typeof updateActiveCharacterExpression === 'function') {
        updateActiveCharacterExpression('speaking');
      }

      const finishPlayback = () => {
        this.stopLipSync();
        this.clearSpeakerAnimation();
        if (typeof updateActiveCharacterExpression === 'function') {
          updateActiveCharacterExpression('idle');
        }
        if (this.currentBufferSource === source) {
          this.currentBufferSource = null;
        }
        if (typeof onEnd === 'function') onEnd();
      };

      const ttsUrl = this.getAudioUrl(cleanText, slow, character);

      // 1. Zero-Latency Execution Path: Check pre-decoded RAM AudioBuffer
      let buffer = this.audioBufferCache.get(ttsUrl);
      if (!buffer && this.pendingFetches.has(ttsUrl)) {
        buffer = await this.pendingFetches.get(ttsUrl);
      }
      if (!buffer && ttsUrl) {
        buffer = await this.loadAndDecodeBuffer(ttsUrl);
      }

      let source = null;
      if (buffer && this.ctx) {
        try {
          source = this.ctx.createBufferSource();
          source.buffer = buffer;
          if (this.ttsAnalyser) {
            source.connect(this.ttsAnalyser);
          } else {
            source.connect(this.ctx.destination);
          }
          this.currentBufferSource = source;
          source.onended = finishPlayback;
          // Absolute 0ms latency instantaneous start
          source.start(0);
          this.startLipSync();
          return;
        } catch (err) {
          console.warn('[DuoAudio] Buffer source playback failed, falling back:', err);
        }
      }

      // 2. Fallback Path: MediaElementSource or SpeechSynthesis
      const audio = new Audio();
      audio.crossOrigin = 'anonymous';
      audio.src = ttsUrl;
      audio.playbackRate = 1.0;
      this.ttsAudio = audio;

      let sourceConnected = false;
      if (this.ctx && this.ttsAnalyser) {
        try {
          if (this.ttsSourceNode) {
            try { this.ttsSourceNode.disconnect(); } catch (e) {}
            this.ttsSourceNode = null;
          }
          this.ttsSourceNode = this.ctx.createMediaElementSource(audio);
          this.ttsSourceNode.connect(this.ttsAnalyser);
          this.ttsAnalyser.connect(this.ctx.destination);
          sourceConnected = true;
        } catch (e) {
          console.debug('[DuoAudio] MediaElementSource fallback:', e);
        }
      }

      audio.onended = () => {
        if (this.ttsAudio === audio) this.ttsAudio = null;
        finishPlayback();
      };
      audio.onerror = (e) => {
        if (this.ttsAudio === audio) this.ttsAudio = null;
        this.stopLipSync();
        finishPlayback();
        this.speakFallback(cleanText, slow);
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.then(() => {
          if (sourceConnected && this.ttsAnalyser) {
            this.startLipSync();
          }
        }).catch((err) => {
          this.stopLipSync();
          if (err.name === 'AbortError') {
            this.clearSpeakerAnimation();
            return;
          }
          finishPlayback();
          this.speakFallback(cleanText, slow);
        });
      }
    },

    // Audio-Reactive Lip-Sync: Reads real-time frequency & RMS amplitude from Web Audio Analyser
    startLipSync() {
      this.stopLipSync();
      if (!this.ttsAnalyser) return;
      const analyser = this.ttsAnalyser;
      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const timeData = new Uint8Array(analyser.fftSize);

      let curY = 0.25;
      let curX = 1.0;

      const loop = () => {
        this.lipSyncRaf = requestAnimationFrame(loop);
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        // RMS amplitude calculation
        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const v = (timeData[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / timeData.length);

        // Vocal frequency energy (bins 2 to 45: roughly 150Hz - 3.8kHz)
        let fSum = 0;
        const binLimit = Math.min(freqData.length, 45);
        for (let i = 2; i < binLimit; i++) {
          fSum += freqData[i];
        }
        const fAvg = fSum / (binLimit - 2);

        // Combined intensity
        const intensity = Math.min(1.0, (rms * 3.2) + (fAvg / 140));

        let targetY, targetX;
        if (intensity < 0.08) {
          // Pause / gap between words: mouth closes!
          targetY = 0.2;
          targetX = 0.95;
        } else {
          // Syllable loud: mouth opens wide according to audio loudness!
          targetY = 0.45 + (intensity * 1.45);
          targetX = 0.9 + (intensity * 0.35);
        }

        // Smooth organic interpolation
        curY += (targetY - curY) * 0.45;
        curX += (targetX - curX) * 0.45;

        const mouths = document.querySelectorAll('.duo-mouth-speaking');
        for (let i = 0; i < mouths.length; i++) {
          const m = mouths[i];
          m.style.animation = 'none';
          m.style.transformBox = 'fill-box';
          m.style.transformOrigin = 'center';
          m.style.transform = `scale(${curX.toFixed(3)}, ${curY.toFixed(3)})`;
        }
      };

      loop();
    },

    stopLipSync() {
      if (this.lipSyncRaf) {
        cancelAnimationFrame(this.lipSyncRaf);
        this.lipSyncRaf = null;
      }
      const mouths = document.querySelectorAll('.duo-mouth-speaking');
      for (let i = 0; i < mouths.length; i++) {
        mouths[i].style.transform = '';
        mouths[i].style.animation = '';
      }
    },

    clearSpeakerAnimation() {
      if (this.activeSpeakerElem) {
        try {
          this.activeSpeakerElem.classList.remove('duo-speaker-active');
        } catch (e) {}
        this.activeSpeakerElem = null;
      }
      const speakerBtn = document.getElementById('duo-question-speaker-btn');
      const turtleBtn = document.getElementById('duo-question-turtle-btn');
      const heroSpeakerBtn = document.getElementById('duo-hero-speaker-btn');
      const heroTurtleBtn = document.getElementById('duo-hero-turtle-btn');
      if (speakerBtn) speakerBtn.classList.remove('duo-speaker-active');
      if (turtleBtn) turtleBtn.classList.remove('duo-speaker-active');
      if (heroSpeakerBtn) heroSpeakerBtn.classList.remove('duo-speaker-active');
      if (heroTurtleBtn) heroTurtleBtn.classList.remove('duo-speaker-active');
    },

    speakFallback(text, slow = false) {
      if (!('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US';
        u.rate = slow ? 0.72 : 0.96;
        u.pitch = 1.0;

        const voices = window.speechSynthesis.getVoices();
        if (voices && voices.length > 0) {
          const preferred = voices.find(v => (v.lang === 'en-US' || v.lang === 'en_US') && (v.name.includes('Natural') || v.name.includes('Neural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Jenny') || v.name.includes('Aria')));
          if (preferred) u.voice = preferred;
          else {
            const anyUs = voices.find(v => v.lang === 'en-US' || v.lang === 'en_US');
            if (anyUs) u.voice = anyUs;
          }
        }
        window.speechSynthesis.speak(u);
      } catch (e) {}
    }
  };

  // 2. Persistent State Store with Streak Calendar & Unlimited Hearts
  const DuoState = {
    data: {
      xp: 120,
      streak: 3,
      gems: 450,
      hearts: 5,
      unlimitedHearts: false,
      streakFreezeCount: 1,
      streakFreezeActive: false,
      nextHeartRefillTime: null,
      activeSkin: 'default',
      completedLessons: ['unit_1_node_0'],
      openedChests: [],
      soundEnabled: true,
      lastLessonDate: new Date().toISOString().slice(0, 10),
      streakWeekHistory: [true, true, true, false, false, false, false],
      learnedWords: ['hello', 'morning', 'water', 'name', 'friend'],
      mistakes: [],
      quests: {
        lessonsDone: 1,
        xpEarned: 15,
        audioHeard: 2,
        claimed: [],
        dailyChestClaimed: false,
        tierClaimed: { bronze: false, silver: false, gold: false }
      },
      timedChests: {
        earlyBirdUnlockedDate: null,
        earlyBirdClaimedDate: null,
        nightOwlUnlockedDate: null,
        nightOwlClaimedDate: null,
        boostExpiresAt: null
      },
      achievements: [
        { id: 'wildfire', title: 'Kobarkan Semangat', desc: 'Raih streak 3 hari berturut-turut', level: 1, maxLevel: 3, progress: 3, maxProgress: 3, completed: true, badge: '🔥' },
        { id: 'sage', title: 'Cendekiawan', desc: 'Dapatkan 500 total XP', level: 2, maxLevel: 5, progress: 120, maxProgress: 500, completed: false, badge: '⚡' },
        { id: 'sharpshooter', title: 'Penembak Jitu', desc: 'Selesaikan 5 pelajaran tanpa salah', level: 1, maxLevel: 3, progress: 2, maxProgress: 5, completed: false, badge: '🎯' },
        { id: 'champion', title: 'Sang Juara', desc: 'Capai posisi 3 besar di Liga', level: 1, maxLevel: 3, progress: 1, maxProgress: 3, completed: false, badge: '🏆' }
      ],
      friends: [
        { name: 'Junior', tag: '👦 Junior', xp: 240, status: 'Belajar 10 menit lalu', avatar: 'junior' },
        { name: 'Zari', tag: '🧕 Zari', xp: 380, status: 'Streak 7 hari!', avatar: 'zari' },
        { name: 'Lily', tag: '💜 Lily', xp: 190, status: 'Menyelesaikan Misi', avatar: 'lily' },
        { name: 'Oscar', tag: '🎨 Oscar', xp: 450, status: 'Juara Liga Perak', avatar: 'oscar' }
      ]
    },

    init() {
      try {
        const stored = localStorage.getItem('shedap_duo_state_v2');
        if (stored) {
          const parsed = JSON.parse(stored);
          this.data = Object.assign(this.data, parsed);
        }
      } catch (e) {}
      if (!this.data.achievements || !this.data.achievements.length) {
        this.data.achievements = [
          { id: 'wildfire', title: 'Kobarkan Semangat', desc: 'Raih streak 3 hari berturut-turut', level: 1, maxLevel: 3, progress: 3, maxProgress: 3, completed: true, badge: '🔥' },
          { id: 'sage', title: 'Cendekiawan', desc: 'Dapatkan 500 total XP', level: 2, maxLevel: 5, progress: 120, maxProgress: 500, completed: false, badge: '⚡' },
          { id: 'sharpshooter', title: 'Penembak Jitu', desc: 'Selesaikan 5 pelajaran tanpa salah', level: 1, maxLevel: 3, progress: 2, maxProgress: 5, completed: false, badge: '🎯' },
          { id: 'champion', title: 'Sang Juara', desc: 'Capai posisi 3 besar di Liga', level: 1, maxLevel: 3, progress: 1, maxProgress: 3, completed: false, badge: '🏆' }
        ];
      }
      if (!this.data.friends || !this.data.friends.length) {
        this.data.friends = [
          { name: 'Junior', tag: '👦 Junior', xp: 240, status: 'Belajar 10 menit lalu', avatar: 'junior' },
          { name: 'Zari', tag: '🧕 Zari', xp: 380, status: 'Streak 7 hari!', avatar: 'zari' },
          { name: 'Lily', tag: '💜 Lily', xp: 190, status: 'Menyelesaikan Misi', avatar: 'lily' },
          { name: 'Oscar', tag: '🎨 Oscar', xp: 450, status: 'Juara Liga Perak', avatar: 'oscar' }
        ];
      }
      if (this.data.streakFreezeCount === undefined) this.data.streakFreezeCount = 1;
      if (this.data.streakFreezeActive === undefined) this.data.streakFreezeActive = false;
      if (!this.data.learnedWords) {
        this.data.learnedWords = ['hello', 'morning', 'water', 'name', 'friend'];
      }
      if (!this.data.mistakes) {
        this.data.mistakes = [];
      }
      if (!this.data.legendaryLessons) {
        this.data.legendaryLessons = [];
      }
      if (this.data.quests && this.data.quests.dailyChestClaimed === undefined) {
        this.data.quests.dailyChestClaimed = false;
      }
      if (!this.data.quests.tierClaimed) {
        this.data.quests.tierClaimed = { bronze: false, silver: false, gold: false };
      }
      if (!this.data.timedChests) {
        this.data.timedChests = {
          earlyBirdUnlockedDate: null,
          earlyBirdClaimedDate: null,
          nightOwlUnlockedDate: null,
          nightOwlClaimedDate: null,
          boostExpiresAt: null
        };
      }

      DuoAudio.enabled = this.data.soundEnabled;
      this.checkHeartRefill();
      this.checkDailyStreakDecay();
      if (!this._heartCheckInterval) {
        this._heartCheckInterval = setInterval(() => {
          this.checkHeartRefill();
        }, 15000);
      }
      this.updateCountersDisplay();
      if (typeof updateDuoNavBadges === 'function') updateDuoNavBadges();
    },

    load() {
      this.init();
    },

    checkHeartRefill() {
      if (this.data.unlimitedHearts || this.data.hearts >= 5) {
        this.data.nextHeartRefillTime = null;
        return;
      }
      const REFILL_INTERVAL = 5 * 60 * 1000;
      const now = Date.now();
      if (!this.data.nextHeartRefillTime) {
        this.data.nextHeartRefillTime = now + REFILL_INTERVAL;
        this.save();
        return;
      }
      if (now >= this.data.nextHeartRefillTime) {
        const elapsed = now - this.data.nextHeartRefillTime;
        const heartsToAdd = 1 + Math.floor(elapsed / REFILL_INTERVAL);
        this.data.hearts = Math.min(5, this.data.hearts + heartsToAdd);
        if (this.data.hearts >= 5) {
          this.data.nextHeartRefillTime = null;
        } else {
          const remainder = elapsed % REFILL_INTERVAL;
          this.data.nextHeartRefillTime = now + (REFILL_INTERVAL - remainder);
        }
        this.save();
      }
    },

    recordDailyStreak() {
      const todayStr = new Date().toISOString().slice(0, 10);
      const today = new Date(todayStr + 'T00:00:00');
      const dayOfWeek = today.getDay();
      if (!this.data.streakWeekHistory || this.data.streakWeekHistory.length !== 7) {
        this.data.streakWeekHistory = [false, false, false, false, false, false, false];
      }

      if (!this.data.lastLessonDate) {
        this.data.streak = 1;
        this.data.lastLessonDate = todayStr;
        this.data.streakWeekHistory[dayOfWeek] = true;
      } else if (this.data.lastLessonDate !== todayStr) {
        const last = new Date(this.data.lastLessonDate + 'T00:00:00');
        const diffDays = Math.round((today - last) / (1000 * 60 * 60 * 24));
        if (diffDays >= 7 || today.getDay() < last.getDay() || (diffDays > 0 && today.getDay() === 0)) {
          this.data.streakWeekHistory = [false, false, false, false, false, false, false];
        }
        if (diffDays === 1) {
          this.data.streak = (this.data.streak || 0) + 1;
        } else if (diffDays > 1) {
          if (this.data.streakFreezeActive) {
            this.data.streakFreezeActive = false;
            if (this.data.streakFreezeCount > 0) this.data.streakFreezeCount--;
            this.data.streak = (this.data.streak || 0) + 1;
            showDuoToast('Streak Dilindungi oleh Pembekuan Streak! 🧊', '🧊');
          } else {
            this.data.streak = 1;
          }
        }
        this.data.lastLessonDate = todayStr;
        this.data.streakWeekHistory[dayOfWeek] = true;
      } else {
        this.data.streakWeekHistory[dayOfWeek] = true;
      }

      const wildfire = (this.data.achievements || []).find(a => a.id === 'wildfire');
      if (wildfire) {
        wildfire.progress = this.data.streak;
        if (wildfire.progress >= wildfire.maxProgress) wildfire.completed = true;
      }
      this.save();
    },

    checkDailyStreakDecay() {
      if (!this.data.lastLessonDate) return;
      const todayStr = new Date().toISOString().slice(0, 10);
      if (this.data.lastLessonDate === todayStr) return;
      const last = new Date(this.data.lastLessonDate + 'T00:00:00');
      const today = new Date(todayStr + 'T00:00:00');
      const diffDays = Math.round((today - last) / (1000 * 60 * 60 * 24));
      if (diffDays > 1) {
        if (this.data.streakFreezeActive) {
          this.data.streakFreezeActive = false;
          if (this.data.streakFreezeCount > 0) this.data.streakFreezeCount--;
          const y = new Date(Date.now() - 86400000);
          this.data.lastLessonDate = y.toISOString().slice(0, 10);
          showDuoToast('Streak Dilindungi oleh Pembekuan Streak! 🧊', '🧊');
          this.save();
        } else {
          this.data.streak = 0;
          this.save();
        }
      }
    },

    save(rollOpts = null) {
      try {
        localStorage.setItem('shedap_duo_state_v2', JSON.stringify(this.data));
      } catch (e) {}
      this.updateCountersDisplay(rollOpts);
      if (typeof updateDuoNavBadges === 'function') updateDuoNavBadges();
    },

    addXP(n) {
      const prevXP = this.data.xp || 0;
      this.data.xp += n;
      this.data.quests.xpEarned += n;
      const sageAch = (this.data.achievements || []).find(a => a.id === 'sage');
      if (sageAch) {
        sageAch.progress = this.data.xp;
        if (sageAch.progress >= sageAch.maxProgress) sageAch.completed = true;
      }
      this.save({ animatedRoll: true, prevXP, targetXP: this.data.xp });
    },

    addGems(n) {
      const prevGems = this.data.gems || 0;
      this.data.gems += n;
      this.save({ animatedRoll: true, prevGems, targetGems: this.data.gems });
    },

    spendGems(n) {
      if (this.data.gems >= n) {
        this.data.gems -= n;
        this.save();
        return true;
      }
      return false;
    },

    loseHeart() {
      if (this.data.unlimitedHearts) return 5;
      if (this.data.hearts > 0) {
        this.data.hearts -= 1;
        if (!this.data.nextHeartRefillTime || this.data.nextHeartRefillTime <= Date.now()) {
          this.data.nextHeartRefillTime = Date.now() + 5 * 60 * 1000;
        }
        this.save();
      }
      return this.data.hearts;
    },

    refillHearts() {
      this.data.hearts = 5;
      this.data.nextHeartRefillTime = null;
      this.save();
    },

    toggleUnlimited(val) {
      this.data.unlimitedHearts = !!val;
      this.save();
    },

    isLessonCompleted(id) {
      return this.data.completedLessons.includes(id);
    },

    completeLesson(id) {
      if (!this.data.completedLessons.includes(id)) {
        this.data.completedLessons.push(id);
      }
      this.data.quests.lessonsDone += 1;
      this.save();
    },

    isChestOpened(id) {
      return this.data.openedChests.includes(id);
    },

    openChest(id) {
      if (!this.data.openedChests.includes(id)) {
        this.data.openedChests.push(id);
        this.addGems(50);
        this.save();
      }
    },

    markWordLearned(word) {
      if (!word) return;
      const lower = word.toLowerCase().trim();
      if (!this.data.learnedWords) this.data.learnedWords = [];
      if (!this.data.learnedWords.includes(lower)) {
        this.data.learnedWords.push(lower);
        this.save();
      }
    },

    isWordLearned(word) {
      if (!word || !this.data.learnedWords) return false;
      return this.data.learnedWords.includes(word.toLowerCase().trim());
    },

    updateCountersDisplay(rollOpts = null) {
      const elStreak = document.getElementById('duo-streak-count');
      const elGems = document.getElementById('duo-gems-count');
      const elHearts = document.getElementById('duo-hearts-count');
      const elShopGems = document.getElementById('duo-shop-gems-val');
      const elSoundIcon = document.getElementById('duo-sound-icon');
      const heartIcon = document.getElementById('duo-header-heart-icon');
      const profXP = document.getElementById('duo-profile-xp-val');

      if (elStreak) elStreak.innerText = this.data.streak;

      if (rollOpts && rollOpts.prevGems !== undefined && rollOpts.targetGems !== undefined && typeof animateNumberRoll === 'function') {
        if (elGems) animateNumberRoll(elGems, rollOpts.prevGems, rollOpts.targetGems, 900);
        if (elShopGems) animateNumberRoll(elShopGems, rollOpts.prevGems, rollOpts.targetGems, 900);
      } else {
        if (elGems) elGems.innerText = this.data.gems;
        if (elShopGems) elShopGems.innerText = this.data.gems;
      }

      if (rollOpts && rollOpts.prevXP !== undefined && rollOpts.targetXP !== undefined && typeof animateNumberRoll === 'function') {
        if (profXP) animateNumberRoll(profXP, rollOpts.prevXP, rollOpts.targetXP, 900, '', ' XP');
      } else {
        if (profXP) profXP.innerText = `${this.data.xp} XP`;
      }

      if (elHearts) elHearts.innerText = this.data.unlimitedHearts ? '∞' : this.data.hearts;
      if (heartIcon) heartIcon.innerHTML = this.data.unlimitedHearts ? DUO_ICONS.heart_super_holo : DUO_ICONS.heart;
      if (elSoundIcon) elSoundIcon.innerHTML = this.data.soundEnabled ? DUO_ICONS.sound_on : DUO_ICONS.sound_off;

      const unlimToggle = document.getElementById('duo-unlimited-hearts-toggle');
      if (unlimToggle) unlimToggle.checked = this.data.unlimitedHearts;

      // Super Duolingo Holographic Visual State
      const screenEng = document.getElementById('screen-english');
      const superCard = document.getElementById('duo-super-hearts-toggle-card');
      const superTitle = document.getElementById('duo-super-hearts-toggle-title');
      const superModalHeart = document.getElementById('duo-super-modal-heart-icon');
      const superDesc = document.getElementById('duo-super-hearts-toggle-desc');

      if (this.data.unlimitedHearts) {
        if (screenEng) screenEng.classList.add('duo-super-theme');
        if (superCard) {
          superCard.classList.add('duo-holo-card');
          superCard.classList.remove('bg-amber-50', 'border-amber-200');
        }
        if (superTitle) superTitle.classList.add('duo-holo-text');
        if (superModalHeart) superModalHeart.innerHTML = DUO_ICONS.heart_super_holo;
        if (superDesc) {
          superDesc.innerText = 'Super Duolingo Aktif: Nyawa Tak Terbatas & Efek Holografik ✨';
          superDesc.className = 'text-[10px] text-white/90 font-bold';
        }
      } else {
        if (screenEng) screenEng.classList.remove('duo-super-theme');
        if (superCard) {
          superCard.classList.remove('duo-holo-card');
          superCard.classList.add('bg-amber-50', 'border-amber-200');
        }
        if (superTitle) superTitle.classList.remove('duo-holo-text');
        if (superModalHeart) superModalHeart.innerHTML = DUO_ICONS.heart_unlimited;
        if (superDesc) {
          superDesc.innerText = 'Belajar tanpa batas pengurangan nyawa';
          superDesc.className = 'text-[10px] text-amber-800 font-semibold';
        }
      }

      // Streak Freeze Visual Toggle (Normal Amber Fire vs Ice Blue Fire)
      const flameNormal = document.getElementById('duo-streak-flame-normal');
      const flameFreeze = document.getElementById('duo-streak-flame-freeze');
      const streakBtn = document.getElementById('duo-streak-btn');
      const freezeBtnStatus = document.getElementById('duo-profile-freeze-status');
      const freezeBtn = document.getElementById('duo-profile-freeze-btn');

      if (this.data.streakFreezeActive) {
        if (flameNormal) flameNormal.classList.add('hidden');
        if (flameFreeze) flameFreeze.classList.remove('hidden');
        if (streakBtn) {
          streakBtn.classList.remove('text-amber-500');
          streakBtn.classList.add('text-sky-500');
        }
        if (freezeBtnStatus) freezeBtnStatus.innerText = 'AKTIF (ES)';
        if (freezeBtn) {
          freezeBtn.classList.add('duo-btn-blue');
        }
      } else {
        if (flameNormal) flameNormal.classList.remove('hidden');
        if (flameFreeze) flameFreeze.classList.add('hidden');
        if (streakBtn) {
          streakBtn.classList.remove('text-sky-500');
          streakBtn.classList.add('text-amber-500');
        }
        if (freezeBtnStatus) freezeBtnStatus.innerText = 'BEKUKAN';
      }

      // Profile Overview Stats & Super Avatar State
      const profStreak = document.getElementById('duo-profile-streak-val');
      if (profStreak) profStreak.innerText = `${this.data.streak} Hari`;

      const profAvatarWrap = document.getElementById('duo-profile-avatar-wrap');
      const profAvatarInner = document.getElementById('duo-profile-avatar-inner');
      const profLevelBadge = document.getElementById('duo-profile-level-badge');
      const profSuperPill = document.getElementById('duo-profile-super-pill');
      const profSuperDesc = document.getElementById('duo-profile-super-desc');

      if (this.data.unlimitedHearts) {
        if (profAvatarWrap) profAvatarWrap.classList.add('duo-holo-avatar-wrap');
        if (profAvatarInner) profAvatarInner.innerHTML = DUO_ICONS.avatar_super_duo;
        if (profLevelBadge) {
          profLevelBadge.className = 'absolute -bottom-1 -right-1 duo-super-badge rounded-full text-[8px] font-black px-1.5 shadow-2xs';
          profLevelBadge.innerText = '✨ SUPER';
        }
        if (profSuperPill) {
          profSuperPill.innerText = 'SUPER AKTIF';
          profSuperPill.className = 'text-[9px] font-black px-1.5 py-0.2 rounded duo-super-badge uppercase';
        }
        if (profSuperDesc) profSuperDesc.innerText = 'Nyawa tak terbatas & tema holografik aktif';
      } else {
        if (profAvatarWrap) profAvatarWrap.classList.remove('duo-holo-avatar-wrap');
        if (profAvatarInner) profAvatarInner.innerHTML = DUO_ICONS.avatar_standard_duo;
        if (profLevelBadge) {
          profLevelBadge.className = 'absolute -bottom-1 -right-1 bg-amber-400 text-slate-900 border-2 border-white rounded-full text-[8px] font-black px-1.5 shadow-2xs';
          profLevelBadge.innerText = 'LV 3';
        }
        if (profSuperPill) {
          profSuperPill.innerText = 'Standar';
          profSuperPill.className = 'text-[9px] font-black px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 uppercase';
        }
        if (profSuperDesc) profSuperDesc.innerText = 'Nyawa tak terbatas & tema holografik';
      }
    }
  };


  // ==================== 2.5 DUOLINGO "NIGHT OWL" DARK MODE ENGINE ====================
  window.isDuoDarkModeActive = function() {
    const saved = localStorage.getItem('duo_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  };

  window.toggleDuoDarkMode = function() {
    DuoAudio.playTap();
    const current = window.isDuoDarkModeActive();
    window.setDuoTheme(!current);
  };

  window.setDuoTheme = function(isDark) {
    const root = document.documentElement;
    const screen = document.getElementById('screen-english');
    const icon = document.getElementById('duo-dark-icon');
    const profToggle = document.getElementById('duo-profile-dark-toggle');

    if (isDark) {
      root.classList.add('dark');
      if (screen) screen.classList.add('dark');
      localStorage.setItem('duo_theme', 'dark');
      if (icon) icon.innerHTML = DUO_ICONS.sun;
      if (profToggle) profToggle.checked = true;
      if (typeof currentActiveApp !== 'undefined' && currentActiveApp === 'english') {
        document.body.style.backgroundColor = '#131F24';
        document.body.style.color = '#FFFFFF';
        if (typeof tg !== 'undefined' && tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#131F24');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#131F24');
        }
      }
      showDuoToast('🌙 Night Owl Dark Mode Aktif!', '🦉');
    } else {
      root.classList.remove('dark');
      if (screen) screen.classList.remove('dark');
      localStorage.setItem('duo_theme', 'light');
      if (icon) icon.innerHTML = DUO_ICONS.moon;
      if (profToggle) profToggle.checked = false;
      if (typeof currentActiveApp !== 'undefined' && currentActiveApp === 'english') {
        document.body.style.backgroundColor = '#FFFFFF';
        document.body.style.color = '#4B4B4B';
        if (typeof tg !== 'undefined' && tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#FFFFFF');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#FFFFFF');
        }
      }
      showDuoToast('☀️ Mode Terang Aktif!', '☀️');
    }
  };

  window.initDuoTheme = function() {
    const isDark = window.isDuoDarkModeActive();
    const root = document.documentElement;
    const screen = document.getElementById('screen-english');
    const icon = document.getElementById('duo-dark-icon');
    const profToggle = document.getElementById('duo-profile-dark-toggle');

    if (isDark) {
      root.classList.add('dark');
      if (screen) screen.classList.add('dark');
      if (icon) icon.innerHTML = DUO_ICONS.sun;
      if (profToggle) profToggle.checked = true;
      if (typeof currentActiveApp !== 'undefined' && currentActiveApp === 'english') {
        document.body.style.backgroundColor = '#131F24';
        document.body.style.color = '#FFFFFF';
      }
    } else {
      root.classList.remove('dark');
      if (screen) screen.classList.remove('dark');
      if (icon) icon.innerHTML = DUO_ICONS.moon;
      if (profToggle) profToggle.checked = false;
    }
  };

  // ==================== 2.5 DUOLINGO ODOMETER ROLLING NUMBERS ENGINE (Item 5) ====================
  window.animateNumberRoll = function(elementOrId, startVal, endVal, duration = 850, prefix = '', suffix = '') {
    const el = (typeof elementOrId === 'string') ? document.getElementById(elementOrId) : elementOrId;
    if (!el) return;

    startVal = parseInt(startVal, 10);
    endVal = parseInt(endVal, 10);
    if (isNaN(startVal)) startVal = 0;
    if (isNaN(endVal)) endVal = 0;
    if (startVal === endVal) {
      el.innerText = `${prefix}${endVal}${suffix}`;
      return;
    }

    const startTime = performance.now();
    const diff = endVal - startVal;
    let lastRendered = startVal;

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Duolingo authentic deceleration easing (easeOutCubic)
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + diff * ease);

      if (current !== lastRendered) {
        lastRendered = current;
        el.innerText = `${prefix}${current}${suffix}`;
        if (typeof DuoAudio !== 'undefined' && DuoAudio.playMicroTick) {
          DuoAudio.playMicroTick();
        }
      }

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.innerText = `${prefix}${endVal}${suffix}`;
      }
    }

    requestAnimationFrame(step);
  };

  // ==================== 2.6 FLYING LOOT PARTICLES ENGINE (Targeted Parabolic Trajectory) ====================
  window.flyLootParticles = function(options = {}) {
    const {
      fromEl = null,
      fromCoords = null,
      targetType = 'gems', // 'gems' | 'streak' | 'xp'
      count = 4, // 3-5 gems per authentic Duolingo specification
      rewardAmount = 0,
      onComplete = null
    } = options;

    let targetEl = null;
    if (targetType === 'gems') {
      targetEl = document.getElementById('duo-gems-count') || document.getElementById('duo-header-gems-hearts');
    } else {
      targetEl = document.getElementById('duo-streak-btn') || document.getElementById('duo-streak-count');
    }

    if (!targetEl) return;

    // Real-time bounding client rect for starting chest & destination gem target
    const targetRect = targetEl.getBoundingClientRect();
    const destX = targetRect.left + (targetRect.width / 2);
    const destY = targetRect.top + (targetRect.height / 2);

    let startX = window.innerWidth / 2;
    let startY = window.innerHeight * 0.45;

    if (fromEl) {
      const fromRect = fromEl.getBoundingClientRect();
      if (fromRect.width > 0 && fromRect.height > 0) {
        startX = fromRect.left + (fromRect.width / 2);
        startY = fromRect.top + (fromRect.height / 2);
      }
    } else if (fromCoords && typeof fromCoords.x === 'number' && typeof fromCoords.y === 'number') {
      startX = fromCoords.x;
      startY = fromCoords.y;
    }

    const container = document.createElement('div');
    container.className = 'duo-flying-loot-container fixed inset-0 pointer-events-none z-[9999] overflow-hidden';
    document.body.appendChild(container);

    // Authentic Duolingo Cyan/Blue Gem SVG
    const gemSvg = `
      <svg viewBox="0 0 32 32" class="w-full h-full filter drop-shadow-md select-none" fill="none" xmlns="http://www.w3.org/2000/svg">
        <polygon points="16,3 28,10 28,22 16,29 4,22 4,10" fill="#0284C7"/>
        <polygon points="16,4 27,10.5 27,21.5 16,28 5,21.5 5,10.5" fill="#1CB0F6"/>
        <polygon points="16,4 27,10.5 16,14 5,10.5" fill="#7DD3FC"/>
        <polygon points="5,10.5 16,14 16,28 5,21.5" fill="#0284C7"/>
        <polygon points="16,14 27,10.5 27,21.5 16,28" fill="#0369A1"/>
        <polygon points="16,9 18,14 16,19 14,14" fill="#FFFFFF" opacity="0.95"/>
      </svg>
    `;

    const particleSvg = targetType === 'gems' ? gemSvg : DUO_ICONS.flame;
    let landedCount = 0;
    const gemSlice = rewardAmount > 0 ? Math.round(rewardAmount / count) : 0;

    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'duo-flying-particle absolute flex items-center justify-center filter drop-shadow-md select-none';
      p.style.width = '26px';
      p.style.height = '26px';
      p.style.left = '0px';
      p.style.top = '0px';
      p.style.opacity = '0';
      p.style.transform = `translate(${startX - 13}px, ${startY - 13}px) scale(0.4)`;
      p.innerHTML = particleSvg;
      container.appendChild(p);

      const staggerDelay = i * 75; // Staggered emission
      const burstAngle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4 - (Math.PI / 2); // Erupt upward/radial
      const burstDist = 32 + Math.random() * 30;
      const burstX = Math.cos(burstAngle) * burstDist;
      const burstY = Math.sin(burstAngle) * burstDist;

      setTimeout(() => {
        // Step 1: Radial eruption burst from chest (200ms)
        const burstStartTime = performance.now();
        const burstDuration = 200;

        const burstP0X = startX - 13;
        const burstP0Y = startY - 13;

        p.style.opacity = '1';

        function animateBurst(now) {
          const bElapsed = now - burstStartTime;
          const bT = Math.min(1, bElapsed / burstDuration);
          // Ease out back
          const bEase = 1 + 2.2 * Math.pow(bT - 1, 3) + 1.2 * Math.pow(bT - 1, 2);
          const curBX = burstP0X + burstX * bT;
          const curBY = burstP0Y + burstY * bT;
          const curScale = 0.5 + 0.8 * Math.min(1, bEase);
          p.style.transform = `translate(${curBX}px, ${curBY}px) scale(${curScale}) rotate(${burstAngle * 45}deg)`;

          if (bT < 1) {
            requestAnimationFrame(animateBurst);
          } else {
            // Step 2: Parabolic / Cubic-Bezier Curved Trajectory Flight to #duo-gems-count (580ms)
            const flightStartTime = performance.now();
            const flightDuration = 580;

            const startFlightX = curBX;
            const startFlightY = curBY;
            const endFlightX = destX - 13;
            const endFlightY = destY - 13;

            // Parabolic control point high in the air
            const ctrlX = (startFlightX + endFlightX) / 2 + (Math.random() - 0.5) * 70;
            const ctrlY = Math.min(startFlightY, endFlightY) - (90 + Math.random() * 70);

            const startRot = burstAngle * 45;
            const totalRot = 360 + (Math.random() - 0.5) * 180;

            function animateFlight(fNow) {
              const fElapsed = fNow - flightStartTime;
              const fT = Math.min(1, fElapsed / flightDuration);

              // Cubic bezier acceleration into the destination target
              const easeCurve = Math.pow(fT, 1.6);

              // Quadratic Bezier interpolation for parabolic arc
              const oneMinusT = 1 - easeCurve;
              const curFX = (oneMinusT * oneMinusT * startFlightX) + (2 * oneMinusT * easeCurve * ctrlX) + (easeCurve * easeCurve * endFlightX);
              const curFY = (oneMinusT * oneMinusT * startFlightY) + (2 * oneMinusT * easeCurve * ctrlY) + (easeCurve * easeCurve * endFlightY);

              // Scale shrinks as it enters target icon
              const scale = 1.3 - (easeCurve * 0.55);
              const rot = startRot + (easeCurve * totalRot);

              p.style.transform = `translate(${curFX.toFixed(1)}px, ${curFY.toFixed(1)}px) scale(${scale.toFixed(2)}) rotate(${rot.toFixed(1)}deg)`;

              if (fT < 1) {
                requestAnimationFrame(animateFlight);
              } else {
                // Step 3: Impact destination target!
                p.remove();
                landedCount++;

                // Target pulses/bounces
                targetEl.classList.remove('duo-bump-bounce');
                void targetEl.offsetWidth;
                targetEl.classList.add('duo-bump-bounce');

                // Sound effect
                if (typeof DuoAudio !== 'undefined' && DuoAudio.playSparkleChime) {
                  DuoAudio.playSparkleChime(i);
                }

                // Increment visual counter
                if (targetType === 'gems') {
                  const currentGems = parseInt(targetEl.innerText, 10);
                  if (!isNaN(currentGems) && gemSlice > 0) {
                    targetEl.innerText = currentGems + gemSlice;
                  }
                }

                if (landedCount >= count) {
                  container.remove();
                  if (typeof onComplete === 'function') onComplete();
                }
              }
            }

            requestAnimationFrame(animateFlight);
          }
        }

        requestAnimationFrame(animateBurst);
      }, staggerDelay);
    }
  };

  // ==================== 2.7 CURRICULUM SECTIONS & SECTION SWITCHER ====================
  const DUO_SECTIONS = [
    {
      id: 'section_1',
      number: 1,
      title: 'Bagian 1: Pemula',
      englishTitle: 'Section 1: Rookie',
      desc: 'Bangun fondasi dasar percakapan bahasa Inggris dan salam sehari-hari.',
      unitStart: 1,
      unitEnd: 3,
      unitCount: 3,
      color: '#58CC02',
      colorDark: '#46A302',
      badgeIcon: '🌱',
      gradient: 'from-emerald-500 to-green-600'
    },
    {
      id: 'section_2',
      number: 2,
      title: 'Bagian 2: Penjelajah',
      englishTitle: 'Section 2: Explorer',
      desc: 'Perluas kosakata untuk keluarga, bepergian di kota, dan aktivitas rutin.',
      unitStart: 4,
      unitEnd: 7,
      unitCount: 4,
      color: '#1CB0F6',
      colorDark: '#1899D6',
      badgeIcon: '🧭',
      gradient: 'from-sky-500 to-blue-600'
    },
    {
      id: 'section_3',
      number: 3,
      title: 'Bagian 3: Juara',
      englishTitle: 'Section 3: Champion',
      desc: 'Ungkapkan ide mendalam tentang cuaca, kesehatan, dan era digital modern.',
      unitStart: 8,
      unitEnd: 12,
      unitCount: 5,
      color: '#CE82FF',
      colorDark: '#A559E0',
      badgeIcon: '👑',
      gradient: 'from-purple-500 to-fuchsia-600'
    }
  ];

  const DuoSection = {
    currentSectionId: 'section_1',

    init() {
      this.currentSectionId = (DuoState.data && DuoState.data.activeSection) || 'section_1';
      this.renderBar();
      this.initScrollSpy();
    },

    getCurrentSection() {
      return DUO_SECTIONS.find(s => s.id === this.currentSectionId) || DUO_SECTIONS[0];
    },

    getSectionForUnit(unitNumber) {
      return DUO_SECTIONS.find(s => unitNumber >= s.unitStart && unitNumber <= s.unitEnd) || DUO_SECTIONS[0];
    },

    renderBar() {
      const section = this.getCurrentSection();
      const elBadge = document.getElementById('duo-section-badge');
      const elTag = document.getElementById('duo-section-tag');
      const elName = document.getElementById('duo-section-name');
      const elProgressPill = document.getElementById('duo-section-progress-pill');

      if (elBadge) {
        elBadge.innerText = section.badgeIcon;
        elBadge.style.backgroundColor = section.color;
      }
      if (elTag) elTag.innerText = `BAGIAN ${section.number} DARI 3 • UNIT ${section.unitStart}-${section.unitEnd}`;
      if (elName) elName.innerText = section.title;

      if (elProgressPill) {
        const stats = this.getSectionProgress(section);
        if (stats.completedUnits === section.unitCount) {
          elProgressPill.innerText = 'Selesai ✓';
          elProgressPill.className = 'text-[9px] font-black px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-700';
        } else {
          elProgressPill.innerText = `${stats.completedUnits}/${section.unitCount} Unit`;
          elProgressPill.className = 'text-[9px] font-black px-1.5 py-0.2 rounded-full bg-sky-100 text-sky-700';
        }
      }
    },

    getSectionProgress(section) {
      let completedUnits = 0;
      for (let u = section.unitStart; u <= section.unitEnd; u++) {
        const checkId = `unit_${u}_node_5`;
        if (DuoState.isLessonCompleted(checkId)) {
          completedUnits++;
        }
      }
      const pct = Math.round((completedUnits / section.unitCount) * 100);
      return { completedUnits, totalUnits: section.unitCount, pct };
    },

    openDrawer() {
      DuoAudio.playTap();
      const drawer = document.getElementById('duo-section-drawer');
      this.renderDrawer();
      if (drawer) drawer.classList.remove('hidden');
    },

    closeDrawer() {
      DuoAudio.playTap();
      const drawer = document.getElementById('duo-section-drawer');
      if (drawer) drawer.classList.add('hidden');
    },

    renderDrawer() {
      const container = document.getElementById('duo-section-drawer-list');
      if (!container) return;

      let html = '';
      DUO_SECTIONS.forEach(s => {
        const isCurrent = s.id === this.currentSectionId;
        const progress = this.getSectionProgress(s);
        const isCompleted = progress.completedUnits === s.unitCount;

        const borderStyle = isCurrent
          ? `border-2 border-[${s.color}] ring-2 ring-[${s.color}]/30 bg-slate-50 dark:bg-[#273842]`
          : 'border-2 border-slate-200 dark:border-[#37464F] bg-white dark:bg-[#202F36]';

        html += `
          <div class="rounded-2xl p-4 border-b-4 ${borderStyle} transition space-y-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl text-white shadow-xs shrink-0" style="background-color: ${s.color};">
                  ${s.badgeIcon}
                </div>
                <div>
                  <div class="flex items-center gap-1.5">
                    <span class="text-[10px] font-black uppercase tracking-wider text-slate-400">${s.englishTitle}</span>
                    ${isCurrent ? '<span class="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-[#58CC02] text-white">SEDANG DITEMPUH</span>' : ''}
                    ${isCompleted ? '<span class="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-800">SELESAI ✓</span>' : ''}
                  </div>
                  <h4 class="font-black text-sm text-slate-800 dark:text-white">${s.title}</h4>
                  <p class="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-snug line-clamp-1">${s.desc}</p>
                </div>
              </div>
            </div>

            <!-- Progress Bar -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-[10px] font-bold text-slate-400">
                <span>Unit ${s.unitStart} - ${s.unitEnd} (${s.unitCount} Unit Pembelajaran)</span>
                <span class="font-black text-slate-600 dark:text-slate-300">${progress.completedUnits}/${s.unitCount} Selesai</span>
              </div>
              <div class="w-full bg-slate-100 dark:bg-[#18242A] rounded-full h-2 overflow-hidden">
                <div class="h-full rounded-full transition-all duration-500" style="width: ${Math.max(5, progress.pct)}%; background-color: ${s.color};"></div>
              </div>
            </div>

            <button onclick="DuoSection.selectSection('${s.id}')"
                    class="w-full duo-btn py-2.5 text-xs font-black shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    style="background-color: ${s.color}; color: #FFFFFF; box-shadow: 0 3px 0 ${s.colorDark};">
              <span>${isCurrent ? 'LANJUTKAN BAGIAN INI' : 'LOMPAT KE BAGIAN INI'}</span>
              <span>➔</span>
            </button>
          </div>
        `;
      });

      container.innerHTML = html;
    },

    selectSection(sectionId) {
      DuoAudio.playTap();
      this.currentSectionId = sectionId;
      if (!DuoState.data) DuoState.data = {};
      DuoState.data.activeSection = sectionId;
      DuoState.save();
      this.renderBar();
      this.closeDrawer();

      const section = this.getCurrentSection();
      const targetUnitBanner = document.getElementById(`unit-banner-${section.unitStart}`);
      if (targetUnitBanner) {
        targetUnitBanner.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      showDuoToast(`Beralih ke ${section.title}`, section.badgeIcon);
    },

    initScrollSpy() {
      if (!('IntersectionObserver' in window)) return;
      try {
        const observer = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              const unitNum = parseInt(entry.target.getAttribute('data-unit-number'), 10);
              if (unitNum) {
                const s = this.getSectionForUnit(unitNum);
                if (s && s.id !== this.currentSectionId) {
                  this.currentSectionId = s.id;
                  this.renderBar();
                }
              }
            }
          });
        }, { threshold: 0.25 });

        document.querySelectorAll('.duo-unit-banner').forEach(b => observer.observe(b));
      } catch (e) {}
    }
  };

  window.openSectionDrawer = () => DuoSection.openDrawer();
  window.closeSectionDrawer = () => DuoSection.closeDrawer();

  // 3. Curriculum Data (10 Units, 300+ Words)
  const DUO_UNITS = [{"id": "unit_1", "number": 1, "title": "Salam & Perkenalan", "englishTitle": "Greetings & Basics", "description": "Kuasai salam harian, memperkenalkan diri, dan ungkapan sopan dasar.", "color": "#58CC02", "colorDark": "#58A700", "guidebook": {"summary": "Dalam bahasa Inggris, salam dibedakan berdasarkan waktu (Good morning, Good afternoon, Good evening). Untuk memperkenalkan diri, gunakan 'My name is...' atau 'I am...'.", "grammarTips": [{"title": "To Be (am / is / are)", "explanation": "Gunakan 'I am' untuk diri sendiri, 'You are' untuk lawan bicara, dan 'He/She/It is' untuk pihak ketiga tunggal."}, {"title": "Salam Waktu", "explanation": "Good morning (pagi), Good afternoon (siang/sore), Good evening (malam sapaan). Good night hanya digunakan saat hendak tidur atau berpisah malam hari."}], "keyPhrases": [{"en": "Hello, my name is Alex.", "id": "Halo, nama saya Alex."}, {"en": "Nice to meet you!", "id": "Senang bertemu denganmu!"}, {"en": "How are you doing today?", "id": "Apa kabarmu hari ini?"}, {"en": "Thank you very much.", "id": "Terima kasih banyak."}]}, "vocab": [{"en": "Hello", "id": "Halo", "ipa": "/həˈloʊ/", "pos": "Interjection", "sentence": "Hello, how are you?", "sentenceId": "Halo, apa kabar?"}, {"en": "Good morning", "id": "Selamat pagi", "ipa": "/ɡʊd ˈmɔːrnɪŋ/", "pos": "Phrase", "sentence": "Good morning, everyone!", "sentenceId": "Selamat pagi, semuanya!"}, {"en": "Good afternoon", "id": "Selamat siang", "ipa": "/ɡʊd ˌæftərˈnuːn/", "pos": "Phrase", "sentence": "Good afternoon, teacher.", "sentenceId": "Selamat siang, guru."}, {"en": "Good evening", "id": "Selamat malam", "ipa": "/ɡʊd ˈiːvnɪŋ/", "pos": "Phrase", "sentence": "Good evening, sir.", "sentenceId": "Selamat malam, pak."}, {"en": "Goodbye", "id": "Selamat tinggal", "ipa": "/ˌɡʊdˈbaɪ/", "pos": "Interjection", "sentence": "Goodbye, see you tomorrow!", "sentenceId": "Selamat tinggal, sampai jumpa besok!"}, {"en": "Thank you", "id": "Terima kasih", "ipa": "/ˈθæŋk juː/", "pos": "Phrase", "sentence": "Thank you for your help.", "sentenceId": "Terima kasih atas bantuanmu."}, {"en": "You are welcome", "id": "Sama-sama", "ipa": "/jʊər ˈwɛlkəm/", "pos": "Phrase", "sentence": "You are welcome, anytime.", "sentenceId": "Sama-sama, kapan saja."}, {"en": "Please", "id": "Tolong / Silakan", "ipa": "/pliːz/", "pos": "Adverb", "sentence": "Please sit down.", "sentenceId": "Silakan duduk."}, {"en": "Excuse me", "id": "Permisi", "ipa": "/ɪkˈskjuːz miː/", "pos": "Phrase", "sentence": "Excuse me, where is the exit?", "sentenceId": "Permisi, di mana pintu keluarnya?"}, {"en": "Sorry", "id": "Maaf", "ipa": "/ˈsɑːri/", "pos": "Adjective", "sentence": "I am sorry for being late.", "sentenceId": "Saya minta maaf karena terlambat."}, {"en": "Yes", "id": "Ya", "ipa": "/jɛs/", "pos": "Adverb", "sentence": "Yes, I understand.", "sentenceId": "Ya, saya mengerti."}, {"en": "No", "id": "Tidak", "ipa": "/noʊ/", "pos": "Adverb", "sentence": "No, thank you.", "sentenceId": "Tidak, terima kasih."}, {"en": "Name", "id": "Nama", "ipa": "/neɪm/", "pos": "Noun", "sentence": "What is your name?", "sentenceId": "Siapa namamu?"}, {"en": "Friend", "id": "Teman", "ipa": "/frɛnd/", "pos": "Noun", "sentence": "Alex is my best friend.", "sentenceId": "Alex adalah sahabat terbaik saya."}, {"en": "How are you", "id": "Apa kabarmu", "ipa": "/haʊ ɑːr juː/", "pos": "Phrase", "sentence": "How are you doing today?", "sentenceId": "Apa kabarmu hari ini?"}, {"en": "I am fine", "id": "Saya baik-baik saja", "ipa": "/aɪ æm faɪn/", "pos": "Phrase", "sentence": "I am fine, don't worry.", "sentenceId": "Saya baik-baik saja, jangan khawatir."}, {"en": "Nice to meet you", "id": "Senang bertemu denganmu", "ipa": "/naɪs tuː miːt juː/", "pos": "Phrase", "sentence": "Nice to meet you, Alex.", "sentenceId": "Senang bertemu denganmu, Alex."}, {"en": "See you later", "id": "Sampai jumpa nanti", "ipa": "/siː juː ˈleɪtər/", "pos": "Phrase", "sentence": "See you later at the cafe.", "sentenceId": "Sampai jumpa nanti di kafe."}, {"en": "Welcome", "id": "Selamat datang", "ipa": "/ˈwɛlkəm/", "pos": "Interjection", "sentence": "Welcome to our class!", "sentenceId": "Selamat datang di kelas kami!"}, {"en": "Good night", "id": "Selamat tidur", "ipa": "/ɡʊd naɪt/", "pos": "Phrase", "sentence": "Good night, have sweet dreams.", "sentenceId": "Selamat tidur, mimpi indah."}, {"en": "Fine", "id": "Baik", "ipa": "/faɪn/", "pos": "Adjective", "sentence": "Everything is fine.", "sentenceId": "Semuanya baik-baik saja."}, {"en": "Great", "id": "Hebat / Luar biasa", "ipa": "/ɡreɪt/", "pos": "Adjective", "sentence": "You did a great job!", "sentenceId": "Kamu melakukan pekerjaan yang hebat!"}, {"en": "Understand", "id": "Mengerti / Paham", "ipa": "/ˌʌndərˈstænd/", "pos": "Verb", "sentence": "Do you understand English?", "sentenceId": "Apakah kamu mengerti bahasa Inggris?"}, {"en": "Speak", "id": "Berbicara", "ipa": "/spiːk/", "pos": "Verb", "sentence": "I speak English and Indonesian.", "sentenceId": "Saya berbicara bahasa Inggris dan Indonesia."}, {"en": "English", "id": "Bahasa Inggris", "ipa": "/ˈɪŋɡlɪʃ/", "pos": "Noun", "sentence": "We study English together.", "sentenceId": "Kita belajar bahasa Inggris bersama."}, {"en": "Indonesian", "id": "Bahasa Indonesia", "ipa": "/ˌɪndoʊˈniːʒən/", "pos": "Noun", "sentence": "I am an Indonesian citizen.", "sentenceId": "Saya seorang warga negara Indonesia."}, {"en": "Learn", "id": "Belajar", "ipa": "/lɜːrn/", "pos": "Verb", "sentence": "I want to learn new vocabulary.", "sentenceId": "Saya ingin belajar kosakata baru."}, {"en": "Student", "id": "Pelajar / Siswa", "ipa": "/ˈstuːdnt/", "pos": "Noun", "sentence": "She is a diligent student.", "sentenceId": "Dia adalah seorang pelajar yang rajin."}, {"en": "Teacher", "id": "Guru", "ipa": "/ˈtiːtʃər/", "pos": "Noun", "sentence": "Our teacher is very kind.", "sentenceId": "Guru kami sangat baik hati."}, {"en": "School", "id": "Sekolah", "ipa": "/skuːl/", "pos": "Noun", "sentence": "We go to school every morning.", "sentenceId": "Kami pergi ke sekolah setiap pagi."}, {"en": "Teacher", "id": "Guru", "ipa": "/ˈtiːtʃər/", "pos": "Noun", "sentence": "Our English teacher is very patient.", "sentenceId": "Guru bahasa Inggris kami sangat sabar."}, {"en": "Student", "id": "Siswa / Murid", "ipa": "/ˈstuːdənt/", "pos": "Noun", "sentence": "She is an outstanding student.", "sentenceId": "Dia adalah murid yang luar biasa."}, {"en": "Classroom", "id": "Ruang kelas", "ipa": "/ˈklæsruːm/", "pos": "Noun", "sentence": "The classroom is clean and bright.", "sentenceId": "Ruang kelas itu bersih dan terang."}, {"en": "Library", "id": "Perpustakaan", "ipa": "/ˈlaɪbrəri/", "pos": "Noun", "sentence": "We read quietly in the library.", "sentenceId": "Kami membaca dengan tenang di perpustakaan."}, {"en": "Pencil", "id": "Pensil", "ipa": "/ˈpɛnsl/", "pos": "Noun", "sentence": "Write your name with a pencil.", "sentenceId": "Tulis namamu dengan pensil."}]}, {"id": "unit_2", "number": 2, "title": "Makanan & Minuman", "englishTitle": "Food & Drinks", "description": "Kuasai nama makanan, minuman, rasa, dan cara memesan di restoran.", "color": "#1CB0F6", "colorDark": "#1899D6", "guidebook": {"summary": "Gunakan ungkapan sopan 'I would like...' atau 'Can I have...' saat memesan makanan di kafe atau restoran.", "grammarTips": [{"title": "Memesan Sopan", "explanation": "'I would like a cup of tea, please' jauh lebih sopan daripada 'I want a cup of tea'."}, {"title": "Countable vs Uncountable", "explanation": "Air (water), kopi (coffee), nasi (rice) adalah uncountable. Gunakan 'a cup of coffee' atau 'a plate of rice'."}], "keyPhrases": [{"en": "I would like a glass of water.", "id": "Saya ingin segelas air."}, {"en": "The food is very delicious.", "id": "Makanannya sangat lezat."}, {"en": "Can we see the menu, please?", "id": "Bisakah kami melihat menunya?"}, {"en": "May I have the bill, please?", "id": "Bolehkah saya minta tagihannya?"}]}, "vocab": [{"en": "Water", "id": "Air", "ipa": "/ˈwɔːtər/", "pos": "Noun", "sentence": "Drink plenty of water every day.", "sentenceId": "Minumlah banyak air setiap hari."}, {"en": "Coffee", "id": "Kopi", "ipa": "/ˈkɔːfi/", "pos": "Noun", "sentence": "He drinks hot coffee every morning.", "sentenceId": "Dia minum kopi panas setiap pagi."}, {"en": "Tea", "id": "Teh", "ipa": "/tiː/", "pos": "Noun", "sentence": "Would you like green tea or black tea?", "sentenceId": "Apakah kamu mau teh hijau atau teh hitam?"}, {"en": "Milk", "id": "Susu", "ipa": "/mɪlk/", "pos": "Noun", "sentence": "A glass of warm milk helps you sleep.", "sentenceId": "Segelas susu hangat membantumu tidur."}, {"en": "Juice", "id": "Jus", "ipa": "/dʒuːs/", "pos": "Noun", "sentence": "Fresh orange juice is very healthy.", "sentenceId": "Jus jeruk segar sangat menyehatkan."}, {"en": "Bread", "id": "Roti", "ipa": "/brɛd/", "pos": "Noun", "sentence": "I eat toasted bread with jam.", "sentenceId": "Saya makan roti panggang dengan selai."}, {"en": "Rice", "id": "Nasi", "ipa": "/raɪs/", "pos": "Noun", "sentence": "Fried rice is a famous Indonesian dish.", "sentenceId": "Nasi goreng adalah makanan Indonesia yang terkenal."}, {"en": "Chicken", "id": "Ayam", "ipa": "/ˈtʃɪkɪn/", "pos": "Noun", "sentence": "We ordered roasted chicken for dinner.", "sentenceId": "Kami memesan ayam panggang untuk makan malam."}, {"en": "Fish", "id": "Ikan", "ipa": "/fɪʃ/", "pos": "Noun", "sentence": "Grilled fish with chili sauce is tasty.", "sentenceId": "Ikan bakar dengan sambal sangat enak."}, {"en": "Egg", "id": "Telur", "ipa": "/ɛɡ/", "pos": "Noun", "sentence": "She boils an egg for breakfast.", "sentenceId": "Dia merebus sebutir telur untuk sarapan."}, {"en": "Apple", "id": "Apel", "ipa": "/ˈæpl/", "pos": "Noun", "sentence": "An apple a day keeps the doctor away.", "sentenceId": "Satu apel sehari menjauhkan dokter."}, {"en": "Banana", "id": "Pisang", "ipa": "/bəˈnænə/", "pos": "Noun", "sentence": "Monkeys love ripe yellow bananas.", "sentenceId": "Monyet menyukai pisang kuning yang matang."}, {"en": "Cheese", "id": "Keju", "ipa": "/tʃiːz/", "pos": "Noun", "sentence": "Add extra melted cheese on top.", "sentenceId": "Tambahkan keju leleh ekstra di atasnya."}, {"en": "Delicious", "id": "Lezat / Enak", "ipa": "/dɪˈlɪʃəs/", "pos": "Adjective", "sentence": "This homemade soup is delicious.", "sentenceId": "Sup buatan rumah ini sangat lezat."}, {"en": "Hungry", "id": "Lapar", "ipa": "/ˈhʌŋɡri/", "pos": "Adjective", "sentence": "I am so hungry after football practice.", "sentenceId": "Saya sangat lapar setelah latihan sepak bola."}, {"en": "Thirsty", "id": "Haus", "ipa": "/ˈθɜːrsti/", "pos": "Adjective", "sentence": "If you are thirsty, grab a drink.", "sentenceId": "Jika kamu haus, ambillah minuman."}, {"en": "Breakfast", "id": "Sarapan", "ipa": "/ˈbrɛkfəst/", "pos": "Noun", "sentence": "Breakfast is the most important meal.", "sentenceId": "Sarapan adalah santapan paling penting."}, {"en": "Lunch", "id": "Makan siang", "ipa": "/lʌntʃ/", "pos": "Noun", "sentence": "Let's have lunch at twelve o'clock.", "sentenceId": "Mari kita makan siang pukul dua belas."}, {"en": "Dinner", "id": "Makan malam", "ipa": "/ˈdɪnər/", "pos": "Noun", "sentence": "Our family gathers for dinner at seven.", "sentenceId": "Keluarga kami berkumpul untuk makan malam jam tujuh."}, {"en": "Restaurant", "id": "Restoran", "ipa": "/ˈrɛstərənt/", "pos": "Noun", "sentence": "This Italian restaurant has great pasta.", "sentenceId": "Restoran Italia ini memiliki pasta yang enak."}, {"en": "Menu", "id": "Buku menu", "ipa": "/ˈmɛnjuː/", "pos": "Noun", "sentence": "Look at the dessert menu.", "sentenceId": "Lihatlah menu hidangan penutup."}, {"en": "Order", "id": "Memesan", "ipa": "/ˈɔːrdər/", "pos": "Verb", "sentence": "Are you ready to order now?", "sentenceId": "Apakah kamu siap memesan sekarang?"}, {"en": "Bill", "id": "Tagihan", "ipa": "/bɪl/", "pos": "Noun", "sentence": "Can I pay the bill by cash?", "sentenceId": "Bisakah saya membayar tagihan dengan uang tunai?"}, {"en": "Sweet", "id": "Manis", "ipa": "/swiːt/", "pos": "Adjective", "sentence": "This chocolate cake is very sweet.", "sentenceId": "Kue cokelat ini sangat manis."}, {"en": "Spicy", "id": "Pedas", "ipa": "/ˈspaɪsi/", "pos": "Adjective", "sentence": "Indonesian sambal is extremely spicy.", "sentenceId": "Sambal Indonesia sangat pedas."}, {"en": "Salty", "id": "Asin", "ipa": "/ˈsɔːlti/", "pos": "Adjective", "sentence": "The potato chips are crunchy and salty.", "sentenceId": "Keripik kentang itu renyah dan asin."}, {"en": "Bitter", "id": "Pahit", "ipa": "/ˈbɪtər/", "pos": "Adjective", "sentence": "Dark coffee without sugar tastes bitter.", "sentenceId": "Kopi hitam tanpa gula terasa pahit."}, {"en": "Hot", "id": "Panas", "ipa": "/hɑːt/", "pos": "Adjective", "sentence": "Be careful, the soup is very hot.", "sentenceId": "Hati-hati, supnya sangat panas."}, {"en": "Cold", "id": "Dingin", "ipa": "/koʊld/", "pos": "Adjective", "sentence": "I prefer cold iced tea on sunny days.", "sentenceId": "Saya lebih suka es teh dingin di hari cerah."}, {"en": "Eat", "id": "Makan", "ipa": "/iːt/", "pos": "Verb", "sentence": "They eat fresh fruit every day.", "sentenceId": "Mereka makan buah segar setiap hari."}, {"en": "Soup", "id": "Sup hangat", "ipa": "/suːp/", "pos": "Noun", "sentence": "Hot chicken soup is good for cold weather.", "sentenceId": "Sup ayam panas sangat cocok untuk cuaca dingin."}, {"en": "Butter", "id": "Mentega", "ipa": "/ˈbʌtər/", "pos": "Noun", "sentence": "Spread butter on warm toast.", "sentenceId": "Oleskan mentega pada roti panggang yang hangat."}, {"en": "Honey", "id": "Madu alami", "ipa": "/ˈhʌni/", "pos": "Noun", "sentence": "Add pure honey to your tea.", "sentenceId": "Tambahkan madu murni ke dalam tehmu."}, {"en": "Apple", "id": "Buah apel", "ipa": "/ˈæpl/", "pos": "Noun", "sentence": "An apple a day keeps the doctor away.", "sentenceId": "Makan satu apel setiap hari menjaga kesehatanmu."}, {"en": "Juice", "id": "Jus sari buah", "ipa": "/dʒuːs/", "pos": "Noun", "sentence": "Fresh orange juice is rich in vitamin C.", "sentenceId": "Jus jeruk segar kaya akan vitamin C."}]}, {"id": "unit_3", "number": 3, "title": "Aktivitas Harian & Waktu", "englishTitle": "Daily Routine & Time", "description": "Kuasai jam, rutinitas dari pagi hingga malam, dan kata keterangan frekuensi.", "color": "#FF9600", "colorDark": "#E08500", "guidebook": {"summary": "Present Simple Tense digunakan untuk menyatakan kebiasaan sehari-hari. Tambahkan akhiran -s atau -es untuk he/she/it.", "grammarTips": [{"title": "Adverbs of Frequency", "explanation": "Always (100%), Usually (80%), Sometimes (50%), Never (0%). Letakkan sebelum kata kerja utama: 'I always wake up early'."}, {"title": "Menyatakan Waktu", "explanation": "'At 7 o'clock' untuk waktu tepat. 'In the morning' untuk rentang waktu pagi."}], "keyPhrases": [{"en": "What time is it right now?", "id": "Jam berapa sekarang?"}, {"en": "I wake up at six in the morning.", "id": "Saya bangun tidur jam enam pagi."}, {"en": "She always studies after dinner.", "id": "Dia selalu belajar setelah makan malam."}, {"en": "I usually go to bed at ten.", "id": "Saya biasanya tidur jam sepuluh malam."}]}, "vocab": [{"en": "Wake up", "id": "Bangun tidur", "ipa": "/weɪk ʌp/", "pos": "Verb", "sentence": "I wake up at six every day.", "sentenceId": "Saya bangun tidur jam enam setiap hari."}, {"en": "Sleep", "id": "Tidur", "ipa": "/sliːp/", "pos": "Verb", "sentence": "You should sleep eight hours a night.", "sentenceId": "Kamu sebaiknya tidur delapan jam semalam."}, {"en": "Brush teeth", "id": "Menggosok gigi", "ipa": "/brʌʃ tiːθ/", "pos": "Phrase", "sentence": "Brush teeth before going to bed.", "sentenceId": "Gosoklah gigi sebelum pergi tidur."}, {"en": "Take a bath", "id": "Mandi", "ipa": "/teɪk ə bæθ/", "pos": "Phrase", "sentence": "I take a bath twice a day.", "sentenceId": "Saya mandi dua kali sehari."}, {"en": "Work", "id": "Bekerja", "ipa": "/wɜːrk/", "pos": "Verb", "sentence": "My father works from nine to five.", "sentenceId": "Ayah saya bekerja dari jam sembilan sampai lima."}, {"en": "Study", "id": "Belajar", "ipa": "/ˈstʌdi/", "pos": "Verb", "sentence": "We study English every night.", "sentenceId": "Kami belajar bahasa Inggris setiap malam."}, {"en": "Morning", "id": "Pagi hari", "ipa": "/ˈmɔːrnɪŋ/", "pos": "Noun", "sentence": "The morning sun is shining bright.", "sentenceId": "Matahari pagi bersinar terang."}, {"en": "Afternoon", "id": "Siang / Sore", "ipa": "/ˌæftərˈnuːn/", "pos": "Noun", "sentence": "Let's play badminton this afternoon.", "sentenceId": "Ayo kita bermain bulu tangkis sore ini."}, {"en": "Evening", "id": "Malam hari", "ipa": "/ˈiːvnɪŋ/", "pos": "Noun", "sentence": "We watch movies in the evening.", "sentenceId": "Kami menonton film di malam hari."}, {"en": "Night", "id": "Tengah malam", "ipa": "/naɪt/", "pos": "Noun", "sentence": "The stars look beautiful at night.", "sentenceId": "Bintang-bintang terlihat indah di malam hari."}, {"en": "Clock", "id": "Jam dinding", "ipa": "/klɑːk/", "pos": "Noun", "sentence": "The wall clock says three o'clock.", "sentenceId": "Jam dinding menunjukkan pukul tiga."}, {"en": "Hour", "id": "Jam (durasi)", "ipa": "/ˈaʊər/", "pos": "Noun", "sentence": "The lesson lasts for one hour.", "sentenceId": "Pelajaran berlangsung selama satu jam."}, {"en": "Minute", "id": "Menit", "ipa": "/ˈmɪnɪt/", "pos": "Noun", "sentence": "Wait for me five minutes, please.", "sentenceId": "Tolong tunggu saya lima menit."}, {"en": "Today", "id": "Hari ini", "ipa": "/təˈdeɪ/", "pos": "Adverb", "sentence": "Today is a wonderful sunny day.", "sentenceId": "Hari ini adalah hari cerah yang indah."}, {"en": "Tomorrow", "id": "Besok", "ipa": "/təˈmɔːroʊ/", "pos": "Adverb", "sentence": "Tomorrow we have an English test.", "sentenceId": "Besok kita ada ujian bahasa Inggris."}, {"en": "Yesterday", "id": "Kemarin", "ipa": "/ˈjɛstərdeɪ/", "pos": "Adverb", "sentence": "Yesterday it rained very heavily.", "sentenceId": "Kemarin hujan turun sangat lebat."}, {"en": "Always", "id": "Selalu", "ipa": "/ˈɔːlweɪz/", "pos": "Adverb", "sentence": "She always smiles at her friends.", "sentenceId": "Dia selalu tersenyum kepada teman-temannya."}, {"en": "Usually", "id": "Biasanya", "ipa": "/ˈjuːʒuəli/", "pos": "Adverb", "sentence": "I usually drink milk for breakfast.", "sentenceId": "Saya biasanya minum susu untuk sarapan."}, {"en": "Sometimes", "id": "Kadang-kadang", "ipa": "/ˈsʌmtaɪmz/", "pos": "Adverb", "sentence": "Sometimes we eat dinner outside.", "sentenceId": "Kadang-kadang kami makan malam di luar."}, {"en": "Never", "id": "Tidak pernah", "ipa": "/ˈnɛvər/", "pos": "Adverb", "sentence": "He never arrives late to school.", "sentenceId": "Dia tidak pernah datang terlambat ke sekolah."}, {"en": "Read", "id": "Membaca", "ipa": "/riːd/", "pos": "Verb", "sentence": "I like to read books before sleeping.", "sentenceId": "Saya suka membaca buku sebelum tidur."}, {"en": "Write", "id": "Menulis", "ipa": "/raɪt/", "pos": "Verb", "sentence": "Write your daily journal in English.", "sentenceId": "Tulislah jurnal harianmu dalam bahasa Inggris."}, {"en": "Watch", "id": "Menonton", "ipa": "/wɑːtʃ/", "pos": "Verb", "sentence": "They watch educational videos online.", "sentenceId": "Mereka menonton video edukasi di internet."}, {"en": "Listen", "id": "Mendengarkan", "ipa": "/ˈlɪsn/", "pos": "Verb", "sentence": "Listen carefully to the teacher.", "sentenceId": "Dengarkan guru dengan saksama."}, {"en": "Clean", "id": "Membersihkan", "ipa": "/kliːn/", "pos": "Verb", "sentence": "I clean my bedroom every Saturday.", "sentenceId": "Saya membersihkan kamar tidur setiap Sabtu."}, {"en": "Cook", "id": "Memasak", "ipa": "/kʊk/", "pos": "Verb", "sentence": "My mother cooks delicious curry.", "sentenceId": "Ibu saya memasak kari yang lezat."}, {"en": "Rest", "id": "Istirahat", "ipa": "/rɛst/", "pos": "Verb", "sentence": "Take a short rest after studying.", "sentenceId": "Istirahatlah sejenak setelah belajar."}, {"en": "Daily", "id": "Harian", "ipa": "/ˈdeɪli/", "pos": "Adjective", "sentence": "Practice English in your daily routine.", "sentenceId": "Latihlah bahasa Inggris dalam rutinitas harianmu."}, {"en": "Early", "id": "Lebih awal / Pagi", "ipa": "/ˈɜːrli/", "pos": "Adverb", "sentence": "Wake up early to feel fresh.", "sentenceId": "Bangunlah pagi-pagi agar merasa segar."}, {"en": "Late", "id": "Terlambat", "ipa": "/leɪt/", "pos": "Adjective", "sentence": "Don't be late for the morning bus.", "sentenceId": "Jangan terlambat naik bus pagi."}, {"en": "Early", "id": "Awal / Pagi", "ipa": "/ˈɜːrli/", "pos": "Adjective", "sentence": "Waking up early gives you more energy.", "sentenceId": "Bangun pagi memberimu lebih banyak energi."}, {"en": "Late", "id": "Terlambat", "ipa": "/leɪt/", "pos": "Adjective", "sentence": "Do not be late for the meeting.", "sentenceId": "Jangan terlambat menghadiri pertemuan itu."}, {"en": "On time", "id": "Tepat waktu", "ipa": "/ɑːn taɪm/", "pos": "Phrase", "sentence": "The train arrived right on time.", "sentenceId": "Kereta api tiba tepat pada waktunya."}, {"en": "Calendar", "id": "Kalender", "ipa": "/ˈkæləndər/", "pos": "Noun", "sentence": "Mark the date on the wall calendar.", "sentenceId": "Tandai tanggalnya di kalender dinding."}, {"en": "Holiday", "id": "Hari libur", "ipa": "/ˈhɑːlədeɪ/", "pos": "Noun", "sentence": "National holiday is coming next week.", "sentenceId": "Hari libur nasional akan tiba minggu depan."}]}, {"id": "unit_4", "number": 4, "title": "Tempat, Arah & Perjalanan", "englishTitle": "Places & Directions", "description": "Kuasai kosakata navigasi kota, arah jalan, transportasi, dan bandara.", "color": "#CE82FF", "colorDark": "#A559E0", "guidebook": {"summary": "Menanyakan arah menggunakan 'Where is...' atau 'How do I get to...'. Berikan instruksi dengan 'Turn left', 'Turn right', atau 'Go straight'.", "grammarTips": [{"title": "Prepositions of Place", "explanation": "Next to (di sebelah), opposite/across (di seberang), between (di antara dua tempat), on the corner (di sudut jalan)."}, {"title": "Kata Kerja Perintah (Imperatives)", "explanation": "Gunakan kata kerja dasar di awal: 'Turn right at the junction', 'Go straight for two blocks'."}], "keyPhrases": [{"en": "Excuse me, where is the train station?", "id": "Permisi, di mana letak stasiun kereta?"}, {"en": "Turn left and go straight.", "id": "Belok kiri dan jalan lurus."}, {"en": "How much is the taxi fare?", "id": "Berapa ongkos taksinya?"}, {"en": "Where can I buy a ticket?", "id": "Di mana saya bisa membeli tiket?"}]}, "vocab": [{"en": "Airport", "id": "Bandara", "ipa": "/ˈɛrpɔːrt/", "pos": "Noun", "sentence": "We arrived at the international airport.", "sentenceId": "Kami tiba di bandara internasional."}, {"en": "Train station", "id": "Stasiun kereta", "ipa": "/treɪn ˈsteɪʃn/", "pos": "Noun", "sentence": "The train station is crowded today.", "sentenceId": "Stasiun kereta sangat ramai hari ini."}, {"en": "Hotel", "id": "Hotel", "ipa": "/hoʊˈtɛl/", "pos": "Noun", "sentence": "We booked a room in a seaside hotel.", "sentenceId": "Kami memesan kamar di hotel tepi pantai."}, {"en": "Hospital", "id": "Rumah sakit", "ipa": "/ˈhɑːspɪtl/", "pos": "Noun", "sentence": "The ambulance rushed to the hospital.", "sentenceId": "Ambulans bergegas menuju rumah sakit."}, {"en": "Bank", "id": "Bank", "ipa": "/bæŋk/", "pos": "Noun", "sentence": "I need to withdraw cash from the bank.", "sentenceId": "Saya perlu menarik uang tunai dari bank."}, {"en": "Market", "id": "Pasar", "ipa": "/ˈmɑːrkɪt/", "pos": "Noun", "sentence": "Fresh vegetables are sold at the market.", "sentenceId": "Sayuran segar dijual di pasar."}, {"en": "Street", "id": "Jalan raya", "ipa": "/striːt/", "pos": "Noun", "sentence": "Cross the street using the zebra crossing.", "sentenceId": "Menyeberanglah jalan lewat penyeberangan zebra."}, {"en": "City", "id": "Kota", "ipa": "/ˈsɪti/", "pos": "Noun", "sentence": "Jakarta is a bustling capital city.", "sentenceId": "Jakarta adalah ibu kota yang sibuk."}, {"en": "Map", "id": "Peta", "ipa": "/mæp/", "pos": "Noun", "sentence": "Check the city map on your phone.", "sentenceId": "Periksa peta kota di ponselmu."}, {"en": "Left", "id": "Kiri", "ipa": "/lɛft/", "pos": "Adverb", "sentence": "Turn left at the red traffic light.", "sentenceId": "Belok kiri di lampu merah lalu lintas."}, {"en": "Right", "id": "Kanan", "ipa": "/raɪt/", "pos": "Adverb", "sentence": "The post office is on your right side.", "sentenceId": "Kantor pos berada di sebelah kananmu."}, {"en": "Straight", "id": "Lurus", "ipa": "/streɪt/", "pos": "Adverb", "sentence": "Go straight until you see a bookstore.", "sentenceId": "Jalan lurus sampai melihat toko buku."}, {"en": "Turn", "id": "Belok", "ipa": "/tɜːrn/", "pos": "Verb", "sentence": "Turn around and look behind you.", "sentenceId": "Berputarlah dan lihat ke belakangmu."}, {"en": "Near", "id": "Dekat", "ipa": "/nɪr/", "pos": "Preposition", "sentence": "Is there a coffee shop near here?", "sentenceId": "Apakah ada kedai kopi di dekat sini?"}, {"en": "Far", "id": "Jauh", "ipa": "/fɑːr/", "pos": "Adjective", "sentence": "The museum is far from our hotel.", "sentenceId": "Museum itu jauh dari hotel kami."}, {"en": "Where is", "id": "Di mana letak", "ipa": "/wɛr ɪz/", "pos": "Phrase", "sentence": "Where is the public restroom?", "sentenceId": "Di mana letak toilet umum?"}, {"en": "Ticket", "id": "Tiket", "ipa": "/ˈtɪkɪt/", "pos": "Noun", "sentence": "Show your train ticket to the officer.", "sentenceId": "Tunjukkan tiket keretamu kepada petugas."}, {"en": "Passport", "id": "Paspor", "ipa": "/ˈpæspɔːrt/", "pos": "Noun", "sentence": "Keep your passport in a safe pocket.", "sentenceId": "Simpan paspormu di saku yang aman."}, {"en": "Train", "id": "Kereta api", "ipa": "/treɪn/", "pos": "Noun", "sentence": "The express train is arriving on track 2.", "sentenceId": "Kereta ekspres tiba di jalur 2."}, {"en": "Taxi", "id": "Taksi", "ipa": "/ˈtæksi/", "pos": "Noun", "sentence": "We hailed a taxi in front of the mall.", "sentenceId": "Kami memanggil taksi di depan mal."}, {"en": "Bus", "id": "Bus", "ipa": "/bʌs/", "pos": "Noun", "sentence": "The city bus is very affordable.", "sentenceId": "Bus kota tarifnya sangat terjangkau."}, {"en": "Airplane", "id": "Pesawat terbang", "ipa": "/ˈɛrpleɪn/", "pos": "Noun", "sentence": "The airplane took off on time.", "sentenceId": "Pesawat terbang lepas landas tepat waktu."}, {"en": "Luggage", "id": "Koper / Bagasi", "ipa": "/ˈlʌɡɪdʒ/", "pos": "Noun", "sentence": "Collect your luggage at carousel 4.", "sentenceId": "Ambillah bagasimu di konveyor 4."}, {"en": "Arrival", "id": "Kedatangan", "ipa": "/əˈraɪvl/", "pos": "Noun", "sentence": "Flight arrivals are listed on the screen.", "sentenceId": "Kedatangan penerbangan tercantum di layar."}, {"en": "Departure", "id": "Keberangkatan", "ipa": "/dɪˈpɑːrtʃər/", "pos": "Noun", "sentence": "Head to departure gate number 12.", "sentenceId": "Menujulah ke pintu keberangkatan nomor 12."}, {"en": "Corner", "id": "Pojok / Sudut", "ipa": "/ˈkɔːrnər/", "pos": "Noun", "sentence": "There is a pharmacy on the corner.", "sentenceId": "Ada apotek di sudut jalan."}, {"en": "Across", "id": "Di seberang", "ipa": "/əˈkrɔːs/", "pos": "Preposition", "sentence": "The bank is right across the street.", "sentenceId": "Bank berada tepat di seberang jalan."}, {"en": "Between", "id": "Di antara", "ipa": "/bɪˈtwiːn/", "pos": "Preposition", "sentence": "The cafe is between the bank and bakery.", "sentenceId": "Kafe itu berada di antara bank dan toko roti."}, {"en": "Stop", "id": "Pemberhentian / Halte", "ipa": "/stɑːp/", "pos": "Noun", "sentence": "Wait at the next bus stop.", "sentenceId": "Tunggulah di halte bus berikutnya."}, {"en": "Travel", "id": "Bepergian / Wisata", "ipa": "/ˈtrævl/", "pos": "Verb", "sentence": "I love to travel around Southeast Asia.", "sentenceId": "Saya suka bepergian keliling Asia Tenggara."}, {"en": "Bicycle", "id": "Sepeda", "ipa": "/ˈbaɪsɪkl/", "pos": "Noun", "sentence": "I ride my bicycle to the park.", "sentenceId": "Saya naik sepeda ke taman."}, {"en": "Motorcycle", "id": "Sepeda motor", "ipa": "/ˈmoʊtərsaɪkl/", "pos": "Noun", "sentence": "Wear a helmet when riding a motorcycle.", "sentenceId": "Pakailah helm saat mengendarai sepeda motor."}, {"en": "Harbor", "id": "Pelabuhan", "ipa": "/ˈhɑːrbər/", "pos": "Noun", "sentence": "Ferries depart from the central harbor.", "sentenceId": "Kapal feri berangkat dari pelabuhan utama."}, {"en": "Highway", "id": "Jalan tol", "ipa": "/ˈhaɪweɪ/", "pos": "Noun", "sentence": "Traffic moves smoothly on the highway.", "sentenceId": "Lalu lintas bergerak lancar di jalan tol."}, {"en": "Sidewalk", "id": "Trotoar pejalan kaki", "ipa": "/ˈsaɪdwɔːk/", "pos": "Noun", "sentence": "Pedestrians walk safely on the sidewalk.", "sentenceId": "Pejalan kaki berjalan dengan aman di trotoar."}]}, {"id": "unit_5", "number": 5, "title": "Belanja, Uang & Angka", "englishTitle": "Shopping & Numbers", "description": "Kuasai transaksi jual-beli, menanyakan harga, diskon, dan metode pembayaran.", "color": "#00CD9C", "colorDark": "#00A880", "guidebook": {"summary": "Gunakan 'How much is this?' atau 'How much does it cost?' untuk menanyakan harga barang. Sebutkan ukuran pakaian dengan Small (S), Medium (M), atau Large (L).", "grammarTips": [{"title": "How much vs How many", "explanation": "'How much' untuk benda tak terhitung (harga, uang, gula). 'How many' untuk benda yang bisa dihitung (baju, sepatu, buku)."}, {"title": "Menawar & Diskon", "explanation": "'Can you give me a discount?' atau 'Is there any special offer today?'."}], "keyPhrases": [{"en": "How much does this shirt cost?", "id": "Berapa harga kemeja ini?"}, {"en": "Can I pay by credit card?", "id": "Bisakah saya membayar dengan kartu kredit?"}, {"en": "Do you have this in medium size?", "id": "Apakah Anda memiliki ukuran sedang?"}, {"en": "This jacket is on fifty percent discount.", "id": "Jaket ini diskon lima puluh persen."}]}, "vocab": [{"en": "Buy", "id": "Membeli", "ipa": "/baɪ/", "pos": "Verb", "sentence": "I want to buy a new winter jacket.", "sentenceId": "Saya ingin membeli jaket musim dingin baru."}, {"en": "Sell", "id": "Menjual", "ipa": "/sɛl/", "pos": "Verb", "sentence": "They sell handmade souvenirs here.", "sentenceId": "Mereka menjual oleh-oleh buatan tangan di sini."}, {"en": "Price", "id": "Harga", "ipa": "/praɪs/", "pos": "Noun", "sentence": "The price tag says twenty dollars.", "sentenceId": "Label harganya tertulis dua puluh dolar."}, {"en": "Expensive", "id": "Mahal", "ipa": "/ɪkˈspɛnsɪv/", "pos": "Adjective", "sentence": "Designer bags are usually expensive.", "sentenceId": "Tas bermerek biasanya sangat mahal."}, {"en": "Cheap", "id": "Murah", "ipa": "/tʃiːp/", "pos": "Adjective", "sentence": "Street food is cheap and delicious.", "sentenceId": "Jajanan kaki lima murah dan lezat."}, {"en": "Money", "id": "Uang", "ipa": "/ˈmʌni/", "pos": "Noun", "sentence": "Save money for your future goals.", "sentenceId": "Tabunglah uang untuk tujuan masa depanmu."}, {"en": "Cash", "id": "Uang tunai", "ipa": "/kæʃ/", "pos": "Noun", "sentence": "Do they accept cash or only cards?", "sentenceId": "Apakah mereka menerima tunai atau hanya kartu?"}, {"en": "Credit card", "id": "Kartu kredit", "ipa": "/ˈkrɛdɪt kɑːrd/", "pos": "Noun", "sentence": "You can tap your credit card here.", "sentenceId": "Anda bisa menempelkan kartu kredit di sini."}, {"en": "Discount", "id": "Diskon / Potongan", "ipa": "/ˈdɪskaʊnt/", "pos": "Noun", "sentence": "Enjoy a twenty percent discount today.", "sentenceId": "Nikmati diskon dua puluh persen hari ini."}, {"en": "Receipt", "id": "Struk pembelian", "ipa": "/rɪˈsiːt/", "pos": "Noun", "sentence": "Keep the receipt in case of return.", "sentenceId": "Simpanlah struk jika ingin mengembalikan barang."}, {"en": "Size", "id": "Ukuran", "ipa": "/saɪz/", "pos": "Noun", "sentence": "What shoe size do you wear?", "sentenceId": "Berapa ukuran sepatu yang kamu kenakan?"}, {"en": "Small", "id": "Kecil", "ipa": "/smɔːl/", "pos": "Adjective", "sentence": "This shirt is too small for me.", "sentenceId": "Kemeja ini terlalu kecil untuk saya."}, {"en": "Medium", "id": "Sedang", "ipa": "/ˈmiːdiəm/", "pos": "Adjective", "sentence": "Medium size fits me perfectly.", "sentenceId": "Ukuran sedang pas sekali untuk saya."}, {"en": "Large", "id": "Besar", "ipa": "/lɑːrdʒ/", "pos": "Adjective", "sentence": "I need a large coffee cup, please.", "sentenceId": "Saya minta secangkir kopi ukuran besar."}, {"en": "How much", "id": "Berapa harganya", "ipa": "/haʊ mʌtʃ/", "pos": "Phrase", "sentence": "How much is this blue dress?", "sentenceId": "Berapa harga gaun biru ini?"}, {"en": "Customer", "id": "Pelanggan", "ipa": "/ˈkʌstəmər/", "pos": "Noun", "sentence": "The shop assistant greeted the customer.", "sentenceId": "Pelayan toko menyapa pelanggan."}, {"en": "Shopkeeper", "id": "Penjaga toko", "ipa": "/ˈʃɑːpkiːpər/", "pos": "Noun", "sentence": "The friendly shopkeeper gave advice.", "sentenceId": "Penjaga toko yang ramah memberikan saran."}, {"en": "Mall", "id": "Pusat perbelanjaan", "ipa": "/mɔːl/", "pos": "Noun", "sentence": "The shopping mall is open until ten.", "sentenceId": "Mal perbelanjaan buka sampai jam sepuluh."}, {"en": "Bag", "id": "Tas", "ipa": "/bæɡ/", "pos": "Noun", "sentence": "Do you need a shopping bag?", "sentenceId": "Apakah Anda membutuhkan tas belanja?"}, {"en": "Shoes", "id": "Sepatu", "ipa": "/ʃuːz/", "pos": "Noun", "sentence": "These running shoes are comfortable.", "sentenceId": "Sepatu lari ini sangat nyaman."}, {"en": "Clothes", "id": "Pakaian", "ipa": "/kloʊðz/", "pos": "Noun", "sentence": "She bought some casual clothes.", "sentenceId": "Dia membeli beberapa pakaian santai."}, {"en": "Hundred", "id": "Ratusan (100)", "ipa": "/ˈhʌndrəd/", "pos": "Number", "sentence": "One hundred thousand rupiahs.", "sentenceId": "Seratus ribu rupiah."}, {"en": "Thousand", "id": "Ribuan (1000)", "ipa": "/ˈθaʊznd/", "pos": "Number", "sentence": "Ten thousand steps every day.", "sentenceId": "Sepuluh ribu langkah setiap hari."}, {"en": "Free", "id": "Gratis", "ipa": "/friː/", "pos": "Adjective", "sentence": "Buy one get one free promotion.", "sentenceId": "Promosi beli satu gratis satu."}, {"en": "Pay", "id": "Membayar", "ipa": "/peɪ/", "pos": "Verb", "sentence": "You can pay at the cashier counter.", "sentenceId": "Anda dapat membayar di meja kasir."}, {"en": "Change", "id": "Uang kembalian", "ipa": "/tʃeɪndʒ/", "pos": "Noun", "sentence": "Here is your change and receipt.", "sentenceId": "Ini uang kembalian dan struk Anda."}, {"en": "Choose", "id": "Memilih", "ipa": "/tʃuːz/", "pos": "Verb", "sentence": "Choose the color you like best.", "sentenceId": "Pilihlah warna yang paling kamu sukai."}, {"en": "Quality", "id": "Kualitas", "ipa": "/ˈkwɑːləti/", "pos": "Noun", "sentence": "Good quality fabrics last for years.", "sentenceId": "Kain berkualitas bagus tahan bertahun-tahun."}, {"en": "Total", "id": "Total keseluruhan", "ipa": "/ˈtoʊtl/", "pos": "Noun", "sentence": "The total amount is fifty dollars.", "sentenceId": "Jumlah totalnya adalah lima puluh dolar."}, {"en": "Try on", "id": "Mencoba pakaian", "ipa": "/traɪ ɑːn/", "pos": "Phrase", "sentence": "Can I try on this jacket in the fitting room?", "sentenceId": "Bolehkah saya mencoba jaket ini di kamar pas?"}, {"en": "Dress", "id": "Gaun", "ipa": "/drɛs/", "pos": "Noun", "sentence": "She wore an elegant blue dress.", "sentenceId": "Dia mengenakan gaun biru yang anggun."}, {"en": "Hat", "id": "Topi", "ipa": "/hæt/", "pos": "Noun", "sentence": "Put on a hat on sunny days.", "sentenceId": "Pakailah topi di hari yang panas terik."}, {"en": "Bargain", "id": "Menawar harga", "ipa": "/ˈbɑːrɡɪn/", "pos": "Verb", "sentence": "You can bargain at traditional markets.", "sentenceId": "Kamu bisa menawar harga di pasar tradisional."}, {"en": "Customer", "id": "Pelanggan", "ipa": "/ˈkʌstəmər/", "pos": "Noun", "sentence": "The customer is always satisfied.", "sentenceId": "Pelanggan selalu merasa puas."}, {"en": "Sale", "id": "Obral / Diskon", "ipa": "/seɪl/", "pos": "Noun", "sentence": "Big year-end sale is happening now.", "sentenceId": "Obral besar akhir tahun sedang berlangsung."}]}, {"id": "unit_6", "number": 6, "title": "Keluarga & Hubungan", "englishTitle": "Family & People", "description": "Kuasai anggota keluarga, hubungan pertemanan, dan deskripsi kepribadian.", "color": "#FF4B4B", "colorDark": "#EA2B2B", "guidebook": {"summary": "Gunakan kata sifat kepemilikan (Possessive Adjectives) seperti 'My', 'Your', 'His', 'Her' untuk menceritakan anggota keluarga.", "grammarTips": [{"title": "Possessive 's", "explanation": "Gunakan tanda kutip s ('s) untuk kepemilikan: 'My brother's car', 'Sarah's mother'."}, {"title": "Mendeskripsikan Sifat", "explanation": "Subjek + To Be + Kata Sifat: 'My grandfather is very wise and kind'."}], "keyPhrases": [{"en": "I have two brothers and one sister.", "id": "Saya memiliki dua saudara laki-laki dan satu saudara perempuan."}, {"en": "My parents are both teachers.", "id": "Orang tua saya keduanya adalah guru."}, {"en": "She has a very friendly personality.", "id": "Dia memiliki kepribadian yang sangat ramah."}, {"en": "We always celebrate birthdays together.", "id": "Kami selalu merayakan ulang tahun bersama."}]}, "vocab": [{"en": "Father", "id": "Ayah", "ipa": "/ˈfɑːðər/", "pos": "Noun", "sentence": "My father loves reading newspapers.", "sentenceId": "Ayah saya suka membaca koran."}, {"en": "Mother", "id": "Ibu", "ipa": "/ˈmʌðər/", "pos": "Noun", "sentence": "My mother makes the best chicken soup.", "sentenceId": "Ibu saya membuat sup ayam terbaik."}, {"en": "Parents", "id": "Orang tua", "ipa": "/ˈpɛrənts/", "pos": "Noun", "sentence": "Always respect and love your parents.", "sentenceId": "Selalulah menghormati dan mencintai orang tuamu."}, {"en": "Son", "id": "Anak laki-laki", "ipa": "/sʌn/", "pos": "Noun", "sentence": "Their eldest son is studying in university.", "sentenceId": "Anak laki-laki sulung mereka kuliah di universitas."}, {"en": "Daughter", "id": "Anak perempuan", "ipa": "/ˈdɔːtər/", "pos": "Noun", "sentence": "Her daughter plays the piano beautifully.", "sentenceId": "Anak perempuannya bermain piano dengan indah."}, {"en": "Brother", "id": "Saudara laki-laki", "ipa": "/ˈbrʌðər/", "pos": "Noun", "sentence": "I share a bedroom with my younger brother.", "sentenceId": "Saya berbagi kamar tidur dengan adik laki-laki saya."}, {"en": "Sister", "id": "Saudara perempuan", "ipa": "/ˈsɪstər/", "pos": "Noun", "sentence": "My older sister lives in Bandung.", "sentenceId": "Kakak perempuan saya tinggal di Bandung."}, {"en": "Grandfather", "id": "Kakek", "ipa": "/ˈɡrænfɑːðər/", "pos": "Noun", "sentence": "Grandfather tells interesting folk tales.", "sentenceId": "Kakek menceritakan dongeng yang menarik."}, {"en": "Grandmother", "id": "Nenek", "ipa": "/ˈɡrænmʌðər/", "pos": "Noun", "sentence": "Grandmother baked delicious cookies.", "sentenceId": "Nenek memanggang kue kering yang lezat."}, {"en": "Husband", "id": "Suami", "ipa": "/ˈhʌzbənd/", "pos": "Noun", "sentence": "Her husband works as an architect.", "sentenceId": "Suaminya bekerja sebagai seorang arsitek."}, {"en": "Wife", "id": "Istri", "ipa": "/waɪf/", "pos": "Noun", "sentence": "He bought a bouquet of flowers for his wife.", "sentenceId": "Dia membeli sebuket bunga untuk istrinya."}, {"en": "Children", "id": "Anak-anak", "ipa": "/ˈtʃɪldrən/", "pos": "Noun", "sentence": "The children are playing in the backyard.", "sentenceId": "Anak-anak sedang bermain di halaman belakang."}, {"en": "Uncle", "id": "Paman", "ipa": "/ˈʌŋkl/", "pos": "Noun", "sentence": "Uncle Bob visited us last Sunday.", "sentenceId": "Paman Bob mengunjungi kami hari Minggu lalu."}, {"en": "Aunt", "id": "Bibi", "ipa": "/ænt/", "pos": "Noun", "sentence": "Aunt Lisa is a talented painter.", "sentenceId": "Bibi Lisa adalah seorang pelukis berbakat."}, {"en": "Cousin", "id": "Sepupu", "ipa": "/ˈkʌzn/", "pos": "Noun", "sentence": "My cousin and I are of the same age.", "sentenceId": "Sepupu saya dan saya seumuran."}, {"en": "Best friend", "id": "Sahabat terbaik", "ipa": "/bɛst frɛnd/", "pos": "Noun", "sentence": "A best friend is someone you can trust.", "sentenceId": "Sahabat terbaik adalah seseorang yang bisa kamu percaya."}, {"en": "Neighbor", "id": "Tetangga", "ipa": "/ˈneɪbər/", "pos": "Noun", "sentence": "Our neighbor has a very cute puppy.", "sentenceId": "Tetangga kami memiliki anak anjing yang lucu."}, {"en": "Man", "id": "Pria dewasa", "ipa": "/mæn/", "pos": "Noun", "sentence": "A polite young man opened the door.", "sentenceId": "Seorang pria muda yang sopan membukakan pintu."}, {"en": "Woman", "id": "Wanita dewasa", "ipa": "/ˈwʊmən/", "pos": "Noun", "sentence": "She is a strong and successful businesswoman.", "sentenceId": "Dia adalah seorang wanita pebisnis yang kuat dan sukses."}, {"en": "Boy", "id": "Anak laki-laki", "ipa": "/bɔɪ/", "pos": "Noun", "sentence": "The little boy is flying a kite.", "sentenceId": "Anak laki-laki kecil itu sedang menerbangkan layangan."}, {"en": "Girl", "id": "Anak perempuan", "ipa": "/ɡɜːrl/", "pos": "Noun", "sentence": "The smart girl won the English spelling bee.", "sentenceId": "Gadis pintar itu memenangkan lomba mengeja bahasa Inggris."}, {"en": "Baby", "id": "Bayi", "ipa": "/ˈbeɪbi/", "pos": "Noun", "sentence": "The baby fell asleep in the crib.", "sentenceId": "Bayi itu tertidur di tempat tidur bayi."}, {"en": "Tall", "id": "Tinggi", "ipa": "/tɔːl/", "pos": "Adjective", "sentence": "He is tall enough to play basketball.", "sentenceId": "Dia cukup tinggi untuk bermain bola basket."}, {"en": "Short", "id": "Pendek", "ipa": "/ʃɔːrt/", "pos": "Adjective", "sentence": "She has short curly hair.", "sentenceId": "Dia memiliki rambut pendek ikal."}, {"en": "Kind", "id": "Baik hati", "ipa": "/kaɪnd/", "pos": "Adjective", "sentence": "Always be kind to everyone around you.", "sentenceId": "Selalulah bersikap baik hati kepada semua orang di sekitarmu."}, {"en": "Friendly", "id": "Ramah", "ipa": "/ˈfrɛndli/", "pos": "Adjective", "sentence": "The hotel receptionist is very friendly.", "sentenceId": "Resepsionis hotel sangat ramah."}, {"en": "Smart", "id": "Pintar", "ipa": "/smɑːrt/", "pos": "Adjective", "sentence": "She came up with a smart solution.", "sentenceId": "Dia menemukan solusi yang pintar."}, {"en": "Honest", "id": "Jujur", "ipa": "/ˈɑːnɪst/", "pos": "Adjective", "sentence": "Honest communication builds strong bonds.", "sentenceId": "Komunikasi yang jujur membangun ikatan yang kuat."}, {"en": "Funny", "id": "Lucu / Menghibur", "ipa": "/ˈfʌni/", "pos": "Adjective", "sentence": "He told a funny joke that made us laugh.", "sentenceId": "Dia menceritakan lelucon lucu yang membuat kami tertawa."}, {"en": "Together", "id": "Bersama-sama", "ipa": "/təˈɡɛðər/", "pos": "Adverb", "sentence": "We overcome difficulties together.", "sentenceId": "Kita mengatasi kesulitan bersama-sama."}, {"en": "Neighbor", "id": "Tetangga", "ipa": "/ˈneɪbər/", "pos": "Noun", "sentence": "Our neighbor brought us cookies.", "sentenceId": "Tetangga kami membawakan kami kue kering."}, {"en": "Colleague", "id": "Rekan kerja", "ipa": "/ˈkɑːliːɡ/", "pos": "Noun", "sentence": "I had coffee with my colleague.", "sentenceId": "Saya minum kopi bersama rekan kerja saya."}, {"en": "Relationship", "id": "Hubungan", "ipa": "/rɪˈleɪʃnʃɪp/", "pos": "Noun", "sentence": "Good communication builds strong relationships.", "sentenceId": "Komunikasi yang baik membangun hubungan yang kokoh."}, {"en": "Polite", "id": "Sopan", "ipa": "/pəˈlaɪt/", "pos": "Adjective", "sentence": "Always use polite words with elders.", "sentenceId": "Selalu gunakan kata-kata sopan kepada orang yang lebih tua."}, {"en": "Hardworking", "id": "Pekerja keras", "ipa": "/ˌhɑːrdˈwɜːrkɪŋ/", "pos": "Adjective", "sentence": "He is a hardworking young man.", "sentenceId": "Dia adalah pemuda yang pekerja keras."}]}, {"id": "unit_7", "number": 7, "title": "Karir, Pekerjaan & Kantor", "englishTitle": "Career & Office", "description": "Kuasai profesi modern, kosakata rapat, email bisnis, dan wawancara kerja.", "color": "#2B70C9", "colorDark": "#1E4F91", "guidebook": {"summary": "Di dunia profesional bahasa Inggris, gunakan ungkapan resmi seperti 'Regarding our meeting...', 'Please find attached...', dan 'I look forward to your reply.'", "grammarTips": [{"title": "Menjelaskan Profesi", "explanation": "Gunakan artikel 'a' atau 'an': 'I am a software engineer', 'She is an accountant'."}, {"title": "Menyatakan Keahlian", "explanation": "Gunakan pola 'good at + Verb-ing': 'He is good at solving complex problems'."}], "keyPhrases": [{"en": "What do you do for a living?", "id": "Apa pekerjaan Anda?"}, {"en": "I sent the project report via email.", "id": "Saya sudah mengirim laporan proyek lewat email."}, {"en": "The meeting is scheduled at 10 AM.", "id": "Rapat dijadwalkan pukul 10 pagi."}, {"en": "We need to meet the project deadline.", "id": "Kita harus memenuhi tenggat waktu proyek."}]}, "vocab": [{"en": "Job", "id": "Pekerjaan", "ipa": "/dʒɑːb/", "pos": "Noun", "sentence": "He found a new job as a developer.", "sentenceId": "Dia mendapatkan pekerjaan baru sebagai pengembang."}, {"en": "Profession", "id": "Profesi", "ipa": "/prəˈfɛʃn/", "pos": "Noun", "sentence": "Teaching is a noble profession.", "sentenceId": "Mengajar adalah profesi yang mulia."}, {"en": "Teacher", "id": "Guru", "ipa": "/ˈtiːtʃər/", "pos": "Noun", "sentence": "The science teacher conducted an experiment.", "sentenceId": "Guru IPA itu memimpin sebuah eksperimen."}, {"en": "Doctor", "id": "Dokter", "ipa": "/ˈdɑːktər/", "pos": "Noun", "sentence": "The doctor examined the patient carefully.", "sentenceId": "Dokter memeriksa pasien itu dengan cermat."}, {"en": "Nurse", "id": "Perawat", "ipa": "/nɜːrs/", "pos": "Noun", "sentence": "The nurse measured my blood pressure.", "sentenceId": "Perawat mengukur tekanan darah saya."}, {"en": "Engineer", "id": "Insinyur / Teknisi", "ipa": "/ˌɛndʒɪˈnɪr/", "pos": "Noun", "sentence": "Civil engineers design bridges and roads.", "sentenceId": "Insinyur sipil merancang jembatan dan jalan."}, {"en": "Manager", "id": "Manajer", "ipa": "/ˈmænɪdʒər/", "pos": "Noun", "sentence": "The branch manager approved our proposal.", "sentenceId": "Manajer cabang menyetujui proposal kami."}, {"en": "Programmer", "id": "Programmer", "ipa": "/ˈproʊɡræmər/", "pos": "Noun", "sentence": "The programmer wrote clean Python code.", "sentenceId": "Programmer itu menulis kode Python yang rapi."}, {"en": "Office", "id": "Kantor", "ipa": "/ˈɔːfɪs/", "pos": "Noun", "sentence": "Our headquarters office is located in downtown.", "sentenceId": "Kantor pusat kami berlokasi di pusat kota."}, {"en": "Meeting", "id": "Rapat kerja", "ipa": "/ˈmiːtɪŋ/", "pos": "Noun", "sentence": "We discussed strategy in the weekly meeting.", "sentenceId": "Kami mendiskusikan strategi di rapat mingguan."}, {"en": "Email", "id": "Surat elektronik", "ipa": "/ˈiːmeɪl/", "pos": "Noun", "sentence": "Reply to the client's email promptly.", "sentenceId": "Balaslah email klien dengan segera."}, {"en": "Project", "id": "Proyek", "ipa": "/ˈprɑːdʒɛkt/", "pos": "Noun", "sentence": "This digital marketing project is critical.", "sentenceId": "Proyek pemasaran digital ini sangat krusial."}, {"en": "Presentation", "id": "Presentasi", "ipa": "/ˌprɛznˈteɪʃn/", "pos": "Noun", "sentence": "Her slide presentation was very clear.", "sentenceId": "Presentasi slidenya sangat jelas dipahami."}, {"en": "Deadline", "id": "Tenggat waktu", "ipa": "/ˈdɛdlaɪn/", "pos": "Noun", "sentence": "The submission deadline is Friday afternoon.", "sentenceId": "Tenggat waktu pengumpulan adalah Jumat siang."}, {"en": "Salary", "id": "Gaji / Upah", "ipa": "/ˈsæləri/", "pos": "Noun", "sentence": "Employees receive their monthly salary on the 25th.", "sentenceId": "Karyawan menerima gaji bulanan pada tanggal 25."}, {"en": "Boss", "id": "Atasan", "ipa": "/bɔːs/", "pos": "Noun", "sentence": "My boss encourages continuous learning.", "sentenceId": "Atasan saya mendorong pembelajaran berkelanjutan."}, {"en": "Colleague", "id": "Rekan kerja", "ipa": "/ˈkɑːliːɡ/", "pos": "Noun", "sentence": "I collaborated with my colleagues effectively.", "sentenceId": "Saya bekerja sama dengan rekan kerja secara efektif."}, {"en": "Interview", "id": "Wawancara", "ipa": "/ˈɪntərvjuː/", "pos": "Noun", "sentence": "Practice common questions before the job interview.", "sentenceId": "Latihlah pertanyaan umum sebelum wawancara kerja."}, {"en": "Resume", "id": "Curriculum Vitae / Riwayat Hidup", "ipa": "/ˈrɛzəmeɪ/", "pos": "Noun", "sentence": "Tailor your resume for each job application.", "sentenceId": "Sesuaikan resume Anda untuk setiap lamaran kerja."}, {"en": "Experience", "id": "Pengalaman", "ipa": "/ɪkˈspɪriəns/", "pos": "Noun", "sentence": "She has five years of design experience.", "sentenceId": "Dia memiliki pengalaman desain selama lima tahun."}, {"en": "Career", "id": "Jenjang karir", "ipa": "/kəˈrɪr/", "pos": "Noun", "sentence": "He wants to build a successful career in AI.", "sentenceId": "Dia ingin membangun karir sukses di bidang AI."}, {"en": "Company", "id": "Perusahaan", "ipa": "/ˈkʌmpəni/", "pos": "Noun", "sentence": "The tech company has over five hundred staff.", "sentenceId": "Perusahaan teknologi itu memiliki lebih dari lima ratus staf."}, {"en": "Client", "id": "Klien", "ipa": "/ˈklaɪənt/", "pos": "Noun", "sentence": "Always listen attentively to client feedback.", "sentenceId": "Selalulah mendengarkan umpan balik klien dengan saksama."}, {"en": "Contract", "id": "Kontrak kerja", "ipa": "/ˈkɑːntrækt/", "pos": "Noun", "sentence": "Both parties signed the employment contract.", "sentenceId": "Kedua pihak menandatangani kontrak kerja."}, {"en": "Busy", "id": "Sibuk", "ipa": "/ˈbɪzi/", "pos": "Adjective", "sentence": "I am quite busy preparing the budget.", "sentenceId": "Saya cukup sibuk menyiapkan anggaran."}, {"en": "Success", "id": "Kesuksesan", "ipa": "/səkˈsɛs/", "pos": "Noun", "sentence": "Dedication is the secret to true success.", "sentenceId": "Dedikasi adalah rahasia menuju kesuksesan sejati."}, {"en": "Teamwork", "id": "Kerja sama tim", "ipa": "/ˈtiːmwɜːrk/", "pos": "Noun", "sentence": "Good teamwork makes big goals achievable.", "sentenceId": "Kerja sama tim yang baik membuat tujuan besar tercapai."}, {"en": "Report", "id": "Laporan", "ipa": "/rɪˈpɔːrt/", "pos": "Noun", "sentence": "The financial report showed positive growth.", "sentenceId": "Laporan keuangan menunjukkan pertumbuhan positif."}, {"en": "Professional", "id": "Profesional", "ipa": "/prəˈfɛʃənl/", "pos": "Adjective", "sentence": "Maintain a professional attitude at all times.", "sentenceId": "Pertahankan sikap profesional setiap saat."}, {"en": "Responsibility", "id": "Tanggung jawab", "ipa": "/rɪˌspɑːnsəˈbɪləti/", "pos": "Noun", "sentence": "Leading the team is a major responsibility.", "sentenceId": "Memimpin tim adalah sebuah tanggung jawab besar."}, {"en": "Schedule", "id": "Jadwal kerja", "ipa": "/ˈskɛdʒuːl/", "pos": "Noun", "sentence": "Let's check the team's schedule.", "sentenceId": "Mari periksa jadwal tim."}, {"en": "Salary", "id": "Gaji", "ipa": "/ˈsæləri/", "pos": "Noun", "sentence": "Employees receive their salary monthly.", "sentenceId": "Karyawan menerima gaji bulanan mereka."}, {"en": "Promotion", "id": "Kenaikan jabatan", "ipa": "/prəˈmoʊʃn/", "pos": "Noun", "sentence": "Congratulations on your recent promotion!", "sentenceId": "Selamat atas kenaikan jabatanmu baru-baru ini!"}, {"en": "Interview", "id": "Wawancara", "ipa": "/ˈɪntərvjuː/", "pos": "Noun", "sentence": "Prepare well for the job interview.", "sentenceId": "Bersiaplah dengan baik untuk wawancara kerja."}, {"en": "Contract", "id": "Kontrak kerja", "ipa": "/ˈkɑːntrækt/", "pos": "Noun", "sentence": "Read the employment contract carefully.", "sentenceId": "Bacalah kontrak kerja dengan teliti."}]}, {"id": "unit_8", "number": 8, "title": "Emosi, Perasaan & Kesehatan", "englishTitle": "Emotions & Health", "description": "Kuasai ungkapan perasaan emosional, keluhan sakit fisik, dan konsultasi kesehatan.", "color": "#E056FD", "colorDark": "#BE2EDD", "guidebook": {"summary": "Untuk menyatakan kondisi emosi atau fisik, gunakan pola 'I feel...' atau 'I have a...'. Contoh: 'I have a headache' atau 'I feel dizzy'.", "grammarTips": [{"title": "Menyatakan Keluhan Sakit", "explanation": "Gunakan 'have a + sakit': have a fever, have a cold, have a sore throat, have a stomachache."}, {"title": "Memberikan Saran Kesehatan", "explanation": "Gunakan 'You should + Verb': 'You should take medicine and drink warm water'."}], "keyPhrases": [{"en": "I am feeling very happy today.", "id": "Saya merasa sangat bahagia hari ini."}, {"en": "I have a terrible headache.", "id": "Saya mengalami sakit kepala yang parah."}, {"en": "You should take some rest and sleep.", "id": "Kamu sebaiknya beristirahat dan tidur."}, {"en": "Get well soon, my friend!", "id": "Semoga lekas sembuh, temanku!"}]}, "vocab": [{"en": "Happy", "id": "Bahagia / Senang", "ipa": "/ˈhæpi/", "pos": "Adjective", "sentence": "She was so happy to pass the exam.", "sentenceId": "Dia sangat bahagia berhasil lulus ujian."}, {"en": "Sad", "id": "Sedih", "ipa": "/sæd/", "pos": "Adjective", "sentence": "Don't feel sad, things will get better.", "sentenceId": "Jangan merasa sedih, segalanya akan membaik."}, {"en": "Angry", "id": "Marah", "ipa": "/ˈæŋɡri/", "pos": "Adjective", "sentence": "Take deep breaths when you feel angry.", "sentenceId": "Tarik napas dalam-dalam saat kamu merasa marah."}, {"en": "Excited", "id": "Bersemangat / Antusias", "ipa": "/ɪkˈsaɪtɪd/", "pos": "Adjective", "sentence": "The children are excited about the holiday trip.", "sentenceId": "Anak-anak sangat bersemangat tentang perjalanan liburan."}, {"en": "Tired", "id": "Lelah / Capek", "ipa": "/ˈtaɪərd/", "pos": "Adjective", "sentence": "I am too tired to go out tonight.", "sentenceId": "Saya terlalu lelah untuk pergi keluar malam ini."}, {"en": "Exhausted", "id": "Sangat lelah", "ipa": "/ɪɡˈzɔːstɪd/", "pos": "Adjective", "sentence": "Running a marathon leaves you exhausted.", "sentenceId": "Berlari maraton membuatmu sangat kelelahan."}, {"en": "Sick", "id": "Sakit", "ipa": "/sɪk/", "pos": "Adjective", "sentence": "He stayed home because he felt sick.", "sentenceId": "Dia tinggal di rumah karena merasa sakit."}, {"en": "Healthy", "id": "Sehat bugar", "ipa": "/ˈhɛlθi/", "pos": "Adjective", "sentence": "Eating vegetables keeps your body healthy.", "sentenceId": "Makan sayur membuat tubuhmu tetap sehat."}, {"en": "Fever", "id": "Demam", "ipa": "/ˈfiːvər/", "pos": "Noun", "sentence": "Drink lots of fluid if you have a fever.", "sentenceId": "Minumlah banyak cairan jika kamu mengalami demam."}, {"en": "Headache", "id": "Sakit kepala", "ipa": "/ˈhɛdeɪk/", "pos": "Noun", "sentence": "Bright screens can cause a headache.", "sentenceId": "Layar yang terlalu terang bisa memicu sakit kepala."}, {"en": "Stomachache", "id": "Sakit perut", "ipa": "/ˈstʌməkeɪk/", "pos": "Noun", "sentence": "Spicy food gave him a stomachache.", "sentenceId": "Makanan pedas itu membuatnya sakit perut."}, {"en": "Cough", "id": "Batuk", "ipa": "/kɔːf/", "pos": "Noun", "sentence": "Warm honey tea helps soothe a dry cough.", "sentenceId": "Teh madu hangat membantu meredakan batuk kering."}, {"en": "Flu", "id": "Flu / Pilek", "ipa": "/fluː/", "pos": "Noun", "sentence": "Wear a mask to avoid catching the flu.", "sentenceId": "Pakailah masker agar tidak tertular flu."}, {"en": "Medicine", "id": "Obat-obatan", "ipa": "/ˈmɛdsn/", "pos": "Noun", "sentence": "Take the prescribed medicine after meals.", "sentenceId": "Minumlah obat yang diresepkan setelah makan."}, {"en": "Clinic", "id": "Klinik kesehatan", "ipa": "/ˈklɪnɪk/", "pos": "Noun", "sentence": "The community clinic is open 24 hours.", "sentenceId": "Klinik masyarakat itu buka 24 jam."}, {"en": "Rest", "id": "Istirahat", "ipa": "/rɛst/", "pos": "Noun", "sentence": "Adequate rest is crucial for recovery.", "sentenceId": "Istirahat yang cukup sangat krusial bagi pemulihan."}, {"en": "Strong", "id": "Kuat", "ipa": "/strɔːŋ/", "pos": "Adjective", "sentence": "Regular workouts make your muscles strong.", "sentenceId": "Olahraga teratur membuat ototmu kuat."}, {"en": "Weak", "id": "Lemah", "ipa": "/wiːk/", "pos": "Adjective", "sentence": "He felt weak after fasting all day.", "sentenceId": "Dia merasa lemah setelah berpuasa seharian."}, {"en": "Nervous", "id": "Gugup / Cemas", "ipa": "/ˈnɜːrvəs/", "pos": "Adjective", "sentence": "It is normal to feel nervous before a speech.", "sentenceId": "Wajar merasa gugup sebelum berpidato."}, {"en": "Relaxed", "id": "Rileks / Santai", "ipa": "/rɪˈlækst/", "pos": "Adjective", "sentence": "Listening to jazz makes me feel relaxed.", "sentenceId": "Mendengarkan jazz membuat saya merasa rileks."}, {"en": "Confused", "id": "Bingung", "ipa": "/kənˈfjuːzd/", "pos": "Adjective", "sentence": "I am confused by these tricky directions.", "sentenceId": "Saya bingung dengan petunjuk arah yang rumit ini."}, {"en": "Surprised", "id": "Terkejut", "ipa": "/sərˈpraɪzd/", "pos": "Adjective", "sentence": "She was surprised by the birthday party.", "sentenceId": "Dia terkejut oleh pesta ulang tahun tersebut."}, {"en": "Bored", "id": "Bosan", "ipa": "/bɔːrd/", "pos": "Adjective", "sentence": "Read an inspiring book when you are bored.", "sentenceId": "Bacalah buku yang menginspirasi saat kamu bosan."}, {"en": "Pain", "id": "Rasa sakit / Nyeri", "ipa": "/peɪn/", "pos": "Noun", "sentence": "Tell the doctor where the pain is located.", "sentenceId": "Beri tahu dokter di mana letak rasa sakitnya."}, {"en": "Advice", "id": "Nasihat", "ipa": "/ədˈvaɪs/", "pos": "Noun", "sentence": "Follow the doctor's health advice.", "sentenceId": "Ikutilah nasihat kesehatan dari dokter."}, {"en": "Heart", "id": "Jantung", "ipa": "/hɑːrt/", "pos": "Noun", "sentence": "Cardio exercises improve heart health.", "sentenceId": "Olahraga kardio meningkatkan kesehatan jantung."}, {"en": "Body", "id": "Tubuh", "ipa": "/ˈbɑːdi/", "pos": "Noun", "sentence": "Drink water to hydrate your body.", "sentenceId": "Minumlah air untuk menghidrasi tubuhmu."}, {"en": "Sleepy", "id": "Mengantuk", "ipa": "/ˈsliːpi/", "pos": "Adjective", "sentence": "I feel sleepy after the heavy lunch.", "sentenceId": "Saya merasa mengantuk setelah makan siang berat."}, {"en": "Calm", "id": "Tenang", "ipa": "/kɑːm/", "pos": "Adjective", "sentence": "Meditation helps you keep a calm mind.", "sentenceId": "Meditasi membantumu menjaga pikiran tetap tenang."}, {"en": "Energetic", "id": "Penuh energi", "ipa": "/ˌɛnərˈdʒɛtɪk/", "pos": "Adjective", "sentence": "A good breakfast makes you energetic all day.", "sentenceId": "Sarapan yang baik membuatmu penuh energi sepanjang hari."}, {"en": "Emergency", "id": "Darurat", "ipa": "/ɪˈmɜːrdʒənsi/", "pos": "Noun", "sentence": "Dial nine-one-one in an emergency.", "sentenceId": "Hubungi nomor darurat saat genting."}, {"en": "Medicine", "id": "Obat", "ipa": "/ˈmɛdsn/", "pos": "Noun", "sentence": "Take your medicine after eating.", "sentenceId": "Minumlah obatmu setelah makan."}, {"en": "Nurse", "id": "Perawat", "ipa": "/nɜːrs/", "pos": "Noun", "sentence": "The hospital nurse was kind.", "sentenceId": "Perawat rumah sakit itu sangat ramah."}, {"en": "Recover", "id": "Sembuh / Pulih", "ipa": "/rɪˈkʌvər/", "pos": "Verb", "sentence": "He recovered quickly from the cold.", "sentenceId": "Dia sembuh dengan cepat dari pileknya."}, {"en": "Pain", "id": "Rasa nyeri / Sakit", "ipa": "/peɪn/", "pos": "Noun", "sentence": "Tell the doctor where the pain is.", "sentenceId": "Beri tahu dokter di mana letak nyerinya."}]}, {"id": "unit_9", "number": 9, "title": "Hobi, Minat & Cuaca", "englishTitle": "Hobbies & Weather", "description": "Kuasai kegemaran waktu luang, ramalan cuaca, musim, dan rencana liburan.", "color": "#F0932B", "colorDark": "#D35400", "guidebook": {"summary": "Untuk membicarakan hobi, gunakan pola 'I like + Verb-ing' (contoh: I like playing football). Untuk cuaca, gunakan 'It is sunny / rainy / cloudy'.", "grammarTips": [{"title": "Gerunds setelah Like / Love / Enjoy", "explanation": "Gunakan kata kerja -ing setelah kata-kata kesukaan: 'I enjoy reading novels', 'She loves cooking'."}, {"title": "Membicarakan Cuaca", "explanation": "Gunakan 'It is + Adjective': 'It is hot today', 'It was rainy yesterday'."}], "keyPhrases": [{"en": "What do you like to do in your free time?", "id": "Apa yang suka kamu lakukan di waktu luang?"}, {"en": "My favorite hobby is playing acoustic guitar.", "id": "Hobi favorit saya adalah bermain gitar akustik."}, {"en": "The weather is sunny and pleasant today.", "id": "Cuacanya cerah dan menyenangkan hari ini."}, {"en": "Don't forget your umbrella, it might rain.", "id": "Jangan lupa payungmu, mungkin akan hujan."}]}, "vocab": [{"en": "Reading", "id": "Membaca", "ipa": "/ˈriːdɪŋ/", "pos": "Noun", "sentence": "Reading books expands your vocabulary.", "sentenceId": "Membaca buku memperluas kosakatamu."}, {"en": "Swimming", "id": "Berenang", "ipa": "/ˈswɪmɪŋ/", "pos": "Noun", "sentence": "Swimming is great for your whole body.", "sentenceId": "Berenang sangat bagus untuk seluruh tubuhmu."}, {"en": "Cooking", "id": "Memasak", "ipa": "/ˈkʊkɪŋ/", "pos": "Noun", "sentence": "Cooking dinner together is fun.", "sentenceId": "Memasak makan malam bersama sangat menyenangkan."}, {"en": "Playing guitar", "id": "Bermain gitar", "ipa": "/ˈpleɪɪŋ ɡɪˈtɑːr/", "pos": "Phrase", "sentence": "He practices playing guitar every evening.", "sentenceId": "Dia berlatih bermain gitar setiap malam."}, {"en": "Traveling", "id": "Bepergian / Wisata", "ipa": "/ˈtrævlɪŋ/", "pos": "Noun", "sentence": "Traveling broadens your worldview.", "sentenceId": "Bepergian memperluas pandangan duniamu."}, {"en": "Photography", "id": "Fotografi", "ipa": "/fəˈtɑːɡrəfi/", "pos": "Noun", "sentence": "Nature photography requires patience.", "sentenceId": "Fotografi alam membutuhkan kesabaran."}, {"en": "Music", "id": "Musik", "ipa": "/ˈmjuːzɪk/", "pos": "Noun", "sentence": "Listening to music lifts my mood.", "sentenceId": "Mendengarkan musik meningkatkan suasana hatiku."}, {"en": "Movie", "id": "Film", "ipa": "/ˈmuːvi/", "pos": "Noun", "sentence": "Let's watch an action movie tonight.", "sentenceId": "Ayo kita menonton film laga malam ini."}, {"en": "Painting", "id": "Melukis", "ipa": "/ˈpeɪntɪŋ/", "pos": "Noun", "sentence": "Watercolor painting is her favorite art.", "sentenceId": "Melukis cat air adalah seni favoritnya."}, {"en": "Gaming", "id": "Bermain game", "ipa": "/ˈɡeɪmɪŋ/", "pos": "Noun", "sentence": "Casual gaming helps unwind on weekends.", "sentenceId": "Bermain game santai membantu melepas penat di akhir pekan."}, {"en": "Sunny", "id": "Cerah berawan", "ipa": "/ˈsʌni/", "pos": "Adjective", "sentence": "It is a sunny morning for jogging.", "sentenceId": "Ini adalah pagi yang cerah untuk lari santai."}, {"en": "Rainy", "id": "Hujan lebat", "ipa": "/ˈreɪni/", "pos": "Adjective", "sentence": "Stay indoors during rainy afternoons.", "sentenceId": "Tetaplah di dalam rumah saat sore hari hujan."}, {"en": "Cloudy", "id": "Berawan mendung", "ipa": "/ˈklaʊdi/", "pos": "Adjective", "sentence": "The sky turned cloudy before the storm.", "sentenceId": "Langit menjadi berawan mendung sebelum badai."}, {"en": "Windy", "id": "Berangin kencang", "ipa": "/ˈwɪndi/", "pos": "Adjective", "sentence": "It is windy near the mountain top.", "sentenceId": "Angin bertiup kencang di dekat puncak gunung."}, {"en": "Warm", "id": "Hangat", "ipa": "/wɔːrm/", "pos": "Adjective", "sentence": "Wear a warm jacket during winter.", "sentenceId": "Kenakan jaket hangat selama musim dingin."}, {"en": "Cold", "id": "Dingin", "ipa": "/koʊld/", "pos": "Adjective", "sentence": "The night air in the village is cold.", "sentenceId": "Udara malam di desa sangat dingin."}, {"en": "Umbrella", "id": "Payung", "ipa": "/ʌmˈbrɛlə/", "pos": "Noun", "sentence": "Bring an umbrella just in case it rains.", "sentenceId": "Bawalah payung untuk berjaga-jaga jika hujan."}, {"en": "Summer", "id": "Musim panas", "ipa": "/ˈsʌmər/", "pos": "Noun", "sentence": "Summer is the ideal time for beach vacations.", "sentenceId": "Musim panas adalah waktu ideal untuk liburan pantai."}, {"en": "Winter", "id": "Musim dingin", "ipa": "/ˈwɪntər/", "pos": "Noun", "sentence": "Snow falls heavily in European winters.", "sentenceId": "Salju turun lebat pada musim dingin di Eropa."}, {"en": "Spring", "id": "Musim semi", "ipa": "/sprɪŋ/", "pos": "Noun", "sentence": "Flowers bloom vibrantly in spring.", "sentenceId": "Bunga-bunga bermekaran indah di musim semi."}, {"en": "Autumn", "id": "Musim gugur", "ipa": "/ˈɔːtəm/", "pos": "Noun", "sentence": "Golden leaves fall to the ground in autumn.", "sentenceId": "Dedaunan emas berguguran ke tanah di musim gugur."}, {"en": "Vacation", "id": "Liburan", "ipa": "/veɪˈkeɪʃn/", "pos": "Noun", "sentence": "We are planning a vacation to Bali.", "sentenceId": "Kami sedang merencanakan liburan ke Bali."}, {"en": "Beach", "id": "Pantai", "ipa": "/biːtʃ/", "pos": "Noun", "sentence": "Walking along the sandy beach is relaxing.", "sentenceId": "Berjalan di sepanjang pantai berpasir sangat menenangkan."}, {"en": "Mountain", "id": "Pegunungan", "ipa": "/ˈmaʊntn/", "pos": "Noun", "sentence": "The mountain view at sunrise is breathtaking.", "sentenceId": "Pemandangan gunung saat matahari terbit sangat menakjubkan."}, {"en": "Relax", "id": "Bersantai", "ipa": "/rɪˈlæks/", "pos": "Verb", "sentence": "Take a weekend break to relax your mind.", "sentenceId": "Ambillah jeda akhir pekan untuk merelakskan pikiranmu."}, {"en": "Outdoor", "id": "Luar ruangan", "ipa": "/ˈaʊtdɔːr/", "pos": "Adjective", "sentence": "Kids love participating in outdoor activities.", "sentenceId": "Anak-anak suka mengikuti kegiatan luar ruangan."}, {"en": "Camping", "id": "Berkemah", "ipa": "/ˈkæmpɪŋ/", "pos": "Noun", "sentence": "We pitched our tents on the camping ground.", "sentenceId": "Kami mendirikan tenda di bumi perkemahan."}, {"en": "Exercise", "id": "Olahraga", "ipa": "/ˈɛksərsaɪz/", "pos": "Noun", "sentence": "Daily exercise strengthens your immune system.", "sentenceId": "Olahraga setiap hari memperkuat sistem imunmu."}, {"en": "Forecast", "id": "Prakiraan cuaca", "ipa": "/ˈfɔːrkæst/", "pos": "Noun", "sentence": "The weather forecast predicts sunny skies.", "sentenceId": "Prakiraan cuaca memprediksi langit cerah."}, {"en": "Enjoy", "id": "Menikmati", "ipa": "/ɪnˈdʒɔɪ/", "pos": "Verb", "sentence": "Enjoy every moment of your journey.", "sentenceId": "Nikmatilah setiap momen dalam perjalananmu."}, {"en": "Season", "id": "Musim", "ipa": "/ˈsiːzn/", "pos": "Noun", "sentence": "Autumn is my favorite season.", "sentenceId": "Musim gugur adalah musim favorit saya."}, {"en": "Storm", "id": "Badai", "ipa": "/stɔːrm/", "pos": "Noun", "sentence": "A violent storm hit the coastline.", "sentenceId": "Badai dahsyat menerjang garis pantai."}, {"en": "Mountain", "id": "Gunung", "ipa": "/ˈmaʊntn/", "pos": "Noun", "sentence": "They hiked up the highest mountain.", "sentenceId": "Mereka mendaki gunung tertinggi itu."}, {"en": "River", "id": "Sungai", "ipa": "/ˈrɪvər/", "pos": "Noun", "sentence": "Clean rivers support diverse wildlife.", "sentenceId": "Sungai yang bersih mendukung beragam satwa liar."}, {"en": "Forest", "id": "Hutan", "ipa": "/ˈfɔːrɪst/", "pos": "Noun", "sentence": "Tropical rainforests are full of life.", "sentenceId": "Hutan hujan tropis penuh dengan kehidupan."}]}, {"id": "unit_10", "number": 10, "title": "Idiom & Ungkapan Populer", "englishTitle": "Idioms & Expressions", "description": "Kuasai ungkapan kiasan bahasa Inggris yang sering dipakai oleh penutur asli.", "color": "#6AB04C", "colorDark": "#4A8034", "guidebook": {"summary": "Idiom adalah ungkapan yang artinya tidak bisa diterjemahkan kata demi kata. Mempelajari idiom membuat kemampuan bahasa Inggrismu terdengar 100% natural seperti native speaker!", "grammarTips": [{"title": "Memahami Makna Kiasan", "explanation": "Jangan artikan 'piece of cake' sebagai sepotong kue literal; artinya adalah sesuatu yang 'sangat mudah'."}, {"title": "Kapan Menggunakan Idiom", "explanation": "Idiom sangat bagus digunakan dalam obrolan santai, film, dan percakapan sehari-hari."}], "keyPhrases": [{"en": "Don't worry, the exam is a piece of cake!", "id": "Jangan khawatir, ujiannya sangat mudah sekali!"}, {"en": "Break a leg on your big presentation today!", "id": "Semoga sukses besar untuk presentasi besarmu hari ini!"}, {"en": "I'm feeling a bit under the weather.", "id": "Saya merasa kurang enak badan."}, {"en": "Let's call it a day and continue tomorrow.", "id": "Mari sudahi kerjaan hari ini dan lanjutkan besok."}]}, "vocab": [{"en": "Piece of cake", "id": "Sangat mudah sekali", "ipa": "/piːs əv keɪk/", "pos": "Idiom", "sentence": "That math test was a piece of cake.", "sentenceId": "Tes matematika itu sangat mudah sekali."}, {"en": "Break a leg", "id": "Semoga sukses besar", "ipa": "/breɪk ə lɛɡ/", "pos": "Idiom", "sentence": "Break a leg at your musical audition!", "sentenceId": "Semoga sukses besar di audisi musikmu!"}, {"en": "Under the weather", "id": "Kurang enak badan", "ipa": "/ˈʌndər ðə ˈwɛðər/", "pos": "Idiom", "sentence": "I am feeling under the weather today.", "sentenceId": "Saya merasa kurang enak badan hari ini."}, {"en": "Call it a day", "id": "Menyudahi kerja hari ini", "ipa": "/kɔːl ɪt ə deɪ/", "pos": "Idiom", "sentence": "We finished the task, let's call it a day.", "sentenceId": "Kita sudah selesai tugas, mari sudahi kerja hari ini."}, {"en": "Hit the books", "id": "Belajar sangat keras", "ipa": "/hɪt ðə bʊks/", "pos": "Idiom", "sentence": "Final exams are near, time to hit the books.", "sentenceId": "Ujian akhir sudah dekat, saatnya belajar sangat keras."}, {"en": "Once in a blue moon", "id": "Sangat jarang terjadi", "ipa": "/wʌns ɪn ə bluː muːn/", "pos": "Idiom", "sentence": "He only visits us once in a blue moon.", "sentenceId": "Dia hanya mengunjungi kami sangat jarang sekali."}, {"en": "Spill the beans", "id": "Membocorkan rahasia", "ipa": "/spɪl ðə biːnz/", "pos": "Idiom", "sentence": "Don't spill the beans about the surprise party.", "sentenceId": "Jangan membocorkan rahasia tentang pesta kejutan itu."}, {"en": "Bite the bullet", "id": "Menghadapi situasi sulit dengan tabah", "ipa": "/baɪt ðə ˈbʊlɪt/", "pos": "Idiom", "sentence": "I had to bite the bullet and pay the fine.", "sentenceId": "Saya harus tabah menghadapi dan membayar denda itu."}, {"en": "Cost an arm and a leg", "id": "Sangat amat mahal", "ipa": "/kɔːst ən ɑːrm ənd ə lɛɡ/", "pos": "Idiom", "sentence": "That luxury sports car costs an arm and a leg.", "sentenceId": "Mobil sport mewah itu sangat amat mahal harganya."}, {"en": "No pain no gain", "id": "Tidak ada hasil tanpa kerja keras", "ipa": "/noʊ peɪn noʊ ɡeɪn/", "pos": "Idiom", "sentence": "Keep training hard, no pain no gain!", "sentenceId": "Teruslah berlatih keras, tak ada hasil tanpa kerja keras!"}, {"en": "See eye to eye", "id": "Sepemikiran / Setuju", "ipa": "/siː aɪ tuː aɪ/", "pos": "Idiom", "sentence": "My partner and I see eye to eye on business.", "sentenceId": "Rekan saya dan saya sepemikiran dalam urusan bisnis."}, {"en": "Better late than never", "id": "Lebih baik terlambat daripada tidak", "ipa": "/ˈbɛtər leɪt ðæn ˈnɛvər/", "pos": "Idiom", "sentence": "You finally submitted the project, better late than never.", "sentenceId": "Kamu akhirnya mengumpulkan proyek itu, lebih baik terlambat daripada tidak."}, {"en": "Time flies", "id": "Waktu berlalu begitu cepat", "ipa": "/taɪm flaɪz/", "pos": "Idiom", "sentence": "Time flies when you are having fun with friends.", "sentenceId": "Waktu berlalu sangat cepat saat bersenang-senang dengan teman."}, {"en": "Out of the blue", "id": "Tiba-tiba tanpa aba-aba", "ipa": "/aʊt əv ðə bluː/", "pos": "Idiom", "sentence": "She called me out of the blue after five years.", "sentenceId": "Dia menelepon saya tiba-tiba setelah lima tahun."}, {"en": "In a nutshell", "id": "Secara ringkas", "ipa": "/ɪn ə ˈnʌtʃɛl/", "pos": "Idiom", "sentence": "In a nutshell, we achieved our monthly targets.", "sentenceId": "Secara ringkas, kita mencapai target bulanan kita."}, {"en": "Keep in touch", "id": "Tetap saling kontak", "ipa": "/kiːp ɪn tʌtʃ/", "pos": "Phrase", "sentence": "Let's keep in touch through WhatsApp.", "sentenceId": "Mari tetap saling kontak lewat WhatsApp."}, {"en": "As soon as possible", "id": "Secepat mungkin", "ipa": "/æz suːn æz ˈpɑːsəbl/", "pos": "Phrase", "sentence": "Please reply to my message as soon as possible.", "sentenceId": "Tolong balas pesan saya secepat mungkin."}, {"en": "Fingers crossed", "id": "Semoga berhasil", "ipa": "/ˈfɪŋɡərz krɔːst/", "pos": "Phrase", "sentence": "Keep your fingers crossed for good exam results.", "sentenceId": "Semoga berhasil mendapatkan hasil ujian yang bagus."}, {"en": "Up to you", "id": "Terserah padamu", "ipa": "/ʌp tuː juː/", "pos": "Phrase", "sentence": "Dinner choices are completely up to you.", "sentenceId": "Pilihan makan malam sepenuhnya terserah padamu."}, {"en": "Make up your mind", "id": "Ambil keputusanmu", "ipa": "/meɪk ʌp jʊər maɪnd/", "pos": "Phrase", "sentence": "You need to make up your mind quickly.", "sentenceId": "Kamu harus segera mengambil keputusanmu."}, {"en": "By the way", "id": "Omong-omong", "ipa": "/baɪ ðə weɪ/", "pos": "Phrase", "sentence": "By the way, did you see my notebook?", "sentenceId": "Omong-omong, apakah kamu melihat buku catatan saya?"}, {"en": "In the same boat", "id": "Dalam nasib yang sama", "ipa": "/ɪn ðə seɪm boʊt/", "pos": "Idiom", "sentence": "We are all in the same boat during difficult times.", "sentenceId": "Kita semua berada dalam nasib yang sama di masa sulit."}, {"en": "Hit the road", "id": "Memulai perjalanan", "ipa": "/hɪt ðə roʊd/", "pos": "Idiom", "sentence": "It is getting late, let's hit the road now.", "sentenceId": "Sudah semakin larut, ayo kita mulai perjalanan sekarang."}, {"en": "Beat around the bush", "id": "Bicara berbelit-belit", "ipa": "/biːt əˈraʊnd ðə bʊʃ/", "pos": "Idiom", "sentence": "Stop beating around the bush and tell the truth.", "sentenceId": "Berhentilah bicara berbelit-belit dan katakan yang sebenarnya."}, {"en": "Burn the midnight oil", "id": "Belajar/bekerja larut malam", "ipa": "/bɜːrn ðə ˈmɪdnaɪt ɔɪl/", "pos": "Idiom", "sentence": "Students burn the midnight oil before exams.", "sentenceId": "Para siswa belajar larut malam sebelum ujian."}, {"en": "Miss the boat", "id": "Kehilangan kesempatan emas", "ipa": "/mɪs ðə boʊt/", "pos": "Idiom", "sentence": "Apply now before you miss the boat on discounts.", "sentenceId": "Daftarlah sekarang sebelum kamu kehilangan kesempatan diskon."}, {"en": "Easy does it", "id": "Lakukan perlahan dan hati-hati", "ipa": "/ˈiːzi dʌz ɪt/", "pos": "Idiom", "sentence": "Easy does it while lifting heavy furniture.", "sentenceId": "Lakukan perlahan dan hati-hati saat mengangkat perabot berat."}, {"en": "On the same page", "id": "Memiliki pemahaman yang sama", "ipa": "/ɑːn ðə seɪm peɪdʒ/", "pos": "Idiom", "sentence": "Let's make sure our team is on the same page.", "sentenceId": "Mari pastikan tim kita memiliki pemahaman yang sama."}, {"en": "Take it easy", "id": "Bawa santai / Tenanglah", "ipa": "/teɪk ɪt ˈiːzi/", "pos": "Phrase", "sentence": "Take it easy and enjoy your weekend.", "sentenceId": "Bawa santai dan nikmati akhir pekanmu."}, {"en": "Best of both worlds", "id": "Keuntungan ganda", "ipa": "/bɛst əv boʊθ wɜːrldz/", "pos": "Idiom", "sentence": "Working remotely offers the best of both worlds.", "sentenceId": "Bekerja jarak jauh menawarkan keuntungan ganda."}, {"en": "No pain no gain", "id": "Tak ada hasil tanpa kerja keras", "ipa": "/noʊ peɪn noʊ ɡeɪn/", "pos": "Idiom", "sentence": "Fitness requires dedication: no pain no gain.", "sentenceId": "Kebugaran butuh dedikasi: tak ada hasil tanpa kerja keras."}, {"en": "Cutting corners", "id": "Mengambil jalan pintas yang buruk", "ipa": "/ˈkʌtɪŋ ˈkɔːrnərz/", "pos": "Idiom", "sentence": "Never cut corners when it comes to safety.", "sentenceId": "Jangan pernah mengambil jalan pintas jika menyangkut keselamatan."}, {"en": "Cry over spilled milk", "id": "Menyesali hal yang sudah berlalu", "ipa": "/kraɪ ˈoʊvər spɪld mɪlk/", "pos": "Idiom", "sentence": "It is done, do not cry over spilled milk.", "sentenceId": "Hal itu sudah terjadi, jangan sesali hal yang sudah berlalu."}, {"en": "Blessing in disguise", "id": "Hikmah tersembunyi di balik musibah", "ipa": "/ˈblɛsɪŋ ɪn dɪsˈɡaɪz/", "pos": "Idiom", "sentence": "Losing that flight was a blessing in disguise.", "sentenceId": "Ketinggalan pesawat itu ternyata membawa hikmah tersembunyi."}, {"en": "So far so good", "id": "Sejauh ini semuanya berjalan baik", "ipa": "/soʊ fɑːr soʊ ɡʊd/", "pos": "Phrase", "sentence": "How is your new project? So far so good!", "sentenceId": "Bagaimana proyek barumu? Sejauh ini semuanya berjalan baik!"}]}, {"id": "unit_11", "number": 11, "title": "Wisata, Hotel & Bandara", "englishTitle": "Travel, Tourism, Hotel & Airport", "description": "Lakukan check-in tiket, navigasi bandara internasional, dan reservasi hotel.", "color": "#F97316", "colorDark": "#C2410C", "guidebook": {"summary": "Saat berada di bandara atau hotel internasional, kuasai istilah paspor, boarding pass, gerbang keberangkatan, dan tipe kamar. Gunakan kalimat sopan saat meminta bantuan petugas.", "grammarTips": [{"title": "Airport Expressions", "explanation": "Where is the boarding gate? What time does boarding start? Is my flight on schedule?"}, {"title": "Hotel Check-in", "explanation": "I have a reservation under the name Alex. Does the room include complimentary breakfast?"}], "keyPhrases": [{"en": "May I see your passport and boarding pass?", "id": "Bolehkah saya melihat paspor dan kartu naik pesawat Anda?"}, {"en": "Which gate is flight GA402 departing from?", "id": "Dari gerbang mana penerbangan GA402 diberangkatkan?"}, {"en": "I would like to check in for room 305.", "id": "Saya ingin melakukan check-in untuk kamar 305."}, {"en": "Have a safe and pleasant flight!", "id": "Semoga penerbangan Anda aman dan menyenangkan!"}]}, "vocab": [{"en": "Travel", "id": "Bepergian / Wisata", "ipa": "/ˈtrævl/", "pos": "Verb", "sentence": "I love to travel to new countries.", "sentenceId": "Saya suka bepergian ke negara baru."}, {"en": "Trip", "id": "Perjalanan", "ipa": "/trɪp/", "pos": "Noun", "sentence": "Have a fantastic trip to Bali!", "sentenceId": "Semoga perjalananmu ke Bali menyenangkan!"}, {"en": "Vacation", "id": "Liburan", "ipa": "/veɪˈkeɪʃn/", "pos": "Noun", "sentence": "We take an annual family vacation.", "sentenceId": "Kami mengambil liburan keluarga tahunan."}, {"en": "Passport", "id": "Paspor", "ipa": "/ˈpæspɔːrt/", "pos": "Noun", "sentence": "Keep your passport in a secure pocket.", "sentenceId": "Simpan paspormu di saku yang aman."}, {"en": "Visa", "id": "Visa kunjungan", "ipa": "/ˈviːzə/", "pos": "Noun", "sentence": "Make sure your tourist visa is valid.", "sentenceId": "Pastikan visa turismu masih berlaku."}, {"en": "Flight", "id": "Penerbangan", "ipa": "/flaɪt/", "pos": "Noun", "sentence": "Our international flight takes seven hours.", "sentenceId": "Penerbangan internasional kami memakan waktu tujuh jam."}, {"en": "Airplane", "id": "Pesawat terbang", "ipa": "/ˈɛərpleɪn/", "pos": "Noun", "sentence": "The airplane landed smoothly.", "sentenceId": "Pesawat terbang itu mendarat dengan mulus."}, {"en": "Ticket", "id": "Tiket perjalanan", "ipa": "/ˈtɪkɪt/", "pos": "Noun", "sentence": "Show your electronic plane ticket.", "sentenceId": "Tunjukkan tiket pesawat elektronikmu."}, {"en": "Boarding pass", "id": "Kartu naik pesawat", "ipa": "/ˈbɔːrdɪŋ pæs/", "pos": "Noun", "sentence": "Print your boarding pass at the kiosk.", "sentenceId": "Cetak kartu naik pesawatmu di kios mandiri."}, {"en": "Gate", "id": "Pintu gerbang bandara", "ipa": "/ɡeɪt/", "pos": "Noun", "sentence": "Proceed to boarding gate twelve.", "sentenceId": "Silakan menuju ke gerbang keberangkatan dua belas."}, {"en": "Luggage", "id": "Bagasi barang", "ipa": "/ˈlʌɡɪdʒ/", "pos": "Noun", "sentence": "Drop your heavy luggage at the counter.", "sentenceId": "Taruh bagasi beratmu di konter check-in."}, {"en": "Suitcase", "id": "Koper pakaian", "ipa": "/ˈsuːtkeɪs/", "pos": "Noun", "sentence": "Pack your suitcase with warm clothes.", "sentenceId": "Kemas kopermu dengan pakaian hangat."}, {"en": "Customs", "id": "Bea cukai", "ipa": "/ˈkʌstəmz/", "pos": "Noun", "sentence": "Declare duty-free goods at customs.", "sentenceId": "Laporkan barang bebas pajak di bea cukai."}, {"en": "Departure", "id": "Keberangkatan", "ipa": "/dɪˈpɑːrtʃər/", "pos": "Noun", "sentence": "The departure board shows on-time flights.", "sentenceId": "Papan keberangkatan menunjukkan penerbangan tepat waktu."}, {"en": "Arrival", "id": "Kedatangan", "ipa": "/əˈraɪvl/", "pos": "Noun", "sentence": "Meet me at the arrival hall.", "sentenceId": "Temui saya di aula kedatangan."}, {"en": "Delay", "id": "Keterlambatan / Tunda", "ipa": "/dɪˈleɪ/", "pos": "Noun", "sentence": "Due to storm, there is a one-hour delay.", "sentenceId": "Karena badai, ada penundaan satu jam."}, {"en": "Check-in", "id": "Pendaftaran masuk", "ipa": "/ˈtʃɛk ɪn/", "pos": "Noun", "sentence": "Complete online check-in twenty-four hours before.", "sentenceId": "Selesaikan check-in online dua puluh empat jam sebelumnya."}, {"en": "Check-out", "id": "Pendaftaran keluar", "ipa": "/ˈtʃɛk aʊt/", "pos": "Noun", "sentence": "Hotel check-out time is twelve noon.", "sentenceId": "Waktu check-out hotel adalah jam dua belas siang."}, {"en": "Reservation", "id": "Pemesanan tempat", "ipa": "/ˌrɛzərˈveɪʃn/", "pos": "Noun", "sentence": "I have a room reservation for three nights.", "sentenceId": "Saya memiliki reservasi kamar untuk tiga malam."}, {"en": "Room", "id": "Kamar", "ipa": "/ruːm/", "pos": "Noun", "sentence": "Our deluxe room has an ocean view.", "sentenceId": "Kamar mewah kami memiliki pemandangan laut."}, {"en": "Single room", "id": "Kamar satu orang", "ipa": "/ˈsɪŋɡl ruːm/", "pos": "Phrase", "sentence": "A single room is suitable for solo travelers.", "sentenceId": "Kamar single cocok untuk pelancong solo."}, {"en": "Double room", "id": "Kamar dua tempat tidur", "ipa": "/ˈdʌbl ruːm/", "pos": "Phrase", "sentence": "Book a double room for the couple.", "sentenceId": "Pesan kamar double untuk pasangan itu."}, {"en": "Key card", "id": "Kartu kunci kamar", "ipa": "/kiː kɑːrd/", "pos": "Noun", "sentence": "Tap your key card to open the room door.", "sentenceId": "Tempelkan kartu kunci untuk membuka pintu kamar."}, {"en": "Receptionist", "id": "Resepsionis", "ipa": "/rɪˈsɛpʃənɪst/", "pos": "Noun", "sentence": "The hotel receptionist was polite and helpful.", "sentenceId": "Resepsionis hotel itu sopan dan sangat membantu."}, {"en": "Lobby", "id": "Lobi hotel", "ipa": "/ˈlɑːbi/", "pos": "Noun", "sentence": "Wait comfortably in the hotel lobby.", "sentenceId": "Tunggulah dengan nyaman di lobi hotel."}, {"en": "Tourism", "id": "Pariwisata", "ipa": "/ˈtʊrɪzəm/", "pos": "Noun", "sentence": "Eco-tourism promotes environmental awareness.", "sentenceId": "Pariwisata ramah lingkungan mempromosikan kepedulian alam."}, {"en": "Tourist", "id": "Wisatawan / Turis", "ipa": "/ˈtʊrɪst/", "pos": "Noun", "sentence": "Many tourists visit ancient temples.", "sentenceId": "Banyak turis mengunjungi candi-candi kuno."}, {"en": "Sightseeing", "id": "Jalan-jalan keliling", "ipa": "/ˈsaɪtsiːɪŋ/", "pos": "Noun", "sentence": "We went sightseeing across the historic town.", "sentenceId": "Kami jalan-jalan keliling kota bersejarah itu."}, {"en": "Souvenir", "id": "Oleh-oleh / Cinderamata", "ipa": "/ˌsuːvəˈnɪər/", "pos": "Noun", "sentence": "Buy local souvenirs for family.", "sentenceId": "Belilah cinderamata khas untuk keluarga."}, {"en": "Guide", "id": "Pemandu wisata", "ipa": "/ɡaɪd/", "pos": "Noun", "sentence": "Our tour guide explained the culture.", "sentenceId": "Pemandu wisata kami menjelaskan budaya setempat."}, {"en": "Beach", "id": "Pantai", "ipa": "/biːtʃ/", "pos": "Noun", "sentence": "Enjoy white sand beaches in Bali.", "sentenceId": "Nikmatilah pantai pasir putih di Bali."}, {"en": "Island", "id": "Pulau", "ipa": "/ˈaɪlənd/", "pos": "Noun", "sentence": "Komodo island is world famous.", "sentenceId": "Pulau Komodo terkenal di seluruh dunia."}, {"en": "Explore", "id": "Menjelajah", "ipa": "/ɪkˈsplɔːr/", "pos": "Verb", "sentence": "Explore scenic trails with friends.", "sentenceId": "Jelajahi jalur alam yang indah bersama teman."}, {"en": "Journey", "id": "Perjalanan panjang", "ipa": "/ˈdʒɜːrni/", "pos": "Noun", "sentence": "Every great journey begins with one step.", "sentenceId": "Setiap perjalanan besar dimulai dari satu langkah."}, {"en": "Destination", "id": "Tujuan wisata", "ipa": "/ˌdɛstɪˈneɪʃn/", "pos": "Noun", "sentence": "Our final destination is Paris.", "sentenceId": "Tujuan akhir perjalanan kami adalah Paris."}]}, {"id": "unit_12", "number": 12, "title": "Teknologi & Media Sosial", "englishTitle": "Technology, Gadgets & Digital Life", "description": "Kuasai istilah gawai, komputasi, aplikasi, dan navigasi dunia maya.", "color": "#8B5CF6", "colorDark": "#6D28D9", "guidebook": {"summary": "Dunia digital menggunakan kata kerja teknis (download, upload, install, update, click, search). Untuk menyatakan konektivitas, gunakan istilah 'online' dan 'offline'.", "grammarTips": [{"title": "Collocations Teknologi", "explanation": "Browse the internet, download an app, click the link, charge the battery, enter the password."}, {"title": "Kata Majemuk Tech", "explanation": "Smartphone, website, username, password, notification bar."}], "keyPhrases": [{"en": "Can you share the Wi-Fi password, please?", "id": "Bisakah Anda membagikan kata sandi Wi-Fi?"}, {"en": "I need to recharge my phone battery.", "id": "Saya harus mengisi ulang baterai ponsel saya."}, {"en": "Download the latest app update.", "id": "Unduhlah pembaruan aplikasi terbaru."}, {"en": "Click on the link to join the meeting.", "id": "Klik tautannya untuk bergabung ke rapat."}]}, "vocab": [{"en": "Computer", "id": "Komputer", "ipa": "/kəmˈpjuːtər/", "pos": "Noun", "sentence": "I use my computer for coding and research.", "sentenceId": "Saya menggunakan komputer untuk pemrograman dan riset."}, {"en": "Laptop", "id": "Laptop", "ipa": "/ˈlæptɑːp/", "pos": "Noun", "sentence": "Bring your lightweight laptop to work.", "sentenceId": "Bawalah laptop ringanmu ke tempat kerja."}, {"en": "Smartphone", "id": "Ponsel pintar", "ipa": "/ˈsmɑːrtfoʊn/", "pos": "Noun", "sentence": "Modern smartphones have sharp cameras.", "sentenceId": "Ponsel pintar masa kini memiliki kamera yang tajam."}, {"en": "Internet", "id": "Internet", "ipa": "/ˈɪntərnɛt/", "pos": "Noun", "sentence": "Fast internet connects people globally.", "sentenceId": "Internet cepat menghubungkan orang secara global."}, {"en": "Website", "id": "Situs web", "ipa": "/ˈwɛbsaɪt/", "pos": "Noun", "sentence": "Visit our official website for updates.", "sentenceId": "Kunjungi situs web resmi kami untuk pembaruan."}, {"en": "Screen", "id": "Layar", "ipa": "/skriːn/", "pos": "Noun", "sentence": "The OLED screen offers vibrant colors.", "sentenceId": "Layar OLED menawarkan warna yang cerah."}, {"en": "Keyboard", "id": "Papan ketik", "ipa": "/ˈkiːbɔːrd/", "pos": "Noun", "sentence": "Typing on a mechanical keyboard is satisfying.", "sentenceId": "Mengetik di papan ketik mekanik sangat memuaskan."}, {"en": "Mouse", "id": "Tetikus / Mouse", "ipa": "/maʊs/", "pos": "Noun", "sentence": "Click the left mouse button.", "sentenceId": "Klik tombol kiri mouse."}, {"en": "App", "id": "Aplikasi", "ipa": "/æp/", "pos": "Noun", "sentence": "This language learning app is helpful.", "sentenceId": "Aplikasi belajar bahasa ini sangat membantu."}, {"en": "Download", "id": "Mengunduh", "ipa": "/ˈdaʊnloʊd/", "pos": "Verb", "sentence": "Download the offline audio files.", "sentenceId": "Unduh berkas audio offline tersebut."}, {"en": "Upload", "id": "Mengunggah", "ipa": "/ˈʌploʊd/", "pos": "Verb", "sentence": "Upload your project files to the cloud.", "sentenceId": "Unggah berkas proyekmu ke komputasi awan."}, {"en": "Install", "id": "Memasang aplikasi", "ipa": "/ɪnˈstɔːl/", "pos": "Verb", "sentence": "Install the latest security patch.", "sentenceId": "Pasanglah tambalan keamanan terbaru."}, {"en": "Account", "id": "Akun", "ipa": "/əˈkaʊnt/", "pos": "Noun", "sentence": "Create an account with your email.", "sentenceId": "Buatlah akun dengan emailmu."}, {"en": "Password", "id": "Kata sandi", "ipa": "/ˈpæswɜːrd/", "pos": "Noun", "sentence": "Use a strong and unique password.", "sentenceId": "Gunakan kata sandi yang kuat dan unik."}, {"en": "Username", "id": "Nama pengguna", "ipa": "/ˈjuːzərneɪm/", "pos": "Noun", "sentence": "Your username will be visible on profile.", "sentenceId": "Nama penggunamu akan terlihat di profil."}, {"en": "Online", "id": "Daring / Terhubung", "ipa": "/ˈɑːnlaɪn/", "pos": "Adjective", "sentence": "She works remotely as an online tutor.", "sentenceId": "Dia bekerja jarak jauh sebagai tutor daring."}, {"en": "Offline", "id": "Luring / Tanpa internet", "ipa": "/ˈɔːflaɪn/", "pos": "Adjective", "sentence": "You can listen to downloaded songs offline.", "sentenceId": "Kamu bisa mendengarkan lagu unduhan secara offline."}, {"en": "Message", "id": "Pesan", "ipa": "/ˈmɛsɪdʒ/", "pos": "Noun", "sentence": "I sent you a WhatsApp message.", "sentenceId": "Saya mengirimkanmu pesan WhatsApp."}, {"en": "Notification", "id": "Pemberitahuan", "ipa": "/ˌnoʊtɪfɪˈkeɪʃn/", "pos": "Noun", "sentence": "Turn off notifications before sleeping.", "sentenceId": "Matikan pemberitahuan sebelum tidur."}, {"en": "Search", "id": "Mencari", "ipa": "/sɜːrtʃ/", "pos": "Verb", "sentence": "Search information on Google.", "sentenceId": "Carilah informasi di Google."}, {"en": "Connection", "id": "Koneksi jaringan", "ipa": "/kəˈnɛkʃn/", "pos": "Noun", "sentence": "Check your network connection status.", "sentenceId": "Periksa status koneksi jaringanmu."}, {"en": "Wifi", "id": "Jaringan Wi-Fi", "ipa": "/ˈwaɪfaɪ/", "pos": "Noun", "sentence": "Free Wi-Fi is available in this cafe.", "sentenceId": "Wi-Fi gratis tersedia di kafe ini."}, {"en": "Link", "id": "Tautan web", "ipa": "/lɪŋk/", "pos": "Noun", "sentence": "Click the link in the description.", "sentenceId": "Klik tautan di dalam deskripsi."}, {"en": "Click", "id": "Mengklik", "ipa": "/klɪk/", "pos": "Verb", "sentence": "Click the green button to continue.", "sentenceId": "Klik tombol hijau untuk melanjutkan."}, {"en": "Send", "id": "Mengirim", "ipa": "/sɛnd/", "pos": "Verb", "sentence": "Send the completed file now.", "sentenceId": "Kirimkan berkas yang sudah selesai sekarang."}, {"en": "Receive", "id": "Menerima", "ipa": "/rɪˈsiːv/", "pos": "Verb", "sentence": "Did you receive my voice note?", "sentenceId": "Apakah kamu menerima pesan suara saya?"}, {"en": "Update", "id": "Memperbarui / Pembaruan", "ipa": "/ʌpˈdeɪt/", "pos": "Verb", "sentence": "Update your mobile operating system.", "sentenceId": "Perbarui sistem operasi ponselmu."}, {"en": "Battery", "id": "Baterai", "ipa": "/ˈbætəri/", "pos": "Noun", "sentence": "My battery is running low at ten percent.", "sentenceId": "Baterai saya menipis di sepuluh persen."}, {"en": "Charger", "id": "Pengisi daya", "ipa": "/ˈtʃɑːrdʒər/", "pos": "Noun", "sentence": "May I borrow your USB phone charger?", "sentenceId": "Bolehkah saya meminjam charger ponselmu?"}, {"en": "File", "id": "Berkas data", "ipa": "/faɪl/", "pos": "Noun", "sentence": "Save the document file safely.", "sentenceId": "Simpan berkas dokumen itu dengan aman."}, {"en": "Share", "id": "Membagikan", "ipa": "/ʃɛər/", "pos": "Verb", "sentence": "Share this helpful tutorial with friends.", "sentenceId": "Bagikan tutorial bermanfaat ini dengan teman."}, {"en": "Follow", "id": "Mengikuti akun", "ipa": "/ˈfɑːloʊ/", "pos": "Verb", "sentence": "Follow our channel for tips.", "sentenceId": "Ikuti saluran kami untuk tips belajar."}, {"en": "Like", "id": "Menyukai", "ipa": "/laɪk/", "pos": "Verb", "sentence": "Press like if you enjoyed the video.", "sentenceId": "Tekan suka jika kamu menikmati videonya."}, {"en": "Comment", "id": "Komentar", "ipa": "/ˈkɑːmɛnt/", "pos": "Noun", "sentence": "Leave your constructive comment below.", "sentenceId": "Tinggalkan komentar konstruktifmu di bawah."}, {"en": "Digital", "id": "Digital", "ipa": "/ˈdɪdʒɪtl/", "pos": "Adjective", "sentence": "Digital literacy is essential today.", "sentenceId": "Literasi digital sangat penting di era ini."}]}];

  // 4. Global Tab Switching
  let duoCurrentTab = 'learn';
  window.switchDuoTab = function(tabName) {
    DuoAudio.playTap();
    hapticFeedback('light');
    duoCurrentTab = tabName;
    const tabs = ['learn', 'vocab', 'leaderboard', 'quests', 'profile', 'shop'];
    tabs.forEach(t => {
      const view = document.getElementById('duo-tab-' + t);
      const navBtn = document.getElementById('duo-nav-' + t);
      if (t === tabName) {
        if (view) view.classList.remove('hidden');
        if (navBtn) {
          navBtn.classList.add('active', 'text-[#58CC02]');
          navBtn.classList.remove('text-slate-400');
        }
      } else {
        if (view) view.classList.add('hidden');
        if (navBtn) {
          navBtn.classList.remove('active', 'text-[#58CC02]');
          navBtn.classList.add('text-slate-400');
        }
      }
    });

    if (tabName === 'learn') {
      DuoPath.render();
      if (typeof setupDuoActiveNodeObserver === 'function') setupDuoActiveNodeObserver();
    } else {
      if (typeof updateFabVisibility === 'function') updateFabVisibility(false);
    }
    if (tabName === 'vocab') DuoVocab.render();
    if (tabName === 'leaderboard') {
      DuoLeaderboard.render();
      DuoLeaderboard.startLiveSync();
    } else {
      if (typeof DuoLeaderboard !== 'undefined' && DuoLeaderboard.stopLiveSync) {
        DuoLeaderboard.stopLiveSync();
      }
    }
    if (tabName === 'quests') DuoQuests.render();
    if (tabName === 'profile') DuoProfile.render();
    if (tabName === 'shop') DuoState.updateCountersDisplay();
    updateDuoNavBadges();
  };

  // Item 1: Real-Time Navigation Badges (Red Notification Dots)
  window.updateDuoNavBadges = function() {
    try {
      const q = DuoState.data.quests || {};
      const questsData = [
        { id: 'q_lessons', current: q.lessonsDone || 0, target: 2 },
        { id: 'q_xp', current: q.xpEarned || 0, target: 30 },
        { id: 'q_audio', current: q.audioHeard || 0, target: 5 }
      ];
      const hasUnclaimedQuest = questsData.some(item => (item.current >= item.target) && !(q.claimed && q.claimed.includes(item.id)));
      const completedCount = questsData.filter(item => item.current >= item.target).length;
      const tierClaimed = q.tierClaimed || {};
      const hasUnclaimedTier = (completedCount >= 1 && !tierClaimed.bronze) ||
                               (completedCount >= 2 && !tierClaimed.silver) ||
                               (completedCount >= 3 && !tierClaimed.gold);
      
      const badgeQ = document.getElementById('duo-badge-quests');
      if (badgeQ) {
        if (hasUnclaimedQuest || hasUnclaimedTier) {
          badgeQ.classList.remove('hidden');
        } else {
          badgeQ.classList.add('hidden');
        }
      }

      const achs = DuoState.data.achievements || [];
      const hasCompletedAch = achs.some(a => a.completed || (a.progress && a.progress >= a.maxProgress));
      const badgeP = document.getElementById('duo-badge-profile');
      if (badgeP) {
        if (hasCompletedAch) {
          badgeP.classList.remove('hidden');
        } else {
          badgeP.classList.add('hidden');
        }
      }
    } catch (e) {}
  };

  // 5. Sound & Toast Controls
  window.toggleDuoSound = function() {
    DuoState.data.soundEnabled = !DuoState.data.soundEnabled;
    DuoAudio.enabled = DuoState.data.soundEnabled;
    DuoState.save();
    if (DuoState.data.soundEnabled) {
      DuoAudio.playTap();
      showDuoToast('Suara Duolingo Aktif! 🔊');
    } else {
      showDuoToast('Suara Duolingo Dimatikan 🔇');
    }
  };

  window.showDuoToast = function(msg, icon = '🦉') {
    if (typeof showToast === 'function') {
      showToast(msg, icon);
    } else {
      alert(msg);
    }
  };

  // Streak Freeze Toggle (Flame / Ice Flame)
  window.toggleDuoStreakFreeze = function() {
    DuoAudio.playTap();
    if ((DuoState.data.streakFreezeCount || 0) <= 0 && !DuoState.data.streakFreezeActive) {
      showDuoToast('❄️ Kamu belum memiliki Pembekuan Streak! Beli di Toko Permata.', '🛒');
      return;
    }
    DuoState.data.streakFreezeActive = !DuoState.data.streakFreezeActive;
    DuoState.save();
    if (DuoState.data.streakFreezeActive) {
      DuoAudio.playCorrect();
      hapticFeedback('medium');
      showDuoToast('❄️ Pembekuan Streak Aktif! Api Es melindungi streak-mu.', '🧊');
    } else {
      DuoAudio.playTap();
      showDuoToast('🔥 Pembekuan Streak dinonaktifkan. Mode Api Normal.', '🔥');
    }
  };

  // 6. Streak Calendar & Hearts Modals
  window.openStreakCalendarModal = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-streak-calendar-modal');
    const elVal = document.getElementById('duo-streak-cal-val');
    const grid = document.getElementById('duo-streak-week-grid');

    if (elVal) elVal.innerText = DuoState.data.streak;
    if (grid) {
      const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
      const history = DuoState.data.streakWeekHistory;
      let html = '';
      days.forEach((day, idx) => {
        const isDone = Boolean(history && history[idx]);
        html += `
          <div class="flex flex-col items-center gap-1.5 flex-1">
            <span class="text-[10px] font-black uppercase text-slate-400">${day}</span>
            <div class="w-8 h-8 rounded-full border-2 flex items-center justify-center ${isDone ? 'border-amber-500 bg-amber-50 shadow-xs' : 'border-slate-200 bg-slate-50'}">
              ${isDone ? DUO_ICONS.flame : '<span class="w-2 h-2 rounded-full bg-slate-300"></span>'}
            </div>
          </div>
        `;
      });
      grid.innerHTML = html;
    }

    if (modal) modal.classList.remove('hidden');
  };

  window.closeStreakCalendarModal = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-streak-calendar-modal');
    if (modal) modal.classList.add('hidden');
  };

  window.openGemsModal = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-gems-modal');
    const elVal = document.getElementById('duo-gems-modal-val');
    if (elVal) elVal.innerText = DuoState.data.gems;
    if (modal) modal.classList.remove('hidden');
  };

  window.closeGemsModal = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-gems-modal');
    if (modal) modal.classList.add('hidden');
  };

  window.closeGemsModalAndGoToShop = function() {
    closeGemsModal();
    switchDuoTab('shop');
  };

  window.openShopModal = function() {
    DuoAudio.playTap();
    switchDuoTab('shop');
  };

  window.closeShopModal = function() {
    DuoAudio.playTap();
    switchDuoTab('learn');
  };

  let duoHeartTimerInterval = null;

  window.openHeartsModalV2 = function() {
    DuoAudio.playTap();
    DuoState.checkHeartRefill();
    const modal = document.getElementById('duo-hearts-modal-v2');
    const elNum = document.getElementById('duo-hearts-modal-num');
    const elText = document.getElementById('duo-hearts-refill-text');
    const countdownContainer = document.getElementById('duo-hearts-countdown-container');
    const timerEl = document.getElementById('duo-hearts-countdown-timer');
    const progressEl = document.getElementById('duo-hearts-countdown-progress');

    if (elNum) elNum.innerText = DuoState.data.unlimitedHearts ? '∞' : DuoState.data.hearts;
    if (elText) {
      if (DuoState.data.unlimitedHearts) {
        elText.innerText = 'Super Duolingo aktif! Kamu memiliki nyawa tak terbatas.';
      } else if (DuoState.data.hearts >= 5) {
        elText.innerText = 'Nyawa penuh! Kamu bebas membuat hingga 5 kesalahan saat belajar.';
      } else {
        elText.innerText = `Sisa nyawa: ${DuoState.data.hearts}/5. Nyawa terisi otomatis tiap 5 menit atau isi instan dengan 50 permata!`;
      }
    }

    if (duoHeartTimerInterval) {
      clearInterval(duoHeartTimerInterval);
      duoHeartTimerInterval = null;
    }

    if (!DuoState.data.unlimitedHearts && DuoState.data.hearts < 5) {
      if (countdownContainer) countdownContainer.classList.remove('hidden');
      const TOTAL_REFILL_MS = 5 * 60 * 1000;
      if (!DuoState.data.nextHeartRefillTime) {
        DuoState.data.nextHeartRefillTime = Date.now() + TOTAL_REFILL_MS;
        DuoState.save();
      }

      const updateTimerTick = () => {
        const remainingMs = Math.max(0, DuoState.data.nextHeartRefillTime - Date.now());
        const totalSec = Math.ceil(remainingMs / 1000);
        const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
        const secs = String(totalSec % 60).padStart(2, '0');
        if (timerEl) timerEl.innerText = `${mins}:${secs}`;

        const elapsedMs = TOTAL_REFILL_MS - remainingMs;
        const pct = Math.min(100, Math.max(0, Math.round((elapsedMs / TOTAL_REFILL_MS) * 100)));
        if (progressEl) progressEl.style.width = `${pct}%`;

        if (remainingMs <= 0) {
          DuoState.checkHeartRefill();
          if (DuoState.data.hearts >= 5) {
            if (countdownContainer) countdownContainer.classList.add('hidden');
            if (duoHeartTimerInterval) {
              clearInterval(duoHeartTimerInterval);
              duoHeartTimerInterval = null;
            }
          }
          if (elNum) elNum.innerText = DuoState.data.hearts;
          if (elText) {
            elText.innerText = DuoState.data.hearts >= 5
              ? 'Nyawa penuh! Kamu bebas membuat hingga 5 kesalahan saat belajar.'
              : `Sisa nyawa: ${DuoState.data.hearts}/5. Nyawa terisi otomatis tiap 5 menit atau isi instan dengan 50 permata!`;
          }
          DuoAudio.playCorrect();
          showDuoToast('+1 Nyawa Dipulihkan! ❤️', '❤️');
        }
      };

      updateTimerTick();
      duoHeartTimerInterval = setInterval(updateTimerTick, 1000);
    } else {
      if (countdownContainer) countdownContainer.classList.add('hidden');
    }

    if (modal) modal.classList.remove('hidden');
  };

  window.closeHeartsModalV2 = function() {
    DuoAudio.playTap();
    if (duoHeartTimerInterval) {
      clearInterval(duoHeartTimerInterval);
      duoHeartTimerInterval = null;
    }
    const modal = document.getElementById('duo-hearts-modal-v2');
    if (modal) modal.classList.add('hidden');
  };

  window.toggleUnlimitedHearts = function(checked) {
    DuoAudio.playTap();
    DuoState.toggleUnlimited(checked);
    if (checked) {
      DuoAudio.playCorrect();
      showDuoToast('Super Duolingo: Nyawa Tak Terbatas Aktif! ♾️', '💖');
    } else {
      showDuoToast('Mode Nyawa Standar Aktif (Maks 5 Hati)', '❤️');
    }
  };

  window.closeHeartsModalAndPractice = function() {
    closeHeartsModalV2();
    startLessonSession('unit_1', 0, true);
  };

  window.closeOutOfHeartsAndPractice = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-out-of-hearts-modal');
    if (modal) modal.classList.add('hidden');
    startLessonSession('unit_1', 0, true);
  };

  window.closeOutOfHeartsAndGoHome = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-out-of-hearts-modal');
    if (modal) modal.classList.add('hidden');
    switchDuoTab('learn');
  };

  window.showCourseModal = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-course-modal');
    if (modal) modal.classList.remove('hidden');
  };

  window.closeCourseModal = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-course-modal');
    if (modal) modal.classList.add('hidden');
  };

  // 7. Shop Logic
  window.buyShopItem = function(itemId, cost) {
    DuoAudio.playTap();
    if (itemId === 'refill_hearts') {
      if (DuoState.data.hearts >= 5 && !DuoState.data.unlimitedHearts) {
        showDuoToast('❤️ Nyawamu sudah penuh!', '❤️');
        return;
      }
      if (DuoState.spendGems(cost)) {
        DuoState.refillHearts();
        DuoAudio.playCorrect();
        showDuoToast('❤️ 5 Nyawa berhasil dipulihkan!', '🎉');
        closeHeartsModalV2();
        const outModal = document.getElementById('duo-out-of-hearts-modal');
        if (outModal) outModal.classList.add('hidden');
      } else {
        DuoAudio.playWrong();
        showDuoToast('💎 Permata tidak cukup! Butuh 50 💎.', '⚠️');
      }
    } else if (itemId === 'streak_freeze') {
      if (DuoState.spendGems(cost)) {
        DuoState.data.streakFreezeCount = (DuoState.data.streakFreezeCount || 0) + 1;
        DuoState.data.streakFreezeActive = true;
        DuoState.save();
        DuoAudio.playCorrect();
        showDuoToast('❄️ Pembekuan Streak aktif! Api Es melindungi streak.', '🛡️');
      } else {
        DuoAudio.playWrong();
        showDuoToast('💎 Permata tidak cukup! Butuh 100 💎.', '⚠️');
      }
    } else if (itemId === 'double_xp') {
      if (DuoState.spendGems(cost)) {
        if (!DuoState.data.timedChests) {
          DuoState.data.timedChests = {
            earlyBirdUnlockedDate: null,
            earlyBirdClaimedDate: null,
            nightOwlUnlockedDate: null,
            nightOwlClaimedDate: null,
            boostExpiresAt: null
          };
        }
        DuoState.data.timedChests.boostExpiresAt = Date.now() + 15 * 60 * 1000;
        DuoState.save();
        if (typeof DuoTimedChest !== 'undefined' && typeof DuoTimedChest.render === 'function') {
          DuoTimedChest.render();
        }
        DuoAudio.playCorrect();
        showDuoToast('🧪 Pengganda XP 2x aktif selama 15 menit!', '⚡');
      } else {
        DuoAudio.playWrong();
        showDuoToast('💎 Permata tidak cukup! Butuh 150 💎.', '⚠️');
      }
    } else if (itemId === 'skin_scholar') {
      if (DuoState.spendGems(cost)) {
        DuoState.data.activeSkin = 'scholar';
        DuoState.save();
        DuoAudio.playCorrect();
        showDuoToast('🎓 Kostum Duo Cendekia berhasil dikenakan!', '✨');
      } else {
        DuoAudio.playWrong();
        showDuoToast('💎 Permata tidak cukup!', '⚠️');
      }
    }
  };


  window.addBonusGems = function(n) {
    DuoAudio.playChest();
    DuoState.addGems(n);
    flyLootParticles({ fromCoords: { x: window.innerWidth / 2, y: window.innerHeight * 0.35 }, targetType: 'gems', count: 6 });
    showDuoToast(`+${n} Permata Bonus Ditambahkan! 💎`, '✨');
  };

  // 7.5 Duolingo Shimmer Skeleton Loading Helper (Item 4: Angled Shimmer Sweep)
  const DuoSkeleton = {
    getPathSkeletonHTML() {
      return `
        <div id="duo-path-skeleton" class="space-y-8 select-none">
          <div class="h-24 rounded-2xl border-2 border-slate-300 duo-skeleton-shimmer flex items-center justify-between p-4">
            <div class="space-y-2 flex-1">
              <div class="h-3 w-28 bg-white/70 rounded-md"></div>
              <div class="h-5 w-44 bg-white/70 rounded-md"></div>
              <div class="h-2.5 w-60 bg-white/50 rounded-md"></div>
            </div>
            <div class="w-14 h-14 rounded-xl bg-white/60"></div>
          </div>
          <div class="flex flex-col items-center py-2 space-y-4">
            <div class="flex flex-col items-center" style="transform: translateX(0px);">
              <div class="w-18 h-18 rounded-full border-4 border-slate-300 shadow-inner flex items-center justify-center duo-skeleton-shimmer">
                <div class="w-7 h-7 rounded-full bg-white/70"></div>
              </div>
              <div class="h-2.5 w-16 bg-slate-200 rounded-md mt-2"></div>
            </div>
            <div class="flex items-center gap-1.5 opacity-40">
              <span class="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
              <span class="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
              <span class="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
            </div>
            <div class="flex flex-col items-center" style="transform: translateX(-42px);">
              <div class="w-18 h-18 rounded-full border-4 border-slate-300 shadow-inner flex items-center justify-center duo-skeleton-shimmer">
                <div class="w-7 h-7 rounded-full bg-white/70"></div>
              </div>
              <div class="h-2.5 w-16 bg-slate-200 rounded-md mt-2"></div>
            </div>
            <div class="flex items-center gap-1.5 opacity-40">
              <span class="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
              <span class="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
              <span class="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
            </div>
            <div class="flex flex-col items-center" style="transform: translateX(42px);">
              <div class="w-18 h-18 rounded-full border-4 border-slate-300 shadow-inner flex items-center justify-center duo-skeleton-shimmer">
                <div class="w-7 h-7 rounded-full bg-white/70"></div>
              </div>
              <div class="h-2.5 w-16 bg-slate-200 rounded-md mt-2"></div>
            </div>
          </div>
        </div>
      `;
    },

    getLeaderboardSkeletonHTML() {
      let rows = '';
      for (let i = 0; i < 6; i++) {
        rows += `
          <div class="h-16 rounded-2xl border-2 border-slate-200 p-3 flex items-center justify-between duo-skeleton-shimmer">
            <div class="flex items-center gap-3">
              <div class="w-6 h-6 rounded-full bg-white/70"></div>
              <div class="w-10 h-10 rounded-full bg-white/70"></div>
              <div class="space-y-1.5">
                <div class="w-24 h-3.5 bg-white/80 rounded-md"></div>
                <div class="w-16 h-2.5 bg-white/60 rounded-md"></div>
              </div>
            </div>
            <div class="w-14 h-4 bg-white/70 rounded-md"></div>
          </div>
        `;
      }
      return rows;
    },

    getVocabSkeletonHTML() {
      let cards = '';
      for (let i = 0; i < 6; i++) {
        cards += `
          <div class="h-20 rounded-2xl border-2 border-slate-200 p-3.5 flex items-center justify-between duo-skeleton-shimmer">
            <div class="space-y-2">
              <div class="w-24 h-4 bg-white/80 rounded-md"></div>
              <div class="w-36 h-3 bg-white/60 rounded-md"></div>
            </div>
            <div class="w-9 h-9 rounded-xl bg-white/70"></div>
          </div>
        `;
      }
      return cards;
    }
  };

  // 8. Winding Snake Path Engine with Curved Stepping Stones & Crowns
  const DuoPath = {
    render() {
      const container = document.getElementById('duo-path-container');
      if (!container) return;

      let html = '';
      let isFirstUnlockedFound = false;

      DUO_UNITS.forEach((unit, unitIdx) => {
        const unitSection = DuoSection.getSectionForUnit(unit.number);

        // Section Break Banner when entering a new Section
        if (unit.number === unitSection.unitStart) {
          html += `
            <!-- SECTION BREAK BANNER -->
            <div id="section-break-${unitSection.id}" class="duo-section-break-card my-4 p-4 rounded-3xl bg-gradient-to-r ${unitSection.gradient} text-white shadow-lg border-2 border-white/20 flex items-center justify-between select-none">
              <div class="space-y-0.5 pr-2">
                <span class="text-[10px] font-black uppercase tracking-wider text-white/80">${unitSection.englishTitle}</span>
                <h3 class="text-base sm:text-lg font-black tracking-tight text-white">${unitSection.title}</h3>
                <p class="text-[11px] text-white/90 font-medium">${unitSection.desc}</p>
              </div>
              <div class="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-2xl shrink-0 shadow-inner">
                ${unitSection.badgeIcon}
              </div>
            </div>
          `;
        }

        html += `
          <!-- UNIT ${unit.number} GIANT BANNER -->
          <div id="unit-banner-${unit.number}"
               class="duo-unit-banner rounded-2xl p-4 text-white shadow-md relative overflow-hidden mb-3"
               data-unit-id="${unit.id}"
               data-unit-number="${unit.number}"
               data-unit-title="Unit ${unit.number}: ${unit.title}"
               data-unit-color="${unit.color}"
               style="background-color: ${unit.color};">
            <div class="flex items-center justify-between gap-3">
              <div class="flex-1 min-w-0 pr-2">
                <span class="text-[11px] font-black uppercase tracking-wider text-white/80">BAGIAN ${unitSection.number}, UNIT ${unit.number}</span>
                <h3 class="text-base sm:text-lg font-black tracking-tight leading-snug mt-0.5 truncate text-white">${unit.title}</h3>
                <p class="text-xs text-white/85 font-medium line-clamp-1 mt-0.5">${unit.description}</p>
              </div>
              <button onclick="openGuidebookModal('${unit.id}')"
                      class="duo-btn duo-btn-white shrink-0 py-2.5 px-3 bg-white text-slate-800 rounded-xl shadow-md border-b-4 border-slate-200 active:border-b-0 active:translate-y-1 transition-all flex flex-col items-center justify-center min-w-[70px] gap-1 cursor-pointer"
                      title="Buku Panduan Unit ${unit.number}">
                <span class="w-5 h-5 flex items-center justify-center text-slate-700">
                  ${DUO_ICONS.guidebook_mini}
                </span>
                <span class="text-[9px] font-black tracking-wider uppercase text-slate-700">PANDUAN</span>
              </button>
            </div>
          </div>

          <!-- SNAKE PATH NODES FOR UNIT ${unit.number} -->
          <div class="flex flex-col items-center py-2 space-y-2 relative">
        `;

        // 4 Lessons + 1 Chest + 1 Checkpoint with Serpentine Alternating Offsets
        const nodes = [
          { type: 'lesson', idx: 0, title: 'Dasar & Kosakata 1', offset: 0, iconKey: 'node_star' },
          { type: 'lesson', idx: 1, title: 'Dasar & Kosakata 2', offset: -42, iconKey: 'node_book' },
          { type: 'lesson', idx: 2, title: 'Latihan Pendengaran', offset: 42, iconKey: 'node_audio' },
          { type: 'chest',  idx: 3, title: 'Peti Harta Karun', offset: -18, iconKey: 'node_chest' },
          { type: 'lesson', idx: 4, title: 'Percakapan Kontekstual', offset: 36, iconKey: 'node_dialogue' },
          { type: 'checkpoint', idx: 5, title: 'Ujian Evaluasi Unit', offset: 0, iconKey: 'node_trophy' }
        ];

        nodes.forEach((node, nIdx) => {
          const lessonId = `${unit.id}_node_${node.idx}`;
          const isCompleted = DuoState.isLessonCompleted(lessonId);
          let isActive = false;
          let isLocked = false;

          if (isCompleted) {
            // completed
          } else if (!isFirstUnlockedFound) {
            isActive = true;
            isFirstUnlockedFound = true;
          } else {
            isLocked = true;
          }

          const isLegendary = Boolean(DuoState.data && DuoState.data.legendaryLessons && DuoState.data.legendaryLessons.includes(lessonId));
          let btnClass = 'duo-path-btn-locked';
          if (isLegendary) btnClass = 'duo-path-btn-legendary';
          else if (isCompleted) btnClass = 'duo-path-btn-completed';
          else if (isActive) btnClass = 'duo-path-btn-active duo-active-pulse';

          html += `
            <div ${isActive ? 'id="duo-active-path-node"' : ''} class="duo-path-node-wrapper ${isActive ? 'duo-active-node-target' : ''}" style="transform: translateX(${node.offset}px);">
          `;

          // Floating Crown for legendary or 3 Gold Stars for completed node
          if (isLegendary && node.type !== 'chest') {
            html += `
              <div class="absolute -top-4 z-20 flex items-center justify-center filter drop-shadow">
                <span class="text-base select-none">👑</span>
              </div>
            `;
          } else if (isCompleted && node.type !== 'chest') {
            html += `
              <div class="absolute -top-3.5 z-20 flex items-center gap-0.5 filter drop-shadow">
                ${DUO_ICONS.star_small}${DUO_ICONS.star_small}${DUO_ICONS.star_small}
              </div>
            `;
          }

          // If active, show animated bouncing Duo Pointer Mascot with speech bubble!
          if (isActive) {
            html += `
              <div class="absolute -top-14 z-30 flex flex-col items-center duo-bounce pointer-events-none">
                <div class="bg-white border-2 border-slate-200 border-b-4 rounded-xl px-3 py-1 shadow-md flex items-center gap-1.5 text-[11px] font-black text-[#58CC02] tracking-wider uppercase">
                  <span class="w-2 h-2 rounded-full bg-[#58CC02] animate-ping"></span>
                  <span>MULAI</span>
                </div>
                <div class="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-slate-200 -mt-[1px]"></div>
              </div>
            `;
          }

          if (node.type === 'chest') {
            const isChestOpened = DuoState.isChestOpened(lessonId);
            let chestSvg = '';
            if (isChestOpened) {
              chestSvg = `
                <div class="w-16 h-14 flex items-center justify-center relative select-none">
                  <svg viewBox="0 0 64 56" class="w-14 h-12 filter drop-shadow-md" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <ellipse cx="32" cy="12" rx="26" ry="7" fill="#78350F" stroke="#451A03" stroke-width="2"/>
                    <path d="M8 12 C8 4 20 0 32 0 C44 0 56 4 56 12 Z" fill="#B45309" stroke="#78350F" stroke-width="2"/>
                    <ellipse cx="32" cy="22" rx="22" ry="6" fill="#FDE68A"/>
                    <rect x="6" y="20" width="52" height="30" rx="6" fill="#B45309" stroke="#78350F" stroke-width="2.5"/>
                    <rect x="10" y="24" width="44" height="22" rx="3" fill="#92400E"/>
                    <rect x="14" y="20" width="7" height="30" fill="#F59E0B" stroke="#B45309" stroke-width="1.5"/>
                    <rect x="43" y="20" width="7" height="30" fill="#F59E0B" stroke="#B45309" stroke-width="1.5"/>
                    <circle cx="48" cy="14" r="8" fill="#58CC02" stroke="#FFFFFF" stroke-width="2"/>
                    <path d="M45 14 L47.5 16.5 L51.5 11.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </div>
              `;
            } else if (isLocked) {
              chestSvg = `
                <div class="w-16 h-14 flex items-center justify-center relative select-none opacity-60">
                  <svg viewBox="0 0 64 56" class="w-14 h-12 filter drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="6" y="20" width="52" height="30" rx="6" fill="#64748B" stroke="#475569" stroke-width="2.5"/>
                    <rect x="10" y="24" width="44" height="22" rx="3" fill="#94A3B8"/>
                    <path d="M4 21 C4 11 15 6 32 6 C49 6 60 11 60 21 Z" fill="#94A3B8" stroke="#475569" stroke-width="2.5"/>
                    <rect x="27" y="16" width="10" height="12" rx="3" fill="#CBD5E1" stroke="#475569" stroke-width="1.5"/>
                    <circle cx="32" cy="21" r="2" fill="#334155"/>
                  </svg>
                  <div class="absolute inset-0 flex items-center justify-center">
                    <span class="w-6 h-6 rounded-full bg-slate-800/70 text-white flex items-center justify-center text-xs shadow-xs">🔒</span>
                  </div>
                </div>
              `;
            } else {
              chestSvg = `
                <div class="w-16 h-14 flex items-center justify-center relative select-none duo-bounce">
                  <div class="absolute -top-1 -right-1 text-xs animate-ping">✨</div>
                  <div class="absolute -top-7 z-20 bg-amber-400 text-amber-950 font-black text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs border border-amber-300 flex items-center gap-1">
                    <span>🎁</span> <span>BUKA PETI</span>
                  </div>
                  <svg viewBox="0 0 64 56" class="w-14 h-12 filter drop-shadow-lg" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="6" y="20" width="52" height="30" rx="6" fill="#B45309" stroke="#78350F" stroke-width="2.5"/>
                    <rect x="10" y="24" width="44" height="22" rx="3" fill="#D97706"/>
                    <rect x="14" y="20" width="7" height="30" fill="#F59E0B" stroke="#B45309" stroke-width="1.5"/>
                    <rect x="43" y="20" width="7" height="30" fill="#F59E0B" stroke="#B45309" stroke-width="1.5"/>
                    <path d="M4 21 C4 11 15 6 32 6 C49 6 60 11 60 21 Z" fill="#D97706" stroke="#78350F" stroke-width="2.5"/>
                    <path d="M14 6.8 C14 6.8 17 8 17 21 L14 21 Z" fill="#FBBF24"/>
                    <path d="M43 6.8 C43 6.8 46 8 46 21 L43 21 Z" fill="#FBBF24"/>
                    <rect x="27" y="16" width="10" height="12" rx="3" fill="#FBBF24" stroke="#B45309" stroke-width="1.5"/>
                    <circle cx="32" cy="21" r="2" fill="#78350F"/>
                  </svg>
                </div>
              `;
            }

            html += `
              <div class="flex flex-col items-center">
                <button onclick="handleChestClick('${lessonId}', ${isLocked})" class="p-1 cursor-pointer active:scale-95 transition-transform flex flex-col items-center" title="Peti Hadiah Unit">
                  ${chestSvg}
                  <div class="w-16 h-3.5 bg-slate-300 border-b-2 border-slate-400 rounded-full -mt-2 shadow-xs"></div>
                </button>
                <div class="flex items-center gap-1 text-[10px] font-black ${isChestOpened ? 'text-slate-400' : 'text-amber-500'} mt-1">
                  ${isChestOpened ? 'Terbuka ✓' : `<span>+50</span>${DUO_ICONS.gem}`}
                </div>
              </div>
            `;
          } else {
            let innerIcon = DUO_ICONS[node.iconKey] || DUO_ICONS.node_star;
            if (isLegendary) {
              innerIcon = DUO_ICONS.trophy || DUO_ICONS.check_bold;
            } else if (isCompleted) {
              innerIcon = DUO_ICONS.check_bold;
            } else if (isLocked) {
              innerIcon = DUO_ICONS.lock;
            }
            html += `
              <button onclick="handleNodeClick('${unit.id}', ${node.idx}, '${node.title}', '${lessonId}', ${isLocked})" class="duo-path-btn ${btnClass} flex items-center justify-center">
                ${innerIcon}
              </button>
              <span class="text-[10px] font-black uppercase tracking-wider text-slate-500 mt-1.5">
                ${node.title}
              </span>
            `;
          }

          html += `</div>`;

          // Stepping Stones connecting smoothly to the next node
          if (nIdx < nodes.length - 1) {
            const nextNode = nodes[nIdx + 1];
            const x1 = node.offset;
            const x2 = nextNode.offset;
            const s1 = Math.round(x1 + (x2 - x1) * 0.28);
            const s2 = Math.round(x1 + (x2 - x1) * 0.50);
            const s3 = Math.round(x1 + (x2 - x1) * 0.72);
            const stoneColor = isCompleted ? 'bg-[#FFE033] border-[#E5A500]' : 'bg-[#E5E5E5] border-[#CECECE]';
            html += `
              <div class="duo-stepping-stones">
                <span class="duo-stone-dot w-2.5 h-2.5 border-2 ${stoneColor} inline-block" style="transform: translateX(${s1}px);"></span>
                <span class="duo-stone-dot w-3 h-3 border-2 ${stoneColor} inline-block" style="transform: translateX(${s2}px);"></span>
                <span class="duo-stone-dot w-2.5 h-2.5 border-2 ${stoneColor} inline-block" style="transform: translateX(${s3}px);"></span>
              </div>
            `;
          }
        });

        // Connecting stones to next unit
        if (unitIdx < DUO_UNITS.length - 1) {
          html += `
            <div class="duo-stepping-stones my-3">
              <span class="duo-stone-dot w-3 h-3 border-2 bg-[#E5E5E5] border-[#CECECE] inline-block"></span>
              <span class="duo-stone-dot w-3 h-3 border-2 bg-[#E5E5E5] border-[#CECECE] inline-block"></span>
              <span class="duo-stone-dot w-3 h-3 border-2 bg-[#E5E5E5] border-[#CECECE] inline-block"></span>
            </div>
          `;
        }

        html += `</div>`;
      });

      container.innerHTML = html;
      initHeaderScrollMorph();
      if (typeof setupDuoActiveNodeObserver === 'function') setupDuoActiveNodeObserver();
      if (typeof DuoSection !== 'undefined' && typeof DuoSection.initScrollSpy === 'function') {
        DuoSection.initScrollSpy();
      }
    }
  };


  // Guidebook Modal direct opener alias
  window.openGuidebookModal = function(unitId) {
    if (typeof openUnitGuidebook === 'function') {
      openUnitGuidebook(unitId || 'unit_1');
    }
  };

  // 8b. Sticky Top Bar Scroll Morphing Engine (IntersectionObserver + Scroll Sync)
  let headerObserver = null;
  let scrollMorphAttached = false;

  function initHeaderScrollMorph() {
    const morphEl = document.getElementById('duo-header-unit-morph');
    const gemsHeartsEl = document.getElementById('duo-header-gems-hearts');
    const morphTitle = document.getElementById('duo-header-unit-title');
    const morphDot = document.getElementById('duo-header-unit-dot');
    const banners = document.querySelectorAll('.duo-unit-banner');

    if (!morphEl || !gemsHeartsEl || banners.length === 0) return;

    function updateHeaderMorph() {
      const firstBanner = banners[0];
      const firstRect = firstBanner.getBoundingClientRect();
      const headerThreshold = 70; // offset below sticky header

      // When scrolled past the first unit banner:
      if (firstRect.bottom < headerThreshold) {
        // Find the unit banner closest to or past the top
        let activeBanner = firstBanner;
        banners.forEach(b => {
          const rect = b.getBoundingClientRect();
          if (rect.top <= headerThreshold + 80) {
            activeBanner = b;
          }
        });

        const title = activeBanner.getAttribute('data-unit-title') || 'Unit 1';
        const color = activeBanner.getAttribute('data-unit-color') || '#58CC02';

        if (morphTitle) morphTitle.innerText = title;
        if (morphDot) morphDot.style.backgroundColor = color;

        // Fade in unit title in sticky header center
        morphEl.classList.remove('opacity-0', '-translate-y-2', 'pointer-events-none');
        morphEl.classList.add('opacity-100', 'translate-y-0');

        // Fade out gems and hearts
        gemsHeartsEl.classList.remove('opacity-100');
        gemsHeartsEl.classList.add('opacity-0', 'pointer-events-none');
      } else {
        // At top of path: restore streak, gems, hearts
        morphEl.classList.add('opacity-0', '-translate-y-2', 'pointer-events-none');
        morphEl.classList.remove('opacity-100', 'translate-y-0');

        gemsHeartsEl.classList.add('opacity-100');
        gemsHeartsEl.classList.remove('opacity-0', 'pointer-events-none');
      }
    }

    // High performance IntersectionObserver
    if ('IntersectionObserver' in window) {
      if (headerObserver) headerObserver.disconnect();
      headerObserver = new IntersectionObserver(() => {
        updateHeaderMorph();
      }, {
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1.0]
      });
      banners.forEach(b => headerObserver.observe(b));
    }

    // Scroll listener fallback for smooth sub-pixel responsiveness
    if (!scrollMorphAttached) {
      window.addEventListener('scroll', () => {
        window.requestAnimationFrame(updateHeaderMorph);
      }, { passive: true });
      scrollMorphAttached = true;
    }

    updateHeaderMorph();
  }

  // 8c. Floating Action Button (FAB Jump to Present) Observer (Item 2)
  let duoActiveNodeObserver = null;

  function setupDuoActiveNodeObserver() {
    if (duoActiveNodeObserver) {
      duoActiveNodeObserver.disconnect();
      duoActiveNodeObserver = null;
    }

    const activeNode = document.getElementById('duo-active-path-node');
    const fab = document.getElementById('duo-jump-to-active-fab');
    if (!activeNode || !fab) return;

    if ('IntersectionObserver' in window) {
      duoActiveNodeObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          updateFabVisibility(!entry.isIntersecting);
        });
      }, {
        root: null,
        threshold: 0.15
      });
      duoActiveNodeObserver.observe(activeNode);
    }
  }

  function updateFabVisibility(shouldShow) {
    const fab = document.getElementById('duo-jump-to-active-fab');
    if (!fab) return;
    const isLearn = duoCurrentTab === 'learn';
    const screenEng = document.getElementById('screen-english');
    const isVisible = screenEng && !screenEng.classList.contains('hidden');

    if (shouldShow && isLearn && isVisible) {
      const activeNode = document.getElementById('duo-active-path-node');
      const fabIcon = document.getElementById('duo-jump-fab-icon');
      if (activeNode && fabIcon) {
        const rect = activeNode.getBoundingClientRect();
        if (rect.top < 0) {
          // Node is above current viewport (user scrolled down past it)
          fabIcon.innerHTML = '<path d="M12 19V5M5 12l7-7 7 7"/>';
        } else {
          // Node is below current viewport (user scrolled up)
          fabIcon.innerHTML = '<path d="M12 5v14M19 12l-7 7-7-7"/>';
        }
      }
      fab.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-6');
      fab.classList.add('opacity-100', 'pointer-events-auto', 'translate-y-0');
    } else {
      fab.classList.add('opacity-0', 'pointer-events-none', 'translate-y-6');
      fab.classList.remove('opacity-100', 'pointer-events-auto', 'translate-y-0');
    }
  }

  // Window scroll event listener to update arrow orientation on scroll
  window.addEventListener('scroll', () => {
    if (duoCurrentTab === 'learn') {
      const fab = document.getElementById('duo-jump-to-active-fab');
      if (fab && fab.classList.contains('opacity-100')) {
        const activeNode = document.getElementById('duo-active-path-node');
        const fabIcon = document.getElementById('duo-jump-fab-icon');
        if (activeNode && fabIcon) {
          const rect = activeNode.getBoundingClientRect();
          if (rect.top < 0) {
            fabIcon.innerHTML = '<path d="M12 19V5M5 12l7-7 7 7"/>';
          } else {
            fabIcon.innerHTML = '<path d="M12 5v14M19 12l-7 7-7-7"/>';
          }
        }
      }
    }
  }, { passive: true });

  window.scrollToActiveLessonNode = function() {
    DuoAudio.playTap();
    const activeNode = document.getElementById('duo-active-path-node');
    if (activeNode) {
      activeNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
      activeNode.classList.remove('duo-node-highlight');
      void activeNode.offsetWidth;
      activeNode.classList.add('duo-node-highlight');
      setTimeout(() => {
        activeNode.classList.remove('duo-node-highlight');
      }, 1800);
    }
  };

  // 9. Node Click & Popover
  let selectedNodeData = null;

  window.handleNodeClick = function(unitId, nodeIdx, title, lessonId, isLocked) {
    DuoAudio.playTap();
    if (isLocked) {
      showDuoToast('🔒 Selesaikan pelajaran sebelumnya untuk membuka!', '🔒');
      return;
    }
    selectedNodeData = { unitId, nodeIdx, title, lessonId };
    const popover = document.getElementById('duo-lesson-popover');
    const elUnit = document.getElementById('duo-popover-unit-name');
    const elTitle = document.getElementById('duo-popover-lesson-title');
    const btnStart = popover ? popover.querySelector('button.duo-btn-green') : null;
    const unit = DUO_UNITS.find(u => u.id === unitId);

    const isAlreadyCompleted = DuoState.isLessonCompleted(lessonId);
    const btnLegendary = document.getElementById('duo-popover-legendary-btn');
    const elRewardText = document.getElementById('duo-popover-reward-text');

    if (elUnit) elUnit.innerText = unit ? `UNIT ${unit.number}: ${unit.title}` : 'PELAJARAN';
    if (elTitle) elTitle.innerText = title;
    if (btnStart) {
      if (isAlreadyCompleted) {
        btnStart.innerText = 'LATIHAN ULANG (+5 XP)';
        if (elRewardText) elRewardText.innerText = 'Hadiah: +5 XP';
        if (btnLegendary) btnLegendary.classList.remove('hidden');
      } else {
        btnStart.innerText = 'MULAI (+15 XP)';
        if (elRewardText) elRewardText.innerText = 'Hadiah: +15 XP';
        if (btnLegendary) btnLegendary.classList.add('hidden');
      }
    }

    if (popover) {
      popover.classList.remove('translate-y-full', 'opacity-0', 'pointer-events-none');
    }
  };

  window.closeLessonPopover = function() {
    DuoAudio.playTap();
    const popover = document.getElementById('duo-lesson-popover');
    if (popover) {
      popover.classList.add('translate-y-full', 'opacity-0', 'pointer-events-none');
    }
  };

  let activeChestClaimId = null;

  window.handleChestClick = function(chestId, isLocked) {
    DuoAudio.playTap();
    if (isLocked) {
      showDuoToast('🔒 Selesaikan pelajaran sebelumnya untuk membuka peti!', '🔒');
      return;
    }
    if (DuoState.isChestOpened(chestId)) {
      showDuoToast('✨ Peti hadiah ini sudah kamu ambil!', '🎁');
      return;
    }
    activeChestClaimId = chestId;
    const modal = document.getElementById('duo-chest-modal');
    if (modal) {
      modal.classList.remove('hidden');
      DuoAudio.playChest();
      triggerConfetti('duo-chest-confetti-canvas');
    }
  };

  window.claimChestRewardAndClose = function() {
    DuoAudio.playTap();
    if (activeChestClaimId) {
      DuoState.openChest(activeChestClaimId);
      activeChestClaimId = null;
    }
    const modal = document.getElementById('duo-chest-modal');
    const chestBox = document.getElementById('duo-chest-mascot-box') || (modal ? modal.querySelector('svg') : null);

    let startCoords = { x: window.innerWidth / 2, y: window.innerHeight * 0.45 };
    if (chestBox) {
      const rect = chestBox.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        startCoords = {
          x: rect.left + (rect.width / 2),
          y: rect.top + (rect.height / 2)
        };
      }
    }

    if (modal) modal.classList.add('hidden');
    DuoAudio.playCorrect();

    // 4 Blue gems radiating from chest and flying along parabolic bezier arc to #duo-gems-count
    flyLootParticles({
      fromCoords: startCoords,
      targetType: 'gems',
      count: 4,
      rewardAmount: 0,
      onComplete: () => {
        showDuoToast('🎉 +50 Permata berhasil dikumpulkan!', '💎');
      }
    });

    DuoPath.render();
  };

  window.startSelectedLessonFromPopover = function(isLegendary = false) {
    closeLessonPopover();
    if (!selectedNodeData) return;
    if (DuoState.data.hearts <= 0 && !DuoState.data.unlimitedHearts) {
      openHeartsModalV2();
      return;
    }
    const isCompleted = DuoState.isLessonCompleted(selectedNodeData.lessonId);
    startLessonSession(selectedNodeData.unitId, selectedNodeData.nodeIdx, isCompleted, selectedNodeData.lessonId, isLegendary);
  };

  // 10. Guidebook Modal
  window.openUnitGuidebook = function(unitId) {
    DuoAudio.playTap();
    const unit = DUO_UNITS.find(u => u.id === unitId);
    if (!unit) return;

    const modal = document.getElementById('duo-guidebook-modal');
    const elTitle = document.getElementById('duo-guidebook-title');
    const elBody = document.getElementById('duo-guidebook-body');

    if (elTitle) elTitle.innerText = `Unit ${unit.number}: ${unit.title}`;
    if (elBody) {
      let html = `
        <div class="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 space-y-1">
          <h4 class="font-black text-emerald-900 text-xs uppercase tracking-wider">Ringkasan Materi</h4>
          <p class="text-xs text-emerald-800 leading-relaxed">${unit.guidebook.summary}</p>
        </div>

        <div class="space-y-2">
          <h4 class="font-black text-slate-800 text-xs uppercase tracking-wider">Tata Bahasa Kunci</h4>
      `;

      unit.guidebook.grammarTips.forEach(tip => {
        html += `
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-0.5">
            <h5 class="font-extrabold text-slate-800">${tip.title}</h5>
            <p class="text-slate-600 leading-relaxed">${tip.explanation}</p>
          </div>
        `;
      });

      html += `
        </div>

        <div class="space-y-2">
          <h4 class="font-black text-slate-800 text-xs uppercase tracking-wider">Ungkapan Penting</h4>
          <div class="space-y-1.5">
      `;

      unit.guidebook.keyPhrases.forEach(p => {
        const escaped = p.en.replace(/'/g, "\\'");
        html += `
          <div class="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-xl">
            <div>
              <p class="font-black text-slate-800 text-xs">${p.en}</p>
              <p class="text-[11px] text-slate-500 font-semibold">${p.id}</p>
            </div>
            <button onclick="DuoAudio.speak('${escaped}', false, 'duo', null, this)" class="p-1.5 rounded-full hover:bg-slate-100 text-[#1CB0F6] active:scale-90 transition flex items-center justify-center" title="Dengarkan Audio">
              ${DUO_ICONS.speaker}
            </button>
          </div>
        `;
      });

      html += `
          </div>
        </div>
      `;

      elBody.innerHTML = html;
    }

    if (modal) modal.classList.remove('hidden');
  };

  window.closeGuidebookModal = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-guidebook-modal');
    if (modal) modal.classList.add('hidden');
  };

  // 11. Interactive Lesson Runner Engine (7 Question Types, Keyboard Mode, Hint Bubble, Voice)
  let currentLessonSession = {
    unitId: null,
    lessonId: null,
    isPractice: false,
    questions: [],
    currentIndex: 0,
    totalInitial: 0,
    correctCount: 0,
    mistakeCount: 0,
    consecutiveCombo: 0,
    selectedOption: null,
    arrangedWords: [],
    isAnswerChecked: false,
    inputModeKeyboard: false,
    typedAnswer: '',
    speechPassed: false
  };

  function startLessonSession(unitId, nodeIdx, isPractice = false, lessonId = null, isLegendary = false) {
    DuoAudio.init();
    DuoAudio.playTap();
    hapticFeedback('medium');
    const unit = DUO_UNITS.find(u => u.id === unitId) || DUO_UNITS[0];
    const generatedQuestions = generateQuestionsForLesson(unit, nodeIdx);

    currentLessonSession = {
      unitId: unit.id,
      lessonId: lessonId || `${unit.id}_node_${nodeIdx}`,
      isPractice: isPractice,
      isLegendary: isLegendary,
      questions: generatedQuestions,
      currentIndex: 0,
      totalInitial: generatedQuestions.length,
      correctCount: 0,
      mistakeCount: 0,
      consecutiveCombo: 0,
      selectedOption: null,
      arrangedWords: [],
      isAnswerChecked: false,
      inputModeKeyboard: false,
      typedAnswer: '',
      speechPassed: false
    };

    const modal = document.getElementById('duo-lesson-modal');
    if (modal) {
      if (isLegendary) {
        modal.classList.add('duo-legendary-mode');
      } else {
        modal.classList.remove('duo-legendary-mode');
      }
      modal.classList.remove('hidden');
    }

    // Pre-Lesson Splash Screen ("Siap-siap")
    const splash = document.getElementById('duo-lesson-splash');
    const tipText = document.getElementById('duo-splash-tip-text');
    const splashBadge = splash ? splash.querySelector('span') : null;

    if (isLegendary) {
      if (splashBadge) splashBadge.innerText = '👑 TANTANGAN LEGENDARIS';
      if (tipText) tipText.innerText = '"Buktikan kemahiran tertinggimu! Di mode Legendaris tidak ada petunjuk kata dan tidak ada tombol lewati!"';
    } else {
      if (splashBadge) splashBadge.innerText = 'SIAP-SIAP!';
      const tips = [
        "Praktikkan 15 menit setiap hari untuk membentuk memori jangka panjang!",
        "Jangan takut salah! Setiap kesalahan membantumu belajar lebih cepat.",
        "Dengarkan pelan-pelan dan tirukan ucapan karakternya.",
        "Konsistensi streak harian adalah kunci utama fasih berbahasa!",
        "Kuasai kosakata baru langsung dalam pola kalimat utuh!"
      ];
      if (tipText) {
        tipText.innerText = `"${tips[Math.floor(Math.random() * tips.length)]}"`;
      }
    }
    if (splash) {
      splash.style.opacity = '1';
      splash.classList.remove('hidden');
      setTimeout(() => {
        splash.style.opacity = '0';
        setTimeout(() => {
          splash.classList.add('hidden');
        }, 180);
      }, 350);
    }

    renderCurrentQuestion();
  }

  function generateQuestionsForLesson(unit, nodeIdx) {
    const unitObj = (typeof unit === 'string') ? (DUO_UNITS.find(u => u.id === unit) || DUO_UNITS[0]) : (unit || DUO_UNITS[0]);
    const vocab = (unitObj && unitObj.vocab) || DUO_UNITS[0].vocab;
    const shuffledVocab = [...vocab].sort(() => Math.random() - 0.5);
    const qs = [];

    // Slice vocabulary based on nodeIdx for structured progressive learning
    let nodeSlice = vocab;
    if (nodeIdx === 0) nodeSlice = vocab.slice(0, 9);
    else if (nodeIdx === 1) nodeSlice = vocab.slice(9, 18);
    else if (nodeIdx === 2) nodeSlice = vocab.slice(18, 27);
    else if (nodeIdx === 4) nodeSlice = vocab.slice(27, 35);
    else if (nodeIdx === 5) nodeSlice = vocab; // Unit Checkpoint uses all words

    const pool = [...nodeSlice].sort(() => Math.random() - 0.5);
    const charList = ['junior', 'zari', 'lily', 'oscar', 'bea', 'eddy', 'duo'];

    // Q1: Word Arrangement (Junior / Ana)
    const item1 = pool[0] || shuffledVocab[0];
    const targetWords1 = item1.sentence.split(' ');
    const distractors1 = [
      (pool[1] || shuffledVocab[1]).en.split(' ')[0],
      (pool[2] || shuffledVocab[2]).en.split(' ')[0],
      'very', 'always'
    ].filter(w => !targetWords1.includes(w));
    const bankWords1 = [...targetWords1, ...distractors1.slice(0, 3)].sort(() => Math.random() - 0.5);

    qs.push({
      type: 'word_arrangement',
      vocabTarget: item1.en,
      character: 'junior',
      badge: 'Susun Kata Bahasa Inggris',
      prompt: item1.sentenceId,
      audioSentence: item1.sentence,
      targetSentence: item1.sentence,
      wordBank: bankWords1
    });

    // Q2: Multiple Choice Translation (Zari / Aria)
    const item2 = pool[1] || shuffledVocab[1];
    const choices2 = [
      item2.id,
      (pool[3] || shuffledVocab[3]).id,
      (pool[4] || shuffledVocab[4]).id
    ].sort(() => Math.random() - 0.5);

    qs.push({
      type: 'multiple_choice',
      vocabTarget: item2.en,
      character: 'zari',
      badge: 'Pilih Terjemahan Yang Tepat',
      prompt: item2.en,
      audioSentence: item2.en,
      correctAnswer: item2.id,
      options: choices2
    });

    // Q3: Dedicated Listening Exercise (Oscar / Guy) - NO TEXT PROMPT SPOILER
    const item3 = pool[2] || shuffledVocab[2];
    const targetWords3 = item3.sentence.split(' ');
    const bankWords3 = [...targetWords3, (pool[5] || shuffledVocab[5]).en.split(' ')[0], 'also'].sort(() => Math.random() - 0.5);

    qs.push({
      type: 'listening',
      vocabTarget: item3.en,
      character: 'oscar',
      badge: 'Latihan Mendengarkan',
      prompt: 'Dengarkan audio dan ketik apa yang kamu dengar:',
      audioSentence: item3.sentence,
      targetSentence: item3.sentence,
      wordBank: bankWords3
    });

    // Q4: Hard Exercise / Contextual Dialogue Challenge (Duolingo Muscular Duo Karate Mode)
    const item4 = pool[3] || shuffledVocab[3];
    const dialogueChoices = [
      item4.sentence,
      (pool[6] || shuffledVocab[6]).sentence,
      (pool[7] || shuffledVocab[7]).sentence
    ].sort(() => Math.random() - 0.5);

    qs.push({
      type: 'dialogue',
      vocabTarget: item4.en,
      character: 'duo',
      isHardExercise: true,
      badge: 'Latihan Sulit (XP Ganda)',
      characterSpeech: `Ayo buktikan ketangkasanmu! Terjemahkan: "${item4.sentenceId}"`,
      audioSentence: item4.sentence,
      correctAnswer: item4.sentence,
      options: dialogueChoices
    });

    // Q5: Matching Pairs (Bea / Ava)
    const pairVocab = pool.slice(4, 9).length >= 4 ? pool.slice(4, 8) : shuffledVocab.slice(4, 8);
    const englishCards = pairVocab.map(v => ({ text: v.en, matchId: v.en, lang: 'en' }));
    const indoCards = pairVocab.map(v => ({ text: v.id, matchId: v.en, lang: 'id' }));
    const allCards = [...englishCards, ...indoCards].sort(() => Math.random() - 0.5);

    qs.push({
      type: 'matching',
      vocabTarget: pairVocab[0] ? pairVocab[0].en : 'matching',
      character: 'bea',
      badge: 'Cocokkan Pasangan Kata',
      prompt: 'Ketuk pasangan kata bahasa Inggris dan artinya yang sesuai:',
      cards: allCards,
      totalPairs: pairVocab.length
    });

    // Q6: Fill In The Blank (Duo / Emma)
    const item6 = pool[4] || shuffledVocab[8];
    const sentenceParts = item6.sentence.split(' ');
    const rawBlankWord = sentenceParts[Math.floor(sentenceParts.length / 2)] || item6.en;
    const blankWord = rawBlankWord.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, '').trim();
    const blankSentence = item6.sentence.replace(rawBlankWord, '______');

    const d1 = (pool[5] || shuffledVocab[9]).en.split(' ')[0].replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, '').trim();
    const d2 = (pool[1] || shuffledVocab[1]).en.split(' ')[0].replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, '').trim();
    const optionsSet = new Set([blankWord]);
    if (d1 && d1.toLowerCase() !== blankWord.toLowerCase()) optionsSet.add(d1);
    if (d2 && d2.toLowerCase() !== blankWord.toLowerCase()) optionsSet.add(d2);
    ['always', 'often', 'today', 'really', 'never'].forEach(w => {
      if (optionsSet.size < 3 && w.toLowerCase() !== blankWord.toLowerCase()) optionsSet.add(w);
    });
    const fillChoices = Array.from(optionsSet).sort(() => Math.random() - 0.5);

    qs.push({
      type: 'fill_blank',
      vocabTarget: item6.en,
      character: 'duo',
      badge: 'Lengkapi Kalimat Rumpang',
      prompt: blankSentence,
      hint: item6.sentenceId,
      audioSentence: item6.sentence,
      correctAnswer: blankWord,
      options: fillChoices
    });

    // Q7: Pronunciation / Speaking Practice (Eddy / Eric Coach)
    const item7 = pool[5] || shuffledVocab[9];
    qs.push({
      type: 'speaking',
      vocabTarget: item7.en,
      character: 'eddy',
      badge: 'Latihan Pengucapan Suara',
      prompt: 'Dengarkan lalu ucapkan kalimat berikut:',
      audioSentence: item7.sentence,
      targetSentence: item7.sentence,
      correctAnswer: item7.sentence,
      targetId: item7.sentenceId
    });

    // For Node 5 (Unit Checkpoint Exam): Extra questions with Oscar & Zari
    if (nodeIdx === 5) {
      const item8 = shuffledVocab[12] || pool[0];
      const targetWords8 = item8.sentence.split(' ');
      const bankWords8 = [...targetWords8, 'really', 'never'].sort(() => Math.random() - 0.5);
      qs.push({
        type: 'word_arrangement',
        vocabTarget: item8.en,
        character: 'oscar',
        badge: 'Tantangan Evaluasi Akhir Unit',
        prompt: item8.sentenceId,
        audioSentence: item8.sentence,
        targetSentence: item8.sentence,
        wordBank: bankWords8
      });

      const item9 = shuffledVocab[15] || pool[1];
      qs.push({
        type: 'listening',
        vocabTarget: item9.en,
        character: 'zari',
        badge: 'Ujian Pendengaran Cepat',
        prompt: 'Dengarkan dengan seksama lalu ketik kalimatnya:',
        audioSentence: item9.sentence,
        targetSentence: item9.sentence,
        wordBank: [...item9.sentence.split(' '), 'very'].sort(() => Math.random() - 0.5)
      });
    }

    return qs;
  }

  // Progress Bar Micro Star Sparkles Emitter (Item 3)
  function emitProgressBarSparkles() {
    const progressBar = document.getElementById('duo-lesson-progress-inner');
    const emitter = document.getElementById('duo-progress-sparkles-emitter');
    if (!progressBar || !emitter) return;

    // Release 3 to 5 micro 4px white SVG stars
    const starCount = 3 + Math.floor(Math.random() * 3);
    const starSvg = `
      <svg viewBox="0 0 24 24" class="w-full h-full fill-white filter drop-shadow-[0_0_2px_rgba(255,255,255,0.9)]" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z"/>
      </svg>
    `;

    for (let i = 0; i < starCount; i++) {
      const delay = (i / starCount) * 220; // Stagger across the 300ms transition
      setTimeout(() => {
        if (!progressBar.isConnected || !emitter.isConnected) return;

        const barRect = progressBar.getBoundingClientRect();
        const emitterRect = emitter.getBoundingClientRect();
        if (emitterRect.width <= 0) return;

        // Calculate leading edge (rightmost boundary of the green bar)
        const leadingX = Math.max(6, Math.min(emitterRect.width - 4, barRect.right - emitterRect.left));
        const centerY = emitterRect.height / 2;

        const star = document.createElement('div');
        star.className = 'duo-star-sparkle';
        star.innerHTML = starSvg;

        // Dynamic burst trajectory: upwards fan with rotation over 300ms
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
        const dist = 12 + Math.random() * 14;
        const dx = (Math.cos(angle) * dist).toFixed(1);
        const dy = (Math.sin(angle) * dist - 8).toFixed(1);
        const rot = (Math.random() > 0.5 ? 1 : -1) * (90 + Math.random() * 180);

        star.style.left = `${leadingX}px`;
        star.style.top = `${centerY}px`;
        star.style.setProperty('--sparkle-dx', `${dx}px`);
        star.style.setProperty('--sparkle-dy', `${dy}px`);
        star.style.setProperty('--sparkle-rot', `${rot}deg`);

        emitter.appendChild(star);

        setTimeout(() => {
          if (star.parentNode) star.remove();
        }, 320);
      }, delay);
    }
  }

  // Progress Bar Glare Trailing Slide Effect & Sparkles Emitter Trigger
  function triggerProgressGlare() {
    const progressBar = document.getElementById('duo-lesson-progress-inner');
    if (!progressBar) return;
    const oldGlare = progressBar.querySelector('.duo-progress-glare');
    if (oldGlare) oldGlare.remove();
    const glare = document.createElement('div');
    glare.className = 'duo-progress-glare';
    progressBar.appendChild(glare);
    setTimeout(() => {
      if (glare.parentNode) glare.remove();
    }, 700);

    // Emit 3 to 5 micro white SVG stars from the leading edge
    emitProgressBarSparkles();
  }

  let duoTypingTimer = null;

  function renderCurrentQuestion() {
    if (duoTypingTimer) {
      clearTimeout(duoTypingTimer);
      duoTypingTimer = null;
    }

    // Stop and unbind any speech recognition immediately when rendering any question
    stopSpeechRecognitionEngine();

    const s = currentLessonSession;
    if (s.currentIndex >= s.questions.length) {
      finishLessonSession();
      return;
    }

    s.currentQuestion = s.questions[s.currentIndex];
    s.selectedOption = null;
    s.arrangedWords = [];
    s.typedAnswer = '';
    s.isAnswerChecked = false;
    s.speechPassed = false;

    // Listening mode defaults to keyboard input mode as in authentic Duolingo
    if (s.currentQuestion.type === 'listening') {
      s.inputModeKeyboard = true;
    }

    // Preload audio for current question (zero-latency playback)
    DuoAudio.preloadQuestion(s.currentQuestion);

    // Update Progress Bar
    const progressPercent = Math.min(100, Math.round((s.currentIndex / s.totalInitial) * 100));
    const progressBar = document.getElementById('duo-lesson-progress-inner');
    if (progressBar) {
      progressBar.style.width = `${Math.max(10, progressPercent)}%`;
      if (s.currentIndex > 0) {
        triggerProgressGlare();
      }
    }

    // Reset Question Body Push-Up
    const qBody = document.getElementById('duo-question-body');
    if (qBody) {
      qBody.classList.remove('duo-question-pushed');
    }

    // Update Hearts display
    const elHearts = document.getElementById('duo-lesson-hearts-val');
    if (elHearts) elHearts.innerText = DuoState.data.unlimitedHearts ? '∞' : DuoState.data.hearts;
    const heartWrapper = document.getElementById('duo-lesson-heart-icon-wrapper');
    if (heartWrapper) {
      if (DuoState.data.unlimitedHearts) {
        heartWrapper.innerHTML = DUO_ICONS.heart_super_holo;
      } else if (DuoState.data.hearts > 0) {
        heartWrapper.innerHTML = `
          <svg viewBox="0 0 32 30" class="w-5 h-5 select-none inline-block shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 28.5 C16 28.5 2 20 2 10.5 C2 5.5 6 1.5 11 1.5 C13.5 1.5 15.5 2.8 16 4 C16.5 2.8 18.5 1.5 21 1.5 C26 1.5 30 5.5 30 10.5 C30 20 16 28.5 16 28.5 Z" fill="#EA2B2B"/>
            <path d="M16 27 C16 27 3 19 3 10 C3 5.5 6.5 2 11 2 C13.5 2 15.2 3.2 16 4.5 C16.8 3.2 18.5 2 21 2 C25.5 2 29 5.5 29 10 C29 19 16 27 16 27 Z" fill="#FF4B4B"/>
            <ellipse cx="9" cy="8" rx="2" ry="3.5" transform="rotate(-30 9 8)" fill="#FFFFFF" opacity="0.65"/>
          </svg>
        `;
      }
    }

    // Reset Evaluation Sheet to Precheck State & Hide Peeking Drawer Mascot
    const precheck = document.getElementById('duo-eval-precheck');
    const evalCorrect = document.getElementById('duo-eval-correct');
    const evalWrong = document.getElementById('duo-eval-wrong');
    const btnCheck = document.getElementById('duo-btn-check');
    const peekContainer = document.getElementById('duo-eval-peek-container');

    if (precheck) precheck.classList.remove('hidden');
    if (evalCorrect) evalCorrect.classList.add('hidden');
    if (evalWrong) evalWrong.classList.add('hidden');
    if (peekContainer) peekContainer.classList.add('hidden');

    if (btnCheck) {
      btnCheck.disabled = true;
      btnCheck.innerText = 'PERIKSA';
      btnCheck.className = 'duo-btn duo-btn-green py-3 px-8 text-sm disabled:cursor-not-allowed disabled:pointer-events-none';
    }

    // Item 2: Emergency "Can't Listen / Can't Speak Now" Button Visibility
    const btnCantListen = document.getElementById('duo-btn-cant-listen');
    const labelCantListen = document.getElementById('duo-cant-listen-label');

    // Auto-bypass if user muted listening/speaking for 15 minutes
    if (s.currentQuestion.type === 'listening' && DuoState.data.cantListenUntil && Date.now() < DuoState.data.cantListenUntil) {
      s.currentQuestion.type = 'word_arrangement';
      s.currentQuestion.badge = 'Susun Kata Bahasa Inggris';
    }
    if (s.currentQuestion.type === 'speaking' && DuoState.data.cantSpeakUntil && Date.now() < DuoState.data.cantSpeakUntil) {
      s.speechPassed = true;
      s.isAnswerChecked = true;
      setTimeout(() => nextLessonQuestion(), 60);
      return;
    }

    if (btnCantListen) {
      if (s.currentQuestion.type === 'listening') {
        btnCantListen.classList.remove('hidden');
        if (labelCantListen) labelCantListen.innerText = 'Tidak bisa dengar sekarang';
      } else if (s.currentQuestion.type === 'speaking') {
        btnCantListen.classList.remove('hidden');
        if (labelCantListen) labelCantListen.innerText = 'Tidak bisa bicara sekarang';
      } else {
        btnCantListen.classList.add('hidden');
      }
    }

    // ==================== 3. ADAPTIVE DIFFICULTY ENGINE ====================
    // A. Mode Ketik Manual Murni (Super Recall): Jika combo > 5
    if (s.consecutiveCombo > 5) {
      if (s.currentQuestion.type === 'word_arrangement' || s.currentQuestion.type === 'listening') {
        s.inputModeKeyboard = true;
        s.currentQuestion.hideWordBank = true;
      }
    }
    // B. Mode Pilihan Ganda Bergambar (Morale Saver): Jika nyawa tinggal 1 atau baru salah
    else if ((DuoState.data.hearts <= 1 && !DuoState.data.unlimitedHearts) || s.lastAnswerWasWrong) {
      if (s.currentQuestion.type === 'word_arrangement' || s.currentQuestion.type === 'listening') {
        s.currentQuestion.type = 'multiple_choice';
        s.currentQuestion.isVisualChoice = true;
        s.inputModeKeyboard = false;
        const target = s.currentQuestion.targetSentence || s.currentQuestion.prompt || 'Hello';
        const altPool = ['Good morning, Alex', 'Thank you very much', 'Nice to meet you', 'How are you doing'];
        const alts = altPool.filter(a => a !== target);
        s.currentQuestion.correctAnswer = target;
        s.currentQuestion.options = [target, alts[0] || 'Yes', alts[1] || 'No'].sort(() => Math.random() - 0.5);
        s.currentQuestion.visualIcons = ['🌟', '📘', '✨'];
      }
    }

    // Render Badge & Counter
    const modal = document.getElementById('duo-lesson-modal');
    const isHard = s.currentQuestion.isHardExercise && !s.isLegendary;

    if (modal) {
      if (s.isLegendary) {
        modal.classList.add('duo-legendary-mode');
        modal.classList.remove('duo-hard-mode');
      } else if (isHard) {
        modal.classList.add('duo-hard-mode');
        modal.classList.remove('duo-legendary-mode');
      } else {
        modal.classList.remove('duo-legendary-mode');
        modal.classList.remove('duo-hard-mode');
      }
    }

    const elBadge = document.getElementById('duo-question-badge');
    const elCounter = document.getElementById('duo-question-counter');
    const elText = document.getElementById('duo-question-text');
    const speakerBtn = document.getElementById('duo-question-speaker-btn');
    const turtleBtn = document.getElementById('duo-question-turtle-btn');
    const charAvatar = document.getElementById('duo-question-character-avatar');
    const charTag = document.getElementById('duo-question-character-name');

    if (elBadge) {
      if (s.isLegendary) {
        elBadge.innerHTML = '👑 TANTANGAN LEGENDARIS';
        elBadge.className = 'px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-900 border border-amber-300 shadow-xs';
      } else if (isHard) {
        elBadge.innerHTML = '🔥 LATIHAN SULIT (XP GANDA)';
        elBadge.className = 'px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white border border-red-400 shadow-xs animate-pulse';
      } else if (s.consecutiveCombo > 5) {
        elBadge.innerHTML = `🔥 COMBO ${s.consecutiveCombo}! KETIK MANUAL MURNI (SUPER RECALL)`;
        elBadge.className = 'px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-red-500 via-orange-500 to-amber-500 text-white shadow-xs';
      } else if ((DuoState.data.hearts <= 1 && !DuoState.data.unlimitedHearts) || s.lastAnswerWasWrong) {
        elBadge.innerHTML = '🛡️ BANTUAN MORAL: PILIHAN BERGAMBAR';
        elBadge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-sky-100 text-sky-800 border border-sky-300 shadow-xs';
      } else if (s.currentQuestion._isSRSRequeue) {
        elBadge.innerHTML = '🔄 ULASAN SPATIAL SRS DUOLINGO';
        elBadge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-300 shadow-xs';
      } else {
        elBadge.innerText = s.currentQuestion.badge;
        elBadge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200';
      }
    }
    if (elCounter) elCounter.innerText = `${s.currentIndex + 1} / ${s.totalInitial}`;

    // Render Character Avatar and Name Tag (Junior, Zari, Lily, Oscar, Bea, Eddy, Duo)
    const charKey = isHard ? 'duo' : (s.currentQuestion.character || 'duo').toLowerCase();
    const charData = DUO_CHARACTERS[charKey] || DUO_CHARACTERS.duo;
    if (charTag) charTag.innerText = isHard ? '🥋 Duo (Latihan Keras)' : charData.tag;

    // Item 3: Duolingo Mascot Typing Bubble Animation (. . .)
    let targetPromptHtml = '';
    if (s.currentQuestion.type === 'listening') {
      targetPromptHtml = `
        <div class="flex items-center gap-2 text-slate-500 font-bold italic py-1">
          <svg class="w-5 h-5 text-[#1CB0F6] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/></svg>
          <span>Dengarkan audio dan ketik apa yang kamu dengar...</span>
        </div>
      `;
    } else if (s.currentQuestion.type === 'dialogue') {
      const speech = s.currentQuestion.characterSpeech || '';
      const words = speech.split(' ');
      let hintHtml = '';
      words.forEach(w => {
        const cleanW = w.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "");
        const isNew = cleanW.length > 2 && !DuoState.isWordLearned(cleanW);
        const cls = isNew ? 'duo-hint-word duo-new-word' : 'duo-hint-word';
        hintHtml += `<span class="${cls}" data-hint-word="${escapeHtml(cleanW)}" onclick="showWordHint(this, null, ${isNew})">${escapeHtml(w)}</span> `;
      });
      targetPromptHtml = hintHtml;
    } else {
      const words = (s.currentQuestion.prompt || '').split(' ');
      let hintHtml = '';
      words.forEach(w => {
        const cleanW = w.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "");
        const isEnglish = /[a-zA-Z]/.test(cleanW);
        const isNew = isEnglish && cleanW.length > 2 && !DuoState.isWordLearned(cleanW);
        const cls = isNew ? 'duo-hint-word duo-new-word' : 'duo-hint-word';
        hintHtml += `<span class="${cls}" data-hint-word="${escapeHtml(cleanW)}" onclick="showWordHint(this, null, ${isNew})">${escapeHtml(w)}</span> `;
      });
      targetPromptHtml = hintHtml;
      if (s.currentQuestion.type === 'fill_blank' && s.currentQuestion.hint) {
        targetPromptHtml += `<div class="mt-2 text-xs font-bold text-slate-500 dark:text-slate-400 italic">"${escapeHtml(s.currentQuestion.hint)}"</div>`;
      }
    }

    const typingBubbleHtml = `
      <div id="duo-typing-indicator" class="flex items-center gap-1.5 py-1.5 px-2 select-none" aria-label="Mascot is typing">
        <span class="w-2.5 h-2.5 rounded-full bg-slate-400 dark:bg-slate-300 duo-typing-dot-1 inline-block"></span>
        <span class="w-2.5 h-2.5 rounded-full bg-slate-400 dark:bg-slate-300 duo-typing-dot-2 inline-block"></span>
        <span class="w-2.5 h-2.5 rounded-full bg-slate-400 dark:bg-slate-300 duo-typing-dot-3 inline-block"></span>
      </div>
    `;

    // Render typing indicator initially & mascot in speaking expression
    if (elText) elText.innerHTML = typingBubbleHtml;
    if (charAvatar) charAvatar.innerHTML = isHard ? getCharacterAvatar('duo', 'hard_mode') : getCharacterAvatar(charKey, 'speaking');
    if (speakerBtn) speakerBtn.classList.add('hidden');
    if (turtleBtn) turtleBtn.classList.add('hidden');

    const currentQRef = s.currentQuestion;
    duoTypingTimer = setTimeout(() => {
      duoTypingTimer = null;
      if (!currentLessonSession || currentLessonSession.currentQuestion !== currentQRef) return;

      if (elText) elText.innerHTML = targetPromptHtml;
      if (charAvatar) charAvatar.innerHTML = isHard ? getCharacterAvatar('duo', 'hard_mode') : getCharacterAvatar(charKey, 'idle');

      if (currentQRef.audioSentence) {
        const isIndoWordArrangement = (currentQRef.type === 'word_arrangement');
        const isListening = (currentQRef.type === 'listening');
        if (speakerBtn) {
          if (isIndoWordArrangement || isListening) speakerBtn.classList.add('hidden');
          else speakerBtn.classList.remove('hidden');
        }
        if (turtleBtn) {
          if (isIndoWordArrangement || isListening) turtleBtn.classList.add('hidden');
          else turtleBtn.classList.remove('hidden');
        }
        if (currentQRef.type === 'listening' || currentQRef.type === 'speaking') {
          setTimeout(() => {
            playCurrentQuestionAudio(false);
          }, 100);
        }
      }
    }, 120);

    // Toggle Input Mode switch visibility (Sembunyikan saat mode mengetik manual murni combo > 5)
    const modeToggle = document.getElementById('duo-input-mode-toggle');
    if (modeToggle) {
      if (s.consecutiveCombo > 5 || s.currentQuestion.hideWordBank) {
        modeToggle.classList.add('hidden');
      } else if (s.currentQuestion.type === 'word_arrangement' || s.currentQuestion.type === 'listening') {
        modeToggle.classList.remove('hidden');
        const modeText = document.getElementById('duo-input-mode-text');
        if (modeText) modeText.innerText = s.inputModeKeyboard ? 'Beralih ke bank kata' : 'Beralih ke input ketik keyboard';
      } else {
        modeToggle.classList.add('hidden');
      }
    }

    // Render Body according to Question Type
    const body = document.getElementById('duo-question-body');
    if (!body) return;

    if (s.currentQuestion.type === 'listening') {
      if (s.inputModeKeyboard) {
        renderListeningUI(body, s.currentQuestion);
      } else {
        renderWordArrangementUI(body, s.currentQuestion);
      }
    } else if (s.currentQuestion.type === 'word_arrangement') {
      if (s.inputModeKeyboard) {
        renderKeyboardInputUI(body);
      } else {
        renderWordArrangementUI(body, s.currentQuestion);
      }
    } else if (s.currentQuestion.type === 'multiple_choice' || s.currentQuestion.type === 'fill_blank' || s.currentQuestion.type === 'dialogue') {
      renderMultipleChoiceUI(body, s.currentQuestion);
    } else if (s.currentQuestion.type === 'matching') {
      renderMatchingUI(body, s.currentQuestion);
    } else if (s.currentQuestion.type === 'speaking') {
      renderSpeakingUI(body, s.currentQuestion);
    }
  }

  // Emergency Can't Listen / Speak Now Handler (Item 2)
  window.handleCantListenOrSpeakNow = function() {
    const s = currentLessonSession;
    if (!s || !s.currentQuestion) return;
    DuoAudio.playTap();
    const qType = s.currentQuestion.type;

    if (qType === 'listening') {
      DuoState.data.cantListenUntil = Date.now() + 15 * 60 * 1000;
      DuoState.save();
      showDuoToast('🔇 Latihan mendengarkan dinonaktifkan selama 15 menit', '🎧');
    } else if (qType === 'speaking') {
      DuoState.data.cantSpeakUntil = Date.now() + 15 * 60 * 1000;
      DuoState.save();
      showDuoToast('🔇 Latihan berbicara dinonaktifkan selama 15 menit', '🎙️');
    }

    // Bypass current question without mistake count or heart reduction
    s.isAnswerChecked = true;
    nextLessonQuestion();
  };

  // Floating Hint Tooltip Logic
  let activeTooltipTimer = null;
  let activeTooltipWord = '';

  window.showWordHint = function(elem, word, isNew = false) {
    if (currentLessonSession && currentLessonSession.isLegendary) {
      // In Legendary Challenge mode, hints/translation peek are strictly prohibited!
      return;
    }
    const resolvedWord = (word && typeof word === 'string') 
      ? word 
      : (elem ? (elem.getAttribute('data-hint-word') || elem.innerText || '').trim() : '');
    if (!resolvedWord) return;

    DuoAudio.playTap();
    const charKey = currentLessonSession?.currentQuestion?.character || 'duo';
    DuoAudio.speakWord(resolvedWord, charKey);
    activeTooltipWord = resolvedWord;

    let meaning = '';
    let ipa = '';
    for (const u of DUO_UNITS) {
      const match = u.vocab.find(v => v.en.toLowerCase() === resolvedWord.toLowerCase() || v.id.toLowerCase() === resolvedWord.toLowerCase());
      if (match) {
        meaning = match.id;
        ipa = match.ipa;
        break;
      }
    }
    if (!meaning) meaning = 'Ketuk untuk dengarkan pelafalan';

    const tooltip = document.getElementById('duo-word-tooltip');
    const elW = document.getElementById('duo-tooltip-word');
    const elM = document.getElementById('duo-tooltip-meaning');
    const elI = document.getElementById('duo-tooltip-ipa');
    const elNewBadge = document.getElementById('duo-tooltip-new-badge');

    if (tooltip && elW && elM) {
      elW.innerText = resolvedWord;
      elM.innerText = meaning;
      if (elI) elI.innerText = ipa;

      if (elNewBadge) {
        if (isNew) elNewBadge.classList.remove('hidden');
        else elNewBadge.classList.add('hidden');
      }

      const rect = elem.getBoundingClientRect();
      const modal = document.getElementById('duo-lesson-modal');
      const modalRect = modal ? modal.getBoundingClientRect() : { left: 0, top: 0 };

      const left = Math.max(10, rect.left - modalRect.left - 20);
      const top = rect.bottom - modalRect.top + 8;

      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
      tooltip.classList.remove('hidden');

      if (activeTooltipTimer) clearTimeout(activeTooltipTimer);
      activeTooltipTimer = setTimeout(() => {
        tooltip.classList.add('hidden');
      }, 4000);
    }
  };

  window.playTooltipAudio = function() {
    if (activeTooltipWord) {
      const charKey = currentLessonSession?.currentQuestion?.character || 'duo';
      DuoAudio.speakWord(activeTooltipWord, charKey);
    }
  };

  // Keyboard Mode Toggle
  window.toggleLessonInputMode = function() {
    DuoAudio.playTap();
    const s = currentLessonSession;
    s.inputModeKeyboard = !s.inputModeKeyboard;
    const body = document.getElementById('duo-question-body');
    const modeText = document.getElementById('duo-input-mode-text');

    if (s.currentQuestion.type === 'listening') {
      if (s.inputModeKeyboard) {
        if (modeText) modeText.innerText = 'Beralih ke bank kata';
        renderListeningUI(body, s.currentQuestion);
      } else {
        if (modeText) modeText.innerText = 'Beralih ke input ketik keyboard';
        renderWordArrangementUI(body, s.currentQuestion);
      }
    } else {
      if (s.inputModeKeyboard) {
        if (modeText) modeText.innerText = 'Beralih ke bank kata';
        renderKeyboardInputUI(body);
      } else {
        if (modeText) modeText.innerText = 'Beralih ke input ketik keyboard';
        renderWordArrangementUI(body, s.currentQuestion);
      }
    }
  };


  function renderKeyboardInputUI(container) {
    const s = currentLessonSession;
    container.innerHTML = `
      <div class="space-y-3 pt-2">
        <textarea 
          id="duo-typed-answer" 
          oninput="handleLessonTypedInput(this.value)" 
          onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();handleCheckButtonClick(event);}"
          placeholder="Ketik jawaban dalam bahasa Inggris di sini..." 
          rows="3" 
          class="w-full p-4 rounded-2xl border-2 border-slate-200 focus:border-[#58CC02] focus:outline-none text-base font-extrabold text-slate-800 bg-slate-50 transition resize-none shadow-inner">${s.typedAnswer || ''}</textarea>
        <p class="text-[11px] font-bold text-slate-400">Tekan tombol Periksa atau Enter jika jawabanmu sudah siap.</p>
      </div>
    `;
    setTimeout(() => {
      const input = document.getElementById('duo-typed-answer');
      if (input) input.focus();
    }, 100);
  }

  // Dedicated Listening UI (Audio Hero Player + Turtle Player + Keyboard Input Box)
  function renderListeningUI(container, q) {
    const s = currentLessonSession;
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center space-y-4 py-2">
        <!-- Audio Controls (Hero Speaker + Turtle Slow) -->
        <div class="flex items-center justify-center gap-5 py-4 w-full">
          <!-- Hero Speaker Button (Normal Speed) -->
          <button id="duo-hero-speaker-btn" onclick="playCurrentQuestionAudio(false)" class="w-20 h-20 rounded-full duo-btn duo-btn-blue shadow-xl flex items-center justify-center transition active:scale-95 text-white" title="Dengarkan Kecepatan Normal">
            <svg viewBox="0 0 24 24" class="w-10 h-10 select-none fill-current"><path d="M3 9V15H7L12 20V4L7 9H3Z"/><path d="M16.5 12C16.5 10.2 15.5 8.7 14 7.9V16.1C15.5 15.3 16.5 13.8 16.5 12Z"/><path d="M14 3.2V5.3C16.9 6.2 19 8.9 19 12C19 15.1 16.9 17.8 14 18.7V20.8C18 19.8 21 16.2 21 12C21 7.8 18 4.2 14 3.2Z"/></svg>
          </button>

          <!-- Turtle Speaker Button (Slow Speed) -->
          <button id="duo-hero-turtle-btn" onclick="playCurrentQuestionAudio(true)" class="w-14 h-14 rounded-full duo-btn duo-btn-white shadow-md flex items-center justify-center transition active:scale-95 text-[#1CB0F6]" title="Pelafalan Lambat">
            <svg viewBox="0 0 24 24" class="w-7 h-7 select-none fill-current"><path d="M12 4C8.7 4 6 6.7 6 10C6 11.2 6.4 12.3 7 13.2V17C7 18.1 7.9 19 9 19H15C16.1 19 17 18.1 17 17V13.2C17.6 12.3 18 11.2 18 10C18 6.7 15.3 4 12 4ZM10 17H8V15.5C8.6 16.1 9.2 16.6 10 17ZM16 15.5V17H14C14.8 16.6 15.4 16.1 16 15.5ZM12 6C14.2 6 16 7.8 16 10H8C8 7.8 9.8 6 12 6Z"/><circle cx="5" cy="11" r="1.5" fill="currentColor"/><circle cx="19" cy="11" r="1.5" fill="currentColor"/></svg>
          </button>
        </div>

        <div id="duo-listening-input-wrapper" class="w-full space-y-3">
          <textarea 
            id="duo-typed-answer" 
            oninput="handleLessonTypedInput(this.value)" 
            onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();handleCheckButtonClick(event);}"
            placeholder="Ketik apa yang kamu dengar dalam bahasa Inggris..." 
            rows="3" 
            class="w-full p-4 rounded-2xl border-2 border-slate-200 focus:border-[#58CC02] focus:outline-none text-base font-extrabold text-slate-800 bg-slate-50 transition resize-none shadow-inner">${s.typedAnswer || ''}</textarea>
        </div>

        <!-- Can't listen now skip option -->
        <button onclick="skipListeningPractice()" class="text-xs font-bold text-slate-400 hover:text-slate-600 underline pt-1">
          Tidak bisa mendengarkan sekarang? Lewati audio
        </button>
      </div>
    `;

    setTimeout(() => {
      const input = document.getElementById('duo-typed-answer');
      if (input) input.focus();
    }, 150);
  }

  window.skipListeningPractice = function() {
    DuoAudio.playTap();
    showDuoToast('🎧 Latihan mendengar dilewati', 'ℹ️');
    const s = currentLessonSession;
    s.currentIndex++;
    renderCurrentQuestion();
  };

  window.handleLessonTypedInput = function(val) {
    const s = currentLessonSession;
    s.typedAnswer = val;
    const btnCheck = document.getElementById('duo-btn-check');
    if (btnCheck) {
      btnCheck.disabled = (!val || val.trim().length === 0);
    }
  };

  // Word Arrangement UI with Ghost Slots
  function renderWordArrangementUI(container, q) {
    let html = `
      <!-- Target Answer Slots -->
      <div id="duo-slot-line" class="duo-slot-line bg-slate-50 rounded-2xl p-3 border-2 border-slate-200">
        <span id="duo-slot-placeholder" class="text-xs font-bold text-slate-400 select-none">Ketuk kata-kata di bawah untuk menyusun kalimat...</span>
      </div>

      <!-- Word Bank with Preserved Positions (Ghost Slots) -->
      <div id="duo-word-bank" class="flex flex-wrap items-center justify-center gap-1.5 pt-4">
    `;

    q.wordBank.forEach((w, idx) => {
      html += `
        <div id="duo-bank-slot-${idx}" class="inline-block">
          <button id="duo-bank-tile-${idx}" onclick="handleWordTileClick(${idx})" class="duo-word-tile" type="button">
            ${escapeHtml(w)}
          </button>
        </div>
      `;
    });

    html += `</div>`;
    container.innerHTML = html;
  }

  window.handleWordTileClick = function(idxOrWord, maybeIdx) {
    // Authentic Duolingo tactile bubbly pop bloop sound (Item 3)
    DuoAudio.playTileTap();
    const s = currentLessonSession;
    if (!s || !s.currentQuestion) return;

    let idx = (typeof idxOrWord === 'number') ? idxOrWord : maybeIdx;
    let word = (typeof idxOrWord === 'string') 
      ? idxOrWord 
      : (s.currentQuestion.wordBank && s.currentQuestion.wordBank[idx]);

    if (word === undefined || word === null) return;

    const tile = document.getElementById(`duo-bank-tile-${idx}`);
    const slot = document.getElementById(`duo-bank-slot-${idx}`);
    if (!tile || !slot || tile.classList.contains('hidden')) return;

    // Speak word tile in authentic Duolingo character voice!
    const charKey = s.currentQuestion?.character || 'duo';
    DuoAudio.speakWord(word, charKey);

    // Add to arranged
    s.arrangedWords.push({ word, idx });

    // Replace bank tile with dashed ghost placeholder holding identical dimensions!
    tile.classList.add('hidden');
    const ghost = document.createElement('div');
    ghost.id = `duo-bank-ghost-${idx}`;
    ghost.className = 'duo-word-tile-ghost';
    ghost.innerText = word;
    slot.appendChild(ghost);

    updateWordSlotLine();
  };

  window.handleSlotWordRemove = function(slotIdx) {
    DuoAudio.playTileRemove();
    const s = currentLessonSession;
    if (!s || slotIdx >= s.arrangedWords.length) return;

    const removed = s.arrangedWords.splice(slotIdx, 1)[0];
    const tile = document.getElementById(`duo-bank-tile-${removed.idx}`);
    const ghost = document.getElementById(`duo-bank-ghost-${removed.idx}`);

    if (ghost) ghost.remove();
    if (tile) tile.classList.remove('hidden');

    updateWordSlotLine();
  };

  function updateWordSlotLine() {
    const s = currentLessonSession;
    const line = document.getElementById('duo-slot-line');
    const btnCheck = document.getElementById('duo-btn-check');
    if (!line) return;

    if (s.arrangedWords.length === 0) {
      line.innerHTML = '<span id="duo-slot-placeholder" class="text-xs font-bold text-slate-400 select-none">Ketuk kata-kata di bawah untuk menyusun kalimat...</span>';
      if (btnCheck) btnCheck.disabled = true;
    } else {
      let html = '';
      s.arrangedWords.forEach((item, slotIdx) => {
        html += `
          <button onclick="handleSlotWordRemove(${slotIdx})" class="duo-word-tile bg-white text-slate-800 shadow-xs" type="button">
            ${escapeHtml(item.word)}
          </button>
        `;
      });
      line.innerHTML = html;
      if (btnCheck) btnCheck.disabled = false;
    }
  }

  // Multiple Choice UI with Keyboard shortcuts [1], [2], [3] and Visual Morale-Saver Cards
  function renderMultipleChoiceUI(container, q) {
    let html = `<div class="space-y-2.5">`;
    q.options.forEach((opt, idx) => {
      const keyNum = idx + 1;
      const visualIcon = (q.isVisualChoice && q.visualIcons && q.visualIcons[idx])
        ? `<div class="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-xl shrink-0 shadow-xs">${q.visualIcons[idx]}</div>`
        : '';
      html += `
        <div id="duo-opt-${idx}" onclick="handleOptionSelect(${idx})" class="duo-option-card flex items-center justify-between cursor-pointer">
          <div class="flex items-center gap-3">
            <span class="w-6 h-6 rounded-lg bg-slate-100 text-slate-500 font-extrabold text-xs flex items-center justify-center border border-slate-200 shrink-0">
              ${keyNum}
            </span>
            ${visualIcon}
            <span class="text-sm font-bold text-slate-800">${escapeHtml(opt)}</span>
          </div>
          <span class="text-slate-300 text-sm font-black opt-indicator shrink-0">○</span>
        </div>
      `;
    });
    html += `</div>`;
    container.innerHTML = html;
  }

  window.handleOptionSelect = function(idxOrOpt, maybeIdx) {
    DuoAudio.playTap();
    const s = currentLessonSession;
    if (!s || !s.currentQuestion) return;

    let idx = (typeof idxOrOpt === 'number') ? idxOrOpt : maybeIdx;
    let optionText = (typeof idxOrOpt === 'string') 
      ? idxOrOpt 
      : (s.currentQuestion.options && s.currentQuestion.options[idx]);

    s.selectedOption = optionText;

    const cards = document.querySelectorAll('.duo-option-card');
    cards.forEach((card, i) => {
      const indicator = card.querySelector('.opt-indicator');
      if (i === idx) {
        card.classList.add('selected');
        if (indicator) {
          indicator.innerText = '●';
          indicator.classList.add('text-[#1CB0F6]');
        }
      } else {
        card.classList.remove('selected');
        if (indicator) {
          indicator.innerText = '○';
          indicator.classList.remove('text-[#1CB0F6]');
        }
      }
    });

    const btnCheck = document.getElementById('duo-btn-check');
    if (btnCheck) btnCheck.disabled = false;
  };

  // Matching Pairs Logic
  let matchSelected = null;
  let matchedPairsCount = 0;

  function renderMatchingUI(container, q) {
    matchSelected = null;
    matchedPairsCount = 0;

    let html = `<div class="grid grid-cols-2 gap-2.5">`;
    q.cards.forEach((card, idx) => {
      html += `
        <div id="duo-match-card-${idx}" onclick="handleMatchCardClick(${idx})" class="duo-match-tile">
          ${escapeHtml(card.text)}
        </div>
      `;
    });
    html += `</div>`;
    container.innerHTML = html;
  }

  window.handleMatchCardClick = function(cardIdx, textParam, matchIdParam) {
    DuoAudio.playTap();
    const s = currentLessonSession;
    if (!s || !s.currentQuestion || !s.currentQuestion.cards) return;

    const cardData = s.currentQuestion.cards[cardIdx];
    if (!cardData) return;
    const text = textParam || cardData.text;
    const matchId = matchIdParam || cardData.matchId;

    const cardEl = document.getElementById(`duo-match-card-${cardIdx}`);
    if (!cardEl || cardEl.classList.contains('matched')) return;

    // In Duolingo, tapping an English word card pronounces it immediately!
    if (cardData && cardData.lang === 'en') {
      DuoAudio.speakWord(text, s.currentQuestion?.character || 'bea');
    }

    if (!matchSelected) {
      matchSelected = { cardIdx, text, matchId };
      cardEl.classList.add('selected');
    } else {
      if (matchSelected.cardIdx === cardIdx) {
        cardEl.classList.remove('selected');
        matchSelected = null;
        return;
      }

      const firstCardEl = document.getElementById(`duo-match-card-${matchSelected.cardIdx}`);
      if (matchSelected.matchId === matchId) {
        // Match Success!
        DuoAudio.playCorrect();
        hapticFeedback('success');
        if (firstCardEl) {
          firstCardEl.classList.remove('selected');
          firstCardEl.classList.add('matched');
        }
        cardEl.classList.add('matched');
        matchedPairsCount++;

        matchSelected = null;

        // Evaluasi penyelesaian pasangan kartu (Matching Pairs)
        const totalTiles = document.querySelectorAll('.duo-match-tile').length;
        const matchedTiles = document.querySelectorAll('.duo-match-tile.matched').length;

        const q = s.currentQuestion;
        if (totalTiles > 0 && matchedTiles === totalTiles) {
          if (q && q.totalPairs) {
            matchedPairsCount = Math.max(matchedPairsCount, q.totalPairs);
          }
          const btnCheck = document.getElementById('duo-btn-check');
          if (btnCheck) {
            btnCheck.disabled = false;
          }
          setTimeout(() => {
            if (btnCheck) {
              btnCheck.click();
            } else if (typeof handleCheckButtonClick === 'function') {
              handleCheckButtonClick();
            }
          }, 200);
        }
      } else {
        // Mismatch!
        DuoAudio.playWrong();
        hapticFeedback('error');
        if (firstCardEl) firstCardEl.classList.add('wrong');
        cardEl.classList.add('wrong');

        setTimeout(() => {
          if (firstCardEl) firstCardEl.classList.remove('selected', 'wrong');
          if (cardEl) cardEl.classList.remove('selected', 'wrong');
          matchSelected = null;
        }, 400);
      }
    }
  };


  // Speaking / Pronunciation Practice UI & Waveform Visualizer
  let isSpeechRecording = false;
  let recognitionInstance = null;
  let speechWaveAudioCtx = null;
  let speechWaveAnalyser = null;
  let speechWaveStream = null;
  let speechWaveAnimId = null;
  let speechSimTimer = null;

  function startWaveformVisualization() {
    stopWaveformVisualization(false);
    const waveContainer = document.getElementById('duo-speech-waveform');
    if (!waveContainer) return;
    waveContainer.classList.remove('hidden');

    const bars = waveContainer.querySelectorAll('.duo-wave-bar');
    bars.forEach(b => {
      b.classList.remove('success');
      b.style.height = '8px';
    });

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
        speechWaveStream = stream;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        speechWaveAudioCtx = new AudioCtx();
        const source = speechWaveAudioCtx.createMediaStreamSource(stream);
        speechWaveAnalyser = speechWaveAudioCtx.createAnalyser();
        speechWaveAnalyser.fftSize = 64;
        source.connect(speechWaveAnalyser);

        const dataArray = new Uint8Array(speechWaveAnalyser.frequencyBinCount);
        function updateWave() {
          if (!speechWaveAnalyser) return;
          speechWaveAnalyser.getByteFrequencyData(dataArray);

          bars.forEach((bar, idx) => {
            const dataIdx = Math.floor((idx / bars.length) * dataArray.length);
            const val = dataArray[dataIdx] || 0;
            const height = Math.max(6, Math.min(46, (val / 255) * 44 + 6));
            bar.style.height = `${height}px`;
          });
          speechWaveAnimId = requestAnimationFrame(updateWave);
        }
        updateWave();
      }).catch(() => {
        simulateWaveform(bars);
      });
    } else {
      simulateWaveform(bars);
    }
  }

  function simulateWaveform(bars) {
    let t = 0;
    speechSimTimer = setInterval(() => {
      t += 0.25;
      bars.forEach((bar, idx) => {
        const height = Math.sin(t + idx * 0.4) * 16 + 22 + Math.random() * 8;
        bar.style.height = `${Math.max(6, Math.min(46, height))}px`;
      });
    }, 80);
  }

  function stopWaveformVisualization(markSuccess = false) {
    if (speechWaveAnimId) {
      cancelAnimationFrame(speechWaveAnimId);
      speechWaveAnimId = null;
    }
    if (speechSimTimer) {
      clearInterval(speechSimTimer);
      speechSimTimer = null;
    }
    if (speechWaveStream) {
      try { speechWaveStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      speechWaveStream = null;
    }
    if (speechWaveAudioCtx) {
      try { speechWaveAudioCtx.close(); } catch (e) {}
      speechWaveAudioCtx = null;
    }
    speechWaveAnalyser = null;

    const waveContainer = document.getElementById('duo-speech-waveform');
    if (waveContainer) {
      const bars = waveContainer.querySelectorAll('.duo-wave-bar');
      bars.forEach(b => {
        if (markSuccess) {
          b.classList.add('success');
          b.style.height = '14px';
        } else {
          b.classList.remove('success');
          b.style.height = '8px';
        }
      });
    }
  }

  // Central Speech Recognition Terminator: guarantees 0 speech leakage into non-speaking questions
  function stopSpeechRecognitionEngine() {
    if (recognitionInstance) {
      try {
        recognitionInstance.onresult = null;
        recognitionInstance.onerror = null;
        recognitionInstance.onend = null;
        recognitionInstance.abort();
      } catch (e) {}
      recognitionInstance = null;
    }
    isSpeechRecording = false;
    stopWaveformVisualization(false);
    updateActiveCharacterExpression('idle');
    const micBtn = document.getElementById('duo-btn-mic') || document.getElementById('duo-mic-action-btn');
    if (micBtn) micBtn.classList.remove('duo-mic-active');
    const waveBars = document.querySelectorAll('.duo-wave-bar');
    waveBars.forEach(bar => bar.classList.remove('active'));
  }
  window.stopSpeechRecognitionEngine = stopSpeechRecognitionEngine;

  function renderSpeakingUI(container, q) {
    const s = currentLessonSession;
    s.speechPassed = false;
    stopWaveformVisualization(false);

    let barsHtml = '';
    for (let i = 0; i < 20; i++) {
      barsHtml += `<div class="duo-wave-bar" style="height: 8px;"></div>`;
    }

    container.innerHTML = `
      <div class="flex flex-col items-center justify-center p-3 space-y-3.5 text-center max-w-md mx-auto">
        <div class="bg-blue-50 border-2 border-blue-200 rounded-2xl p-4 w-full text-center space-y-1.5 shadow-xs">
          <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ucapkan Kalimat Ini:</p>
          <div class="flex items-center justify-center gap-3">
            <button onclick="playCurrentQuestionAudio(false)" class="p-2 rounded-xl bg-white border-2 border-blue-200 text-[#1CB0F6] hover:bg-blue-100 active:scale-95 transition shadow-xs" title="Dengarkan Contoh Pelafalan">
              ${DUO_ICONS.speaker}
            </button>
            <p class="text-base font-black text-slate-800">${q.targetSentence}</p>
          </div>
          <p class="text-xs font-bold text-[#1CB0F6] italic">"${q.targetId}"</p>
        </div>

        <!-- Real-time Interactive Waveform responding to mic audio -->
        <div id="duo-speech-waveform" class="duo-wave-container w-full bg-slate-50 border-2 border-slate-200 rounded-2xl">
          ${barsHtml}
        </div>

        <!-- Big Tactile Microphone Button -->
        <button id="duo-btn-mic" onclick="handleMicButtonClick()" class="w-18 h-18 rounded-full duo-btn duo-btn-blue shadow-xl flex items-center justify-center transition active:scale-95 cursor-pointer" title="Mulai Berbicara">
          ${DUO_ICONS.mic || '<span class="text-2xl">🎤</span>'}
        </button>

        <p id="duo-speech-status-text" class="text-xs font-extrabold text-slate-500">
          Ketuk mikrofon di atas lalu ucapkan kalimatnya
        </p>

        <div id="duo-speech-recognized-box" class="min-h-[24px] text-xs font-black text-slate-700 italic"></div>

        <button onclick="passSpeakingPractice()" class="text-[11px] font-bold text-slate-400 hover:text-slate-600 underline pt-1 cursor-pointer">
          Tidak bisa berbicara sekarang? Tandai sudah dilatih
        </button>
      </div>
    `;
  }

  // Helper untuk memetakan dan menjabarkan singkatan umum bahasa Inggris
  function expandContractions(text) {
    if (!text) return "";
    // Normalisasi variasi tanda petik / apostrof ke standard single quote
    let str = text.replace(/[\u2019\u2018\u2032`]/g, "'");

    const contractions = {
      // Am / Are / Is
      "i'm": "i am",
      "you're": "you are",
      "he's": "he is",
      "she's": "she is",
      "it's": "it is",
      "we're": "we are",
      "they're": "they are",
      "that's": "that is",
      "what's": "what is",
      "where's": "where is",
      "who's": "who is",
      "when's": "when is",
      "why's": "why is",
      "how's": "how is",
      "there's": "there is",
      "here's": "here is",

      // Negations
      "can't": "can not",
      "cannot": "can not",
      "don't": "do not",
      "doesn't": "does not",
      "didn't": "did not",
      "won't": "will not",
      "wouldn't": "would not",
      "couldn't": "could not",
      "shouldn't": "should not",
      "isn't": "is not",
      "aren't": "are not",
      "wasn't": "was not",
      "weren't": "were not",
      "hasn't": "has not",
      "haven't": "have not",
      "hadn't": "had not",
      "mustn't": "must not",
      "mightn't": "might not",
      "needn't": "need not",
      "ain't": "am not",

      // Will
      "i'll": "i will",
      "you'll": "you will",
      "he'll": "he will",
      "she'll": "she will",
      "it'll": "it will",
      "we'll": "we will",
      "they'll": "they will",
      "that'll": "that will",
      "there'll": "there will",
      "who'll": "who will",

      // Have
      "i've": "i have",
      "you've": "you have",
      "we've": "we have",
      "they've": "they have",
      "could've": "could have",
      "should've": "should have",
      "would've": "would have",
      "might've": "might have",
      "must've": "must have",

      // Would / Had
      "i'd": "i would",
      "you'd": "you would",
      "he'd": "he would",
      "she'd": "she would",
      "it'd": "it would",
      "we'd": "we would",
      "they'd": "they would",

      // Others
      "let's": "let us",
      "y'all": "you all"
    };

    for (const [contraction, expansion] of Object.entries(contractions)) {
      const regex = new RegExp(`\\b${contraction}\\b`, 'gi');
      str = str.replace(regex, expansion);
    }
    return str;
  }

  // 1. Fungsi Normalisasi & Evaluasi Akurasi (Word Matcher)
  // Membuang tanda baca, koma, titik, dan menjadikannya huruf kecil
  function normalizeSpeechText(text) {
    if (!text) return "";
    return expandContractions(text)
      .toLowerCase()
      .replace(/[^\w\s]|_/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Mengevaluasi akurasi ucapan vs soal (Standard Duolingo ~70%)
  function evaluateSpeakingAccuracy(transcript, targetText) {
    const cleanTrans = normalizeSpeechText(transcript);
    const cleanTarget = normalizeSpeechText(targetText);
    
    // Jika persis sama (Auto-pass)
    if (cleanTrans === cleanTarget) return true;

    const transWords = cleanTrans.split(" ");
    const targetWords = cleanTarget.split(" ");
    let matchCount = 0;

    // Periksa setiap kata target apakah ada di ucapan user
    targetWords.forEach(word => {
      const indexFound = transWords.indexOf(word);
      if (indexFound !== -1) {
        matchCount++;
        // Hapus kata yang sudah cocok agar tidak ada duplikasi hitungan
        transWords.splice(indexFound, 1);
      }
    });

    // Kalkulasi rasio kecocokan (Benar jika >= 70%)
    const accuracy = matchCount / targetWords.length;
    return accuracy >= 0.7; // 70% threshold
  }

  // Helper untuk menandai soal speaking selesai (sukses)
  function markQuestionAsCorrect(targetText) {
    const s = currentLessonSession;
    if (!s) return;
    s.speechPassed = true;
    const target = targetText || s.currentQuestion?.targetSentence || s.currentQuestion?.correctAnswer || '';
    showEvaluationResult(true, target);
  }

  // Helper untuk menandai soal speaking salah (kurangi nyawa & buka sheet merah)
  function markQuestionAsWrong(targetText, transcript) {
    const s = currentLessonSession;
    if (!s) return;
    s.speechPassed = false;
    const target = targetText || s.currentQuestion?.targetSentence || s.currentQuestion?.correctAnswer || '';
    const wrongDisplay = transcript 
      ? `Kamu berkata: <i>"${transcript}"</i><br>Seharusnya: <b>"${target}"</b>`
      : target;
    showEvaluationResult(false, wrongDisplay);
    const wrongTextEl = document.getElementById('duo-wrong-correct-text');
    if (wrongTextEl && transcript) {
      wrongTextEl.innerHTML = `Kamu berkata: <i>"${transcript}"</i><br>Seharusnya: <b>"${target}"</b>`;
    }
  }

  // 2. Fungsi Perekaman & Validasi (Web Speech API)
  function handleMicButtonClick() {
    DuoAudio.playTap();
    const s = currentLessonSession;
    if (!s || !s.currentQuestion || s.currentQuestion.type !== 'speaking') {
      stopSpeechRecognitionEngine();
      return;
    }

    // Inisialisasi API Pengenalan Suara Bawaan Browser (Tidak butuh backend)
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast("Browser/Perangkat ini tidak mendukung input suara.", "❌");
      return;
    }

    // Ambil elemen UI untuk animasi
    const waveContainer = document.querySelector('.duo-wave-container') || document.getElementById('duo-speech-waveform');
    const waveBars = document.querySelectorAll('.duo-wave-bar');
    const micBtn = document.getElementById('duo-btn-mic') || document.getElementById('duo-mic-action-btn');
    const statusText = document.getElementById('duo-speech-status-text');
    const box = document.getElementById('duo-speech-recognized-box');

    // Toggle off if already recording
    if (isSpeechRecording) {
      stopSpeechRecognitionEngine();
      if (statusText) statusText.innerText = 'Ketuk mikrofon untuk mengulang';
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionInstance = recognition;
      recognition.lang = 'en-US'; // Kunci ke bahasa Inggris agar deteksi akurat
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = function() {
        const curQ = currentLessonSession?.currentQuestion;
        if (!currentLessonSession || !curQ || curQ.type !== 'speaking') {
          stopSpeechRecognitionEngine();
          return;
        }
        isSpeechRecording = true;
        startWaveformVisualization();
        updateActiveCharacterExpression('speaking');
        // Nyalakan efek gelombang (Pulse/Active)
        if (micBtn) micBtn.classList.add('duo-mic-active');
        waveBars.forEach(bar => bar.classList.add('active'));
        if (statusText) {
          statusText.innerHTML = '<span class="text-rose-500 font-black animate-pulse">Mendengarkan... Silakan bicara sekarang!</span>';
        }
      };

      recognition.onresult = function(event) {
        // STRICT GUARD: Pastikan masih berada di soal tipe speaking!
        const curQ = currentLessonSession?.currentQuestion;
        if (!currentLessonSession || !curQ || curQ.type !== 'speaking' || !isSpeechRecording) {
          stopSpeechRecognitionEngine();
          return;
        }

        isSpeechRecording = false;
        // 1. Ambil teks yang diucapkan pengguna
        const transcript = (event.results && event.results[0] && event.results[0][0]) ? event.results[0][0].transcript : '';
        if (box) box.innerText = `"${transcript}"`;

        // 2. Ambil teks jawaban benar dari state
        const targetText = curQ.correctAnswer || curQ.targetSentence || curQ.audioSentence || '';

        // 3. Evaluasi secara ketat!
        const isCorrect = evaluateSpeakingAccuracy(transcript, targetText);

        // Matikan animasi gelombang aktif
        if (micBtn) micBtn.classList.remove('duo-mic-active');
        waveBars.forEach(bar => bar.classList.remove('active'));

        if (isCorrect) {
          // Animasi gelombang berubah hijau
          stopWaveformVisualization(true);
          waveBars.forEach(bar => bar.classList.add('success'));
          updateActiveCharacterExpression('happy');
          if (statusText) {
            statusText.innerHTML = '<span class="text-[#58CC02] font-black">Luar Biasa! Pelafalan Tepat! ✓</span>';
          }
          DuoAudio.playCorrect(); // Mainkan nada naik

          // Panggil fungsi sistem Anda untuk menandai soal selesai
          markQuestionAsCorrect(targetText);
        } else {
          stopWaveformVisualization(false);
          updateActiveCharacterExpression('sad');
          if (statusText) {
            statusText.innerHTML = '<span class="text-rose-500 font-black">Pelafalan belum tepat. Coba lagi atau pelajari kesalahannya.</span>';
          }
          // Tembak efek goyang patah hati
          if (waveContainer) {
            waveContainer.classList.remove('duo-shake');
            void waveContainer.offsetWidth;
            waveContainer.classList.add('duo-shake');
            setTimeout(() => waveContainer.classList.remove('duo-shake'), 400);
          }

          // TAMPILKAN BUKTI KESALAHAN KE USER DI SHEET MERAH BAWAH
          const wrongTextEl = document.getElementById('duo-wrong-correct-text');
          if (wrongTextEl) {
            wrongTextEl.innerHTML = `Kamu berkata: <i>"${transcript}"</i><br>Seharusnya: <b>"${targetText}"</b>`;
          }

          DuoAudio.playWrong();
          // Panggil fungsi sistem Anda untuk memotong nyawa
          markQuestionAsWrong(targetText, transcript);
        }
      };

      recognition.onerror = function(event) {
        const curQ = currentLessonSession?.currentQuestion;
        if (!currentLessonSession || !curQ || curQ.type !== 'speaking') {
          stopSpeechRecognitionEngine();
          return;
        }

        console.error("Mic error:", event.error);
        stopSpeechRecognitionEngine();

        if (event.error === 'no-speech') {
          showToast("Kami tidak mendengar apa pun. Coba lagi.", "⚠️");
          if (statusText) statusText.innerText = 'Tidak ada suara terdeteksi. Ketuk mikrofon untuk coba lagi.';
        } else {
          showToast("Terjadi kesalahan pada mikrofon.", "❌");
          if (statusText) statusText.innerText = 'Terjadi kesalahan mikrofon. Ketuk untuk coba lagi.';
        }
      };

      recognition.onend = function() {
        isSpeechRecording = false;
        if (micBtn) micBtn.classList.remove('duo-mic-active');
        waveBars.forEach(bar => bar.classList.remove('active'));
      };

      // Mulai mendengarkan
      recognition.start();
    } catch (err) {
      console.error("Speech recognition start failed:", err);
      stopSpeechRecognitionEngine();
      showToast("Gagal mengakses mikrofon browser.", "❌");
    }
  }

  // Alias fungsi global
  window.handleMicButtonClick = handleMicButtonClick;
  window.toggleSpeechRecording = handleMicButtonClick;
  window.expandContractions = expandContractions;
  window.normalizeSpeechText = normalizeSpeechText;
  window.evaluateSpeakingAccuracy = evaluateSpeakingAccuracy;
  window.markQuestionAsCorrect = markQuestionAsCorrect;
  window.markQuestionAsWrong = markQuestionAsWrong;

  window.passSpeakingPractice = function() {
    DuoAudio.playTap();
    stopSpeechRecognitionEngine();
    const s = currentLessonSession;
    s.speechPassed = true;
    const btnCheck = document.getElementById('duo-btn-check');
    if (btnCheck) {
      btnCheck.disabled = false;
      btnCheck.click();
    }
  };

  window.playCurrentQuestionAudio = function(slow = false) {
    const s = currentLessonSession;
    if (s.currentQuestion && s.currentQuestion.audioSentence) {
      const activeBtn = slow 
        ? (document.getElementById('duo-hero-turtle-btn') || document.getElementById('duo-question-turtle-btn'))
        : (document.getElementById('duo-hero-speaker-btn') || document.getElementById('duo-question-speaker-btn'));
      DuoAudio.speak(s.currentQuestion.audioSentence, slow, s.currentQuestion.character, null, activeBtn);
      DuoState.data.quests.audioHeard += 1;
    }
  };

  window.skipCurrentQuestion = function() {
    stopSpeechRecognitionEngine();
    DuoAudio.playTap();
    const s = currentLessonSession;
    s.mistakeCount++;
    s.consecutiveCombo = 0;
    const q = s.currentQuestion;
    if (q) {
      if (!DuoState.data.mistakes) DuoState.data.mistakes = [];
      const mistakeTarget = q.targetSentence || q.question || 'Latihan Soal';
      const mistakeTrans = q.correctAnswer || 'Perlu diulas';
      if (!DuoState.data.mistakes.some(m => m.en === mistakeTarget)) {
        DuoState.data.mistakes.push({
          en: mistakeTarget,
          ipa: '/ˈpræktɪs/',
          pos: 'Kesalahan',
          id: mistakeTrans,
          sentence: q.question || mistakeTarget,
          sentenceId: mistakeTrans
        });
        DuoState.save();
      }
    }
    showEvaluationResult(false, s.currentQuestion.targetSentence || s.currentQuestion.correctAnswer || '');
  };

  // Authentic Duolingo Check Button Click & Disabled Shake (Item 2)
  window.handleCheckButtonClick = function(e) {
    if (e && e.stopPropagation) {
      e.stopPropagation();
    }
    const btn = document.getElementById('duo-btn-check');
    if (!btn) return;

    if (btn.disabled) {
      // Re-trigger shake animation cleanly via DOM reflow
      btn.classList.remove('duo-shake');
      void btn.offsetWidth;
      btn.classList.add('duo-shake');
      setTimeout(() => {
        if (btn) btn.classList.remove('duo-shake');
      }, 420);

      // Play authentic Duolingo dull thud sound
      DuoAudio.playThud();

      // Telegram WebApp warning haptic
      if (window.Telegram?.WebApp?.HapticFeedback) {
        try {
          window.Telegram.WebApp.HapticFeedback.notificationOccurred('warning');
        } catch (err) {}
      }
    } else {
      checkLessonAnswer();
    }
  };

  window.checkLessonAnswer = function() {
    const s = currentLessonSession;
    if (s.isAnswerChecked) return;
    s.isAnswerChecked = true;

    const q = s.currentQuestion;
    let isCorrect = false;
    let correctAnswerDisplay = '';

    const normalizeSentence = (str) => {
      if (!str) return '';
      return String(str)
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'¿¡]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
    };

    if (q.type === 'word_arrangement' || q.type === 'listening') {
      let userSentence = '';
      if (s.inputModeKeyboard && s.typedAnswer) {
        userSentence = s.typedAnswer.trim();
      } else {
        userSentence = s.arrangedWords.map(w => w.word).join(' ').trim();
      }
      const target = q.targetSentence.trim();
      correctAnswerDisplay = target;
      const cleanUser = normalizeSentence(userSentence);
      const cleanTarget = normalizeSentence(target);
      isCorrect = (cleanUser === cleanTarget);
    } else if (q.type === 'multiple_choice' || q.type === 'fill_blank' || q.type === 'dialogue') {
      correctAnswerDisplay = q.correctAnswer;
      isCorrect = (normalizeSentence(s.selectedOption) === normalizeSentence(q.correctAnswer));
    } else if (q.type === 'matching') {
      isCorrect = (matchedPairsCount >= q.totalPairs);
      correctAnswerDisplay = 'Semua pasangan cocok!';
    } else if (q.type === 'speaking') {
      isCorrect = (s.speechPassed === true);
      correctAnswerDisplay = q.targetSentence;
    }

    showEvaluationResult(isCorrect, correctAnswerDisplay);
  };

  // Mid-Lesson Coach Motivation Pop-up (Item 4)
  window.showMidLessonCoach = function(combo) {
    const modal = document.getElementById('duo-mid-lesson-modal');
    const badge = document.getElementById('duo-mid-streak-badge');
    const avatar = document.getElementById('duo-mid-coach-avatar');
    const title = document.getElementById('duo-mid-coach-title');
    const sub = document.getElementById('duo-mid-coach-sub');
    if (!modal) return;

    DuoAudio.playCombo();
    hapticFeedback('success');

    const charKey = (combo >= 10) ? 'duo' : 'zari';
    if (badge) badge.innerText = `${combo} JAWABAN BENAR BERTURUT-TURUT!`;
    if (avatar) avatar.innerHTML = getCharacterAvatar(charKey, 'happy');
    if (title) {
      title.innerText = (combo >= 10) 
        ? '10 Beruntun! Kamu Sang Legenda! 🌟' 
        : '5 Beruntun! Otakmu Membara! 🔥';
    }
    if (sub) {
      sub.innerText = (combo >= 10)
        ? 'Duo sangat takjub! 10 jawaban benar tanpa jeda dan tanpa satu kesalahan pun. Pertahankan fokus sampai akhir!'
        : 'Zari ikut bersorak gembira! 5 jawaban benar berturut-turut! Otakmu sedang terbakar semangat!';
    }

    modal.classList.remove('hidden');
  };

  window.dismissMidLessonCoach = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-mid-lesson-modal');
    if (modal) modal.classList.add('hidden');
  };

  // 2. Authentic Duolingo Kinetic Shattering Heart Engine
  window.triggerShatteringHeart = function(newCount) {
    const box = document.getElementById('duo-lesson-hearts-box');
    const wrapper = document.getElementById('duo-lesson-heart-icon-wrapper');
    const valEl = document.getElementById('duo-lesson-hearts-val');
    if (!box || !wrapper) return;

    if (DuoState.data.unlimitedHearts) {
      if (valEl) valEl.innerText = '∞';
      return;
    }

    // 1. Violent tremor shudder
    box.classList.remove('duo-heart-shudder');
    void box.offsetWidth;
    box.classList.add('duo-heart-shudder');

    // 2. Insert kinetic shattered heart SVG with cracked halves & dripping grey particles
    wrapper.innerHTML = `
      <svg viewBox="0 0 32 30" class="w-5 h-5 select-none duo-shattered-heart-svg filter drop-shadow-sm overflow-visible" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Grey Drips Bleeding Downward -->
        <circle class="duo-heart-drip duo-heart-drip-1" cx="13" cy="27" r="1.5" fill="#78716C"/>
        <circle class="duo-heart-drip duo-heart-drip-2" cx="19" cy="28" r="1.2" fill="#A8A29E"/>
        <circle class="duo-heart-drip duo-heart-drip-3" cx="16" cy="30" r="1.0" fill="#78716C"/>

        <!-- Left Half fractured -->
        <g class="duo-heart-fracture-left" style="transform-origin: 8px 18px;">
          <path d="M16 4.5 C15.2 3.2 13.5 2 11 2 C6.5 2 3 5.5 3 10 C3 19 16 27 16 28.5 L18 22 L14 18 L17.5 13 L14.5 9 Z" fill="#EA2B2B" class="duo-heart-fill-left"/>
          <ellipse cx="9" cy="8" rx="2" ry="3.5" transform="rotate(-30 9 8)" fill="#FFFFFF" opacity="0.65"/>
        </g>

        <!-- Right Half fractured -->
        <g class="duo-heart-fracture-right" style="transform-origin: 24px 18px;">
          <path d="M16 4.5 L14.5 9 L17.5 13 L14 18 L18 22 L16 28.5 C16 28.5 29 19 29 10 C29 5.5 25.5 2 21 2 C18.5 2 16.8 3.2 16 4.5 Z" fill="#FF4B4B" class="duo-heart-fill-right"/>
        </g>

        <!-- Dynamic White Crack Bolt -->
        <path class="duo-heart-crack-bolt" d="M16 3.5 L14.5 9 L17.5 13 L14 18 L18 22 L16 28.5" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;

    // 3. Number countdown with slow, dramatic roll/pop transition at 420ms
    setTimeout(() => {
      if (valEl) {
        valEl.classList.add('duo-heart-count-drop');
        valEl.innerText = newCount;
        setTimeout(() => valEl.classList.remove('duo-heart-count-drop'), 400);
      }
    }, 420);

    // 4. Reset to solid heart at 850ms
    setTimeout(() => {
      box.classList.remove('duo-heart-shudder');
      if (newCount > 0) {
        wrapper.innerHTML = `
          <svg viewBox="0 0 32 30" class="w-5 h-5 select-none inline-block shrink-0 duo-bounce" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 28.5 C16 28.5 2 20 2 10.5 C2 5.5 6 1.5 11 1.5 C13.5 1.5 15.5 2.8 16 4 C16.5 2.8 18.5 1.5 21 1.5 C26 1.5 30 5.5 30 10.5 C30 20 16 28.5 16 28.5 Z" fill="#EA2B2B"/>
            <path d="M16 27 C16 27 3 19 3 10 C3 5.5 6.5 2 11 2 C13.5 2 15.2 3.2 16 4.5 C16.8 3.2 18.5 2 21 2 C25.5 2 29 5.5 29 10 C29 19 16 27 16 27 Z" fill="#FF4B4B"/>
            <ellipse cx="9" cy="8" rx="2" ry="3.5" transform="rotate(-30 9 8)" fill="#FFFFFF" opacity="0.65"/>
          </svg>
        `;
      } else {
        // Drained empty grey heart silhouette
        wrapper.innerHTML = `
          <svg viewBox="0 0 32 30" class="w-5 h-5 select-none inline-block shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 28.5 C16 28.5 2 20 2 10.5 C2 5.5 6 1.5 11 1.5 C13.5 1.5 15.5 2.8 16 4 C16.5 2.8 18.5 1.5 21 1.5 C26 1.5 30 5.5 30 10.5 C30 20 16 28.5 16 28.5 Z" fill="#78716C"/>
            <path d="M16 27 C16 27 3 19 3 10 C3 5.5 6.5 2 11 2 C13.5 2 15.2 3.2 16 4.5 C16.8 3.2 18.5 2 21 2 C25.5 2 29 5.5 29 10 C29 19 16 27 16 27 Z" fill="#A8A29E"/>
          </svg>
        `;
      }
    }, 850);
  };

  function showEvaluationResult(isCorrect, correctAnswer) {
    const s = currentLessonSession;
    if (!s) return;
    const q = s.currentQuestion || {};
    const precheck = document.getElementById('duo-eval-precheck');
    const evalCorrect = document.getElementById('duo-eval-correct');
    const evalWrong = document.getElementById('duo-eval-wrong');

    if (precheck) precheck.classList.add('hidden');

    // Content Push-Up: whole question body pushed upward with spring animation
    const qBody = document.getElementById('duo-question-body');
    if (qBody) {
      qBody.classList.remove('duo-question-pushed');
      void qBody.offsetWidth;
      qBody.classList.add('duo-question-pushed');
    }

    const charKey = (q.character || 'duo').toLowerCase();
    const peekContainer = document.getElementById('duo-eval-peek-container');
    const peekAvatar = document.getElementById('duo-eval-peek-avatar');
    const targetVocab = (q.vocabTarget || q.targetSentence || q.prompt || q.correctAnswer || '').trim();

    if (isCorrect) {
      s.correctCount++;
      s.consecutiveCombo++;
      s.lastAnswerWasWrong = false;
      DuoAudio.playCorrect();
      hapticFeedback('success');

      // Double XP Bonus Toast for Hard Exercise
      if (q.isHardExercise && !s.isLegendary) {
        s.hardBonusXP = (s.hardBonusXP || 0) + 15;
        showDuoToast('🔥 Latihan Sulit Berhasil! +15 XP Ganda!', '💪');
      }

      // Trigger trailing slide glare across the progress bar
      triggerProgressGlare();

      // Mascot expression: happy
      updateActiveCharacterExpression('happy');

      // Drawer peek mascot celebrating
      if (peekContainer && peekAvatar) {
        peekAvatar.innerHTML = getCharacterPeekSvg(charKey, 'celebrate');
        peekContainer.classList.remove('hidden');
        peekContainer.classList.remove('duo-peek-spring');
        void peekContainer.offsetWidth;
        peekContainer.classList.add('duo-peek-spring');
      }

      // Backend Brain: Catat kemajuan kata ke database Spaced Repetition System (HLR)
      if (targetVocab) {
        fetch('/api/duo/srs/record', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: 'learner_1',
            vocab_id: targetVocab,
            is_correct: true
          })
        }).then(res => res.json()).then(data => {
          if (data && data.record && data.record.is_cooling_down_3days) {
            showDuoToast(`🏆 3x Benar! "${targetVocab}" dikuasai & diistirahatkan 3 hari!`, '🧠');
          }
        }).catch(() => {});
      }

      // Trigger Mid-Lesson Coach Pop-up if consecutive streak hits 5 or 10! (Item 4)
      if (s.consecutiveCombo === 5 || s.consecutiveCombo === 10) {
        showMidLessonCoach(s.consecutiveCombo);
      } else if (s.consecutiveCombo === 3) {
        DuoAudio.playCombo();
        const bannerBox = document.getElementById('duo-combo-banner-container');
        const bannerText = document.getElementById('duo-combo-text');
        if (bannerBox && bannerText) {
          bannerText.innerHTML = `${DUO_ICONS.flame} <span>3 Benar Berturut-Turut! Pertahankan!</span>`;
          bannerBox.classList.remove('hidden');
          setTimeout(() => bannerBox.classList.add('hidden'), 2300);
        }
      }

      const titles = ['Luar biasa!', 'Bagus sekali!', 'Tepat sekali!', 'Hebat!', 'Sempurna!'];
      const randomTitle = titles[Math.floor(Math.random() * titles.length)];
      const elTitle = document.getElementById('duo-correct-title');
      if (elTitle) elTitle.innerText = randomTitle;

      if (evalCorrect) evalCorrect.classList.remove('hidden');
    } else {
      s.mistakeCount++;
      s.consecutiveCombo = 0;
      s.lastAnswerWasWrong = true;
      DuoAudio.playWrong();
      hapticFeedback('error');

      // Record mistake for Tab Latihan / Kosakata (Item 3)
      if (!DuoState.data.mistakes) DuoState.data.mistakes = [];
      const mistakeTarget = q.vocabTarget || q.targetSentence || q.question || 'Latihan Soal';
      const mistakeTrans = correctAnswer || q.correctAnswer || 'Perlu diulas';
      if (!DuoState.data.mistakes.some(m => m.en === mistakeTarget)) {
        DuoState.data.mistakes.push({
          en: mistakeTarget,
          ipa: '/ˈpræktɪs/',
          pos: 'Kesalahan',
          id: mistakeTrans,
          sentence: q.question || mistakeTarget,
          sentenceId: mistakeTrans
        });
        DuoState.save();
      }

      // Backend Brain: Catat kesalahan kata ke database Spaced Repetition System (HLR)
      if (targetVocab) {
        fetch('/api/duo/srs/record', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: 'learner_1',
            vocab_id: targetVocab,
            is_correct: false
          })
        }).catch(() => {});
      }

      // Mascot expressions: Lily bored, Oscar dramatic, others sad
      const sadExp = (charKey === 'lily') ? 'bored' : (charKey === 'oscar' ? 'dramatic' : 'sad');
      updateActiveCharacterExpression(sadExp);

      // Drawer peek mascot crying
      if (peekContainer && peekAvatar) {
        peekAvatar.innerHTML = getCharacterPeekSvg(charKey, 'crying');
        peekContainer.classList.remove('hidden');
        peekContainer.classList.remove('duo-peek-spring');
        void peekContainer.offsetWidth;
        peekContainer.classList.add('duo-peek-spring');
      }

      // Authentic Duolingo Kinetic Shattering Heart: Fractures in two, bleeds grey, slow number decrement
      const remainingHearts = DuoState.loseHeart();
      DuoAudio.playHeartLost();
      if (typeof window.triggerShatteringHeart === 'function') {
        window.triggerShatteringHeart(remainingHearts);
      } else {
        const heartBox = document.getElementById('duo-lesson-hearts-box');
        if (heartBox) {
          heartBox.classList.add('duo-shake');
          setTimeout(() => heartBox.classList.remove('duo-shake'), 500);
        }
      }

      // Algoritma Duolingo SRS: Muncul kembali tepat 2 soal kemudian!
      const targetRequeueIdx = Math.min(s.questions.length, s.currentIndex + 3);
      const reQ = Object.assign({}, s.currentQuestion, { _isSRSRequeue: true });
      s.questions.splice(targetRequeueIdx, 0, reQ);

      const elWrongAnswer = document.getElementById('duo-wrong-correct-text');
      if (elWrongAnswer) {
        if (typeof correctAnswer === 'string' && (correctAnswer.includes('<') || correctAnswer.includes('<i>'))) {
          elWrongAnswer.innerHTML = correctAnswer;
        } else {
          elWrongAnswer.innerText = correctAnswer;
        }
      }

      if (evalWrong) evalWrong.classList.remove('hidden');
    }
  }

  window.nextLessonQuestion = function() {
    stopSpeechRecognitionEngine();
    DuoAudio.playTap();
    const s = currentLessonSession;
    s.currentIndex++;

    if (DuoState.data.hearts <= 0 && !DuoState.data.unlimitedHearts) {
      const lessonModal = document.getElementById('duo-lesson-modal');
      if (lessonModal) lessonModal.classList.add('hidden');
      const heartsModal = document.getElementById('duo-out-of-hearts-modal');
      if (heartsModal) {
        heartsModal.classList.remove('hidden');
        const failContainer = document.getElementById('duo-fail-mascot-container');
        if (failContainer) {
          DuoAnimEngine.renderFailure(failContainer);
        }
      }
      return;
    }

    renderCurrentQuestion();
  };

  window.confirmExitLesson = function() {
    stopSpeechRecognitionEngine();
    DuoAudio.playTap();
    const modal = document.getElementById('duo-exit-confirm-modal');
    if (modal) modal.classList.remove('hidden');
  };

  window.dismissExitConfirmModal = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-exit-confirm-modal');
    if (modal) modal.classList.add('hidden');
  };

  window.forceExitLesson = function() {
    stopSpeechRecognitionEngine();
    if (duoTypingTimer) { clearTimeout(duoTypingTimer); duoTypingTimer = null; }
    DuoAudio.playTap();
    const confirmModal = document.getElementById('duo-exit-confirm-modal');
    if (confirmModal) confirmModal.classList.add('hidden');
    const lessonModal = document.getElementById('duo-lesson-modal');
    if (lessonModal) {
      lessonModal.classList.add('hidden');
      lessonModal.classList.remove('duo-legendary-mode');
      lessonModal.classList.remove('duo-hard-mode');
    }
    switchDuoTab('learn');
  };

  // 3. Offline Lesson Sync Queue Engine (IndexedDB & Background Sync API)
  const DuoOfflineSync = {
    dbName: 'shedap_duo_offline_db',
    storeName: 'completed_lessons_queue',
    db: null,
    isFlushing: false,

    async init() {
      if (!('indexedDB' in window)) return;
      return new Promise((resolve) => {
        try {
          const req = indexedDB.open(this.dbName, 1);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(this.storeName)) {
              db.createObjectStore(this.storeName, { keyPath: 'id' });
            }
          };
          req.onsuccess = (e) => {
            this.db = e.target.result;
            resolve(this.db);
          };
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    },

    async enqueue(payload) {
      const item = {
        id: `sync_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        created_at: Date.now(),
        ...payload
      };

      // 1. IndexedDB persistent storage
      if (this.db) {
        try {
          const tx = this.db.transaction(this.storeName, 'readwrite');
          tx.objectStore(this.storeName).add(item);
        } catch (e) {}
      }

      // 2. localStorage backup
      try {
        const raw = localStorage.getItem('completed_lessons_queue');
        const queue = raw ? JSON.parse(raw) : [];
        queue.push(item);
        localStorage.setItem('completed_lessons_queue', JSON.stringify(queue));
      } catch (e) {}

      // 3. Register Background Sync API if supported by Service Worker
      if ('serviceWorker' in navigator && 'SyncManager' in window) {
        navigator.serviceWorker.ready.then(reg => {
          reg.sync.register('duo-sync-lessons').catch(() => {});
        }).catch(() => {});
      }

      // 4. If online, flush immediately in background without waiting
      if (navigator.onLine) {
        setTimeout(() => this.flushQueue(), 80);
      }
    },

    async getAllPending() {
      if (this.db) {
        try {
          return await new Promise((resolve) => {
            const tx = this.db.transaction(this.storeName, 'readonly');
            const store = tx.objectStore(this.storeName);
            const req = store.getAll();
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = () => resolve(this.getLocalQueue());
          });
        } catch (e) {
          return this.getLocalQueue();
        }
      }
      return this.getLocalQueue();
    },

    getLocalQueue() {
      try {
        const raw = localStorage.getItem('completed_lessons_queue');
        return raw ? JSON.parse(raw) : [];
      } catch (e) {
        return [];
      }
    },

    async removeItem(id) {
      if (this.db) {
        try {
          const tx = this.db.transaction(this.storeName, 'readwrite');
          tx.objectStore(this.storeName).delete(id);
        } catch (e) {}
      }
      try {
        const queue = this.getLocalQueue().filter(i => i.id !== id);
        localStorage.setItem('completed_lessons_queue', JSON.stringify(queue));
      } catch (e) {}
    },

    async flushQueue() {
      if (this.isFlushing || !navigator.onLine) return;
      this.isFlushing = true;

      try {
        const items = await this.getAllPending();
        if (!items || items.length === 0) {
          this.isFlushing = false;
          return;
        }

        let syncedCount = 0;
        for (const item of items) {
          try {
            const res = await fetch('/api/duo/leaderboard/xp', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                user_id: item.user_id || 'learner_1',
                user_name: item.user_name || 'Kamu (Juara)',
                xp_added: item.xp_added || 15,
                total_xp: item.total_xp || (DuoState.data ? DuoState.data.xp : 0)
              })
            });

            if (res.ok) {
              await this.removeItem(item.id);
              syncedCount++;
            } else {
              break;
            }
          } catch (netErr) {
            break;
          }
        }

        if (syncedCount > 0) {
          showDuoToast(`⚡ ${syncedCount} Pelajaran offline berhasil disinkronkan ke server!`, '☁️');
        }
      } catch (e) {
        console.warn('[DuoOfflineSync] Flush error:', e);
      } finally {
        this.isFlushing = false;
      }
    }
  };


  function finishLessonSession() {
    stopSpeechRecognitionEngine();
    if (duoTypingTimer) { clearTimeout(duoTypingTimer); duoTypingTimer = null; }
    const s = currentLessonSession;
    const modal = document.getElementById('duo-lesson-modal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('duo-legendary-mode');
      modal.classList.remove('duo-hard-mode');
    }

    // Add Base XP + Combo Bonus + Hard Exercise Bonus (Item 3)
    const isLegendary = s.isLegendary;
    const baseXP = isLegendary ? 40 : (s.isPractice ? 5 : 15);
    const comboBonus = s.consecutiveCombo >= 3 ? 5 : 0;
    const hardBonus = s.hardBonusXP || 0;
    let totalEarned = baseXP + comboBonus + hardBonus;

    // Item 5: Double XP Timed Boost Check (Early Bird / Night Owl Chest)
    if (typeof DuoTimedChest !== 'undefined' && DuoTimedChest.isBoostActive()) {
      totalEarned *= 2;
      showDuoToast(`🔥 Pengganda 2X XP Aktif! Total +${totalEarned} XP!`, '⚡');
    }

    DuoState.addXP(totalEarned);
    if (isLegendary) {
      DuoState.addGems(20);
      showDuoToast('👑 Ujian Legendaris Selesai! +40 XP & +20 Permata!', '🏆');
    }

    // Offline Lesson Sync Queue (IndexedDB / Background Sync API):
    // Preserves progress +15 XP even if connection drops before finishing lesson!
    if (typeof DuoOfflineSync !== 'undefined') {
      DuoOfflineSync.enqueue({
        lessonId: s.lessonId,
        unitId: s.unitId,
        xp_added: totalEarned,
        total_xp: DuoState.data.xp,
        isLegendary: isLegendary,
        user_id: 'learner_1',
        user_name: 'Kamu (Juara)'
      });
    } else {
      fetch('/api/duo/leaderboard/xp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: 'learner_1',
          user_name: 'Kamu (Juara)',
          xp_added: totalEarned,
          total_xp: DuoState.data.xp
        })
      }).catch(() => {});
    }

    // Save mastered words from this lesson session to learnedWords
    if (s.questions && Array.isArray(s.questions)) {
      s.questions.forEach(q => {
        if (q.targetSentence) {
          q.targetSentence.split(' ').forEach(w => {
            const clean = w.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").trim();
            if (clean && clean.length > 2) DuoState.markWordLearned(clean);
          });
        }
      });
    }

    if (s.isPractice) {
      // In practice mode, restore 1 heart if not full!
      if (DuoState.data.hearts < 5) {
        DuoState.data.hearts = Math.min(5, DuoState.data.hearts + 1);
        DuoState.save();
        showDuoToast('❤️ +1 Hati Dipulihkan Dari Latihan Bebas!', '🎉');
      }
    } else if (s.lessonId) {
      DuoState.completeLesson(s.lessonId);
    }

    if (isLegendary && s.lessonId) {
      if (!DuoState.data.legendaryLessons) DuoState.data.legendaryLessons = [];
      if (!DuoState.data.legendaryLessons.includes(s.lessonId)) {
        DuoState.data.legendaryLessons.push(s.lessonId);
        DuoState.save();
      }
    }

    DuoState.recordDailyStreak();

    // Calculate accuracy & perfection (Item 1: Perfect Lesson Solid Gold Screen)
    const totalAnswered = s.correctCount + s.mistakeCount;
    const accuracy = totalAnswered > 0 ? Math.round((s.correctCount / totalAnswered) * 100) : 100;
    const isPerfect = (accuracy === 100 && s.mistakeCount === 0);

    if (isPerfect) {
      const sharpAch = (DuoState.data.achievements || []).find(a => a.id === 'sharpshooter');
      if (sharpAch && !sharpAch.completed) {
        sharpAch.progress = Math.min(sharpAch.maxProgress, (sharpAch.progress || 0) + 1);
        if (sharpAch.progress >= sharpAch.maxProgress) sharpAch.completed = true;
        DuoState.save();
      }
    }

    // Play Victory Fanfare
    DuoAudio.playComplete();

    // Show Confetti & Complete Screen
    const compModal = document.getElementById('duo-complete-modal');
    const compTitle = document.getElementById('duo-complete-title');
    const compDesc = document.getElementById('duo-complete-desc');
    const compBadgeText = document.getElementById('duo-complete-badge-text');

    if (compModal) {
      if (isPerfect) {
        compModal.classList.add('duo-perfect-lesson');
        if (compTitle) compTitle.innerText = 'Pelajaran Sempurna!';
        if (compDesc) compDesc.innerText = 'Luar biasa! Kamu menyelesaikan seluruh soal tanpa ada salah sama sekali!';
        if (compBadgeText) compBadgeText.innerText = '100% SEMPURNA!';
      } else {
        compModal.classList.remove('duo-perfect-lesson');
        if (compTitle) compTitle.innerText = 'Kerja Sangat Bagus!';
        if (compDesc) compDesc.innerText = 'Kamu semakin dekat dengan kefasihan berbahasa Inggris.';
        if (compBadgeText) compBadgeText.innerText = 'PELAJARAN SELESAI!';
      }
      compModal.classList.remove('hidden');
    }

    // Render 60fps Celebration Mascot / Lottie Animation (with Shades & Gold Crown if Perfect)
    const mascotContainer = document.getElementById('duo-complete-mascot-container');
    if (mascotContainer) {
      DuoAnimEngine.renderCelebration(mascotContainer, isPerfect);
    }

    const elXP = document.getElementById('duo-comp-xp');
    const elAcc = document.getElementById('duo-comp-accuracy');
    const elStr = document.getElementById('duo-comp-streak');

    // Item 5: Odometer rolling number for XP in complete modal
    if (elXP) {
      if (typeof animateNumberRoll === 'function') {
        animateNumberRoll(elXP, 0, totalEarned, 900, '+', ' XP');
      } else {
        elXP.innerText = `+${totalEarned} XP`;
      }
    }
    if (elAcc) elAcc.innerText = `${accuracy}%`;
    if (elStr) elStr.innerText = `${DuoState.data.streak} Hari`;

    triggerConfetti('duo-confetti-canvas');

    if (typeof DuoTimedChest !== 'undefined') {
      DuoTimedChest.recordLessonCompletion();
    }
    if (typeof updateDuoNavBadges === 'function') {
      updateDuoNavBadges();
    }
  }

  window.finishAndReturnToPath = function() {
    DuoAudio.playTap();
    flyLootParticles({ fromCoords: { x: window.innerWidth / 2, y: window.innerHeight * 0.7 }, targetType: 'streak', count: 6 });
    const compModal = document.getElementById('duo-complete-modal');
    if (compModal) {
      compModal.classList.add('hidden');
      compModal.classList.remove('duo-perfect-lesson');
    }
    const lessonModal = document.getElementById('duo-lesson-modal');
    if (lessonModal) {
      lessonModal.classList.remove('duo-legendary-mode');
      lessonModal.classList.remove('duo-hard-mode');
    }
    DuoPath.render();
    if (typeof DuoSection !== 'undefined' && DuoSection.renderBar) {
      DuoSection.renderBar();
    }
    switchDuoTab('learn');
  };

  // 12. Confetti Particle Animation
  function triggerConfetti(canvasId = 'duo-confetti-canvas') {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth || 360;
    canvas.height = canvas.offsetHeight || 600;

    const pieces = [];
    const colors = ['#58CC02', '#1CB0F6', '#FF9600', '#FF4B4B', '#FFC800', '#CE82FF'];

    for (let i = 0; i < 75; i++) {
      pieces.push({
        x: Math.random() * canvas.width,
        y: Math.random() * (canvas.height * 0.3),
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        velX: (Math.random() - 0.5) * 4,
        velY: Math.random() * 3 + 2,
        rot: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 10
      });
    }

    let frame = 0;
    function anim() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach(p => {
        p.x += p.velX;
        p.y += p.velY;
        p.rot += p.rotSpeed;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });
      frame++;
      if (frame < 130) {
        requestAnimationFrame(anim);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    anim();
  }

  // ==================== 12B. MATCH MADNESS TIMED CHALLENGE ENGINE ====================
  const DuoMatchMadness = {
    isActive: false,
    timeLeft: 60,
    timerInterval: null,
    score: 0,
    currentCombo: 0,
    maxCombo: 0,
    pool: [],
    leftSlots: [],
    rightSlots: [],
    selectedLeft: null,
    selectedRight: null,

    start() {
      const modal = document.getElementById('duo-match-madness-modal');
      const results = document.getElementById('duo-mm-results');
      if (!modal) return;

      this.isActive = true;
      this.timeLeft = 60;
      this.score = 0;
      this.currentCombo = 0;
      this.maxCombo = 0;
      this.selectedLeft = null;
      this.selectedRight = null;

      if (results) results.classList.add('hidden');
      modal.classList.remove('hidden');

      const elTimerText = document.getElementById('duo-mm-timer-text');
      const elTimerBar = document.getElementById('duo-mm-timer-bar');
      const elComboText = document.getElementById('duo-mm-combo-text');
      const elScore = document.getElementById('duo-mm-score');

      if (elTimerText) {
        elTimerText.innerText = '01:00';
        elTimerText.classList.remove('text-rose-500');
      }
      if (elTimerBar) {
        elTimerBar.style.width = '100%';
        elTimerBar.classList.remove('duo-timer-urgent');
      }
      if (elComboText) elComboText.innerText = 'Combo x0';
      if (elScore) elScore.innerText = '0';

      const allVocab = [];
      DUO_UNITS.forEach(u => {
        u.vocab.forEach(v => allVocab.push(v));
      });
      this.pool = allVocab.sort(() => Math.random() - 0.5);

      const activePairs = this.pool.splice(0, 5);
      this.leftSlots = activePairs.map((p, idx) => ({
        id: `left_${idx}`,
        word: p.en,
        matchKey: p.en.toLowerCase(),
        status: 'idle'
      })).sort(() => Math.random() - 0.5);

      this.rightSlots = activePairs.map((p, idx) => ({
        id: `right_${idx}`,
        word: p.id,
        matchKey: p.en.toLowerCase(),
        status: 'idle'
      })).sort(() => Math.random() - 0.5);

      this.renderGrid();
      this.startTimer();
    },

    startTimer() {
      if (this.timerInterval) clearInterval(this.timerInterval);
      const totalTime = 60;

      this.timerInterval = setInterval(() => {
        if (!this.isActive) return;
        this.timeLeft--;

        const elTimerText = document.getElementById('duo-mm-timer-text');
        const elTimerBar = document.getElementById('duo-mm-timer-bar');

        const secs = this.timeLeft;
        const formatted = `00:${secs < 10 ? '0' : ''}${secs}`;
        if (elTimerText) elTimerText.innerText = formatted;

        const pct = Math.max(0, (secs / totalTime) * 100);
        if (elTimerBar) elTimerBar.style.width = `${pct}%`;

        if (secs <= 10) {
          if (elTimerBar) elTimerBar.classList.add('duo-timer-urgent');
          if (elTimerText) elTimerText.classList.add('text-rose-500');
        }

        if (this.timeLeft <= 0) {
          clearInterval(this.timerInterval);
          this.endGame();
        }
      }, 1000);
    },

    renderGrid() {
      const leftCol = document.getElementById('duo-mm-left-col');
      const rightCol = document.getElementById('duo-mm-right-col');
      if (!leftCol || !rightCol) return;

      let leftHtml = '';
      this.leftSlots.forEach(card => {
        leftHtml += `
          <div 
            id="duo-mm-card-${card.id}" 
            onclick="DuoMatchMadness.handleCardClick('left', '${card.id}')" 
            class="duo-mm-tile duo-match-tile w-full text-center py-3 px-2 rounded-2xl border-2 border-slate-200 border-b-4 bg-white text-xs font-black text-slate-800 transition active:scale-95 cursor-pointer shadow-xs ${card.status}">
            ${escapeHtml(card.word)}
          </div>
        `;
      });
      leftCol.innerHTML = leftHtml;

      let rightHtml = '';
      this.rightSlots.forEach(card => {
        rightHtml += `
          <div 
            id="duo-mm-card-${card.id}" 
            onclick="DuoMatchMadness.handleCardClick('right', '${card.id}')" 
            class="duo-mm-tile duo-match-tile w-full text-center py-3 px-2 rounded-2xl border-2 border-slate-200 border-b-4 bg-white text-xs font-extrabold text-slate-700 transition active:scale-95 cursor-pointer shadow-xs ${card.status}">
            ${escapeHtml(card.word)}
          </div>
        `;
      });
      rightCol.innerHTML = rightHtml;
    },

    handleCardClick(side, cardId) {
      if (!this.isActive) return;
      DuoAudio.playTap();

      if (side === 'left') {
        const card = this.leftSlots.find(c => c.id === cardId);
        if (!card || card.status === 'matched') return;

        DuoAudio.speakWord(card.word, 'duo');

        if (this.selectedLeft && this.selectedLeft.id === cardId) {
          card.status = 'idle';
          this.selectedLeft = null;
        } else {
          this.leftSlots.forEach(c => { if (c.status === 'selected') c.status = 'idle'; });
          card.status = 'selected';
          this.selectedLeft = { id: cardId, word: card.word, matchKey: card.matchKey };
        }
      } else {
        const card = this.rightSlots.find(c => c.id === cardId);
        if (!card || card.status === 'matched') return;

        if (this.selectedRight && this.selectedRight.id === cardId) {
          card.status = 'idle';
          this.selectedRight = null;
        } else {
          this.rightSlots.forEach(c => { if (c.status === 'selected') c.status = 'idle'; });
          card.status = 'selected';
          this.selectedRight = { id: cardId, word: card.word, matchKey: card.matchKey };
        }
      }

      this.renderGrid();

      if (this.selectedLeft && this.selectedRight) {
        const leftCard = this.leftSlots.find(c => c.id === this.selectedLeft.id);
        const rightCard = this.rightSlots.find(c => c.id === this.selectedRight.id);
        const matchedLeftId = this.selectedLeft.id;
        const matchedRightId = this.selectedRight.id;

        if (this.selectedLeft.matchKey === this.selectedRight.matchKey) {
          // Real-time flash connecting line (150ms green) between matched cards
          this.drawConnectingLine(matchedLeftId, matchedRightId, true);

          DuoAudio.playDing(this.currentCombo);
          hapticFeedback('success');

          this.score++;
          this.currentCombo++;
          if (this.currentCombo > this.maxCombo) this.maxCombo = this.currentCombo;

          if (this.currentCombo === 3 || this.currentCombo === 5 || this.currentCombo === 10) {
            DuoAudio.playCombo();
          }

          if (leftCard) leftCard.status = 'matched';
          if (rightCard) rightCard.status = 'matched';

          const elScore = document.getElementById('duo-mm-score');
          const elComboText = document.getElementById('duo-mm-combo-text');
          if (elScore) elScore.innerText = this.score;
          if (elComboText) elComboText.innerText = `Combo x${this.currentCombo}`;

          this.renderGrid();

          this.selectedLeft = null;
          this.selectedRight = null;

          setTimeout(() => {
            if (!this.isActive) return;
            if (this.pool.length === 0) {
              const allVocab = [];
              DUO_UNITS.forEach(u => u.vocab.forEach(v => allVocab.push(v)));
              this.pool = allVocab.sort(() => Math.random() - 0.5);
            }
            const nextPair = this.pool.pop();
            const lIdx = this.leftSlots.findIndex(c => c.id === matchedLeftId);
            const rIdx = this.rightSlots.findIndex(c => c.id === matchedRightId);

            if (lIdx !== -1 && nextPair) {
              this.leftSlots[lIdx] = {
                id: `left_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                word: nextPair.en,
                matchKey: nextPair.en.toLowerCase(),
                status: 'idle'
              };
            }
            if (rIdx !== -1 && nextPair) {
              this.rightSlots[rIdx] = {
                id: `right_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
                word: nextPair.id,
                matchKey: nextPair.en.toLowerCase(),
                status: 'idle'
              };
            }
            this.renderGrid();
          }, 280);

        } else {
          // Real-time flash connecting line (150ms red) between mismatched cards
          this.drawConnectingLine(matchedLeftId, matchedRightId, false);

          DuoAudio.resetComboPitch();
          DuoAudio.playWrong();
          hapticFeedback('error');
          this.currentCombo = 0;
          const elComboText = document.getElementById('duo-mm-combo-text');
          if (elComboText) elComboText.innerText = 'Combo x0';

          if (leftCard) leftCard.status = 'wrong';
          if (rightCard) rightCard.status = 'wrong';
          this.renderGrid();

          this.selectedLeft = null;
          this.selectedRight = null;

          setTimeout(() => {
            if (leftCard && leftCard.status === 'wrong') leftCard.status = 'idle';
            if (rightCard && rightCard.status === 'wrong') rightCard.status = 'idle';
            this.renderGrid();
          }, 380);
        }
      }
    },

    _lineAnimRaf: null,

    // Real-Time Connecting Line (150ms green/red laser flash with contact dots and glow)
    drawConnectingLine(leftId, rightId, isMatch) {
      const canvas = document.getElementById('duo-mm-connector-canvas');
      const arenaGrid = document.getElementById('duo-mm-arena-grid');
      const leftEl = document.getElementById(`duo-mm-card-${leftId}`);
      const rightEl = document.getElementById(`duo-mm-card-${rightId}`);
      if (!canvas || !arenaGrid || !leftEl || !rightEl) return;

      const dpr = window.devicePixelRatio || 1;
      const arenaRect = arenaGrid.getBoundingClientRect();
      const leftRect = leftEl.getBoundingClientRect();
      const rightRect = rightEl.getBoundingClientRect();

      const w = arenaRect.width;
      const h = arenaRect.height;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const x1 = leftRect.right - arenaRect.left;
      const y1 = leftRect.top + (leftRect.height / 2) - arenaRect.top;
      const x2 = rightRect.left - arenaRect.left;
      const y2 = rightRect.top + (rightRect.height / 2) - arenaRect.top;

      const lineColor = isMatch ? '#58CC02' : '#FF4B4B';
      const glowColor = isMatch ? '#78E010' : '#EA2B2B';
      const duration = 150; // Exact 150ms flash per Duolingo authentic design
      const startTime = performance.now();

      if (this._lineAnimRaf) {
        cancelAnimationFrame(this._lineAnimRaf);
        this._lineAnimRaf = null;
      }

      const render = (now) => {
        const elapsed = now - startTime;
        if (elapsed >= duration) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          this._lineAnimRaf = null;
          return;
        }

        const progress = elapsed / duration;
        const alpha = Math.max(0, 1 - Math.pow(progress, 2.2));

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.globalAlpha = alpha;

        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;

        // 1. Wide Neon Glow
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(midX, midY, x2, y2);
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        // 2. High-intensity White Core Beam
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(midX, midY, x2, y2);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        // 3. Contact Spark Dots
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x1, y1, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x2, y2, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        this._lineAnimRaf = requestAnimationFrame(render);
      };

      this._lineAnimRaf = requestAnimationFrame(render);
    },

    endGame() {
      this.isActive = false;
      if (this.timerInterval) clearInterval(this.timerInterval);
      if (this._lineAnimRaf) {
        cancelAnimationFrame(this._lineAnimRaf);
        this._lineAnimRaf = null;
      }
      const canvas = document.getElementById('duo-mm-connector-canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }

      const earnedXP = Math.max(10, Math.min(40, this.score * 3));
      DuoState.addXP(earnedXP);

      if (typeof DuoOfflineSync !== 'undefined') {
        DuoOfflineSync.enqueue({
          lessonId: 'match_madness',
          unitId: 'timed_event',
          xp_added: earnedXP,
          total_xp: DuoState.data.xp,
          user_id: 'learner_1',
          user_name: 'Kamu (Juara)'
        });
      } else {
        fetch('/api/duo/leaderboard/xp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: 'learner_1',
            user_name: 'Kamu (Juara)',
            xp_added: earnedXP,
            total_xp: DuoState.data.xp
          })
        }).catch(() => {});
      }

      const results = document.getElementById('duo-mm-results');
      const elTitle = document.getElementById('duo-mm-res-title');
      const elMascot = document.getElementById('duo-mm-res-mascot');
      const elXP = document.getElementById('duo-mm-res-xp');
      const elMatches = document.getElementById('duo-mm-res-matches');
      const elCombo = document.getElementById('duo-mm-res-combo');

      if (elTitle) elTitle.innerText = this.score >= 10 ? 'Luar Biasa Cepat! ⚡' : 'Latihan Bagus! ⏱️';
      if (elXP) {
        if (typeof window.animateNumberRoll === 'function') {
          window.animateNumberRoll(elXP, 0, earnedXP, 900, '+', ' XP');
        } else {
          elXP.innerText = `+${earnedXP} XP`;
        }
      }
      if (elMatches) elMatches.innerText = `${this.score}`;
      if (elCombo) elCombo.innerText = `x${this.maxCombo}`;

      if (elMascot) {
        elMascot.innerHTML = getCharacterAvatar('duo', this.score >= 10 ? 'happy' : 'idle');
      }

      if (results) results.classList.remove('hidden');

      if (this.score >= 8) {
        DuoAudio.playComplete();
        triggerConfetti('duo-mm-confetti-canvas');
      } else {
        DuoAudio.playCorrect();
      }

      if (typeof DuoLeaderboard !== 'undefined') {
        DuoLeaderboard.render();
      }
    },

    close() {
      this.isActive = false;
      if (this.timerInterval) clearInterval(this.timerInterval);
      const modal = document.getElementById('duo-match-madness-modal');
      const results = document.getElementById('duo-mm-results');
      if (results) results.classList.add('hidden');
      if (modal) modal.classList.add('hidden');
    },

    finish() {
      this.close();
      switchDuoTab('leaderboard');
    }
  };

  window.startMatchMadnessGame = function() {
    DuoAudio.playTap();
    DuoMatchMadness.start();
  };

  window.closeMatchMadness = function() {
    DuoAudio.playTap();
    DuoMatchMadness.close();
  };

  window.finishMatchMadness = function() {
    DuoAudio.playTap();
    DuoMatchMadness.finish();
  };

  // ==================== 13A. DOM VIRTUALIZATION ENGINE ====================
  // Anti-Layout Thrashing 60fps DOM Recycler for Low-End Mobile Browsers
  class DuoVirtualScroller {
    constructor(containerId, options = {}) {
      this.containerId = containerId;
      this.itemHeight = options.itemHeight || 110;
      this.buffer = options.buffer || 3;
      this.renderItem = options.renderItem || ((item, idx) => `<div>${idx}</div>`);
      this.items = [];
      this.ticking = false;
      this.boundScroll = this.handleScroll.bind(this);
      this.isBound = false;
    }

    getContainer() {
      return document.getElementById(this.containerId);
    }

    setItems(newItems) {
      this.items = newItems || [];
      const el = this.getContainer();
      if (el) {
        if (!this.isBound) {
          el.addEventListener('scroll', this.boundScroll, { passive: true });
          this.isBound = true;
        }
      }
      this.render();
    }

    handleScroll() {
      if (this.ticking) return;
      this.ticking = true;
      requestAnimationFrame(() => {
        this.render();
        this.ticking = false;
      });
    }

    render() {
      const el = this.getContainer();
      if (!el) return;

      const total = this.items.length;
      if (total === 0) {
        el.innerHTML = '<div class="p-8 text-center text-sm font-bold text-slate-400">Tidak ada item ditemukan</div>';
        return;
      }

      const scrollTop = el.scrollTop;
      const clientHeight = el.clientHeight || 480;
      const totalHeight = total * this.itemHeight;

      const startIndex = Math.max(0, Math.floor(scrollTop / this.itemHeight) - this.buffer);
      const endIndex = Math.min(total, Math.ceil((scrollTop + clientHeight) / this.itemHeight) + this.buffer);

      const slice = this.items.slice(startIndex, endIndex);
      const offsetY = startIndex * this.itemHeight;

      let itemsHtml = '';
      for (let i = 0; i < slice.length; i++) {
        itemsHtml += this.renderItem(slice[i], startIndex + i);
      }

      el.innerHTML = `
        <div class="duo-virtual-phantom" style="height: ${totalHeight}px; position: relative; width: 100%; pointer-events: none;">
          <div class="duo-virtual-slice space-y-2.5" style="position: absolute; top: 0; left: 0; right: 0; transform: translateY(${offsetY}px); pointer-events: auto;">
            ${itemsHtml}
          </div>
        </div>
      `;
    }
  }

  // 13. Vocab Dictionary & 3D Flashcards Engine
  let currentVocabFilter = 'all';
  let currentPosFilter = 'all';
  let currentFlashcardIdx = 0;
  let flashcardList = [];
  let flashcardKnownCount = 0;

  const DuoVocab = {
    scroller: null,

    initScroller() {
      if (!this.scroller) {
        this.scroller = new DuoVirtualScroller('duo-vocab-list-view', {
          itemHeight: 110,
          buffer: 3,
          renderItem: (v, idx) => {
            const escapedWord = (v.en || '').replace(/'/g, "\\'");
            return `
              <div class="bg-white border-2 border-slate-200 border-b-4 rounded-2xl p-3.5 flex items-start justify-between gap-3 hover:border-slate-300 transition select-none">
                <div class="space-y-1 flex-1 min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <h4 class="font-black text-sm text-slate-800">${v.en}</h4>
                    <span class="text-[10px] font-mono text-slate-400">${v.ipa || ''}</span>
                    <span class="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-slate-100 text-slate-500">${v.pos || 'Word'}</span>
                  </div>
                  <p class="text-xs font-extrabold text-[#58CC02]">${v.id}</p>
                  <div class="pt-1 text-[11px] text-slate-500 font-medium">
                    <p class="italic truncate">"${v.sentence || ''}"</p>
                    <p class="text-slate-400 truncate">${v.sentenceId || ''}</p>
                  </div>
                </div>
                <button onclick="DuoAudio.speakWord('${escapedWord}', 'duo')" class="p-2 rounded-full hover:bg-slate-100 text-[#1CB0F6] active:scale-90 transition shrink-0 flex items-center justify-center cursor-pointer" title="Dengarkan Pelafalan">
                  ${DUO_ICONS.speaker}
                </button>
              </div>
            `;
          }
        });
      }
    },
    getAllVocab() {
      const all = [];
      DUO_UNITS.forEach(u => {
        u.vocab.forEach(v => {
          all.push(Object.assign({ unitNumber: u.number, unitColor: u.color }, v));
        });
      });
      return all;
    },

    render() {
      this.renderFilters();
      this.renderList();
    },

    renderFilters() {
      const container = document.getElementById('duo-vocab-filters');
      const posContainer = document.getElementById('duo-vocab-pos-filters');
      if (!container) return;

      const mistakesCount = (DuoState.data.mistakes || []).length;
      let html = `
        <button onclick="setVocabFilter('all')" class="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shrink-0 ${currentVocabFilter === 'all' ? 'bg-[#58CC02] text-white shadow-xs' : 'bg-slate-100 text-slate-600'}">
          Semua Unit (420)
        </button>
        <button onclick="setVocabFilter('mistakes')" class="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shrink-0 flex items-center gap-1.5 ${currentVocabFilter === 'mistakes' ? 'bg-[#FF9600] text-white shadow-xs' : 'bg-amber-50 text-amber-800 border border-amber-200'}">
          <span>🎯 Ulas Kesalahan</span>
          <span class="px-1.5 py-0.2 rounded-full text-[10px] font-black ${currentVocabFilter === 'mistakes' ? 'bg-white text-amber-700' : 'bg-amber-200 text-amber-900'}">${mistakesCount}</span>
        </button>
      `;

      DUO_UNITS.forEach(u => {
        const isSel = currentVocabFilter === u.id;
        html += `
          <button onclick="setVocabFilter('${u.id}')" class="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shrink-0 ${isSel ? 'bg-[#58CC02] text-white shadow-xs' : 'bg-slate-100 text-slate-600'}">
            Unit ${u.number}
          </button>
        `;
      });
      container.innerHTML = html;

      if (posContainer) {
        const posTypes = [
          { id: 'all', label: 'Semua Tipe' },
          { id: 'Noun', label: 'Benda (Noun)' },
          { id: 'Verb', label: 'Kerja (Verb)' },
          { id: 'Adjective', label: 'Sifat (Adj)' },
          { id: 'Phrase', label: 'Frasa (Phrase)' },
          { id: 'Idiom', label: 'Idiom' }
        ];

        let posHtml = '';
        posTypes.forEach(p => {
          const isSel = currentPosFilter === p.id;
          posHtml += `
            <button onclick="setPosFilter('${p.id}')" class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${isSel ? 'bg-slate-800 text-white shadow-xs' : 'bg-slate-100 text-slate-500'}">
              ${p.label}
            </button>
          `;
        });
        posContainer.innerHTML = posHtml;
      }
    },

    renderList() {
      const container = document.getElementById('duo-vocab-list-view');
      const searchInput = document.getElementById('duo-vocab-search');
      if (!container) return;

      const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
      let list = [];

      if (currentVocabFilter === 'mistakes') {
        list = DuoState.data.mistakes || [];
      } else if (currentVocabFilter === 'all') {
        list = this.getAllVocab();
      } else {
        const unit = DUO_UNITS.find(u => u.id === currentVocabFilter);
        list = unit ? unit.vocab.map(v => Object.assign({ unitNumber: unit.number, unitColor: unit.color }, v)) : [];
      }

      if (currentPosFilter !== 'all' && currentVocabFilter !== 'mistakes') {
        list = list.filter(v => v.pos && v.pos.toLowerCase().includes(currentPosFilter.toLowerCase()));
      }

      if (query) {
        list = list.filter(v => 
          (v.en && v.en.toLowerCase().includes(query)) || 
          (v.id && v.id.toLowerCase().includes(query)) || 
          (v.sentence && v.sentence.toLowerCase().includes(query))
        );
      }

      let html = '';
      if (list.length === 0) {
        if (query) {
          html = `
            <div class="py-10 px-4 flex flex-col items-center justify-center text-center space-y-3 select-none">
              <div class="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-3xl">🔍</div>
              <h4 class="font-black text-sm text-slate-700">Kosakata tidak ditemukan</h4>
              <p class="text-xs text-slate-400 font-semibold max-w-xs">Tidak ada hasil yang cocok dengan kata "${query}".</p>
              <button onclick="document.getElementById('duo-vocab-search').value = ''; handleVocabSearch('');" class="duo-btn duo-btn-white py-1.5 px-4 text-xs font-black">
                RESET PENCARIAN
              </button>
            </div>
          `;
        } else {
          // Duolingo Authentic Empty State (Item 3: Duo Relaxing on Beach Deck Chair with Sunglasses!)
          html = `
            <div class="py-6 px-4 flex flex-col items-center justify-center text-center space-y-4 max-w-sm mx-auto select-none">
              <!-- Cute SVG Duo Relaxing in Beach Chair with Sunglasses -->
              <div class="w-48 h-48 relative flex items-center justify-center filter drop-shadow-md">
                <svg viewBox="0 0 200 200" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="duoSandGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stop-color="#FDE68A"/>
                      <stop offset="100%" stop-color="#F59E0B"/>
                    </linearGradient>
                    <linearGradient id="duoShadesVacay" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#38BDF8"/>
                      <stop offset="50%" stop-color="#818CF8"/>
                      <stop offset="100%" stop-color="#F43F5E"/>
                    </linearGradient>
                  </defs>

                  <!-- Beach Sun in Corner -->
                  <circle cx="165" cy="40" r="22" fill="#FDE047" opacity="0.9"/>
                  <circle cx="165" cy="40" r="28" stroke="#FBBF24" stroke-width="2" stroke-dasharray="4 4" opacity="0.6"/>

                  <!-- Beach Sand Dune Base -->
                  <path d="M10 172 Q60 160 100 166 Q150 172 190 164 L195 195 L5 195 Z" fill="url(#duoSandGrad)"/>
                  <ellipse cx="60" cy="180" rx="4" ry="1.5" fill="#D97706" opacity="0.4"/>
                  <ellipse cx="140" cy="178" rx="6" ry="2" fill="#D97706" opacity="0.4"/>

                  <!-- Beach Umbrella Behind Lounger -->
                  <g class="duo-parasol">
                    <line x1="148" y1="55" x2="160" y2="170" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>
                    <path d="M108 70 Q145 35 185 60 Q150 68 108 70 Z" fill="#EF4444"/>
                    <path d="M124 66 Q149 38 174 62 Q149 67 124 66 Z" fill="#FFFFFF"/>
                    <path d="M138 64 Q153 42 163 63 Q151 66 138 64 Z" fill="#EF4444"/>
                    <circle cx="146" cy="45" r="3" fill="#F59E0B"/>
                  </g>

                  <!-- Striped Beach Deck Chair (Lounge Sunbed) -->
                  <g class="duo-deckchair">
                    <line x1="30" y1="165" x2="135" y2="130" stroke="#B45309" stroke-width="5" stroke-linecap="round"/>
                    <line x1="42" y1="120" x2="115" y2="168" stroke="#92400E" stroke-width="4.5" stroke-linecap="round"/>
                    <path d="M40 120 Q70 142 110 148 L106 156 Q66 150 36 128 Z" fill="#0284C7"/>
                    <path d="M48 126 Q74 144 108 149 L104 157 Q70 152 44 134 Z" fill="#38BDF8"/>
                    <path d="M56 132 Q78 146 106 150 L102 158 Q74 154 52 140 Z" fill="#BAE6FD"/>
                  </g>

                  <!-- Duo Relaxing Leaning Back in Lounger with Shades -->
                  <g class="duo-chill" transform="rotate(-12 85 130)">
                    <ellipse cx="85" cy="130" rx="32" ry="34" fill="#58CC02"/>
                    <ellipse cx="85" cy="136" rx="23" ry="24" fill="#89E219"/>

                    <!-- Smiling Beak -->
                    <polygon points="85,126 78,135 92,135" fill="#FF9600"/>
                    <polygon points="85,138 79,135 91,135" fill="#E58500"/>

                    <!-- Cool Dark Sunglasses with Beach Reflection -->
                    <rect x="79" y="116" width="12" height="3" rx="1.5" fill="#0F172A"/>
                    <path d="M56 112 Q72 110 80 114 L78 128 Q66 132 58 127 Z" fill="url(#duoShadesVacay)" stroke="#0F172A" stroke-width="2"/>
                    <path d="M90 114 Q98 110 114 112 L112 127 Q104 132 92 128 Z" fill="url(#duoShadesVacay)" stroke="#0F172A" stroke-width="2"/>
                    <line x1="62" y1="114" x2="60" y2="125" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
                    <line x1="96" y1="114" x2="94" y2="125" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.85"/>

                    <!-- Casual Resting Wings -->
                    <ellipse cx="52" cy="132" rx="6" ry="14" fill="#46A302" transform="rotate(25 52 132)"/>
                    <ellipse cx="118" cy="132" rx="6" ry="14" fill="#46A302" transform="rotate(-25 118 132)"/>

                    <!-- Feet -->
                    <ellipse cx="78" cy="162" rx="7" ry="4" fill="#FF9600"/>
                    <ellipse cx="94" cy="161" rx="7" ry="4" fill="#FF9600"/>
                  </g>

                  <!-- Coconut Drink with Straw & Mini Cocktail Umbrella -->
                  <g class="duo-coconut" transform="translate(130, 150)">
                    <ellipse cx="12" cy="16" rx="9" ry="8" fill="#78350F"/>
                    <ellipse cx="12" cy="11" rx="7" ry="3" fill="#FEF3C7"/>
                    <path d="M12 10 L16 2 L22 2" stroke="#EF4444" stroke-width="2" stroke-linecap="round" fill="none"/>
                    <polygon points="8,5 14,0 4,2" fill="#10B981"/>
                    <line x1="6" y1="8" x2="10" y2="2" stroke="#B45309" stroke-width="1.2"/>
                  </g>
                </svg>
              </div>

              <div class="space-y-1">
                <h3 class="text-base font-black text-slate-800 tracking-tight">Tidak ada kesalahan untuk diulas! Hebat!</h3>
                <p class="text-xs text-slate-500 font-semibold max-w-xs leading-relaxed">
                  Kamu sudah menguasai seluruh materi latihan dengan sangat baik. Bersantailah sejenak atau lanjutkan pelajaran baru di jalur belajar!
                </p>
              </div>

              <button onclick="switchDuoTab('learn')" class="duo-btn duo-btn-green py-2.5 px-6 text-xs font-black shadow-[0_3px_0_#58A700] flex items-center gap-2 cursor-pointer">
                <span>LANJUTKAN BELAJAR</span>
                <span>➔</span>
              </button>
            </div>
          `;
        }
        container.innerHTML = html;
      } else {
        // DOM Virtualization: Only renders strictly visible 10-14 items in viewport!
        this.initScroller();
        this.scroller.setItems(list);
      }
    }
  };


  window.setVocabFilter = function(filterId) {
    DuoAudio.playTap();
    currentVocabFilter = filterId;
    DuoVocab.render();
  };

  window.setPosFilter = function(posId) {
    DuoAudio.playTap();
    currentPosFilter = posId;
    DuoVocab.render();
  };

  window.handleVocabSearch = function() {
    DuoVocab.renderList();
  };

  // 3D Flip Flashcards Mode
  window.toggleVocabFlashcardMode = function() {
    DuoAudio.playTap();
    const listView = document.getElementById('duo-vocab-list-view');
    const fcView = document.getElementById('duo-vocab-flashcard-view');
    const modeBtn = document.getElementById('duo-vocab-mode-btn');

    if (fcView && fcView.classList.contains('hidden')) {
      if (listView) listView.classList.add('hidden');
      fcView.classList.remove('hidden');
      if (modeBtn) modeBtn.innerHTML = `<span class="inline-flex items-center gap-1.5">${DUO_ICONS.nav_vocab} DAFTAR KATA</span>`;

      flashcardList = DuoVocab.getAllVocab().sort(() => Math.random() - 0.5);
      currentFlashcardIdx = 0;
      flashcardKnownCount = 0;
      renderCurrentFlashcard();
    } else {
      if (fcView) fcView.classList.add('hidden');
      if (listView) listView.classList.remove('hidden');
      if (modeBtn) modeBtn.innerHTML = `<span class="inline-flex items-center gap-1.5">${DUO_ICONS.flashcard_icon} FLASHCARDS</span>`;
    }
  };

  function renderCurrentFlashcard() {
    if (flashcardList.length === 0) return;
    const card = flashcardList[currentFlashcardIdx];
    const inner = document.getElementById('duo-flashcard-inner');
    if (inner) inner.classList.remove('flipped');

    const elCounter = document.getElementById('duo-flashcard-counter');
    const elKnown = document.getElementById('duo-flashcard-known-count');
    const elUnit = document.getElementById('duo-fc-unit-tag');
    const elWord = document.getElementById('duo-fc-word');
    const elIpa = document.getElementById('duo-fc-ipa');
    const elPos = document.getElementById('duo-fc-pos');
    const elBackWord = document.getElementById('duo-fc-back-word');
    const elTrans = document.getElementById('duo-fc-translation');
    const elEx = document.getElementById('duo-fc-example');
    const elExId = document.getElementById('duo-fc-example-id');

    if (elCounter) elCounter.innerText = `Kartu ${currentFlashcardIdx + 1} dari ${flashcardList.length}`;
    if (elKnown) elKnown.innerText = `${flashcardKnownCount} Dikuasai ✓`;
    if (elUnit) elUnit.innerText = `Unit ${card.unitNumber}`;
    if (elWord) elWord.innerText = card.en;
    if (elIpa) elIpa.innerText = card.ipa;
    if (elPos) elPos.innerText = card.pos;
    if (elBackWord) elBackWord.innerText = card.en;
    if (elTrans) elTrans.innerText = card.id;
    if (elEx) elEx.innerText = `"${card.sentence}"`;
    if (elExId) elExId.innerText = `"${card.sentenceId}"`;
  }

  window.flipFlashcard = function() {
    DuoAudio.playTap();
    const inner = document.getElementById('duo-flashcard-inner');
    if (inner) inner.classList.toggle('flipped');
  };

  window.nextFlashcard = function(known) {
    DuoAudio.playTap();
    if (known) {
      DuoAudio.playCorrect();
      flashcardKnownCount++;
    }
    currentFlashcardIdx = (currentFlashcardIdx + 1) % flashcardList.length;
    renderCurrentFlashcard();
  };

  window.playCurrentFlashcardAudio = function() {
    if (flashcardList.length > 0) {
      const card = flashcardList[currentFlashcardIdx];
      DuoAudio.speakWord(card.en, 'duo');
    }
  };

  // 13.5 Duolingo 3D Vector League Shields (Item 4: 10 Custom SVG Shields)
  function getLeagueShieldSvg(leagueKey, size = 56) {
    const k = (leagueKey || 'bronze').toLowerCase();
    const sz = size;
    const shields = {
      bronze: `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}" class="filter drop-shadow-md select-none inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sh_brz_rim" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#EA580C"/><stop offset="50%" stop-color="#C2410C"/><stop offset="100%" stop-color="#7C2D12"/></linearGradient>
          <linearGradient id="sh_brz_body" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FB923C"/><stop offset="60%" stop-color="#C2410C"/><stop offset="100%" stop-color="#9A3412"/></linearGradient>
        </defs>
        <path d="M32 4 C48 4 58 10 58 20 C58 40 46 54 32 60 C18 54 6 40 6 20 C6 10 16 4 32 4 Z" fill="url(#sh_brz_rim)"/>
        <path d="M32 8 C44 8 52 13 52 21 C52 38 42 49 32 54 C22 49 12 38 12 21 C12 13 20 8 32 8 Z" fill="url(#sh_brz_body)"/>
        <path d="M26 22 C22 28 24 36 32 40 C26 36 26 28 26 22 Z" fill="#FED7AA" opacity="0.8"/>
        <path d="M38 22 C42 28 40 36 32 40 C38 36 38 28 38 22 Z" fill="#FED7AA" opacity="0.8"/>
        <circle cx="32" cy="28" r="8" fill="#7C2D12" stroke="#FDBA74" stroke-width="2"/>
        <rect x="30" y="23" width="4" height="10" rx="1.5" fill="#FFEDD5"/>
      </svg>`,
      silver: `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}" class="filter drop-shadow-md select-none inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sh_slv_rim" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#F1F5F9"/><stop offset="50%" stop-color="#94A3B8"/><stop offset="100%" stop-color="#475569"/></linearGradient>
          <linearGradient id="sh_slv_body" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="50%" stop-color="#CBD5E1"/><stop offset="100%" stop-color="#64748B"/></linearGradient>
        </defs>
        <path d="M32 4 C48 4 58 10 58 20 C58 40 46 54 32 60 C18 54 6 40 6 20 C6 10 16 4 32 4 Z" fill="url(#sh_slv_rim)"/>
        <path d="M32 8 C44 8 52 13 52 21 C52 38 42 49 32 54 C22 49 12 38 12 21 C12 13 20 8 32 8 Z" fill="url(#sh_slv_body)"/>
        <polygon points="32,18 44,28 32,38 20,28" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.5"/>
        <polygon points="32,23 39,28 32,33 25,28" fill="#64748B"/>
        <circle cx="32" cy="28" r="3" fill="#FFFFFF"/>
      </svg>`,
      gold: `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}" class="filter drop-shadow-md select-none inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sh_gld_rim" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FEF08A"/><stop offset="50%" stop-color="#EAB308"/><stop offset="100%" stop-color="#854D0E"/></linearGradient>
          <linearGradient id="sh_gld_body" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FDE047"/><stop offset="60%" stop-color="#CA8A04"/><stop offset="100%" stop-color="#A16207"/></linearGradient>
        </defs>
        <path d="M32 4 C48 4 58 10 58 20 C58 40 46 54 32 60 C18 54 6 40 6 20 C6 10 16 4 32 4 Z" fill="url(#sh_gld_rim)"/>
        <path d="M32 8 C44 8 52 13 52 21 C52 38 42 49 32 54 C22 49 12 38 12 21 C12 13 20 8 32 8 Z" fill="url(#sh_gld_body)"/>
        <path d="M32 16 L35 24 L43 25 L37 31 L39 39 L32 35 L25 39 L27 31 L21 25 L29 24 Z" fill="#FEF9C3" stroke="#CA8A04" stroke-width="1.5"/>
        <polygon points="32,21 34,26 39,26 35,30 36,35 32,32" fill="#FFFFFF"/>
      </svg>`,
      sapphire: `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}" class="filter drop-shadow-md select-none inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sh_sph_rim" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#BAE6FD"/><stop offset="50%" stop-color="#0284C7"/><stop offset="100%" stop-color="#082F49"/></linearGradient>
          <linearGradient id="sh_sph_body" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#38BDF8"/><stop offset="50%" stop-color="#0369A1"/><stop offset="100%" stop-color="#0C4A6E"/></linearGradient>
        </defs>
        <path d="M32 4 C48 4 58 10 58 20 C58 40 46 54 32 60 C18 54 6 40 6 20 C6 10 16 4 32 4 Z" fill="url(#sh_sph_rim)"/>
        <path d="M32 8 C44 8 52 13 52 21 C52 38 42 49 32 54 C22 49 12 38 12 21 C12 13 20 8 32 8 Z" fill="url(#sh_sph_body)"/>
        <polygon points="32,17 44,23 44,35 32,41 20,35 20,23" fill="#0284C7" stroke="#E0F2FE" stroke-width="1.5"/>
        <polygon points="32,21 40,25 40,33 32,37 24,33 24,25" fill="#38BDF8"/>
        <polygon points="32,21 40,25 32,29 24,25" fill="#E0F2FE" opacity="0.9"/>
        <polygon points="24,25 32,29 32,37 24,33" fill="#0369A1"/>
      </svg>`,
      ruby: `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}" class="filter drop-shadow-md select-none inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sh_rby_rim" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FECDD3"/><stop offset="50%" stop-color="#E11D48"/><stop offset="100%" stop-color="#4C0519"/></linearGradient>
          <linearGradient id="sh_rby_body" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FB7185"/><stop offset="50%" stop-color="#BE123C"/><stop offset="100%" stop-color="#881337"/></linearGradient>
        </defs>
        <path d="M32 4 C48 4 58 10 58 20 C58 40 46 54 32 60 C18 54 6 40 6 20 C6 10 16 4 32 4 Z" fill="url(#sh_rby_rim)"/>
        <path d="M32 8 C44 8 52 13 52 21 C52 38 42 49 32 54 C22 49 12 38 12 21 C12 13 20 8 32 8 Z" fill="url(#sh_rby_body)"/>
        <polygon points="32,16 45,26 32,44 19,26" fill="#E11D48" stroke="#FFE4E6" stroke-width="1.5"/>
        <polygon points="32,16 45,26 32,29" fill="#FDA4AF"/>
        <polygon points="32,16 19,26 32,29" fill="#FFF1F2"/>
        <polygon points="19,26 32,44 32,29" fill="#9F1239"/>
        <polygon points="45,26 32,44 32,29" fill="#BE123C"/>
      </svg>`,
      emerald: `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}" class="filter drop-shadow-md select-none inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sh_emr_rim" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#A7F3D0"/><stop offset="50%" stop-color="#059669"/><stop offset="100%" stop-color="#064E3B"/></linearGradient>
          <linearGradient id="sh_emr_body" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#34D399"/><stop offset="50%" stop-color="#047857"/><stop offset="100%" stop-color="#065F46"/></linearGradient>
        </defs>
        <path d="M32 4 C48 4 58 10 58 20 C58 40 46 54 32 60 C18 54 6 40 6 20 C6 10 16 4 32 4 Z" fill="url(#sh_emr_rim)"/>
        <path d="M32 8 C44 8 52 13 52 21 C52 38 42 49 32 54 C22 49 12 38 12 21 C12 13 20 8 32 8 Z" fill="url(#sh_emr_body)"/>
        <polygon points="26,18 38,18 45,25 45,35 38,42 26,42 19,35 19,25" fill="#059669" stroke="#D1FAE5" stroke-width="1.5"/>
        <polygon points="28,21 36,21 41,26 41,34 36,39 28,39 23,34 23,26" fill="#10B981"/>
        <polygon points="28,21 36,21 39,26 25,26" fill="#A7F3D0" opacity="0.9"/>
        <polygon points="23,26 25,26 25,34 23,34" fill="#047857"/>
      </svg>`,
      amethyst: `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}" class="filter drop-shadow-md select-none inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sh_amt_rim" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#E9D5FF"/><stop offset="50%" stop-color="#9333EA"/><stop offset="100%" stop-color="#3B0764"/></linearGradient>
          <linearGradient id="sh_amt_body" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#C084FC"/><stop offset="50%" stop-color="#7E22CE"/><stop offset="100%" stop-color="#581C87"/></linearGradient>
        </defs>
        <path d="M32 4 C48 4 58 10 58 20 C58 40 46 54 32 60 C18 54 6 40 6 20 C6 10 16 4 32 4 Z" fill="url(#sh_amt_rim)"/>
        <path d="M32 8 C44 8 52 13 52 21 C52 38 42 49 32 54 C22 49 12 38 12 21 C12 13 20 8 32 8 Z" fill="url(#sh_amt_body)"/>
        <polygon points="32,16 42,22 44,34 32,42 20,34 22,22" fill="#7E22CE" stroke="#F3E8FF" stroke-width="1.5"/>
        <polygon points="32,16 42,22 32,28 22,22" fill="#E9D5FF"/>
        <polygon points="22,22 32,28 32,42 20,34" fill="#581C87"/>
        <polygon points="42,22 44,34 32,42 32,28" fill="#9333EA"/>
      </svg>`,
      pearl: `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}" class="filter drop-shadow-md select-none inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sh_prl_rim" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FCE7F3"/><stop offset="50%" stop-color="#F472B6"/><stop offset="100%" stop-color="#831843"/></linearGradient>
          <linearGradient id="sh_prl_body" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FDF2F8"/><stop offset="50%" stop-color="#FBCFE8"/><stop offset="100%" stop-color="#DB2777"/></linearGradient>
          <radialGradient id="sh_prl_ball" cx="40%" cy="40%" r="55%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="40%" stop-color="#FDF2F8"/><stop offset="70%" stop-color="#F472B6"/><stop offset="100%" stop-color="#9D174D"/></radialGradient>
        </defs>
        <path d="M32 4 C48 4 58 10 58 20 C58 40 46 54 32 60 C18 54 6 40 6 20 C6 10 16 4 32 4 Z" fill="url(#sh_prl_rim)"/>
        <path d="M32 8 C44 8 52 13 52 21 C52 38 42 49 32 54 C22 49 12 38 12 21 C12 13 20 8 32 8 Z" fill="url(#sh_prl_body)"/>
        <circle cx="32" cy="29" r="14" fill="#FDF2F8" opacity="0.3"/>
        <circle cx="32" cy="29" r="10" fill="url(#sh_prl_ball)" stroke="#FFFFFF" stroke-width="1.5"/>
        <ellipse cx="29" cy="26" rx="3" ry="1.5" fill="#FFFFFF" opacity="0.9" transform="rotate(-30 29 26)"/>
      </svg>`,
      obsidian: `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}" class="filter drop-shadow-md select-none inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sh_obs_rim" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#64748B"/><stop offset="50%" stop-color="#1E293B"/><stop offset="100%" stop-color="#020617"/></linearGradient>
          <linearGradient id="sh_obs_body" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#334155"/><stop offset="50%" stop-color="#0F172A"/><stop offset="100%" stop-color="#020617"/></linearGradient>
        </defs>
        <path d="M32 4 C48 4 58 10 58 20 C58 40 46 54 32 60 C18 54 6 40 6 20 C6 10 16 4 32 4 Z" fill="url(#sh_obs_rim)"/>
        <path d="M32 8 C44 8 52 13 52 21 C52 38 42 49 32 54 C22 49 12 38 12 21 C12 13 20 8 32 8 Z" fill="url(#sh_obs_body)"/>
        <polygon points="32,15 44,24 38,39 26,39 20,24" fill="#020617" stroke="#818CF8" stroke-width="1.5"/>
        <line x1="32" y1="15" x2="32" y2="39" stroke="#6366F1" stroke-width="1.5"/>
        <line x1="20" y1="24" x2="44" y2="24" stroke="#818CF8" stroke-width="1"/>
        <polygon points="32,15 32,24 20,24" fill="#475569" opacity="0.4"/>
        <polygon points="32,24 38,39 32,39" fill="#1E1B4B" opacity="0.6"/>
      </svg>`,
      diamond: `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}" class="filter drop-shadow-md select-none inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="sh_dia_rim" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="40%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#0369A1"/></linearGradient>
          <linearGradient id="sh_dia_body" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#E0F2FE"/><stop offset="50%" stop-color="#0284C7"/><stop offset="100%" stop-color="#082F49"/></linearGradient>
        </defs>
        <path d="M32 4 C48 4 58 10 58 20 C58 40 46 54 32 60 C18 54 6 40 6 20 C6 10 16 4 32 4 Z" fill="url(#sh_dia_rim)"/>
        <path d="M32 8 C44 8 52 13 52 21 C52 38 42 49 32 54 C22 49 12 38 12 21 C12 13 20 8 32 8 Z" fill="url(#sh_dia_body)"/>
        <polygon points="22,20 42,20 48,27 32,43 16,27" fill="#38BDF8" stroke="#FFFFFF" stroke-width="1.5"/>
        <polygon points="22,20 42,20 37,27 27,27" fill="#FFFFFF"/>
        <polygon points="22,20 27,27 16,27" fill="#BAE6FD"/>
        <polygon points="42,20 48,27 37,27" fill="#7DD3FC"/>
        <polygon points="27,27 37,27 32,43" fill="#0284C7"/>
        <polygon points="16,27 27,27 32,43" fill="#0369A1"/>
        <polygon points="48,27 37,27 32,43" fill="#0EA5E9"/>
        <polygon points="44,14 45,11 46,14 49,15 46,16 45,19 44,16 41,15" fill="#FFFFFF" class="animate-pulse"/>
        <polygon points="18,36 19,34 20,36 22,37 20,38 19,40 18,38 16,37" fill="#FFFFFF" class="animate-pulse"/>
      </svg>`
    };
    return shields[k] || shields.bronze;
  }

  // 14. Leaderboard & 10 Leagues (DOM Virtualized & Live SSE Sync)
  const DuoLeaderboard = {
    eventSource: null,
    players: null,
    flashingPlayer: null,
    scroller: null,

    getLeagueInfo(xp) {
      const leagues = [
        { key: 'bronze', name: 'Liga Perunggu', minXP: 0, color: '#D97706', gradient: 'from-amber-600 to-amber-700', shadow: '#78350F', next: 'Liga Perak' },
        { key: 'silver', name: 'Liga Perak', minXP: 250, color: '#94A3B8', gradient: 'from-slate-400 to-slate-500', shadow: '#334155', next: 'Liga Emas' },
        { key: 'gold', name: 'Liga Emas', minXP: 500, color: '#FACC15', gradient: 'from-amber-400 to-amber-500', shadow: '#B45309', next: 'Liga Safir' },
        { key: 'sapphire', name: 'Liga Safir', minXP: 800, color: '#38BDF8', gradient: 'from-sky-500 to-blue-600', shadow: '#0369A1', next: 'Liga Rubi' },
        { key: 'ruby', name: 'Liga Rubi', minXP: 1200, color: '#F43F5E', gradient: 'from-rose-500 to-rose-600', shadow: '#9F1239', next: 'Liga Zamrud' },
        { key: 'emerald', name: 'Liga Zamrud', minXP: 1700, color: '#10B981', gradient: 'from-emerald-500 to-emerald-600', shadow: '#065F46', next: 'Liga Ametis' },
        { key: 'amethyst', name: 'Liga Ametis', minXP: 2300, color: '#A855F7', gradient: 'from-purple-500 to-purple-600', shadow: '#6B21A8', next: 'Liga Mutiara' },
        { key: 'pearl', name: 'Liga Mutiara', minXP: 3000, color: '#F472B6', gradient: 'from-pink-400 to-rose-400', shadow: '#BE185D', next: 'Liga Obsidian' },
        { key: 'obsidian', name: 'Liga Obsidian', minXP: 3800, color: '#334155', gradient: 'from-slate-800 to-zinc-900', shadow: '#0F172A', next: 'Liga Berlian' },
        { key: 'diamond', name: 'Liga Berlian', minXP: 4700, color: '#06B6D4', gradient: 'from-cyan-400 to-blue-500', shadow: '#0E7490', next: 'Puncak Juara Berlian' }
      ];

      for (let i = leagues.length - 1; i >= 0; i--) {
        if (xp >= leagues[i].minXP) return leagues[i];
      }
      return leagues[0];
    },

    startLiveSync() {
      if (this.eventSource) return;
      try {
        const userXP = DuoState.data.xp || 0;
        this.eventSource = new EventSource('/api/duo/leaderboard/stream?xp=' + userXP);

        this.eventSource.addEventListener('initial_state', (e) => {
          try {
            const data = JSON.parse(e.data);
            if (data && data.players) {
              this.players = data.players;
              this.render();
            }
          } catch (err) {}
        });

        this.eventSource.addEventListener('rival_update', (e) => {
          try {
            const data = JSON.parse(e.data);
            if (data && data.players) {
              const rival = data.rival;
              this.players = data.players;
              if (rival && !rival.isUser) {
                this.flashingPlayer = rival.name;
                showDuoToast(`⚡ ${rival.name} meraih +${rival.added_xp} XP!`, rival.avatar || '⚡');
                DuoAudio.playTileTap();
                setTimeout(() => {
                  if (this.flashingPlayer === rival.name) {
                    this.flashingPlayer = null;
                    this.render();
                  }
                }, 1400);
              }
              this.render();
            }
          } catch (err) {}
        });

        this.eventSource.onerror = () => {
          // Fallback seamlessly if SSE is offline
        };
      } catch (err) {
        console.warn('[DuoLeaderboard] SSE setup error:', err);
      }
    },

    stopLiveSync() {
      if (this.eventSource) {
        try {
          this.eventSource.close();
        } catch (e) {}
        this.eventSource = null;
      }
    },

    initScroller() {
      if (!this.scroller) {
        this.scroller = new DuoVirtualScroller('duo-leaderboard-container', {
          itemHeight: 74,
          buffer: 3,
          renderItem: (p, idx) => {
            const rank = idx + 1;
            const totalPlayers = (this.players || []).length;
            const isPromotion = idx <= 2; // Top 3
            const isDemotion = idx >= totalPlayers - 3; // Bottom 3
            const isFlashing = (this.flashingPlayer === p.name);

            let zoneClass = 'border-slate-200 dark:border-[#37464F] bg-white dark:bg-[#202F36]';
            let zoneText = '<p class="text-[10px] font-bold text-slate-400 dark:text-slate-500">Zona Aman</p>';

            if (isPromotion) {
              zoneClass = 'duo-leaderboard-promotion border-emerald-300 dark:border-emerald-700/60';
              zoneText = '<p class="text-[10px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1"><span>⬆</span> Zona Promosi</p>';
            } else if (isDemotion) {
              zoneClass = 'duo-leaderboard-demotion border-rose-300 dark:border-rose-700/60';
              zoneText = '<p class="text-[10px] font-black text-rose-600 dark:text-rose-400 flex items-center gap-1"><span>⬇</span> Zona Degradasi</p>';
            }

            if (p.isUser) {
              zoneClass += ' ring-2 ring-[#58CC02] border-[#58CC02] shadow-md';
            }
            if (isFlashing) {
              zoneClass += ' duo-xp-flash';
            }

            let rankBadge = `<span class="w-6 text-center text-xs font-black text-slate-400">${rank}</span>`;
            if (rank === 1) rankBadge = `<span class="w-6 flex justify-center">${DUO_ICONS.medal_gold}</span>`;
            else if (rank === 2) rankBadge = `<span class="w-6 flex justify-center">${DUO_ICONS.medal_silver}</span>`;
            else if (rank === 3) rankBadge = `<span class="w-6 flex justify-center">${DUO_ICONS.medal_bronze}</span>`;

            return `
              <div class="duo-leaderboard-row border-2 border-b-4 ${zoneClass} rounded-2xl p-3 flex items-center justify-between transition hover:border-slate-300 dark:hover:border-slate-500 select-none">
                <div class="flex items-center gap-3 min-w-0">
                  ${rankBadge}
                  <div class="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#18242A] flex items-center justify-center text-xl shrink-0 shadow-xs">
                    ${p.avatar}
                  </div>
                  <div class="min-w-0">
                    <h4 class="font-extrabold text-xs text-slate-800 dark:text-white flex items-center gap-1.5 truncate">
                      <span class="truncate">${p.name}</span>
                      ${p.isUser ? '<span class="px-1.5 py-0.2 rounded bg-[#58CC02] text-white text-[9px] font-black uppercase shrink-0">Kamu</span>' : ''}
                      ${isFlashing ? '<span class="px-1.5 py-0.2 rounded bg-amber-400 text-slate-900 text-[9px] font-black uppercase animate-bounce shrink-0">+XP</span>' : ''}
                    </h4>
                    ${zoneText}
                  </div>
                </div>
                <div class="text-right shrink-0 pl-2">
                  <span class="font-black text-sm text-slate-700 dark:text-slate-200">${p.xp} XP</span>
                </div>
              </div>
            `;
          }
        });
      }
    },

    render() {
      const container = document.getElementById('duo-leaderboard-container');
      const leagueTitle = document.getElementById('duo-league-title');
      if (!container) return;

      const userXP = DuoState.data.xp;
      const currentLeague = this.getLeagueInfo(userXP);
      if (leagueTitle) leagueTitle.innerText = currentLeague.name;
      const leagueBadge = document.getElementById('duo-league-badge-icon');
      if (leagueBadge) {
        leagueBadge.innerHTML = getLeagueShieldSvg(currentLeague.key, 60);
      }

      if (!this.players || this.players.length === 0) {
        this.players = [
          { name: 'Budi Santoso', xp: Math.max(390, userXP + 65), avatar: '🦊', isUser: false },
          { name: 'Siti Rahma', xp: Math.max(320, userXP + 30), avatar: '🐼', isUser: false },
          { name: 'Kamu (Juara)', xp: userXP, avatar: '🦉', isUser: true },
          { name: 'Rian Pratama', xp: Math.max(120, userXP - 25), avatar: '🐯', isUser: false },
          { name: 'Dewi Lestari', xp: Math.max(90, userXP - 50), avatar: '🐰', isUser: false },
          { name: 'Andi Wijaya', xp: Math.max(75, Math.floor(userXP * 0.7)), avatar: '🦁', isUser: false },
          { name: 'Maya Putri', xp: Math.max(55, Math.floor(userXP * 0.5)), avatar: '🐨', isUser: false },
          { name: 'Fajar Nugraha', xp: Math.max(40, Math.floor(userXP * 0.35)), avatar: '🐶', isUser: false },
          { name: 'Rina Nose', xp: Math.max(30, Math.floor(userXP * 0.28)), avatar: '🐱', isUser: false },
          { name: 'Gilang Ramadhan', xp: Math.max(22, Math.floor(userXP * 0.22)), avatar: '🐵', isUser: false },
          { name: 'Dimas Anggara', xp: Math.max(16, Math.floor(userXP * 0.16)), avatar: '🐸', isUser: false },
          { name: 'Tiara Andini', xp: Math.max(10, Math.floor(userXP * 0.10)), avatar: '🦄', isUser: false }
        ];
      }

      this.players.forEach(p => {
        if (p.isUser) p.xp = userXP;
      });
      this.players.sort((a, b) => b.xp - a.xp);

      const userRank = this.players.findIndex(p => p.isUser) + 1;
      if (userRank > 0 && userRank <= 3) {
        const champAch = (DuoState.data.achievements || []).find(a => a.id === 'champion');
        if (champAch && !champAch.completed) {
          champAch.progress = 1;
          champAch.completed = true;
          DuoState.save();
        }
      }

      // DOM Virtualization: Only renders strictly visible 10-14 rows!
      this.initScroller();
      this.scroller.setItems(this.players);
    }
  };

  // Helper to render Tiered Quest Chest SVGs (Bronze, Silver, Gold) (Item 2)
  function getTierChestSvg(tier, state) {
    const baseColor = (tier === 'bronze') ? '#B45309' : ((tier === 'silver') ? '#64748B' : '#D97706');
    const trimColor = (tier === 'bronze') ? '#78350F' : ((tier === 'silver') ? '#334155' : '#92400E');
    const accent = (tier === 'bronze') ? '#F59E0B' : ((tier === 'silver') ? '#E2E8F0' : '#FBBF24');

    if (state === 'claimed') {
      return `<svg viewBox="0 0 64 64" class="w-12 h-12 filter drop-shadow-md select-none inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="32" cy="18" rx="22" ry="6" fill="#FDE68A" opacity="0.6"/>
        <path d="M10 20 L2 14 C4 6 22 2 32 2 C42 2 60 6 62 14 L54 20 Z" fill="${baseColor}" stroke="${trimColor}" stroke-width="2"/>
        <rect x="8" y="20" width="48" height="30" rx="5" fill="${baseColor}" stroke="${trimColor}" stroke-width="2.5"/>
        <rect x="14" y="20" width="6" height="30" fill="${accent}" stroke="${trimColor}" stroke-width="1.2"/>
        <rect x="44" y="20" width="6" height="30" fill="${accent}" stroke="${trimColor}" stroke-width="1.2"/>
        <circle cx="50" cy="16" r="9" fill="#58CC02" stroke="#FFFFFF" stroke-width="2"/>
        <path d="M46 16 L49 19 L54 13" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    } else if (state === 'ready') {
      return `<svg viewBox="0 0 64 64" class="w-12 h-12 filter drop-shadow-md select-none duo-bounce inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 24 C8 12 20 6 32 6 C44 6 56 12 56 24 Z" fill="${baseColor}" stroke="${trimColor}" stroke-width="2.5"/>
        <rect x="6" y="24" width="52" height="28" rx="6" fill="${baseColor}" stroke="${trimColor}" stroke-width="2.5"/>
        <rect x="14" y="6" width="7" height="46" fill="${accent}" stroke="${trimColor}" stroke-width="1.5"/>
        <rect x="43" y="6" width="7" height="46" fill="${accent}" stroke="${trimColor}" stroke-width="1.5"/>
        <rect x="27" y="22" width="10" height="12" rx="2.5" fill="#FEF08A" stroke="${trimColor}" stroke-width="2"/>
        <polygon points="12,12 14,8 16,12 20,14 16,16 14,20 12,16 8,14" fill="#FFFFFF" class="animate-pulse"/>
        <polygon points="52,10 54,6 56,10 60,12 56,14 54,18 52,14 48,12" fill="#FEF08A" class="animate-pulse"/>
      </svg>`;
    } else {
      return `<svg viewBox="0 0 64 64" class="w-12 h-12 filter drop-shadow-sm select-none opacity-60 inline-block" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 24 C8 12 20 6 32 6 C44 6 56 12 56 24 Z" fill="${baseColor}" stroke="${trimColor}" stroke-width="2"/>
        <rect x="6" y="24" width="52" height="28" rx="6" fill="${baseColor}" stroke="${trimColor}" stroke-width="2"/>
        <rect x="14" y="6" width="7" height="46" fill="${accent}" stroke="${trimColor}" stroke-width="1"/>
        <rect x="43" y="6" width="7" height="46" fill="${accent}" stroke="${trimColor}" stroke-width="1"/>
        <rect x="27" y="26" width="10" height="9" rx="2" fill="#475569" stroke="#1E293B" stroke-width="1.5"/>
        <path d="M29 26 V22 C29 20 35 20 35 22 V26" stroke="#1E293B" stroke-width="2" fill="none"/>
      </svg>`;
    }
  }

  // 15. Quests with Tiered Quest Track, Claim Buttons & Badges Shelf
  const DuoQuests = {
    render() {
      this.renderChestTracker();
      this.renderQuests();
      this.renderBadges();
      if (typeof updateDuoNavBadges === 'function') updateDuoNavBadges();
    },

    renderChestTracker() {
      const q = DuoState.data.quests || {};
      if (!q.tierClaimed) q.tierClaimed = { bronze: false, silver: false, gold: false };

      const questsData = [
        { current: q.lessonsDone || 0, target: 2 },
        { current: q.xpEarned || 0, target: 30 },
        { current: q.audioHeard || 0, target: 5 }
      ];

      const completedCount = questsData.filter(item => item.current >= item.target).length;
      const claimedTiersCount = (q.tierClaimed.bronze ? 1 : 0) + (q.tierClaimed.silver ? 1 : 0) + (q.tierClaimed.gold ? 1 : 0);

      // Summary label
      const summaryEl = document.getElementById('duo-quest-tier-summary');
      if (summaryEl) summaryEl.innerText = `${claimedTiersCount} / 3 Peti Diklaim`;

      // Horizontal connecting track line fill
      const trackFill = document.getElementById('duo-quest-track-fill');
      if (trackFill) {
        const pct = (completedCount === 0) ? 0 : ((completedCount === 1) ? 33 : ((completedCount === 2) ? 66 : 100));
        trackFill.style.width = `${pct}%`;
      }

      // Tier 1: Bronze Node
      const bronzeState = q.tierClaimed.bronze ? 'claimed' : (completedCount >= 1 ? 'ready' : 'locked');
      const bronzeIcon = document.getElementById('duo-tier-icon-bronze');
      const bronzeBtn = document.getElementById('duo-tier-btn-bronze');
      if (bronzeIcon) bronzeIcon.innerHTML = getTierChestSvg('bronze', bronzeState);
      if (bronzeBtn) {
        if (bronzeState === 'claimed') {
          bronzeBtn.innerText = 'DIKLAIM ✓';
          bronzeBtn.className = 'duo-btn duo-btn-white py-1 px-2 text-[10px] font-black w-full max-w-[84px] opacity-60 cursor-default pointer-events-none';
        } else if (bronzeState === 'ready') {
          bronzeBtn.innerText = 'KLAIM! 🎉';
          bronzeBtn.className = 'duo-btn duo-btn-green py-1 px-2 text-[10px] font-black w-full max-w-[84px] shadow-sm animate-bounce cursor-pointer';
        } else {
          bronzeBtn.innerText = 'Terkunci 🔒';
          bronzeBtn.className = 'duo-btn duo-btn-white py-1 px-2 text-[10px] font-black w-full max-w-[84px] opacity-50 cursor-not-allowed pointer-events-none';
        }
      }

      // Tier 2: Silver Node
      const silverState = q.tierClaimed.silver ? 'claimed' : (completedCount >= 2 ? 'ready' : 'locked');
      const silverIcon = document.getElementById('duo-tier-icon-silver');
      const silverBtn = document.getElementById('duo-tier-btn-silver');
      if (silverIcon) silverIcon.innerHTML = getTierChestSvg('silver', silverState);
      if (silverBtn) {
        if (silverState === 'claimed') {
          silverBtn.innerText = 'DIKLAIM ✓';
          silverBtn.className = 'duo-btn duo-btn-white py-1 px-2 text-[10px] font-black w-full max-w-[84px] opacity-60 cursor-default pointer-events-none';
        } else if (silverState === 'ready') {
          silverBtn.innerText = 'KLAIM! 🎉';
          silverBtn.className = 'duo-btn duo-btn-green py-1 px-2 text-[10px] font-black w-full max-w-[84px] shadow-sm animate-bounce cursor-pointer';
        } else {
          silverBtn.innerText = 'Terkunci 🔒';
          silverBtn.className = 'duo-btn duo-btn-white py-1 px-2 text-[10px] font-black w-full max-w-[84px] opacity-50 cursor-not-allowed pointer-events-none';
        }
      }

      // Tier 3: Gold Node
      const goldState = q.tierClaimed.gold ? 'claimed' : (completedCount >= 3 ? 'ready' : 'locked');
      const goldIcon = document.getElementById('duo-tier-icon-gold');
      const goldBtn = document.getElementById('duo-tier-btn-gold');
      if (goldIcon) goldIcon.innerHTML = getTierChestSvg('gold', goldState);
      if (goldBtn) {
        if (goldState === 'claimed') {
          goldBtn.innerText = 'DIKLAIM ✓';
          goldBtn.className = 'duo-btn duo-btn-white py-1 px-2 text-[10px] font-black w-full max-w-[84px] opacity-60 cursor-default pointer-events-none';
        } else if (goldState === 'ready') {
          goldBtn.innerText = 'KLAIM! 🎉';
          goldBtn.className = 'duo-btn duo-btn-green py-1 px-2 text-[10px] font-black w-full max-w-[84px] shadow-sm animate-bounce cursor-pointer';
        } else {
          goldBtn.innerText = 'Terkunci 🔒';
          goldBtn.className = 'duo-btn duo-btn-white py-1 px-2 text-[10px] font-black w-full max-w-[84px] opacity-50 cursor-not-allowed pointer-events-none';
        }
      }
    },

    renderQuests() {
      const container = document.getElementById('duo-quests-container');
      if (!container) return;

      const q = DuoState.data.quests;
      const questsData = [
        { id: 'q_lessons', title: 'Selesaikan 2 Sesi Latihan', current: Math.min(2, q.lessonsDone), target: 2, iconKey: 'xp_bolt', reward: 15 },
        { id: 'q_xp', title: 'Dapatkan 30 XP Hari Ini', current: Math.min(30, q.xpEarned), target: 30, iconKey: 'flame', reward: 20 },
        { id: 'q_audio', title: 'Dengarkan 5 Audio Percakapan', current: Math.min(5, q.audioHeard), target: 5, iconKey: 'node_audio', reward: 10 }
      ];

      let html = '';
      questsData.forEach(item => {
        const isComplete = item.current >= item.target;
        const isClaimed = q.claimed && q.claimed.includes(item.id);
        const pct = Math.min(100, Math.round((item.current / item.target) * 100));

        let actionBtn = `<span class="text-xs font-black text-amber-500 flex items-center gap-1">+${item.reward} ${DUO_ICONS.gem}</span>`;
        if (isComplete && !isClaimed) {
          actionBtn = `<button onclick="claimQuestReward('${item.id}', ${item.reward})" class="duo-btn duo-btn-gold text-[10px] py-1 px-2.5">KLAIM</button>`;
        } else if (isClaimed) {
          actionBtn = `<span class="text-[10px] font-black text-[#58CC02]">KLAIMED ✓</span>`;
        }

        html += `
          <div class="bg-white border-2 border-slate-200 border-b-4 rounded-2xl p-3.5 space-y-2">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="w-6 h-6 flex items-center justify-center">${DUO_ICONS[item.iconKey]}</span>
                <span class="text-xs font-black text-slate-800">${item.title}</span>
              </div>
              <div>${actionBtn}</div>
            </div>
            <div class="flex items-center gap-3">
              <div class="duo-progress-outer flex-1 h-3">
                <div class="duo-progress-inner h-full" style="width: ${pct}%;"></div>
              </div>
              <span class="text-[10px] font-black text-slate-400 shrink-0">${item.current} / ${item.target}</span>
            </div>
          </div>
        `;
      });

      container.innerHTML = html;
    },

    renderBadges() {
      const container = document.getElementById('duo-badges-container');
      if (!container) return;

      const badges = [
        { title: 'Hari Pertama', desc: 'Selesaikan 1 pelajaran', iconKey: 'badge_sprout', unlocked: true },
        { title: 'Streak Master', desc: 'Pertahankan streak 3 hari', iconKey: 'badge_streak', unlocked: DuoState.data.streak >= 3 },
        { title: 'Ahli Kosakata', desc: 'Buka 50+ kosakata', iconKey: 'badge_book', unlocked: true },
        { title: 'Penembak Jitu', desc: '100% akurasi dalam kuis', iconKey: 'badge_target', unlocked: true },
        { title: 'Juara Liga', desc: 'Raih posisi 3 besar liga', iconKey: 'badge_trophy', unlocked: true },
        { title: 'Cendekia Sejati', desc: 'Selesaikan seluruh 10 Unit', iconKey: 'badge_crown', unlocked: false }
      ];

      let html = '';
      badges.forEach(b => {
        html += `
          <div class="border-2 border-slate-200 rounded-2xl p-3 text-center space-y-1.5 bg-white flex flex-col items-center justify-between ${b.unlocked ? '' : 'opacity-40 grayscale'}">
            <div class="w-10 h-10 flex items-center justify-center">${DUO_ICONS[b.iconKey]}</div>
            <div>
              <h5 class="text-xs font-black text-slate-800">${b.title}</h5>
              <p class="text-[10px] text-slate-400 font-semibold leading-tight">${b.desc}</p>
            </div>
            <span class="inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${b.unlocked ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}">
              ${b.unlocked ? 'Terbuka ✓' : 'Terkunci'}
            </span>
          </div>
        `;
      });

      container.innerHTML = html;
    }
  };

  window.claimQuestReward = function(questId, reward) {
    DuoAudio.playChest();
    if (!DuoState.data.quests.claimed) DuoState.data.quests.claimed = [];
    DuoState.data.quests.claimed.push(questId);
    DuoState.addGems(reward);
    flyLootParticles({ fromCoords: { x: window.innerWidth / 2, y: window.innerHeight * 0.6 }, targetType: 'gems', count: 6 });
    showDuoToast(`Hadiah Misi Diklaim: +${reward} Permata! 💎`, '🎉');
    DuoQuests.render();
  };

  window.claimTierChest = function(tier) {
    const q = DuoState.data.quests || {};
    if (!q.tierClaimed) q.tierClaimed = { bronze: false, silver: false, gold: false };

    const questsData = [
      { current: q.lessonsDone || 0, target: 2 },
      { current: q.xpEarned || 0, target: 30 },
      { current: q.audioHeard || 0, target: 5 }
    ];
    const completedCount = questsData.filter(item => item.current >= item.target).length;
    const tierReqs = { bronze: 1, silver: 2, gold: 3 };
    const req = tierReqs[tier] || 1;

    if (completedCount < req) {
      showDuoToast(`Selesaikan minimal ${req} misi untuk membuka Peti ${tier === 'bronze' ? 'Perunggu' : tier === 'silver' ? 'Perak' : 'Emas'}! 🔒`, '⏳');
      return;
    }

    if (q.tierClaimed[tier]) {
      showDuoToast(`Peti ${tier === 'bronze' ? 'Perunggu' : tier === 'silver' ? 'Perak' : 'Emas'} sudah kamu klaim hari ini! ✓`, '🎁');
      return;
    }

    DuoAudio.playChest();
    q.tierClaimed[tier] = true;

    if (tier === 'bronze') {
      DuoState.addGems(10);
      DuoState.addXP(15);
      flyLootParticles({ fromEl: document.getElementById('duo-tier-icon-bronze'), targetType: 'gems', count: 6 });
      showDuoToast('🎁 Peti Perunggu Terbuka! +10 Permata & +15 XP! 💎', '🎉');
    } else if (tier === 'silver') {
      DuoState.addGems(20);
      DuoState.addXP(25);
      flyLootParticles({ fromEl: document.getElementById('duo-tier-icon-silver'), targetType: 'gems', count: 8 });
      showDuoToast('🎁 Peti Perak Terbuka! +20 Permata & +25 XP! 💎', '🎉');
    } else if (tier === 'gold') {
      DuoState.addGems(40);
      DuoState.addXP(50);
      if (DuoState.data.hearts < 5 && !DuoState.data.unlimitedHearts) {
        DuoState.data.hearts = Math.min(5, DuoState.data.hearts + 1);
      }
      q.dailyChestClaimed = true;
      triggerConfetti('duo-confetti-canvas');
      flyLootParticles({ fromEl: document.getElementById('duo-tier-icon-gold'), targetType: 'gems', count: 12 });
      showDuoToast('👑 Peti Emas Terbuka! +40 Permata, +50 XP & ❤️ +1 Nyawa! 💎', '🎉');
    }

    DuoState.save();
    DuoQuests.render();
  };

  window.claimDailyQuestChest = function() {
    window.claimTierChest('gold');
  };

  // 15.4 Duolingo Retention Engine: Early Bird & Night Owl Reward Chests (Item 5)
  const DuoTimedChest = {
    timerInterval: null,

    init() {
      this.render();
      if (this.timerInterval) clearInterval(this.timerInterval);
      this.timerInterval = setInterval(() => {
        this.checkAndTick();
      }, 1000);
    },

    isBoostActive() {
      const boostUntil = DuoState.data.timedChests?.boostExpiresAt;
      return !!(boostUntil && Date.now() < boostUntil);
    },

    getBoostRemainingSec() {
      const boostUntil = DuoState.data.timedChests?.boostExpiresAt;
      if (!boostUntil) return 0;
      return Math.max(0, Math.ceil((boostUntil - Date.now()) / 1000));
    },

    recordLessonCompletion() {
      if (!DuoState.data.timedChests) {
        DuoState.data.timedChests = {
          earlyBirdUnlockedDate: null,
          earlyBirdClaimedDate: null,
          nightOwlUnlockedDate: null,
          nightOwlClaimedDate: null,
          boostExpiresAt: null
        };
      }
      const now = new Date();
      const hour = now.getHours();
      const todayStr = now.toISOString().slice(0, 10);

      if (hour >= 6 && hour < 12) {
        if (DuoState.data.timedChests.earlyBirdUnlockedDate !== todayStr) {
          DuoState.data.timedChests.earlyBirdUnlockedDate = todayStr;
          DuoState.save();
          showDuoToast('⏰ Peti Burung Pagi Terkunci! Buka jam 18:00 - 24:00 untuk 2X XP!', '🎁');
        }
      } else if (hour >= 18 && hour < 24) {
        if (DuoState.data.timedChests.nightOwlUnlockedDate !== todayStr) {
          DuoState.data.timedChests.nightOwlUnlockedDate = todayStr;
          DuoState.save();
          showDuoToast('🌙 Peti Burung Hantu Malam Terkunci! Buka besok pagi (06:00 - 12:00) untuk 2X XP!', '🎁');
        }
      }
      this.render();
    },

    checkAndTick() {
      if (this.isBoostActive()) {
        this.updateBoostTimerDisplay();
      }
    },

    updateBoostTimerDisplay() {
      const timerEl = document.getElementById('duo-boost-timer-text');
      if (!timerEl) return;
      const sec = this.getBoostRemainingSec();
      if (sec <= 0) {
        this.render();
        return;
      }
      const m = String(Math.floor(sec / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      timerEl.innerText = `${m}:${s}`;
    },

    render() {
      const container = document.getElementById('duo-timed-chest-widget');
      if (!container) return;

      if (!DuoState.data.timedChests) {
        DuoState.data.timedChests = {
          earlyBirdUnlockedDate: null,
          earlyBirdClaimedDate: null,
          nightOwlUnlockedDate: null,
          nightOwlClaimedDate: null,
          boostExpiresAt: null
        };
      }

      const state = DuoState.data.timedChests;
      const now = new Date();
      const hour = now.getHours();
      const todayStr = now.toISOString().slice(0, 10);
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

      // 1. ACTIVE BOOST STATE
      if (this.isBoostActive()) {
        const sec = this.getBoostRemainingSec();
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        container.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-11 h-11 rounded-2xl bg-amber-400 text-slate-900 border-2 border-amber-300 flex items-center justify-center shrink-0 shadow-md animate-bounce">
              <svg viewBox="0 0 24 24" class="w-6 h-6 fill-current"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="px-1.5 py-0.2 rounded bg-amber-400 text-slate-900 text-[9px] font-black uppercase tracking-wider">AKTIF</span>
                <h4 class="font-extrabold text-xs text-amber-900 dark:text-amber-100 truncate">PENGGANDA 2X XP</h4>
              </div>
              <p class="text-[11px] text-amber-700 dark:text-amber-200 font-bold truncate">Semua latihan mendapat skor XP ganda!</p>
            </div>
          </div>
          <div class="shrink-0 pl-2 text-right">
            <div class="bg-amber-500 text-white font-black text-xs px-2.5 py-1 rounded-xl shadow-xs border border-amber-300">
              ⏰ <span id="duo-boost-timer-text">${m}:${s}</span>
            </div>
          </div>
        `;
        return;
      }

      // 2. CHECK IF CLAIMABLE NOW
      const canClaimEarlyBird = (hour >= 18 && hour < 24) &&
                                (state.earlyBirdUnlockedDate === todayStr) &&
                                (state.earlyBirdClaimedDate !== todayStr);

      const canClaimNightOwl = (hour >= 6 && hour < 12) &&
                               ((state.nightOwlUnlockedDate === yesterday || state.nightOwlUnlockedDate === todayStr)) &&
                               (state.nightOwlClaimedDate !== todayStr);

      if (canClaimEarlyBird) {
        container.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-md duo-bounce text-xl">
              ⏰
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="px-1.5 py-0.2 rounded bg-emerald-500 text-white text-[9px] font-black uppercase">SIAP BUKA</span>
                <h4 class="font-extrabold text-xs text-slate-800 dark:text-white truncate">Peti Burung Pagi</h4>
              </div>
              <p class="text-[10px] text-slate-500 dark:text-slate-400 font-bold">Klaim dorongan 2X XP selama 15 menit!</p>
            </div>
          </div>
          <button onclick="claimTimedChest('early_bird')" class="duo-btn duo-btn-gold text-[11px] py-1.5 px-3 shrink-0 cursor-pointer shadow-xs">
            BUKA (2X XP)
          </button>
        `;
        return;
      }

      if (canClaimNightOwl) {
        container.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-md duo-bounce text-xl">
              🌙
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="px-1.5 py-0.2 rounded bg-emerald-500 text-white text-[9px] font-black uppercase">SIAP BUKA</span>
                <h4 class="font-extrabold text-xs text-slate-800 dark:text-white truncate">Peti Burung Hantu Malam</h4>
              </div>
              <p class="text-[10px] text-slate-500 dark:text-slate-400 font-bold">Klaim dorongan 2X XP selama 15 menit!</p>
            </div>
          </div>
          <button onclick="claimTimedChest('night_owl')" class="duo-btn duo-btn-gold text-[11px] py-1.5 px-3 shrink-0 cursor-pointer shadow-xs">
            BUKA (2X XP)
          </button>
        `;
        return;
      }

      // 3. PENDING / LOCKED STATUS BASED ON TIME OF DAY
      if (hour >= 6 && hour < 12) {
        const isMorningDone = (state.earlyBirdUnlockedDate === todayStr);
        container.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-300 flex items-center justify-center text-lg shrink-0">
              ⏰
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="px-1.5 py-0.2 rounded ${isMorningDone ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'} text-[9px] font-black uppercase">
                  ${isMorningDone ? 'TERKUNCI ✓' : '06:00 - 12:00'}
                </span>
                <h4 class="font-extrabold text-xs text-slate-800 dark:text-white truncate">Peti Burung Pagi</h4>
              </div>
              <p class="text-[10px] text-slate-500 dark:text-slate-400 font-bold truncate">
                ${isMorningDone ? 'Kembali pukul 18:00 - 24:00 untuk membuka 2X XP!' : 'Selesaikan 1 sesi sekarang untuk buka peti malam ini!'}
              </p>
            </div>
          </div>
          <div class="shrink-0 text-right text-[10px] font-black text-slate-400">
            ${isMorningDone ? '<span class="text-emerald-500 font-black">Buka 18:00</span>' : 'Sesi Pagi'}
          </div>
        `;
      } else if (hour >= 12 && hour < 18) {
        const isMorningDone = (state.earlyBirdUnlockedDate === todayStr);
        container.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-300 flex items-center justify-center text-lg shrink-0">
              ☀️
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 text-[9px] font-black uppercase">SIANG HARI</span>
                <h4 class="font-extrabold text-xs text-slate-800 dark:text-white truncate">Peti Pagi & Malam</h4>
              </div>
              <p class="text-[10px] text-slate-500 dark:text-slate-400 font-bold truncate">
                ${isMorningDone ? 'Peti pagimu siap dibuka jam 18:00 nanti malam!' : 'Belajar jam 18:00 malam ini untuk buka peti esok pagi!'}
              </p>
            </div>
          </div>
          <div class="shrink-0 text-right text-[10px] font-black text-slate-400">
            Buka 18:00
          </div>
        `;
      } else {
        const isNightDone = (state.nightOwlUnlockedDate === todayStr);
        container.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-lg shrink-0">
              🌙
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="px-1.5 py-0.2 rounded ${isNightDone ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-100 text-indigo-800'} text-[9px] font-black uppercase">
                  ${isNightDone ? 'TERKUNCI ✓' : '18:00 - 24:00'}
                </span>
                <h4 class="font-extrabold text-xs text-slate-800 dark:text-white truncate">Peti Burung Hantu Malam</h4>
              </div>
              <p class="text-[10px] text-slate-500 dark:text-slate-400 font-bold truncate">
                ${isNightDone ? 'Buka peti besok pagi (06:00 - 12:00) untuk 2X XP!' : 'Selesaikan 1 sesi malam ini untuk peti esok pagi!'}
              </p>
            </div>
          </div>
          <div class="shrink-0 text-right text-[10px] font-black text-slate-400">
            ${isNightDone ? '<span class="text-emerald-500 font-black">Buka 06:00</span>' : 'Sesi Malam'}
          </div>
        `;
      }
    }
  };

  window.claimTimedChest = function(type) {
    DuoAudio.playChest();
    const todayStr = new Date().toISOString().slice(0, 10);
    if (!DuoState.data.timedChests) {
      DuoState.data.timedChests = {
        earlyBirdUnlockedDate: null,
        earlyBirdClaimedDate: null,
        nightOwlUnlockedDate: null,
        nightOwlClaimedDate: null,
        boostExpiresAt: null
      };
    }
    if (type === 'early_bird') {
      DuoState.data.timedChests.earlyBirdClaimedDate = todayStr;
    } else if (type === 'night_owl') {
      DuoState.data.timedChests.nightOwlClaimedDate = todayStr;
    }
    DuoState.data.timedChests.boostExpiresAt = Date.now() + 15 * 60 * 1000;
    DuoState.save();
    if (typeof flyLootParticles === 'function') {
      flyLootParticles({ fromCoords: { x: window.innerWidth / 2, y: window.innerHeight * 0.4 }, targetType: 'xp', count: 8 });
    }
    showDuoToast('⚡ Dorongan 2X XP Aktif Selama 15 Menit!', '🔥');
    DuoTimedChest.render();
  };

  // 15.5 Duo Profile Engine & Gamification Features
  const DuoProfile = {
    render() {
      this.renderAchievements();
      this.renderFriends();
      DuoState.updateCountersDisplay();
    },

    renderAchievements() {
      const container = document.getElementById('duo-profile-achievements-list');
      if (!container) return;
      const achievements = DuoState.data.achievements || [];
      let html = '';
      achievements.forEach(ach => {
        const pct = Math.min(100, Math.round((ach.progress / ach.maxProgress) * 100));
        html += `
          <div class="bg-white border-2 border-slate-200 border-b-4 rounded-2xl p-3 flex items-center gap-3">
            <div class="w-12 h-12 rounded-2xl bg-amber-50 border-2 border-amber-200 flex items-center justify-center text-2xl shrink-0 shadow-xs">
              ${ach.badge}
            </div>
            <div class="flex-1 min-w-0 space-y-1">
              <div class="flex items-center justify-between">
                <h4 class="text-xs font-black text-slate-800 truncate">${ach.title}</h4>
                <span class="text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${ach.completed ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}">
                  ${ach.completed ? 'SELESAI ✓' : `TK. ${ach.level}/${ach.maxLevel}`}
                </span>
              </div>
              <p class="text-[10px] text-slate-400 font-semibold line-clamp-1">${ach.desc}</p>
              <div class="flex items-center gap-2 pt-0.5">
                <div class="duo-progress-outer flex-1 h-2.5 bg-slate-100">
                  <div class="duo-progress-inner h-full ${ach.completed ? 'bg-[#58CC02]' : 'bg-amber-400'}" style="width: ${pct}%;"></div>
                </div>
                <span class="text-[9px] font-black text-slate-400 shrink-0">${ach.progress}/${ach.maxProgress}</span>
              </div>
            </div>
          </div>
        `;
      });
      container.innerHTML = html;
    },

    renderFriends() {
      const container = document.getElementById('duo-profile-friends-list');
      if (!container) return;
      const friends = DuoState.data.friends || [];
      let html = '';
      friends.forEach(friend => {
        html += `
          <div class="bg-white border-2 border-slate-200 border-b-4 rounded-2xl p-3 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-lg shrink-0">
                ${friend.avatar === 'junior' ? '👦' : friend.avatar === 'zari' ? '🧕' : friend.avatar === 'lily' ? '💜' : '🎨'}
              </div>
              <div class="min-w-0">
                <h4 class="text-xs font-black text-slate-800 truncate">${friend.tag}</h4>
                <p class="text-[10px] text-slate-400 font-semibold truncate">${friend.status}</p>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="text-[10px] font-black text-amber-500 flex items-center gap-0.5">
                ⚡ ${friend.xp} XP
              </span>
              <button onclick="celebrateFriend('${friend.name}')" class="duo-btn duo-btn-white text-[10px] py-1.5 px-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 active:scale-95 transition cursor-pointer" title="Beri Semangat">
                🎉
              </button>
            </div>
          </div>
        `;
      });
      container.innerHTML = html;
    }
  };

  window.celebrateFriend = function(name) {
    DuoAudio.playCombo();
    hapticFeedback('medium');
    showDuoToast(`Kamu memberi semangat kepada ${name}! 🎉`, '🙌');
  };

  window.inviteFriendToast = function() {
    DuoAudio.playTap();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText('Ayo belajar bahasa Inggris bareng aku di Shedap English! https://t.me/shedapbot').catch(() => {});
    }
    showDuoToast('Tautan undangan disalin! Bagikan ke temanmu.', '🔗');
  };

  // Lesson Report Drawer Flag Handlers
  window.openLessonReportModal = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-report-modal');
    if (modal) modal.classList.remove('hidden');
  };

  window.closeLessonReportModal = function() {
    DuoAudio.playTap();
    const modal = document.getElementById('duo-report-modal');
    if (modal) modal.classList.add('hidden');
  };

  window.submitLessonReport = function() {
    DuoAudio.playTap();
    closeLessonReportModal();
    DuoAudio.playCorrect();
    showDuoToast('Laporan terkirim! Terima kasih telah membantu menyempurnakan Duo 🙏', '🚩');
  };

  // Celebration Share Handler
  window.shareLessonCelebration = function() {
    DuoAudio.playTap();
    const streak = DuoState.data.streak || 1;
    const xpEl = document.getElementById('duo-comp-xp');
    const xpText = xpEl ? xpEl.innerText : '+15 XP';
    const accEl = document.getElementById('duo-comp-accuracy');
    const accText = accEl ? accEl.innerText : '100%';
    const shareText = `🔥 Saya baru saja menyelesaikan pelajaran di Shedap English!\n⚡ ${xpText} diperoleh | Akurasi: ${accText}\n🔥 Streak: ${streak} Hari\n\nYuk belajar bahasa Inggris seru setiap hari di Shedap Bot!`;

    if (navigator.share) {
      navigator.share({
        title: 'Shedap English - Duolingo Learning',
        text: shareText,
        url: 'https://t.me/shedapbot'
      }).then(() => {
        showDuoToast('Berhasil dibagikan! 🎉', '🚀');
      }).catch(err => {
        if (err.name !== 'AbortError') {
          copyShareFallback(shareText);
        }
      });
    } else {
      copyShareFallback(shareText);
    }
  };

  function copyShareFallback(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        showDuoToast('Prestasi disalin ke clipboard! Siap dibagikan.', '📋');
      }).catch(() => {
        showDuoToast('Teks selebrasi siap dibagikan!', '🦉');
      });
    } else {
      showDuoToast('Teks selebrasi siap dibagikan!', '🦉');
    }
  }

  // 16. Keyboard Shortcuts for Lesson
  window.addEventListener('keydown', (e) => {
    // Intercept Enter/Space if mid-lesson coach modal is active
    const midModal = document.getElementById('duo-mid-lesson-modal');
    if (midModal && !midModal.classList.contains('hidden')) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (typeof window.dismissMidLessonCoach === 'function') {
          window.dismissMidLessonCoach();
        }
      }
      return;
    }

    const lessonModal = document.getElementById('duo-lesson-modal');
    if (!lessonModal || lessonModal.classList.contains('hidden')) return;

    if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
      if (e.key !== 'Enter') return;
    }

    if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
      const idx = parseInt(e.key, 10) - 1;
      const opt = document.getElementById(`duo-opt-${idx}`);
      if (opt) opt.click();
    } else if (e.key === 'Backspace') {
      const s = currentLessonSession;
      if (s && !s.inputModeKeyboard && s.arrangedWords && s.arrangedWords.length > 0) {
        const lastArranged = s.arrangedWords[s.arrangedWords.length - 1];
        if (typeof removeArrangedWord === 'function') {
          removeArrangedWord(lastArranged.id);
        }
      }
    } else if (e.key === 'Enter') {
      const evalCorrect = document.getElementById('duo-eval-correct');
      const evalWrong = document.getElementById('duo-eval-wrong');
      const btnCheck = document.getElementById('duo-btn-check');

      if (evalCorrect && !evalCorrect.classList.contains('hidden')) {
        nextLessonQuestion();
      } else if (evalWrong && !evalWrong.classList.contains('hidden')) {
        nextLessonQuestion();
      } else if (btnCheck && !btnCheck.disabled) {
        handleCheckButtonClick(e);
      }
    }
  });

  // Global document click to dismiss word tooltip
  document.addEventListener('click', (e) => {
    const tooltip = document.getElementById('duo-word-tooltip');
    if (tooltip && !tooltip.classList.contains('hidden')) {
      if (!e.target.closest('#duo-word-tooltip') && !e.target.closest('.duo-hint-word')) {
        tooltip.classList.add('hidden');
      }
    }
  });

  // 15b. Custom Pull-to-Refresh with Spinning Duo Head (Item 4)
  let duoPullStartY = 0;
  let duoPullStartX = 0;
  let duoIsPulling = false;
  let duoIsRefreshing = false;
  let duoPullDistance = 0;
  const DUO_PULL_THRESHOLD = 65;

  function initDuoPullToRefresh() {
    const screen = document.getElementById('screen-english');
    const pullContainer = document.getElementById('duo-pull-refresh-container');
    const headSvg = document.getElementById('duo-pull-head-svg');
    const statusLabel = document.getElementById('duo-pull-status-label');
    if (!screen || !pullContainer || !headSvg) return;

    // Disable native Telegram bounce/vertical swipe if supported
    if (window.Telegram?.WebApp?.disableVerticalSwipes) {
      try { window.Telegram.WebApp.disableVerticalSwipes(); } catch (e) {}
    }

    function getScrollTop() {
      return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
    }

    screen.addEventListener('touchstart', (e) => {
      if (duoIsRefreshing) return;
      if (getScrollTop() <= 0 && e.touches.length === 1) {
        duoPullStartY = e.touches[0].clientY;
        duoPullStartX = e.touches[0].clientX;
        duoIsPulling = false;
        duoPullDistance = 0;
      }
    }, { passive: true });

    screen.addEventListener('touchmove', (e) => {
      if (duoIsRefreshing) return;
      if (getScrollTop() <= 0 && duoPullStartY > 0 && e.touches.length === 1) {
        const currentY = e.touches[0].clientY;
        const currentX = e.touches[0].clientX;
        const deltaY = currentY - duoPullStartY;
        const deltaX = Math.abs(currentX - duoPullStartX);

        if (deltaY > 6 && deltaY > deltaX * 1.1) {
          // Damping formula for rubber-band pull
          duoPullDistance = Math.min(85, deltaY * 0.42);
          duoIsPulling = true;

          if (e.cancelable) {
            e.preventDefault();
          }

          pullContainer.style.transition = 'none';
          pullContainer.style.height = duoPullDistance + 'px';
          pullContainer.style.opacity = Math.min(1, duoPullDistance / 35);

          // Rotate Duo head based on drag distance
          const deg = (duoPullDistance / DUO_PULL_THRESHOLD) * 360;
          headSvg.style.transform = `rotate(${deg}deg) scale(${Math.min(1.15, 0.75 + duoPullDistance / 160)})`;

          if (duoPullDistance >= DUO_PULL_THRESHOLD) {
            if (statusLabel) {
              statusLabel.innerText = "Lepaskan untuk memperbarui! ⚡";
              statusLabel.className = "text-[10px] font-black uppercase tracking-wider text-[#58CC02]";
            }
          } else {
            if (statusLabel) {
              statusLabel.innerText = "Tarik untuk memuat ulang...";
              statusLabel.className = "text-[10px] font-black uppercase tracking-wider text-slate-400";
            }
          }
        }
      }
    }, { passive: false });

    const finishPull = () => {
      if (!duoIsPulling || duoIsRefreshing) return;
      duoIsPulling = false;
      duoPullStartY = 0;

      if (duoPullDistance >= DUO_PULL_THRESHOLD) {
        duoIsRefreshing = true;
        pullContainer.style.transition = 'height 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease';
        pullContainer.style.height = '62px';
        pullContainer.style.opacity = '1';

        headSvg.classList.add('duo-head-spinning');
        if (statusLabel) {
          statusLabel.innerText = "Memperbarui data... 🦉";
          statusLabel.className = "text-[10px] font-black uppercase tracking-wider text-[#1CB0F6]";
        }

        if (window.Telegram?.WebApp?.HapticFeedback) {
          window.Telegram.WebApp.HapticFeedback.impactOccurred('medium');
        }

        // Execute refresh routine
        setTimeout(() => {
          if (typeof DuoState !== 'undefined' && DuoState.load) DuoState.load();
          if (typeof DuoPath !== 'undefined' && DuoPath.render) DuoPath.render();
          if (typeof DuoSection !== 'undefined' && DuoSection.renderBar) DuoSection.renderBar();
          if (duoCurrentTab === 'leaderboard' && typeof DuoLeaderboard !== 'undefined') DuoLeaderboard.render();
          if (duoCurrentTab === 'vocab' && typeof DuoVocab !== 'undefined') DuoVocab.render();
          if (duoCurrentTab === 'quests' && typeof DuoQuests !== 'undefined') DuoQuests.render();
          if (duoCurrentTab === 'profile' && typeof DuoProfile !== 'undefined') DuoProfile.render();

          headSvg.classList.remove('duo-head-spinning');
          headSvg.style.transform = 'rotate(0deg) scale(1)';
          if (statusLabel) {
            statusLabel.innerText = "Telah diperbarui! ✓";
            statusLabel.className = "text-[10px] font-black uppercase tracking-wider text-[#58CC02]";
          }
          DuoAudio.playPop();

          setTimeout(() => {
            pullContainer.style.transition = 'height 0.3s ease, opacity 0.3s ease';
            pullContainer.style.height = '0px';
            pullContainer.style.opacity = '0';
            setTimeout(() => {
              duoIsRefreshing = false;
              duoPullDistance = 0;
              if (statusLabel) {
                statusLabel.innerText = "Tarik untuk memuat ulang...";
                statusLabel.className = "text-[10px] font-black uppercase tracking-wider text-slate-400";
              }
            }, 320);
          }, 400);
        }, 750);
      } else {
        pullContainer.style.transition = 'height 0.22s ease, opacity 0.22s ease';
        pullContainer.style.height = '0px';
        pullContainer.style.opacity = '0';
        headSvg.style.transform = 'rotate(0deg) scale(0.75)';
        duoPullDistance = 0;
      }
    };

    screen.addEventListener('touchend', finishPull);
    screen.addEventListener('touchcancel', finishPull);
  }

  // 15c. Sticky Offline Detector Banner (Item 5)
  function initDuoOfflineDetector() {
    const banner = document.getElementById('duo-offline-banner');
    const bannerText = document.getElementById('duo-offline-banner-text');
    if (!banner) return;

    function setBannerOnlineState(isOnline) {
      if (!isOnline) {
        banner.classList.remove('max-h-0', 'opacity-0', '-translate-y-2', 'pointer-events-none', 'bg-emerald-50', 'border-emerald-300', 'text-emerald-700');
        banner.classList.add('max-h-16', 'opacity-100', 'translate-y-0', 'pointer-events-auto', 'bg-[#FFF2F2]', 'border-rose-300', 'text-rose-700');
        if (bannerText) bannerText.innerText = "Kamu sedang offline. Beberapa fitur tidak tersedia.";
      } else {
        if (!banner.classList.contains('opacity-0')) {
          banner.classList.remove('bg-[#FFF2F2]', 'border-rose-300', 'text-rose-700');
          banner.classList.add('bg-emerald-50', 'border-emerald-300', 'text-emerald-700');
          if (bannerText) bannerText.innerText = "Koneksi kembali terhubung! ⚡";
          setTimeout(() => {
            banner.classList.remove('max-h-16', 'opacity-100', 'translate-y-0', 'pointer-events-auto');
            banner.classList.add('max-h-0', 'opacity-0', '-translate-y-2', 'pointer-events-none');
          }, 2400);
        }
      }
    }

    window.addEventListener('online', () => {
      setBannerOnlineState(true);
      if (typeof DuoOfflineSync !== 'undefined') {
        DuoOfflineSync.flushQueue();
      }
    });
    window.addEventListener('offline', () => setBannerOnlineState(false));

    if (typeof navigator.onLine === 'boolean' && !navigator.onLine) {
      setBannerOnlineState(false);
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'DUO_SYNC_OFFLINE_QUEUE') {
          if (typeof DuoOfflineSync !== 'undefined') DuoOfflineSync.flushQueue();
        }
      });
    }
  }

  // 16C. Visual Viewport Anchor for Virtual Keyboard (Item 2)
  function initDuoVisualViewportKeyboardHandler() {
    if (!window.visualViewport) return;

    let isKeyboardUp = false;

    const handleViewportChange = () => {
      const modal = document.getElementById('duo-lesson-modal');
      if (!modal || modal.classList.contains('hidden')) return;

      const vv = window.visualViewport;
      const fullHeight = window.innerHeight || document.documentElement.clientHeight;
      const currentHeight = vv.height;
      const diffY = Math.max(0, fullHeight - currentHeight);

      const evalSheet = document.getElementById('duo-eval-sheet');
      const typedAnswer = document.getElementById('duo-typed-answer');

      if (diffY > 80) {
        isKeyboardUp = true;
        // Manipulasi padding-bottom statis pada eval-sheet agar tombol evaluasi (#duo-btn-check-wrapper) terkunci tepat di atas keyboard
        if (evalSheet) {
          evalSheet.style.paddingBottom = `${diffY}px`;
        }
        
        // Window scrollTo dinamis agar viewport Telegram WebApp tetap terkunci
        window.scrollTo(0, 0);

        if (typedAnswer && document.activeElement === typedAnswer) {
          setTimeout(() => {
            typedAnswer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 40);
        }
      } else {
        if (isKeyboardUp) {
          isKeyboardUp = false;
          if (evalSheet) {
            evalSheet.style.paddingBottom = '';
          }
          window.scrollTo(0, 0);
        }
      }
    };

    window.visualViewport.addEventListener('resize', handleViewportChange);
    window.visualViewport.addEventListener('scroll', handleViewportChange);

    document.addEventListener('focusin', (e) => {
      if (e.target && e.target.id === 'duo-typed-answer') {
        setTimeout(handleViewportChange, 80);
        setTimeout(handleViewportChange, 250);
      }
    });

    document.addEventListener('focusout', (e) => {
      if (e.target && e.target.id === 'duo-typed-answer') {
        setTimeout(handleViewportChange, 80);
      }
    });
  }

  // 16D. Dynamic Eye-Tracking for Mascot Pupils (Item 5)
  function initDuoEyeTracking() {
    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    let isTicking = false;

    function updatePupils() {
      isTicking = false;
      const pupils = document.querySelectorAll('.duo-track-pupil, circle[cx="44"][cy="58"][r="6.5"], circle[cx="76"][cy="58"][r="6.5"]');
      if (!pupils || pupils.length === 0) return;

      const maxRadius = 2.0; // Radius maksimal 1,5 hingga 2 piksel

      pupils.forEach(pupil => {
        if (pupil.tagName.toLowerCase() === 'circle' && pupil.parentElement && pupil.parentElement.classList.contains('duo-track-pupil')) {
          return;
        }

        const rect = pupil.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const dx = pointerX - centerX;
        const dy = pointerY - centerY;
        const dist = Math.hypot(dx, dy);

        if (dist > 0) {
          const factor = Math.min(1.0, dist / 80);
          const moveDist = factor * maxRadius;
          const angle = Math.atan2(dy, dx);
          const transX = (Math.cos(angle) * moveDist).toFixed(2);
          const transY = (Math.sin(angle) * moveDist).toFixed(2);
          pupil.style.transform = `translate(${transX}px, ${transY}px)`;
        } else {
          pupil.style.transform = 'translate(0px, 0px)';
        }
      });
    }

    function onPointerMove(e) {
      if (e.touches && e.touches.length > 0) {
        pointerX = e.touches[0].clientX;
        pointerY = e.touches[0].clientY;
      } else if (e.clientX !== undefined && e.clientY !== undefined) {
        pointerX = e.clientX;
        pointerY = e.clientY;
      }
      if (!isTicking) {
        isTicking = true;
        requestAnimationFrame(updatePupils);
      }
    }

    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onPointerMove, { passive: true });
  }

  // 17. Initialization function
  window.initEnglishApp = function() {
    DuoAnimEngine.init();
    DuoAudio.init();
    DuoState.init();
    if (typeof DuoOfflineSync !== 'undefined') {
      DuoOfflineSync.init().then(() => DuoOfflineSync.flushQueue());
    }
    window.initDuoTheme();
    DuoSection.init();
    DuoPath.render();
    if (typeof DuoTimedChest !== 'undefined') DuoTimedChest.init();
    if (typeof updateDuoNavBadges === 'function') updateDuoNavBadges();
    initDuoPullToRefresh();
    initDuoOfflineDetector();
    initDuoVisualViewportKeyboardHandler();
    initDuoEyeTracking();
    if (typeof setupDuoActiveNodeObserver === 'function') setupDuoActiveNodeObserver();
  };

  // Export Duo Core Systems to window for HTML event handlers & global access
  window.DuoState = DuoState;
  window.DuoAudio = DuoAudio;
  window.DuoAnimEngine = DuoAnimEngine;
  window.DuoSection = DuoSection;
  window.DuoPath = DuoPath;
  window.DuoVocab = DuoVocab;
  window.DuoLeaderboard = DuoLeaderboard;
  window.DuoQuests = DuoQuests;
  window.DuoTimedChest = DuoTimedChest;
  window.DuoProfile = DuoProfile;
  window.DuoMatchMadness = DuoMatchMadness;
  window.DuoVirtualScroller = DuoVirtualScroller;
  window.DUO_UNITS = DUO_UNITS;
  window.DUO_SECTIONS = DUO_SECTIONS;
  window.DUO_CHARACTERS = DUO_CHARACTERS;
  window.DUO_ICONS = DUO_ICONS;
  window.startLessonSession = startLessonSession;
  window.renderCurrentQuestion = renderCurrentQuestion;
  window.finishLessonSession = finishLessonSession;
  window.generateQuestionsForLesson = generateQuestionsForLesson;
  Object.defineProperty(window, 'currentLessonSession', { get: () => currentLessonSession, set: (v) => { currentLessonSession = v; }, configurable: true });
  Object.defineProperty(window, 'matchedPairsCount', { get: () => matchedPairsCount, set: (v) => { matchedPairsCount = v; }, configurable: true });

  // Start tracking & viewport handlers immediately
  initDuoVisualViewportKeyboardHandler();
  initDuoEyeTracking();
})();

