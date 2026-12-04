import React from 'react';

export interface ProductVisualProps {
  name: string;
  imagePath: string | null;
  categorySlug?: string;
  categoryName?: string;
  isWeddingGift?: boolean;
  aspect?: 'card' | 'detail' | 'square';
  priority?: boolean;
  className?: string;
}

type VisualTheme = 'wedding' | 'kitchen' | 'electronics';

function resolveVisualTheme(
  categorySlug?: string,
  name?: string,
  isWeddingGift?: boolean
): VisualTheme {
  const lowerName = (name ?? '').toLowerCase();
  if (
    lowerName.includes('tv') ||
    lowerName.includes('téléviseur') ||
    lowerName.includes('laptop') ||
    lowerName.includes('ordinateur') ||
    lowerName.includes('smartphone') ||
    lowerName.includes('écouteurs')
  ) {
    return 'electronics';
  }
  if (
    lowerName.includes('réfrigérateur') ||
    lowerName.includes('air fryer') ||
    lowerName.includes('friteuse') ||
    lowerName.includes('blender') ||
    lowerName.includes('mixeur') ||
    lowerName.includes('café')
  ) {
    return 'kitchen';
  }

  const slug = (categorySlug ?? '').toLowerCase();
  if (slug.includes('electronique') || slug.includes('high-tech')) {
    return 'electronics';
  }
  if (slug.includes('cuisine') || slug.includes('electromenager')) {
    return 'kitchen';
  }
  return isWeddingGift ? 'wedding' : 'kitchen';
}

/* ============================================================
   PREMIUM SVG ILLUSTRATIONS
   ============================================================ */

function WeddingGiftSvg() {
  return (
    <svg
      viewBox="0 0 320 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="weddingGlow" cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#fffdf7" />
          <stop offset="50%" stopColor="#f8f1df" />
          <stop offset="100%" stopColor="#efe2c3" />
        </radialGradient>
        <linearGradient id="goldRibbon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e6b85c" />
          <stop offset="50%" stopColor="#D2932D" />
          <stop offset="100%" stopColor="#a36c17" />
        </linearGradient>
        <linearGradient id="boxGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#01255F" />
          <stop offset="100%" stopColor="#011940" />
        </linearGradient>
        <linearGradient id="lidGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#08357c" />
          <stop offset="100%" stopColor="#01255F" />
        </linearGradient>
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="8" stdDeviation="12" floodColor="#01255F" floodOpacity="0.15" />
        </filter>
        <filter id="goldGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Background glow */}
      <rect width="320" height="240" fill="url(#weddingGlow)" />

      {/* Subtle decorative circles */}
      <circle cx="160" cy="110" r="85" stroke="#D2932D" strokeOpacity="0.12" strokeWidth="1" strokeDasharray="8 12" />
      <circle cx="160" cy="110" r="65" stroke="#01255F" strokeOpacity="0.08" strokeWidth="0.5" />

      {/* Ground shadow */}
      <ellipse cx="160" cy="195" rx="75" ry="12" fill="#01255F" fillOpacity="0.08" />

      {/* Gift Box Base */}
      <g filter="url(#softShadow)">
        <rect x="75" y="80" width="170" height="95" rx="12" fill="url(#boxGradient)" />
        <rect x="75" y="80" width="170" height="14" rx="12" fill="url(#lidGradient)" />
      </g>

      {/* Ribbon vertical */}
      <rect x="155" y="50" width="10" height="125" rx="5" fill="url(#goldRibbon)" filter="url(#goldGlow)" />
      <rect x="155" y="50" width="10" height="14" rx="5" fill="#a36c17" />

      {/* Ribbon horizontal */}
      <rect x="75" y="130" width="170" height="14" rx="7" fill="url(#goldRibbon)" fillOpacity="0.95" />

      {/* Bow top */}
      <path
        d="M160 50C140 50 120 32 130 18C140 4 160 22 160 50Z"
        fill="url(#goldRibbon)"
        filter="url(#goldGlow)"
      />
      <path
        d="M160 50C180 50 200 32 190 18C180 4 160 22 160 50Z"
        fill="url(#goldRibbon)"
        filter="url(#goldGlow)"
      />
      <circle cx="160" cy="48" r="8" fill="#f7e2a8" stroke="#a36c17" strokeWidth="1.5" filter="url(#goldGlow)" />

      {/* Sparkles */}
      <g fill="#D2932D" opacity="0.9">
        <circle cx="95" cy="75" r="2.5" />
        <circle cx="225" cy="75" r="2" />
        <circle cx="100" cy="155" r="1.5" />
        <circle cx="220" cy="155" r="2" />
        <circle cx="160" cy="45" r="1.5" />
      </g>
    </svg>
  );
}

function KitchenApplianceSvg() {
  return (
    <svg
      viewBox="0 0 320 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="kitchenBg" x1="0" y1="0" x2="320" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f5f7fb" />
          <stop offset="100%" stopColor="#e6ecf6" />
        </linearGradient>
        <linearGradient id="inoxBody" x1="90" y1="65" x2="230" y2="185" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="30%" stopColor="#f0eeed" />
          <stop offset="60%" stopColor="#e7e5e4" />
          <stop offset="100%" stopColor="#d6d3d1" />
        </linearGradient>
        <linearGradient id="screenGrad" x1="110" y1="85" x2="170" y2="145" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#01255F" />
          <stop offset="100%" stopColor="#073175" />
        </linearGradient>
        <linearGradient id="buttonGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D2932D" />
          <stop offset="100%" stopColor="#a36c17" />
        </linearGradient>
        <filter id="applianceShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="10" stdDeviation="16" floodColor="#01255F" floodOpacity="0.1" />
        </filter>
        <filter id="highlight" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Background */}
      <rect width="320" height="240" fill="url(#kitchenBg)" />

      {/* Subtle accent circle */}
      <circle cx="160" cy="120" r="85" fill="#01255F" fillOpacity="0.04" />

      {/* Ground shadow */}
      <ellipse cx="160" cy="195" rx="80" ry="11" fill="#01255F" fillOpacity="0.08" />

      {/* Main appliance body */}
      <g filter="url(#applianceShadow)">
        <rect x="65" y="60" width="190" height="115" rx="16" fill="url(#inoxBody)" stroke="#D2932D" strokeWidth="1" strokeOpacity="0.3" filter="url(#highlight)" />

        {/* Digital display */}
        <rect x="85" y="75" width="95" height="70" rx="10" fill="#01255F" stroke="#D2932D" strokeWidth="1.5" strokeOpacity="0.6" />
        <rect x="95" y="85" width="75" height="50" rx="6" fill="url(#screenGrad)" />
        <path d="M103 93L128 93L110 130L103 130Z" fill="#ffffff" fillOpacity="0.1" />

        {/* Side panel */}
        <rect x="188" y="75" width="26" height="70" rx="8" fill="#08357c" />
        <rect x="192" y="85" width="18" height="14" rx="4" fill="url(#buttonGrad)" />
        <circle cx="201" cy="115" r="6" fill="#FAF8F5" />
        <circle cx="201" cy="132" r="6" fill="#FAF8F5" fillOpacity="0.5" />

        {/* Handle */}
        <path
          d="M245 85H278L272 145H248L245 85Z"
          fill="url(#inoxBody)"
          stroke="#01255F"
          strokeWidth="1.5"
          filter="url(#highlight)"
        />
        <rect x="248" y="75" width="32" height="12" rx="6" fill="#D2932D" />
        <rect x="245" y="145" width="38" height="30" rx="8" fill="#01255F" />
        <circle cx="264" cy="160" r="5" fill="#D2932D" />
      </g>

      {/* Decorative sparkles */}
      <g fill="#D2932D" opacity="0.7">
        <circle cx="280" cy="75" r="2" />
        <circle cx="45" cy="165" r="1.5" />
      </g>
    </svg>
  );
}

function ElectronicsHomeSvg() {
  return (
    <svg
      viewBox="0 0 320 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="techBg" x1="0" y1="0" x2="320" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FAF8F5" />
          <stop offset="100%" stopColor="#e8eef7" />
        </linearGradient>
        <linearGradient id="screenGrad" x1="68" y1="58" x2="252" y2="166" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#01255F" />
          <stop offset="50%" stopColor="#073175" />
          <stop offset="100%" stopColor="#18181b" />
        </linearGradient>
        <linearGradient id="frameGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#27272a" />
          <stop offset="100%" stopColor="#18181b" />
        </linearGradient>
        <linearGradient id="standGrad" x1="148" y1="160" x2="172" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3f3f46" />
          <stop offset="100%" stopColor="#27272a" />
        </linearGradient>
        <filter id="tvShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="12" stdDeviation="20" floodColor="#01255F" floodOpacity="0.12" />
        </filter>
        <filter id="screenGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Background */}
      <rect width="320" height="240" fill="url(#techBg)" />

      {/* Ambient glows */}
      <circle cx="250" cy="60" r="60" fill="#D2932D" fillOpacity="0.1" />
      <circle cx="70" cy="180" r="50" fill="#01255F" fillOpacity="0.06" />

      {/* Ground shadow */}
      <ellipse cx="160" cy="195" rx="85" ry="10" fill="#18181b" fillOpacity="0.1" />

      {/* TV/Monitor */}
      <g filter="url(#tvShadow)">
        {/* Screen */}
        <rect x="52" y="48" width="216" height="128" rx="12" fill="#18181b" stroke="#D2932D" strokeWidth="1.5" />
        <rect x="60" y="56" width="200" height="112" rx="8" fill="url(#screenGrad)" filter="url(#screenGlow)" />

        {/* Screen content hint */}
        <path
          d="M60 130C100 105 140 145 188 108C215 88 235 100 252 112V168H60V130Z"
          fill="#D2932D"
          fillOpacity="0.25"
        />

        {/* Power indicator */}
        <circle cx="228" cy="82" r="12" fill="#D2932D" fillOpacity="0.9" filter="url(#screenGlow)" />

        {/* Bottom accent bar */}
        <rect x="138" y="176" width="44" height="14" rx="7" fill="#27272a" />

        {/* Stand */}
        <rect x="148" y="176" width="24" height="20" rx="4" fill="url(#standGrad)" />
        <rect x="112" y="190" width="96" height="6" rx="3" fill="#01255F" />
        <circle cx="160" cy="173" r="3" fill="#D2932D" />
      </g>

      {/* Decorative elements */}
      <g fill="#D2932D" opacity="0.6">
        <circle cx="50" cy="50" r="1.5" />
        <circle cx="270" cy="180" r="2" />
      </g>
    </svg>
  );
}

const ASPECT_CLASSES: Record<NonNullable<ProductVisualProps['aspect']>, string> = {
  card: 'aspect-[4/3]',
  detail: 'aspect-[4/3] sm:aspect-[16/11]',
  square: 'aspect-square',
};

export function ProductVisual({
  name,
  imagePath,
  categorySlug,
  categoryName,
  isWeddingGift,
  aspect = 'card',
  priority = false,
  className = '',
}: ProductVisualProps) {
  const theme = resolveVisualTheme(categorySlug, name, isWeddingGift);
  const aspectClass = ASPECT_CLASSES[aspect];

  if (imagePath && imagePath.trim().length > 0) {
    return (
      <div
        className={`relative w-full overflow-hidden bg-stone-100 ${aspectClass} ${className}`}
      >
        <img
          src={imagePath}
          alt={name}
          loading={priority ? 'eager' : 'lazy'}
          className="product-image-zoom h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-stone-100 ${aspectClass} ${className}`}
      role="img"
      aria-label={`Illustration pour ${name}`}
    >
      {theme === 'wedding' && <WeddingGiftSvg />}
      {theme === 'kitchen' && <KitchenApplianceSvg />}
      {theme === 'electronics' && <ElectronicsHomeSvg />}

      {categoryName && (
        <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-brand-night shadow-sm backdrop-blur-sm">
          {categoryName}
        </span>
      )}
    </div>
  );
}