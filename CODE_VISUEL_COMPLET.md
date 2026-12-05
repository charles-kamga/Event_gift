# Code complet des fichiers visuels du projet Event Gift

Ce document contient le code source intégral de tous les fichiers qui gèrent le visuel.

@import "tailwindcss";

/* ============================================================
   DESIGN TOKENS — Event Gift Premium Design System
   ============================================================ */

@theme {
  /* --- Colors: Brand --- */
  --color-brand-night: #01255F;
  --color-brand-night-hover: #011b47;
  --color-brand-night-light: #e8edf5;
  --color-brand-gold: #D2932D;
  --color-brand-gold-hover: #b87f22;
  --color-brand-gold-light: #fdf6e7;
  --color-brand-gold-lighter: #f7eccd;
  --color-brand-gold-subtle: #efe2c3;

  /* --- Colors: Semantic --- */
  --color-surface: #FAF8F5;
  --color-surface-elevated: #FFFFFF;
  --color-surface-muted: #F5F2ED;
  --color-ink: #18181B;
  --color-ink-soft: #3F3F46;
  --color-ink-muted: #71717A;
  --color-ink-subtle: #A1A1AA;
  --color-border: #E7E5E4;
  --color-border-strong: #D6D3D1;
  --color-border-brand: #D2932D;
  --color-border-brand-subtle: #E8DCC8;

  /* --- Colors: Status --- */
  --color-success: #059669;
  --color-success-bg: #ECFDF5;
  --color-success-border: #A7F3D0;
  --color-warning: #D97706;
  --color-warning-bg: #FFFBE6;
  --color-warning-border: #FDE68A;
  --color-error: #DC2626;
  --color-error-bg: #FEF2F2;
  --color-error-border: #FECACA;
  --color-info: #0284C7;
  --color-info-bg: #EFF8FF;
  --color-info-border: #BAE6FD;

  /* --- Colors: WhatsApp --- */
  --color-whatsapp: #25D366;
  --color-whatsapp-hover: #1EBE5D;
  --color-whatsapp-light: #DCFCE7;

  /* --- Colors: Overlay --- */
  --color-overlay: #01255F;
  --color-overlay-strong: #00173D;

  /* --- Typography: Font Families --- */
  --font-sans: "Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-display: "Inter Display", "Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;

  /* --- Typography: Scale --- */
  --text-display-xl: clamp(2.5rem, 5vw + 1rem, 4rem);
  --text-display-lg: clamp(2rem, 4vw + 0.5rem, 3rem);
  --text-display-md: clamp(1.75rem, 3vw + 0.5rem, 2.5rem);
  --text-display-sm: clamp(1.5rem, 2.5vw + 0.5rem, 2rem);
  --text-heading-xl: clamp(1.5rem, 2vw + 0.75rem, 2rem);
  --text-heading-lg: clamp(1.25rem, 1.5vw + 0.75rem, 1.5rem);
  --text-heading-md: clamp(1.125rem, 1vw + 0.75rem, 1.25rem);
  --text-heading-sm: clamp(1rem, 0.5vw + 0.75rem, 1.125rem);
  --text-body-lg: 1.125rem;
  --text-body: 1rem;
  --text-body-sm: 0.875rem;
  --text-body-xs: 0.8125rem;
  --text-caption: 0.75rem;
  --text-micro: 0.6875rem;

  /* --- Typography: Weights --- */
  --font-weight-light: 300;
  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;
  --font-weight-extrabold: 800;
  --font-weight-black: 900;

  /* --- Typography: Line Heights --- */
  --leading-tight: 1.1;
  --leading-snug: 1.3;
  --leading-normal: 1.5;
  --leading-relaxed: 1.625;
  --leading-loose: 1.75;

  /* --- Spacing Scale (4px base) --- */
  --space-0: 0;
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-7: 1.75rem;
  --space-8: 2rem;
  --space-9: 2.25rem;
  --space-10: 2.5rem;
  --space-11: 2.75rem;
  --space-12: 3rem;
  --space-14: 3.5rem;
  --space-16: 4rem;
  --space-20: 5rem;
  --space-24: 6rem;
  --space-28: 7rem;
  --space-32: 8rem;

  /* --- Border Radius --- */
  --radius-none: 0;
  --radius-xs: 0.25rem;
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
  --radius-2xl: 1.25rem;
  --radius-3xl: 1.5rem;
  --radius-4xl: 2rem;
  --radius-full: 9999px;

  /* --- Shadows / Elevation --- */
  --shadow-0: none;
  --shadow-xs: 0 1px 2px 0 rgb(0 0 0 / 0.03), 0 1px 1px -1px rgb(0 0 0 / 0.02);
  --shadow-sm: 0 1px 3px 0 rgb(0 0 0 / 0.05), 0 1px 2px -1px rgb(0 0 0 / 0.03);
  --shadow-md: 0 4px 8px -2px rgb(0 0 0 / 0.05), 0 2px 4px -2px rgb(0 0 0 / 0.03);
  --shadow-lg: 0 12px 24px -4px rgb(0 0 0 / 0.06), 0 4px 6px -2px rgb(0 0 0 / 0.04);
  --shadow-xl: 0 20px 40px -6px rgb(0 0 0 / 0.08), 0 8px 16px -4px rgb(0 0 0 / 0.05);
  --shadow-2xl: 0 32px 64px -12px rgb(0 0 0 / 0.1), 0 12px 24px -4px rgb(0 0 0 / 0.06);
  --shadow-inner: inset 0 2px 4px 0 rgb(0 0 0 / 0.04);

  /* --- Shadow with brand color tint --- */
  --shadow-brand-xs: 0 1px 2px 0 rgb(1 37 95 / 0.05), 0 1px 1px -1px rgb(1 37 95 / 0.03);
  --shadow-brand-sm: 0 1px 3px 0 rgb(1 37 95 / 0.08), 0 1px 2px -1px rgb(1 37 95 / 0.05);
  --shadow-brand-md: 0 4px 8px -2px rgb(1 37 95 / 0.1), 0 2px 4px -2px rgb(1 37 95 / 0.06);
  --shadow-brand-lg: 0 12px 24px -4px rgb(1 37 95 / 0.12), 0 4px 6px -2px rgb(1 37 95 / 0.08);
  --shadow-brand-xl: 0 20px 40px -6px rgb(1 37 95 / 0.15), 0 8px 16px -4px rgb(1 37 95 / 0.1);

  --shadow-gold-xs: 0 1px 2px 0 rgb(210 147 45 / 0.06), 0 1px 1px -1px rgb(210 147 45 / 0.04);
  --shadow-gold-sm: 0 1px 3px 0 rgb(210 147 45 / 0.1), 0 1px 2px -1px rgb(210 147 45 / 0.06);
  --shadow-gold-md: 0 4px 8px -2px rgb(210 147 45 / 0.12), 0 2px 4px -2px rgb(210 147 45 / 0.08);
  --shadow-gold-lg: 0 12px 24px -4px rgb(210 147 45 / 0.15), 0 4px 6px -2px rgb(210 147 45 / 0.1);

  /* --- Transitions / Motion --- */
  --duration-instant: 0ms;
  --duration-fast: 120ms;
  --duration-normal: 200ms;
  --duration-slow: 300ms;
  --duration-slower: 400ms;
  --duration-slowest: 500ms;

  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  --ease-out: cubic-bezier(0, 0, 0.2, 1);
  --ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);

  /* --- Z-Index Scale --- */
  --z-base: 0;
  --z-dropdown: 100;
  --z-sticky: 200;
  --z-fixed: 300;
  --z-modal-backdrop: 400;
  --z-modal: 500;
  --z-popover: 600;
  --z-tooltip: 700;
  --z-toast: 800;

  /* --- Breakpoints (for reference) --- */
  --breakpoint-xs: 320px;
  --breakpoint-sm: 640px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 1024px;
  --breakpoint-xl: 1280px;
  --breakpoint-2xl: 1536px;

  /* --- Container Widths --- */
  --container-sm: 640px;
  --container-md: 768px;
  --container-lg: 1024px;
  --container-xl: 1280px;
  --container-2xl: 1400px;
  --container-full: 100%;

  /* --- Animations --- */
  --animate-fade-in: fade-in var(--duration-normal) var(--ease-out) both;
  --animate-fade-out: fade-out var(--duration-fast) var(--ease-in) both;
  --animate-slide-up: slide-up var(--duration-normal) var(--ease-out) both;
  --animate-slide-down: slide-down var(--duration-normal) var(--ease-out) both;
  --animate-slide-left: slide-left var(--duration-normal) var(--ease-out) both;
  --animate-slide-right: slide-right var(--duration-normal) var(--ease-out) both;
  --animate-scale-in: scale-in var(--duration-normal) var(--ease-spring) both;
  --animate-scale-out: scale-out var(--duration-fast) var(--ease-in) both;
  --animate-checkout-modal-in: checkout-modal-in var(--duration-slow) var(--ease-out) both;
  --animate-pulse-soft: pulse-soft 2s var(--ease-in-out) infinite;
  --animate-shimmer: shimmer 1.5s var(--ease-in-out) infinite;
  --animate-spin: spin 1s linear infinite;

  @keyframes fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes fade-out {
    from { opacity: 1; }
    to { opacity: 0; }
  }
  @keyframes slide-up {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes slide-down {
    from { opacity: 0; transform: translateY(-10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes slide-left {
    from { opacity: 0; transform: translateX(10px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes slide-right {
    from { opacity: 0; transform: translateX(-10px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes scale-in {
    from { opacity: 0; transform: scale(0.95); }
    to { opacity: 1; transform: scale(1); }
  }
  @keyframes scale-out {
    from { opacity: 1; transform: scale(1); }
    to { opacity: 0; transform: scale(0.95); }
  }
  @keyframes checkout-modal-in {
    from { opacity: 0; transform: scale(0.96) translateY(8px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes pulse-soft {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
  }
  @keyframes shimmer {
    0% { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
}

/* ============================================================
   UTILITY CLASSES — Generated from @theme tokens
   ============================================================ */

/* Brand Colors */
@utility bg-brand-night { background-color: var(--color-brand-night); }
@utility text-brand-night { color: var(--color-brand-night); }
@utility bg-brand-gold { background-color: var(--color-brand-gold); }
@utility text-brand-gold { color: var(--color-brand-gold); }

/* Ink & Surface Colors */
@utility text-ink { color: var(--color-ink); }
@utility text-ink-muted { color: var(--color-ink-muted); }
@utility bg-surface { background-color: var(--color-surface); }
@utility bg-surface-muted { background-color: var(--color-surface-muted); }

/* Border */
@utility border-border { border-color: var(--color-border); }

/* WhatsApp */
@utility bg-whatsapp { background-color: var(--color-whatsapp); }
@utility bg-whatsapp-hover { background-color: var(--color-whatsapp-hover); }

/* Shadows */
@utility shadow-gold-xs { box-shadow: var(--shadow-gold-xs); }

/* Success Colors */
@utility bg-success { background-color: var(--color-success); }
@utility text-success { color: var(--color-success); }
@utility bg-success-bg { background-color: var(--color-success-bg); }
@utility border-success-border { border-color: var(--color-success-border); }

/* ============================================================
   BASE LAYER
   ============================================================ */

@layer base {
  :root {
    --color-brand-primary: var(--color-brand-night);
    --color-brand-gold: var(--color-brand-gold);
    --color-surface: var(--color-surface);
    --color-ink: var(--color-ink);
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
    border-color: var(--color-border);
  }

  html {
    scroll-behavior: smooth;
    -webkit-text-size-adjust: 100%;
    font-feature-settings: "cv02", "cv03", "cv04", "cv11", "liga", "clig", "calt";
  }

  @media (prefers-reduced-motion: reduce) {
    html {
      scroll-behavior: auto;
    }
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }

  body {
    background-color: var(--color-surface);
    color: var(--color-ink);
    font-family: var(--font-sans);
    font-size: var(--text-body);
    line-height: var(--leading-normal);
    font-weight: var(--font-weight-normal);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-rendering: optimizeLegibility;
  }

  /* Selection */
  ::selection {
    background-color: var(--color-brand-night);
    color: white;
  }
  ::-moz-selection {
    background-color: var(--color-brand-night);
    color: white;
  }

  /* Focus visible */
  :focus-visible {
    outline: 2px solid var(--color-brand-night);
    outline-offset: 2px;
  }

  /* Focus within for form groups */
  :focus-within {
    isolation: isolate;
  }

  /* Headings */
  h1, h2, h3, h4, h5, h6 {
    font-family: var(--font-display);
    font-weight: var(--font-weight-bold);
    line-height: var(--leading-tight);
    color: var(--color-ink);
    letter-spacing: -0.02em;
  }

  h1 { font-size: var(--text-display-lg); }
  h2 { font-size: var(--text-display-md); }
  h3 { font-size: var(--text-heading-xl); }
  h4 { font-size: var(--text-heading-lg); }
  h5 { font-size: var(--text-heading-md); }
  h6 { font-size: var(--text-heading-sm); }

  /* Links */
  a {
    color: inherit;
    text-decoration: none;
  }

  /* Images */
  img {
    max-width: 100%;
    height: auto;
    display: block;
  }

  /* Form elements */
  input, textarea, select, button {
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
  }

  button {
    cursor: pointer;
    background: none;
    border: none;
  }

  /* Scrollbar */
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }
  ::-webkit-scrollbar-track {
    background: transparent;
  }
  ::-webkit-scrollbar-thumb {
    background: var(--color-border-strong);
    border-radius: var(--radius-full);
    border: 2px solid transparent;
    background-clip: content-box;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: var(--color-ink-muted);
    background-clip: content-box;
  }
  ::-webkit-scrollbar-corner {
    background: transparent;
  }

  /* Text selection for code */
  code, pre {
    font-family: var(--font-mono);
  }
}

/* ============================================================
   COMPONENT STYLES — Using CSS Custom Properties
   ============================================================ */

/* --- Buttons --- */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-weight: var(--font-weight-semibold);
  transition: all var(--duration-normal) var(--ease-out);
  min-height: 44px;
  padding: 0 1rem;
  border-radius: var(--radius-xl);
}

.btn:focus-visible {
  outline: 2px solid var(--color-brand-night);
  outline-offset: 2px;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

.btn-sm {
  min-height: 36px;
  padding: 0 0.75rem;
  font-size: var(--text-sm);
  border-radius: var(--radius-lg);
  gap: 0.375rem;
}

.btn-lg {
  min-height: 52px;
  padding: 0 1.5rem;
  font-size: var(--text-base);
  border-radius: var(--radius-2xl);
  gap: 0.625rem;
}

.btn-primary {
  background-color: var(--color-brand-night);
  color: white;
  box-shadow: var(--shadow-brand-sm);
}

.btn-primary:hover {
  background-color: var(--color-brand-night-hover);
  box-shadow: var(--shadow-brand-md);
}

.btn-primary:active {
  transform: scale(0.99);
}

.btn-gold {
  background-color: var(--color-brand-gold);
  color: white;
  box-shadow: var(--shadow-gold-sm);
}

.btn-gold:hover {
  background-color: var(--color-brand-gold-hover);
  box-shadow: var(--shadow-gold-md);
}

.btn-gold:active {
  transform: scale(0.99);
}

.btn-whatsapp {
  background-color: var(--color-whatsapp);
  color: white;
  box-shadow: var(--shadow-sm);
}

.btn-whatsapp:hover {
  background-color: var(--color-whatsapp-hover);
}

.btn-whatsapp:active {
  transform: scale(0.99);
}

.btn-secondary {
  background-color: white;
  color: var(--color-ink);
  border: 1px solid var(--color-border);
}

.btn-secondary:hover {
  background-color: var(--color-surface-muted);
  border-color: var(--color-border-strong);
}

.btn-secondary:active {
  transform: scale(0.99);
}

.btn-ghost {
  color: var(--color-ink-muted);
}

.btn-ghost:hover {
  background-color: var(--color-surface-muted);
  color: var(--color-ink);
}

.btn-ghost:active {
  transform: scale(0.99);
}

.btn-danger {
  border: 1px solid var(--color-error);
  background-color: var(--color-error-bg);
  color: var(--color-error);
}

.btn-danger:hover {
  background-color: var(--color-error-bg);
  opacity: 0.8;
}

.btn-danger:active {
  transform: scale(0.99);
}

.btn-success {
  background-color: var(--color-success);
  color: white;
  box-shadow: var(--shadow-sm);
}

.btn-success:hover {
  background-color: var(--color-success);
  opacity: 0.9;
}

.btn-success:active {
  transform: scale(0.99);
}

/* --- Form Inputs --- */
.input {
  width: 100%;
  min-height: 44px;
  border-radius: var(--radius-xl);
  border: 1px solid var(--color-border);
  background-color: white;
  padding: 0.625rem 1rem;
  font-size: var(--text-body);
  color: var(--color-ink);
  transition: all var(--duration-normal) var(--ease-out);
}

.input::placeholder {
  color: var(--color-ink-subtle);
}

.input:focus {
  border-color: var(--color-brand-night);
  outline: none;
  box-shadow: 0 0 0 2px rgb(1 37 95 / 0.2);
}

.input:disabled {
  background-color: var(--color-surface-muted);
  cursor: not-allowed;
  opacity: 0.6;
}

.input[aria-invalid="true"] {
  border-color: var(--color-error);
}

.input[aria-invalid="true"]:focus {
  border-color: var(--color-error);
  box-shadow: 0 0 0 2px rgb(220 38 38 / 0.2);
}

.input-sm {
  min-height: 36px;
  padding: 0.5rem 0.75rem;
  font-size: var(--text-sm);
  border-radius: var(--radius-lg);
}

.input-lg {
  min-height: 52px;
  padding: 0.75rem 1.25rem;
  font-size: var(--text-base);
  border-radius: var(--radius-2xl);
}

.label {
  display: block;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-ink);
  margin-bottom: 0.375rem;
}

.input-error {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-error);
  margin-top: 0.25rem;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.input-hint {
  font-size: var(--text-xs);
  color: var(--color-ink-muted);
  margin-top: 0.25rem;
}

/* --- Cards --- */
.card {
  background-color: white;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-2xl);
  box-shadow: var(--shadow-xs);
  transition: all var(--duration-slow) var(--ease-out);
}

.card:hover {
  transform: translateY(-2px);
  border-color: var(--color-brand-gold);
  box-shadow: var(--shadow-md);
}

.card-elevated {
  box-shadow: var(--shadow-lg);
  border-color: var(--color-border);
}

.card-interactive:focus-visible {
  outline: 2px solid var(--color-brand-night);
  outline-offset: 2px;
}

/* --- Badges / Tags --- */
.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: var(--radius-full);
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  transition: color var(--duration-fast) var(--ease-out), background-color var(--duration-fast) var(--ease-out), border-color var(--duration-fast) var(--ease-out);
}

.badge-primary {
  background-color: rgb(1 37 95 / 0.1);
  color: var(--color-brand-night);
  border: 1px solid var(--color-brand-night);
}

.badge-gold {
  background-color: var(--color-brand-gold-light);
  color: var(--color-brand-gold-hover);
  border: 1px solid var(--color-brand-gold);
}

.badge-success {
  background-color: var(--color-success-bg);
  color: var(--color-success);
  border: 1px solid var(--color-success-border);
}

.badge-warning {
  background-color: var(--color-warning-bg);
  color: var(--color-warning);
  border: 1px solid var(--color-warning-border);
}

.badge-error {
  background-color: var(--color-error-bg);
  color: var(--color-error);
  border: 1px solid var(--color-error-border);
}

.badge-info {
  background-color: var(--color-info-bg);
  color: var(--color-info);
  border: 1px solid var(--color-info-border);
}

.badge-neutral {
  background-color: var(--color-border);
  color: var(--color-ink-muted);
  border: 1px solid var(--color-border);
}

/* --- Containers --- */
.container-page {
  margin: 0 auto;
  max-width: var(--container-xl);
  padding: 0 1rem;
}

@media (min-width: 640px) {
  .container-page { padding: 0 1.5rem; }
}

@media (min-width: 1024px) {
  .container-page { padding: 0 2rem; }
}

.container-narrow {
  margin: 0 auto;
  max-width: 48rem;
  padding: 0 1rem;
}

@media (min-width: 640px) {
  .container-narrow { padding: 0 1.5rem; }
}

.container-wide {
  margin: 0 auto;
  max-width: var(--container-2xl);
  padding: 0 1rem;
}

@media (min-width: 640px) {
  .container-wide { padding: 0 1.5rem; }
}

@media (min-width: 1024px) {
  .container-wide { padding: 0 2rem; }
}

/* --- Sections --- */
.section {
  padding: 2.5rem 0;
}

@media (min-width: 640px) {
  .section { padding: 3.5rem 0; }
}

@media (min-width: 1024px) {
  .section { padding: 4rem 0; }
}

.section-sm {
  padding: 1.5rem 0;
}

@media (min-width: 640px) {
  .section-sm { padding: 2rem 0; }
}

@media (min-width: 1024px) {
  .section-sm { padding: 2.5rem 0; }
}

.section-lg {
  padding: 3.5rem 0;
}

@media (min-width: 640px) {
  .section-lg { padding: 5rem 0; }
}

@media (min-width: 1024px) {
  .section-lg { padding: 6rem 0; }
}

/* --- Dividers --- */
.divider {
  border-color: var(--color-border);
  opacity: 0.5;
}

.divider-strong {
  border-color: var(--color-border);
}

.divider-brand {
  border-color: var(--color-brand-gold);
  opacity: 0.3;
}

/* --- Loading States --- */
.skeleton {
  animation: pulse-soft 2s var(--ease-in-out) infinite;
  background: linear-gradient(90deg, var(--color-border) 0%, var(--color-surface) 50%, var(--color-border) 100%);
  background-size: 200% 100%;
  border-radius: var(--radius-xl);
}

.skeleton-text {
  height: 1rem;
  width: 100%;
  border-radius: var(--radius-lg);
  animation: pulse-soft 2s var(--ease-in-out) infinite;
  background: linear-gradient(90deg, var(--color-border) 0%, var(--color-surface) 50%, var(--color-border) 100%);
  background-size: 200% 100%;
}

.skeleton-text-short {
  height: 1rem;
  width: 75%;
  border-radius: var(--radius-lg);
  animation: pulse-soft 2s var(--ease-in-out) infinite;
  background: linear-gradient(90deg, var(--color-border) 0%, var(--color-surface) 50%, var(--color-border) 100%);
  background-size: 200% 100%;
}

.skeleton-title {
  height: 1.5rem;
  width: 50%;
  border-radius: var(--radius-lg);
  animation: pulse-soft 2s var(--ease-in-out) infinite;
  background: linear-gradient(90deg, var(--color-border) 0%, var(--color-surface) 50%, var(--color-border) 100%);
  background-size: 200% 100%;
}

.skeleton-card {
  aspect-ratio: 4/3;
  border-radius: var(--radius-2xl);
  animation: pulse-soft 2s var(--ease-in-out) infinite;
  background: linear-gradient(90deg, var(--color-border) 0%, var(--color-surface) 50%, var(--color-border) 100%);
  background-size: 200% 100%;
}

.skeleton-avatar {
  height: 2.5rem;
  width: 2.5rem;
  border-radius: var(--radius-full);
  animation: pulse-soft 2s var(--ease-in-out) infinite;
  background: linear-gradient(90deg, var(--color-border) 0%, var(--color-surface) 50%, var(--color-border) 100%);
  background-size: 200% 100%;
}

/* --- Tooltips --- */
.tooltip-trigger {
  position: relative;
  display: inline-flex;
}

.tooltip-content {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-bottom: 0.5rem;
  padding: 0.375rem 0.75rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  color: white;
  background-color: var(--color-ink);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  opacity: 0;
  visibility: hidden;
  transition: all var(--duration-normal) var(--ease-out);
  white-space: nowrap;
}

.tooltip-content::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border-width: 0.25rem;
  border-style: solid;
  border-color: transparent;
  border-top-color: var(--color-ink);
}

.tooltip-trigger:hover .tooltip-content {
  opacity: 1;
  visibility: visible;
  transform: translateX(-50%) translateY(0);
}

/* --- Transitions --- */
.transition-base {
  transition: all var(--duration-normal) var(--ease-out);
}

.transition-fast {
  transition: all var(--duration-fast) var(--ease-out);
}

.transition-slow {
  transition: all var(--duration-slow) var(--ease-out);
}

.transition-spring {
  transition: transform var(--duration-slow) var(--ease-spring);
}

/* --- Interactive States --- */
.interactive {
  transition: transform var(--duration-normal) var(--ease-out);
}

.interactive:active {
  transform: scale(0.99);
}

.interactive-lift {
  transition: all var(--duration-slow) var(--ease-out);
}

.interactive-lift:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

.interactive-scale {
  transition: transform var(--duration-normal) var(--ease-spring);
}

.interactive-scale:hover {
  transform: scale(1.05);
}

.interactive-scale:active {
  transform: scale(0.95);
}

/* --- Glass / Backdrop --- */
.glass {
  background-color: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.glass-dark {
  background-color: rgba(1, 37, 95, 0.8);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.glass-gold {
  background-color: rgba(253, 246, 231, 0.8);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(210, 147, 45, 0.2);
}

/* --- Gradients --- */
.gradient-brand {
  background: linear-gradient(to bottom right, rgb(1 37 95 / 0.9), rgb(1 37 95 / 0.7), var(--color-brand-night));
}

.gradient-gold {
  background: linear-gradient(to bottom right, rgb(210 147 45 / 0.9), rgb(210 147 45 / 0.7), var(--color-brand-gold));
}

.gradient-surface {
  background: linear-gradient(to bottom right, var(--color-surface), white, rgb(1 37 95 / 0.05));
}

.gradient-hero {
  background: linear-gradient(to bottom right, rgb(1 37 95 / 0.95), rgb(1 37 95 / 0.8), var(--color-brand-night));
}

.gradient-gold-subtle {
  background: linear-gradient(to bottom right, var(--color-brand-gold-light), white, rgb(1 37 95 / 0.05));
}

/* --- Text Gradients --- */
.text-gradient-brand {
  background: linear-gradient(to right, var(--color-brand-night), var(--color-brand-night));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.text-gradient-gold {
  background: linear-gradient(to right, var(--color-brand-gold), var(--color-brand-gold-hover));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

/* --- Truncation --- */
.truncate-1 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.truncate-2 {
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.truncate-3 {
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

/* --- Aspect Ratios --- */
.aspect-card {
  aspect-ratio: 4/3;
}

.aspect-detail {
  aspect-ratio: 4/3;
}

@media (min-width: 640px) {
  .aspect-detail { aspect-ratio: 16/11; }
}

.aspect-square {
  aspect-ratio: 1/1;
}

.aspect-video {
  aspect-ratio: 16/9;
}

/* --- Visual Themes (for ProductVisual placeholders) --- */
.visual-theme-wedding {
  background: linear-gradient(to bottom right, #fffdf7, #f8f1df, #efe2c3);
}

.visual-theme-kitchen {
  background: linear-gradient(to bottom right, #f5f7fb, #e6ecf6);
}

.visual-theme-electronics {
  background: linear-gradient(to bottom right, #FAF8F5, #e8eef7);
}

/* ============================================================
   UTILITIES
   ============================================================ */

/* Text Balance */
.text-balance {
  text-wrap: balance;
}

.text-pretty {
  text-wrap: pretty;
}

/* Scrollbar Hide */
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.scrollbar-hide::-webkit-scrollbar {
  display: none;
}

/* Touch Target Minimum */
.touch-target {
  min-height: 44px;
  min-width: 44px;
}

.touch-target-lg {
  min-height: 48px;
  min-width: 48px;
}

/* Safe Area Insets */
.safe-top {
  padding-top: env(safe-area-inset-top);
}
.safe-bottom {
  padding-bottom: env(safe-area-inset-bottom);
}
.safe-left {
  padding-left: env(safe-area-inset-left);
}
.safe-right {
  padding-right: env(safe-area-inset-right);
}

/* Print Styles */
@media print {
  .no-print {
    display: none !important;
  }
  .print-only {
    display: block !important;
  }
}

/* High Contrast Mode */
@media (prefers-contrast: high) {
  :root {
    --color-border: var(--color-ink);
    --color-border-strong: var(--color-ink);
    --color-ink-muted: var(--color-ink);
    --color-ink-subtle: var(--color-ink-soft);
  }
  .btn-primary,
  .btn-gold,
  .btn-whatsapp {
    border: 2px solid currentColor;
  }
}

/* ============================================================
   PAGE-SPECIFIC STYLES
   ============================================================ */

/* Hero Banner Gradient Orb */
.hero-orb {
  pointer-events: none;
  position: absolute;
  border-radius: 9999px;
  filter: blur(64px);
  opacity: 0.5;
}

.hero-orb-gold {
  background-color: var(--color-brand-gold);
  opacity: 0.2;
}

.hero-orb-night {
  background-color: var(--color-brand-night);
  opacity: 0.15;
}

/* Product Card Image Zoom */
.product-image-zoom {
  transition: transform 700ms var(--ease-out);
}

.group:hover .product-image-zoom {
  transform: scale(1.05);
}

/* Checkout Modal Backdrop */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background-color: var(--color-overlay);
  opacity: 0.6;
  backdrop-filter: blur(8px);
  transition: opacity 300ms var(--ease-out);
}

/* Sticky Header Shadow on Scroll */
.header-scrolled {
  box-shadow: var(--shadow-md);
  border-bottom: 1px solid var(--color-border);
  background-color: var(--color-surface);
  backdrop-filter: blur(12px);
}

/* Cart Badge Animation */
.cart-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 1.25rem;
  border-radius: 9999px;
  padding: 0 0.375rem;
  font-size: var(--text-micro);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  transition: all 300ms var(--ease-spring);
}

/* WhatsApp Pulse */
.whatsapp-pulse {
  position: relative;
}

.whatsapp-pulse::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  background-color: var(--color-whatsapp);
  opacity: 0.4;
  animation: pulse-soft 2s var(--ease-in-out) infinite;
}

/* Admin Sidebar Active State */
.admin-nav-active {
  background-color: var(--color-brand-night);
  color: white;
  box-shadow: var(--shadow-sm);
}

/* Order Status Badge Tones */
.status-pending {
  background-color: var(--color-warning-bg);
  color: var(--color-warning);
  border: 1px solid var(--color-warning-border);
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  transition: color var(--duration-fast) var(--ease-out);
}

.status-processing {
  background-color: var(--color-info-bg);
  color: var(--color-info);
  border: 1px solid var(--color-info-border);
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  transition: color var(--duration-fast) var(--ease-out);
}

.status-paid {
  background-color: var(--color-success-bg);
  color: var(--color-success);
  border: 1px solid var(--color-success-border);
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  transition: color var(--duration-fast) var(--ease-out);
}

.status-shipped {
  background-color: var(--color-brand-night);
  opacity: 0.1;
  color: var(--color-brand-night);
  border: 1px solid var(--color-brand-night);
  opacity: 0.2;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  transition: color var(--duration-fast) var(--ease-out);
}

.status-delivered {
  background-color: var(--color-success-bg);
  color: var(--color-success);
  border: 1px solid var(--color-success-border);
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  transition: color var(--duration-fast) var(--ease-out);
}

.status-cancelled {
  background-color: var(--color-error-bg);
  color: var(--color-error);
  border: 1px solid var(--color-error-border);
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  transition: color var(--duration-fast) var(--ease-out);
}

.status-failed {
  background-color: var(--color-error-bg);
  color: var(--color-error);
  border: 1px solid var(--color-error-border);
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  transition: color var(--duration-fast) var(--ease-out);
}

/* Product Size Tier Badges */
.tier-small {
  background-color: var(--color-border);
  color: var(--color-ink-muted);
  border: 1px solid var(--color-border);
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  transition: color var(--duration-fast) var(--ease-out);
}

.tier-medium {
  background-color: var(--color-brand-gold-light);
  color: var(--color-brand-gold-hover);
  border: 1px solid var(--color-brand-gold);
  opacity: 0.3;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  transition: color var(--duration-fast) var(--ease-out);
}

.tier-large {
  background-color: var(--color-brand-night);
  opacity: 0.1;
  color: var(--color-brand-night);
  border: 1px solid var(--color-brand-night);
  opacity: 0.2;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  transition: color var(--duration-fast) var(--ease-out);
}

/* Fragile Indicator */
.fragile-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  border-radius: 9999px;
  background-color: #fef2f2;
  padding: 0.25rem 0.75rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: #991b1b;
  box-shadow: 0 0 0 1px #fecaca;
}

/* Gift Badge */
.gift-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  border: 1px solid var(--color-brand-gold);
  opacity: 0.6;
  background-color: var(--color-brand-gold-light);
  padding: 0.25rem 0.625rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-brand-gold-hover);
}

/* Featured Badge */
.featured-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 9999px;
  background-color: var(--color-brand-night);
  opacity: 0.1;
  padding: 0.125rem 0.5rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-brand-night);
}

/* Price Display */
.price-display {
  font-size: var(--text-display-sm);
  font-weight: var(--font-weight-extrabold);
  letter-spacing: -0.02em;
  color: var(--color-brand-night);
  font-variant-numeric: tabular-nums;
}

.price-display-sm {
  font-size: var(--text-heading-xl);
  font-weight: var(--font-weight-extrabold);
  letter-spacing: -0.02em;
  color: var(--color-brand-night);
  font-variant-numeric: tabular-nums;
}

.price-display-lg {
  font-size: var(--text-display-lg);
  font-weight: var(--font-weight-extrabold);
  letter-spacing: -0.02em;
  color: var(--color-brand-night);
  font-variant-numeric: tabular-nums;
}

/* Form Section */
.form-section {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  border-radius: var(--radius-2xl);
  border: 1px solid var(--color-border);
  background-color: white;
  padding: 1.25rem;
  box-shadow: var(--shadow-xs);
}

.form-section-accent {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  border-radius: var(--radius-2xl);
  border: 2px solid var(--color-brand-night);
  background-color: rgb(1 37 95 / 0.05);
  padding: 1.25rem;
  box-shadow: var(--shadow-xs);
}

.form-section-gold {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  border-radius: var(--radius-2xl);
  border: 2px solid var(--color-brand-gold);
  background-color: var(--color-brand-gold-light);
  padding: 1.25rem;
  box-shadow: var(--shadow-xs);
}

/* Table Styles */
.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th {
  text-align: left;
  padding: 0.75rem 1rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-ink-muted);
  background-color: var(--color-surface-muted);
  border-bottom: 1px solid var(--color-border);
}

.data-table td {
  padding: 0.75rem 1rem;
  font-size: var(--text-sm);
  color: var(--color-ink);
  border-bottom: 1px solid var(--color-border);
}

.data-table tr:last-child td {
  border-bottom: 0;
}

.data-table tbody tr {
  transition: background-color var(--duration-fast) var(--ease-out);
}

.data-table tbody tr:hover {
  background-color: var(--color-surface-muted);
}

/* Empty State */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  border-radius: var(--radius-3xl);
  border: 1px dashed var(--color-border);
  background-color: white;
  padding: 2.5rem;
  text-align: center;
}

.empty-state-icon {
  margin: 0 auto;
  height: 3rem;
  width: 3rem;
  color: var(--color-border-strong);
}

.empty-state-title {
  font-size: var(--text-heading-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-ink);
}

.empty-state-description {
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
  max-width: 28rem;
}

/* Toast / Notification */
.toast {
  position: fixed;
  bottom: 1rem;
  right: 1rem;
  z-index: var(--z-toast);
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border-radius: var(--radius-2xl);
  border: 1px solid;
  padding: 0.75rem 1rem;
  box-shadow: var(--shadow-xl);
  animation: slide-up var(--duration-normal) var(--ease-out) both;
  max-width: 24rem;
}

.toast-success {
  border-color: var(--color-success-border);
  background-color: var(--color-success-bg);
  color: var(--color-success);
}

.toast-error {
  border-color: var(--color-error-border);
  background-color: var(--color-error-bg);
  color: var(--color-error);
}

.toast-info {
  border-color: var(--color-info-border);
  background-color: var(--color-info-bg);
  color: var(--color-info);
}

.toast-warning {
  border-color: var(--color-warning-border);
  background-color: var(--color-warning-bg);
  color: var(--color-warning);
}

/* Dropdown Menu */
.dropdown-menu {
  position: absolute;
  right: 0;
  top: 100%;
  margin-top: 0.5rem;
  min-width: 180px;
  border-radius: var(--radius-xl);
  border: 1px solid var(--color-border);
  background-color: white;
  box-shadow: var(--shadow-lg);
  overflow: hidden;
  animation: fade-in var(--duration-normal) var(--ease-out) both;
}

.dropdown-item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  font-size: var(--text-sm);
  color: var(--color-ink);
  transition: background-color var(--duration-fast) var(--ease-out);
}

.dropdown-item:hover {
  background-color: var(--color-surface-muted);
}

.dropdown-divider {
  height: 1px;
  background-color: var(--color-border);
  margin: 0.25rem 0;
}

/* Pagination */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
}

.pagination-item {
  min-height: 40px;
  min-width: 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-xl);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-ink);
  transition: background-color var(--duration-fast) var(--ease-out);
}

.pagination-item:hover {
  background-color: var(--color-surface-muted);
}

.pagination-item-active {
  background-color: var(--color-brand-night);
  color: white;
  box-shadow: var(--shadow-brand-sm);
}

.pagination-ellipsis {
  padding: 0 0.5rem;
  color: var(--color-ink-muted);
}

/* Breadcrumb */
.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-ink-muted);
}

.breadcrumb-separator {
  color: var(--color-border-strong);
}

.breadcrumb-current {
  color: var(--color-ink);
  font-weight: var(--font-weight-semibold);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 200px;
}

/* Tabs */
.tabs-list {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: 0.5rem;
}

.tab-trigger {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  border-radius: var(--radius-xl);
  padding: 0.5rem 1rem;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  transition: all var(--duration-fast) var(--ease-out);
}

.tab-trigger-active {
  background-color: var(--color-brand-night);
  color: white;
  box-shadow: var(--shadow-sm);
}

.tab-trigger-inactive {
  background-color: white;
  color: var(--color-ink-muted);
}

.tab-trigger-inactive:hover {
  background-color: var(--color-surface-muted);
  color: var(--color-ink);
}

/* Accordion */
.accordion-item {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  overflow: hidden;
  transition: all var(--duration-normal) var(--ease-out);
}

.accordion-trigger {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem;
  text-align: left;
  font-weight: var(--font-weight-medium);
  color: var(--color-ink);
  background: none;
  border: none;
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-out);
}

.accordion-trigger:hover {
  background-color: var(--color-surface-muted);
}

.accordion-content {
  padding: 0 1rem 1rem;
  font-size: var(--text-sm);
  color: var(--color-ink-muted);
}

/* Progress Steps */
.progress-steps {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.progress-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  position: relative;
  flex: 1;
}

.progress-step::before {
  content: '';
  position: absolute;
  top: 0.75rem;
  left: 0;
  width: 100%;
  height: 2px;
  background-color: var(--color-border);
  z-index: 0;
}

.progress-step:first-child::before {
  display: none;
}

.progress-step.completed::before {
  background-color: var(--color-success);
}

.progress-step-circle {
  position: relative;
  z-index: 10;
  display: flex;
  height: 1.5rem;
  width: 1.5rem;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  border: 2px solid var(--color-border);
  background-color: white;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-bold);
  color: var(--color-ink-muted);
  transition: all var(--duration-normal) var(--ease-out);
}

.progress-step.completed .progress-step-circle {
  border-color: var(--color-success);
  background-color: var(--color-success);
  color: white;
}

.progress-step.active .progress-step-circle {
  border-color: var(--color-brand-night);
  background-color: var(--color-brand-night);
  color: white;
  box-shadow: 0 0 0 4px var(--color-brand-night);
  opacity: 0.2;
}

.progress-step-label {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-ink-muted);
  text-align: center;
  max-width: 80px;
}

.progress-step.completed .progress-step-label,
.progress-step.active .progress-step-label {
  color: var(--color-ink);
}

/* Image Upload Dropzone */
.dropzone {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  border-radius: var(--radius-2xl);
  border: 2px dashed var(--color-border);
  background-color: var(--color-surface);
  padding: 1.5rem;
  transition: all var(--duration-normal) var(--ease-out);
}

.dropzone-active {
  border-color: var(--color-brand-night);
  background-color: rgb(1 37 95 / 0.05);
}

.dropzone-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  text-align: center;
}

/* Mobile Navigation Drawer */
.mobile-drawer {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: none;
}

@media (max-width: 1023px) {
  .mobile-drawer {
    display: block;
  }
}

.mobile-drawer-backdrop {
  position: absolute;
  inset: 0;
  background-color: var(--color-overlay);
  opacity: 0.6;
  backdrop-filter: blur(8px);
  animation: fade-in var(--duration-normal) var(--ease-out) both;
}

.mobile-drawer-panel {
  position: absolute;
  right: 0;
  top: 0;
  height: 100%;
  width: 100%;
  max-width: 24rem;
  background-color: white;
  box-shadow: var(--shadow-2xl);
  animation: slide-left var(--duration-normal) var(--ease-out) both;
}

/* Search Input with Icon */
.search-input-wrapper {
  position: relative;
}

.search-input {
  width: 100%;
  min-height: 46px;
  padding: 0 1rem 0 2.5rem;
  border-radius: var(--radius-xl);
  border: 1px solid var(--color-border);
  background-color: white;
  font-size: var(--text-sm);
  color: var(--color-ink);
  transition: all var(--duration-fast) var(--ease-out);
}

.search-input::placeholder {
  color: var(--color-ink-subtle);
}

.search-input:focus {
  border-color: var(--color-brand-night);
  outline: none;
  box-shadow: 0 0 0 2px var(--color-brand-night);
  opacity: 0.15;
}

.search-icon {
  pointer-events: none;
  position: absolute;
  left: 0.875rem;
  top: 50%;
  height: 1rem;
  width: 1rem;
  transform: translateY(-50%);
  color: var(--color-ink-subtle);
}

/* Quantity Selector */
.quantity-selector {
  display: inline-flex;
  align-items: center;
  border-radius: var(--radius-xl);
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
}

.quantity-btn {
  display: inline-flex;
  min-height: 40px;
  min-width: 40px;
  align-items: center;
  justify-content: center;
  color: var(--color-ink);
  transition: all var(--duration-fast) var(--ease-out);
}

.quantity-btn:hover {
  background-color: white;
  color: var(--color-ink-muted);
}

.quantity-value {
  min-width: 40px;
  text-align: center;
  font-size: var(--text-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-ink);
  font-variant-numeric: tabular-nums;
}

/* Tooltip for icon buttons */
.icon-btn {
  display: inline-flex;
  min-height: 44px;
  min-width: 44px;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-xl);
  transition: all var(--duration-fast) var(--ease-out);
}

.icon-btn-ghost {
  color: var(--color-ink-muted);
}

.icon-btn-ghost:hover {
  background-color: var(--color-surface-muted);
  color: var(--color-ink);
}

.icon-btn-primary {
  background-color: var(--color-brand-night);
  color: white;
}

.icon-btn-primary:hover {
  background-color: var(--color-brand-night-hover);
}

.icon-btn-gold {
  background-color: var(--color-brand-gold);
  color: white;
}

.icon-btn-gold:hover {
  background-color: var(--color-brand-gold-hover);
}

/* Section Header Pattern */
.section-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}

.section-header-title {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.section-header-label {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-brand-gold);
}

.section-header-heading {
  font-size: var(--text-heading-xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: -0.02em;
  color: var(--color-ink);
}

@media (min-width: 640px) {
  .section-header-heading {
    font-size: var(--text-display-sm);
  }
}

.section-header-action {
  flex-shrink: 0;
}

/* Stats / KPI Cards */
.stat-card {
  border-radius: var(--radius-2xl);
  border: 1px solid;
  padding: 1.25rem;
  box-shadow: var(--shadow-xs);
  transition: all var(--duration-normal) var(--ease-out);
}

.stat-card-primary {
  border-color: var(--color-brand-gold);
  background-color: var(--color-brand-gold-light);
}

.stat-card-success {
  border-color: var(--color-success-border);
  background-color: var(--color-success-bg);
}

.stat-card-info {
  border-color: var(--color-info-border);
  background-color: var(--color-info-bg);
}

.stat-card-warning {
  border-color: var(--color-warning-border);
  background-color: var(--color-warning-bg);
}

.stat-icon {
  display: flex;
  height: 2.5rem;
  width: 2.5rem;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-xl);
}

.stat-value {
  margin-top: 0.5rem;
  font-size: var(--text-display-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-ink);
}

.stat-label {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-ink-muted);
}

.stat-sublabel {
  margin-top: 0.25rem;
  font-size: var(--text-xs);
  color: var(--color-ink-muted);
}
---

## src/components/storefront/StorefrontHeader.tsx

'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
  ChevronDown,
} from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

export interface StorefrontHeaderProps {
  storeName: string;
  whatsappPhone: string;
  logoPath?: string | null;
}

export function StorefrontHeader({
  storeName,
  whatsappPhone,
  logoPath = null,
}: StorefrontHeaderProps) {
  const pathname = usePathname();
  const { totalItems, hydrated } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const whatsappUrl = buildWhatsAppShareUrl(
    `Bonjour ! 🎁 J'aimerais des conseils pour choisir un cadeau sur mesure.`,
    whatsappPhone
  );

  const navItems = [
    { href: '/', label: 'Accueil', isActive: pathname === '/' },
    {
      href: '/catalogue',
      label: 'Catalogue',
      isActive: pathname === '/catalogue',
    },
    {
      href: '/catalogue?evenement=1',
      label: 'Idées Cadeaux',
      isActive: pathname === '/catalogue?evenement=1',
      highlight: true,
    },
  ];

  const badgeCount = hydrated ? totalItems : 0;
  const resolvedLogo = logoPath || '/brand/event-gift-logo-transparent.png';

  // Parse brand name for styled display
  const [rawBrandTitle, rawBrandSubtitle] = storeName.split(/\s*[—–-]\s*/);
  const brandWords = (rawBrandTitle || storeName).trim().split(/\s+/);
  const brandFirstPart =
    brandWords.length > 1 ? brandWords.slice(0, -1).join(' ') : brandWords[0] ?? 'Event';
  const brandAccentPart = brandWords.length > 1 ? brandWords[brandWords.length - 1] : '';
  const brandSubtitle = (rawBrandSubtitle || 'Ton cadeau sur mesure').trim();

  return (
    <header
      className={`sticky top-0 z-sticky transition-all duration-300 ease-out ${
        scrolled ? 'header-scrolled bg-surface/95 backdrop-blur-md' : 'bg-surface/80 backdrop-blur-md'
      }`}
      role="banner"
    >
      {/* Top Bar: Brand Promise */}
      <div className="bg-brand-night px-4 py-1.5 text-center">
        <div className="mx-auto max-w-6xl flex items-center justify-center gap-2 sm:justify-between">
          <span className="text-xs font-medium text-stone-100 truncate">
            {storeName} · Yaoundé &amp; Cameroun
          </span>
          <span className="hidden items-center gap-1.5 text-brand-gold-light sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5 text-brand-gold" aria-hidden="true" />
            Produits au meilleur prix · Emballage soigné · Livraison partout où vous êtes
          </span>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:py-4">
        {/* Logo & Brand */}
        <Link
          href="/"
          className="flex min-h-[48px] min-w-0 items-center gap-3 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-night transition-colors hover:bg-brand-night/5"
          aria-label={`${storeName} - Accueil`}
        >
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-brand-gold/35 bg-white p-1 shadow-xs">
            <img
              src={resolvedLogo}
              alt={storeName}
              className="h-10 w-10 object-contain"
              loading="eager"
            />
          </span>
          <div className="min-w-0 hidden sm:block">
            <span className="flex items-baseline gap-1 truncate text-lg font-black tracking-tight sm:text-xl">
              <span className="text-brand-night">{brandFirstPart}</span>
              {brandAccentPart && (
                <span className="text-brand-gold">{brandAccentPart}</span>
              )}
            </span>
            <span className="block truncate text-[11px] font-medium text-brand-night">
              {brandSubtitle} · FCFA
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-0.5 md:flex"
          role="navigation"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-medium transition-all duration-200 ${
                item.isActive
                  ? 'bg-brand-night text-white shadow-brand-sm'
                  : item.highlight
                    ? 'text-brand-gold-hover hover:bg-brand-gold-light'
                    : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
              }`}
              aria-current={item.isActive ? 'page' : undefined}
            >
              {item.highlight && (
                <Sparkles className="h-4 w-4 text-brand-gold" aria-hidden="true" />
              )}
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* WhatsApp Contact */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Contacter la boutique sur WhatsApp"
            className="hidden min-h-[44px] items-center gap-1.5 rounded-xl border border-brand-night/20 bg-white px-4 text-sm font-medium text-brand-night transition-all hover:bg-brand-night/5 lg:inline-flex whatsapp-pulse"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          {/* Cart Link */}
          <Link
            href="/panier"
            aria-label={`Panier (${badgeCount} article${badgeCount > 1 ? 's' : ''})`}
            className="relative inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-night px-4 text-sm font-semibold text-white shadow-brand-sm transition-all hover:bg-brand-night-hover hover:shadow-brand-md"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Panier</span>
            <span
              className={`cart-badge ${
                badgeCount > 0 ? 'bg-brand-gold text-white' : 'bg-white/20 text-white'
              }`}
            >
              {badgeCount}
            </span>
          </Link>

          {/* Admin Access */}
          <Link
            href="/admin"
            title="Espace Administration"
            aria-label="Accès Administration"
            className="hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-surface-muted hover:text-brand-night md:inline-flex"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="storefront-mobile-nav"
            aria-label={
              mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu de navigation'
            }
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border bg-white text-ink transition-colors hover:bg-surface-muted md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <>
          <div
            className="mobile-drawer-backdrop"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <nav
            id="storefront-mobile-nav"
            aria-label="Navigation mobile"
            className="mobile-drawer-panel flex flex-col"
            role="navigation"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <span className="font-semibold text-ink">Navigation</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="icon-btn-ghost"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex min-h-[48px] items-center gap-3 rounded-xl px-4 text-base font-semibold ${
                    item.isActive
                      ? 'bg-brand-night text-white'
                      : item.highlight
                        ? 'bg-brand-gold-light text-brand-gold-hover'
                        : 'text-ink hover:bg-surface-muted'
                  }`}
                >
                  {item.highlight && (
                    <Sparkles className="h-5 w-5 text-brand-gold" aria-hidden="true" />
                  )}
                  {item.label}
                </Link>
              ))}

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 flex min-h-[48px] items-center gap-3 rounded-xl border border-brand-night/20 bg-brand-night/5 px-4 text-base font-semibold text-brand-night"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                Contacter sur WhatsApp
              </a>

              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 flex min-h-[48px] items-center gap-3 rounded-xl px-4 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                Espace Administration
              </Link>
            </div>

            <div className="border-t border-border px-4 py-3">
              <p className="text-xs text-ink-muted text-center">
                {storeName} · Yaoundé, Cameroun
              </p>
            </div>
          </nav>
        </>
      )}
    </header>
  );
}
---

## src/components/storefront/StorefrontFooter.tsx

import React from 'react';
import Link from 'next/link';
import { MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import type { StoreSettingsDTO } from '@/shared/types/commerce';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

export interface StorefrontFooterProps {
  settings: StoreSettingsDTO;
}

export function StorefrontFooter({ settings }: StorefrontFooterProps) {
  const whatsappUrl = buildWhatsAppShareUrl(
    `Bonjour ! 🎁 J'ai une question concernant une commande.`,
    settings.whatsappPhone
  );

  return (
    <footer className="mt-16 border-t border-brand-night-hover bg-brand-night text-stone-100">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Identité */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1 ring-1 ring-brand-gold/60">
                <img
                  src="/brand/event-gift-emblem-transparent.png"
                  alt={settings.storeName}
                  className="h-full w-full object-contain"
                />
              </div>
              <h2 className="text-base font-bold text-white">
                {settings.storeName}
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-stone-200">
              {settings.tagline}
            </p>
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-gold-light">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              {settings.city} &amp; expéditions Cameroun
            </p>
          </div>

          {/* Navigation */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-brand-gold-light">
              Boutique
            </h3>
            <ul className="space-y-1 text-sm">
              <li>
                <Link
                  href="/"
                  className="inline-flex min-h-[44px] items-center text-stone-200 transition-colors hover:text-white"
                >
                  Accueil
                </Link>
              </li>
              <li>
                <Link
                  href="/catalogue"
                  className="inline-flex min-h-[44px] items-center text-stone-200 transition-colors hover:text-white"
                >
                  Tout le catalogue
                </Link>
              </li>
              <li>
                <Link
                  href="/catalogue?evenement=1"
                  className="inline-flex min-h-[44px] items-center text-stone-200 transition-colors hover:text-white"
                >
                  Idées Cadeaux &amp; Événements
                </Link>
              </li>
              <li>
                <Link
                  href="/panier"
                  className="inline-flex min-h-[44px] items-center text-stone-200 transition-colors hover:text-white"
                >
                  Mon panier
                </Link>
              </li>
            </ul>
          </div>

          {/* Fonctionnement commande */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-brand-gold-light">
              Comment commander ?
            </h3>
            <ol className="space-y-2 text-sm text-stone-200">
              <li>1. Ajoutez vos articles à votre liste.</li>
              <li>2. Vérifiez votre total en FCFA.</li>
              <li>3. Cliquez sur le bouton WhatsApp pour régler avec l’équipe Event Gift.</li>
            </ol>
          </div>

          {/* Contact WhatsApp */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-brand-gold-light">
              Contact &amp; Règlement
            </h3>
            <p className="text-xs leading-relaxed text-stone-200">
              Toute commande est résumée automatiquement puis transmise sur le WhatsApp de Dr
              Event Gift pour finaliser le règlement.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-whatsapp px-4 text-sm font-bold text-white transition-colors hover:bg-whatsapp-hover"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp : {settings.whatsappPhone}
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-6 text-xs text-stone-300 sm:flex-row sm:items-center">
          <p>{settings.invoiceFooterNote}</p>
          <div className="flex items-center gap-4">
            <span>© {new Date().getFullYear()} {settings.storeName}</span>
            <Link
              href="/admin"
              className="inline-flex min-h-[44px] items-center gap-1 text-stone-300 transition-colors hover:text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}


---

## src/components/storefront/ProductCard.tsx


'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, ShoppingBag, Sparkles, Gift } from 'lucide-react';
import { ProductVisual } from '@/components/storefront/ProductVisual';
import { useCart } from '@/shared/cart/cart-context';
import { formatXAF } from '@/shared/domain/money-xaf';
import type { ProductDTO } from '@/shared/types/commerce';

// Animation pulse for add confirmation - respects prefers-reduced-motion
const pulseClass = 'transition-transform duration-200 ease-in-out';

export interface ProductCardProps {
  product: ProductDTO;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleAddToCart = () => {
    addItem({ ...product }, 1);
    setJustAdded(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setJustAdded(false);
    }, 1800);
  };

  return (
    <article className="group card card-hover overflow-hidden">
      <Link
        href={`/produit/${product.slug}`}
        className="relative block overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-night"
        aria-label={`Voir ${product.name}`}
      >
        <ProductVisual
          name={product.name}
          imagePath={product.imagePath}
          categorySlug={product.categorySlug}
          categoryName={product.categoryName}
          isWeddingGift={product.isWeddingGift}
          aspect="card"
        />

        {/* Badges Overlay */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.isWeddingGift && (
            <span className="gift-badge">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Idée Cadeau
            </span>
          )}
          {product.isFeatured && (
            <span className="featured-badge">
              <Gift className="h-3 w-3" aria-hidden="true" />
              Vedette
            </span>
          )}
        </div>

        {/* Quick Add Button on Hover */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleAddToCart();
          }}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 ease-out translate-y-2 group-hover:translate-y-0 btn btn-primary btn-sm shadow-lg whitespace-nowrap"
          aria-label={`Ajouter ${product.name} au panier`}
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span>Ajouter au panier</span>
        </button>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link
          href={`/produit/${product.slug}`}
          className="text-base font-semibold leading-snug text-ink transition-colors hover:text-brand-night"
        >
          <span className="line-clamp-2">{product.name}</span>
        </Link>

        {/* Category & Size Tier */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {product.categoryName && (
            <span className="badge badge-neutral text-micro">
              {product.categoryName}
            </span>
          )}
          <span className={`badge ${
            product.sizeTier === 'SMALL' ? 'tier-small' :
            product.sizeTier === 'MEDIUM' ? 'tier-medium' : 'tier-large'
          } text-micro`}>
            {product.sizeTier}
          </span>
        </div> 

        {/* Fragile Indicator */}
        {product.isFragile && (
          <div className="mt-2">
            <span className="fragile-badge">
              Article fragile — Livraison Yaoundé uniquement
            </span>
          </div>
        )}

        {/* Price */}
        <p className="mt-3 text-2xl font-extrabold tracking-tight text-brand-night tabular-nums">
          {formatXAF(product.unitPriceXaf)}
        </p>

        {/* Add to Cart Button */}
        <div className="mt-auto pt-4">
          <button
            type="button"
            onClick={handleAddToCart}
            className={`btn w-full ${
              justAdded
                ? `${pulseClass} bg-success text-white shadow-sm`
                : 'btn-primary'
            }`}
            aria-label={justAdded ? 'Ajouté au panier' : `Ajouter ${product.name} au panier`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Ajouté au panier</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>Ajouter au panier</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

---

## src/components/storefront/ProductVisual.tsx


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

---

## src/components/storefront/AddToCartPanel.tsx


'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { formatXAF } from '@/shared/domain/money-xaf';
import type { ProductDTO } from '@/shared/types/commerce';

export interface AddToCartPanelProps {
  product: ProductDTO;
}

export function AddToCartPanel({ product }: AddToCartPanelProps) {
  const router = useRouter();
  const { items, addItem, hydrated } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const inCartQty = hydrated
    ? (items.find((item) => item.productId === product.id)?.quantity ?? 0)
    : 0;
  const effectiveMax = 50;
  const clampedQuantity = Math.min(Math.max(1, quantity), effectiveMax);

  const handleDecrement = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleIncrement = () => {
    setQuantity((prev) => Math.min(effectiveMax, prev + 1));
  };

  const handleAddToCart = () => {
    addItem(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        unitPriceXaf: product.unitPriceXaf,
        imagePath: product.imagePath,
        sizeTier: product.sizeTier,
        isFragile: product.isFragile,
        isWeddingGift: product.isWeddingGift,
      },
      clampedQuantity
    );
    setJustAdded(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setJustAdded(false);
    }, 2200);
  };

  const handleOrderNow = () => {
    addItem(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        unitPriceXaf: product.unitPriceXaf,
        imagePath: product.imagePath,
        sizeTier: product.sizeTier,
        isFragile: product.isFragile,
        isWeddingGift: product.isWeddingGift,
      },
      clampedQuantity
    );
    router.push('/commande');
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-xs">
      {/* Sélecteur de quantité */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="block text-sm font-semibold text-ink">
            Quantité souhaitée
          </span>
          <span className="text-xs text-ink-muted">
            {inCartQty > 0
              ? `${inCartQty} déjà dans votre panier`
              : 'Choisissez votre quantité'}
          </span>
        </div>

        <div className="inline-flex items-center rounded-xl border border-border bg-surface">
          <button
            type="button"
            onClick={handleDecrement}
            disabled={clampedQuantity <= 1}
            aria-label="Diminuer la quantité"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-xl text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>

          <span
            aria-live="polite"
            className="min-w-[44px] text-center text-base font-bold text-ink tabular-nums"
          >
            {clampedQuantity}
          </span>

          <button
            type="button"
            onClick={handleIncrement}
            disabled={clampedQuantity >= effectiveMax}
            aria-label="Augmenter la quantité"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-xl text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Sous-total dynamique */}
      <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
        <span className="text-ink-muted">Sous-total articles</span>
        <span className="text-lg font-extrabold text-brand-night tabular-nums">
          {formatXAF(product.unitPriceXaf * clampedQuantity)}
        </span>
      </div>

      {/* Boutons d'action */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleAddToCart}
          className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-night ${
            justAdded
              ? 'bg-success text-white'
              : 'btn-primary'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Ajouté au panier !</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Ajouter au panier</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleOrderNow}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-gold px-4 text-sm font-bold text-white shadow-gold-xs transition-colors hover:bg-brand-gold-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-night"
        >
          <span>Commander maintenant</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {(justAdded || inCartQty > 0) && (
        <div className="flex items-center justify-between rounded-xl bg-success-bg px-3.5 py-2 text-xs font-medium text-success border border-success-border">
          <span>
            {inCartQty > 0
              ? `${inCartQty} exemplaire${inCartQty > 1 ? 's' : ''} dans votre panier.`
              : 'Article ajouté à votre panier.'}
          </span>
          <Link
            href="/panier"
            className="font-bold text-brand-night underline underline-offset-2 hover:text-brand-night-hover"
          >
            Voir le panier
          </Link>
        </div>
      )}
    </div>
  );
}


---

## src/components/storefront/CheckoutModal.tsx


'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, MessageCircle, X, Truck, Gift, ShieldCheck } from 'lucide-react';
import { useCart } from '@/shared/cart/cart-context';
import { formatXAF } from '@/shared/domain/money-xaf';
import type { PublicOrderDTO } from '@/shared/types/commerce';

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const randomPart = `${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
  return `idem_${Date.now()}_${randomPart}`.slice(0, 48);
}

/**
 * Premium checkout modal with order summary and WhatsApp redirect
 */
export function CheckoutModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, totalItems, estimatedSubtotalXaf, hydrated, clearCart } = useCart();
  const [customerName, setCustomerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [idempotencyKey] = useState<string>(() => createIdempotencyKey());
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Auto-focus + escape to close
  useEffect(() => {
    if (!open) return;
    nameInputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [open]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting || !hydrated || items.length === 0) return;
      setSubmitting(true);
      setErrorMessage(null);

      try {
        const response = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
            customerName: customerName.trim(),
            idempotencyKey,
          }),
        });

        const payload = (await response.json()) as {
          order?: PublicOrderDTO;
          whatsappUrl?: string;
          error?: string;
          fieldErrors?: Record<string, string[]>;
        };

        if (!response.ok || !payload.whatsappUrl || !payload.order) {
          const fieldMsg = Object.values(payload.fieldErrors ?? {}).flat().join(' ');
          setErrorMessage(fieldMsg || payload.error || 'Impossible de préparer la commande.');
          setSubmitting(false);
          return;
        }

        clearCart();
        // Direct redirect to WhatsApp
        window.location.assign(payload.whatsappUrl);
      } catch {
        setErrorMessage(
          'Erreur réseau lors de la connexion au serveur. Vérifiez votre connexion et réessayez.'
        );
        setSubmitting(false);
      }
    },
    [submitting, hydrated, items, customerName, idempotencyKey, clearCart]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-modal flex items-end justify-center bg-overlay/60 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Commander sur WhatsApp"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`w-full max-w-md rounded-3xl border border-brand-gold/30 bg-white p-6 shadow-2xl ${
          reducedMotion ? '' : 'animate-checkout-modal-in'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-whatsapp-light text-whatsapp">
              <MessageCircle className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-ink">Commander sur WhatsApp</h2>
              <p className="text-xs text-ink-muted">
                {totalItems} {totalItems > 1 ? 'articles' : 'article'} dans votre panier
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="icon-btn-ghost shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Order Items Summary */}
        {hydrated && items.length > 0 && (
          <ul className="mt-5 divide-y divide-border/50 rounded-2xl border border-border/50 bg-surface p-1">
            {items.map((item) => (
              <li key={item.productId} className="flex items-center justify-between gap-3 px-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{item.name}</p>
                  <p className="text-xs text-ink-muted">
                    {item.quantity} × {formatXAF(item.unitPriceXaf)}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-ink tabular-nums">
                  {formatXAF(item.unitPriceXaf * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        )}

        {/* Subtotal */}
        <div className="mt-4 flex items-baseline justify-between rounded-2xl bg-brand-night px-4 py-3.5 text-white">
          <span className="text-sm font-medium text-white/85">Total des articles</span>
          <span className="text-xl font-extrabold tabular-nums">
            {formatXAF(estimatedSubtotalXaf)}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-ink-muted text-center">
          Hors emballage cadeau et livraison — se finalise dans la conversation WhatsApp.
        </p>

        {/* Info badges */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-brand-gold-light p-3 text-xs text-brand-gold-hover">
            <Gift className="h-4 w-4 shrink-0" />
            <span>Emballage choisi par article</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-whatsapp-light p-3 text-xs text-whatsapp">
            <Truck className="h-4 w-4 shrink-0" />
            <span>Livraison selon votre zone</span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="checkout-modal-name"
              className="label"
            >
              Votre nom <span className="text-error">*</span>
            </label>
            <input
              ref={nameInputRef}
              id="checkout-modal-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder="Mme / M. ..."
              className="input input-lg"
              autoComplete="name"
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-error-border bg-error-bg px-4 py-3 text-sm font-medium text-error animate-fade-in"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || items.length === 0}
            className="btn btn-whatsapp btn-lg w-full gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                Préparation de la commande…
              </>
            ) : (
              <>
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                Commander sur WhatsApp
              </>
            )}
          </button>

          {!submitting && items.length > 0 && (
            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Votre commande est enregistrée sur le site avant l'envoi.
            </p>
          )}

          {/* Trust indicators */}
          <div className="pt-2 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-surface p-3">
              <ShieldCheck className="mx-auto h-5 w-5 text-brand-night mb-1" />
              <p className="text-micro font-medium text-ink">Paiement sécurisé</p>
              <p className="text-micro text-ink-muted">Orange Money / MTN MoMo</p>
            </div>
            <div className="rounded-xl bg-surface p-3">
              <Truck className="mx-auto h-5 w-5 text-brand-night mb-1" />
              <p className="text-micro font-medium text-ink">Livraison garantie</p>
              <p className="text-micro text-ink-muted">Yaoundé & tout le Cameroun</p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

---

## src/components/storefront/ShareButtons.tsx


'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Link2, MessageCircle, Share2 } from 'lucide-react';
import { formatXAF } from '@/shared/domain/money-xaf';
import {
  buildProductWhatsAppMessage,
  buildWhatsAppShareUrl,
} from '@/shared/whatsapp/links';

export interface ShareButtonsProps {
  storeName: string;
  whatsappPhone: string;
  productName: string;
  unitPriceXaf: number;
  productUrl: string;
}

export function ShareButtons({
  storeName,
  whatsappPhone,
  productName,
  unitPriceXaf,
  productUrl,
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyLink = async () => {
    const urlToCopy =
      typeof window !== 'undefined' && window.location.href
        ? window.location.href
        : productUrl;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(urlToCopy);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = urlToCopy;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard bloqué : aucune erreur fatale
    }
  };

  const shareWithFriendMessage = [
    `Regarde cet article sur ${storeName} :`,
    `${productName} — ${formatXAF(unitPriceXaf)}`,
    productUrl,
  ].join('\n');

  const askSellerMessage = buildProductWhatsAppMessage({
    productName,
    unitPriceXaf,
    productUrl,
  });

  const shareWhatsAppUrl = buildWhatsAppShareUrl(shareWithFriendMessage);
  const askSellerWhatsAppUrl = buildWhatsAppShareUrl(
    askSellerMessage,
    whatsappPhone
  );

  return (
    <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
        Partager ou demander conseil
      </p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-white px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-night"
        >
          {copied ? (
            <>
              <Check
                className="h-4 w-4 text-success"
                aria-hidden="true"
              />
              <span className="text-success">Lien copié !</span>
            </>
          ) : (
            <>
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>Copier le lien</span>
            </>
          )}
        </button>

        <a
          href={shareWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-brand-night/20 bg-brand-night/5 px-3.5 text-sm font-semibold text-brand-night transition-colors hover:bg-brand-night/10"
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
          <span>Partager sur WhatsApp</span>
        </a>
      </div>

      <a
        href={askSellerWhatsAppUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-brand-night/25 bg-white px-4 text-sm font-semibold text-brand-night transition-colors hover:bg-brand-night/5"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        <span>Poser une question à l’équipe Event Gift sur WhatsApp</span>
      </a>
    </div>
  );
}


---

## src/components/storefront/ReceiptWebpUploader.tsx


'use client';

import { useId, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileImage, Loader2, Trash2 } from 'lucide-react';
import { MAX_RECEIPT_WEBP_BYTES } from '@/shared/security/webp';

const MAX_DIMENSION_PX = 1280;
const QUALITY_STEPS = [0.85, 0.76, 0.66, 0.56, 0.46, 0.36, 0.26] as const;

interface ReceiptWebpUploaderProps {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  disabled?: boolean;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Impossible de lire l'image sélectionnée."));
    };
    img.src = objectUrl;
  });
}

function canvasToWebpBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Échec de la compression WebP dans votre navigateur.'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Conversion base64 impossible.'));
      }
    };
    reader.onerror = () => reject(new Error('Lecture du fichier compressé impossible.'));
    reader.readAsDataURL(blob);
  });
}

async function compressReceiptToWebpUnder150Kb(file: File): Promise<{
  dataUrl: string;
  sizeBytes: number;
}> {
  const img = await loadImageElement(file);
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  if (naturalWidth <= 0 || naturalHeight <= 0) {
    throw new Error("Dimensions d'image invalides.");
  }

  const initialScale = Math.min(1, MAX_DIMENSION_PX / Math.max(naturalWidth, naturalHeight));
  let targetWidth = Math.max(1, Math.round(naturalWidth * initialScale));
  let targetHeight = Math.max(1, Math.round(naturalHeight * initialScale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D indisponible dans ce navigateur.');
  }

  for (let resizePass = 0; resizePass < 5; resizePass += 1) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    for (const quality of QUALITY_STEPS) {
      const blob = await canvasToWebpBlob(canvas, quality);
      if (blob.type === 'image/webp' && blob.size <= MAX_RECEIPT_WEBP_BYTES) {
        const dataUrl = await blobToDataUrl(blob);
        return { dataUrl, sizeBytes: blob.size };
      }
    }

    targetWidth = Math.max(240, Math.round(targetWidth * 0.76));
    targetHeight = Math.max(240, Math.round(targetHeight * 0.76));
  }

  throw new Error(
    "Impossible de compresser la capture sous 150 Ko en WebP. Essayez une capture d'écran recadrée."
  );
}

export function ReceiptWebpUploader({
  value,
  onChange,
  disabled = false,
}: ReceiptWebpUploaderProps) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finalKb, setFinalKb] = useState<number | null>(null);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Veuillez choisir une image (capture d’écran PNG, JPG ou WebP).');
      return;
    }

    setError(null);
    setCompressing(true);

    try {
      const { dataUrl, sizeBytes } = await compressReceiptToWebpUnder150Kb(file);
      onChange(dataUrl);
      setFinalKb(Number((sizeBytes / 1024).toFixed(1)));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erreur lors de la compression du reçu.'
      );
    } finally {
      setCompressing(false);
      if (fileRef.current) {
        fileRef.current.value = '';
      }
    }
  }

  function handleRemove() {
    setError(null);
    setFinalKb(null);
    onChange(null);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-xs font-semibold text-zinc-800">
          Capture du reçu Mobile Money (compressée auto en WebP ≤ 150 Ko)
        </label>
        <span className="rounded-full bg-[#01255F]/10 px-2 py-0.5 text-[10px] font-semibold text-[#01255F]">
          WebP ≤ 150 Ko
        </span>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-[#FAF8F5] p-3 sm:flex-row sm:items-center">
        {value ? (
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Aperçu du reçu" className="h-full w-full object-cover" />
          </div>
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-white text-zinc-400">
            <FileImage className="h-6 w-6" aria-hidden="true" />
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileSelect}
              disabled={disabled || compressing}
              className="sr-only"
            />
            <label
              htmlFor={inputId}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#01255F] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#011b47] ${
                disabled || compressing ? 'pointer-events-none opacity-60' : ''
              }`}
            >
              {compressing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Compression WebP…
                </>
              ) : (
                <>
                  <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
                  {value ? 'Remplacer la capture' : 'Joindre la capture du reçu'}
                </>
              )}
            </label>

            {value && (
              <button
                type="button"
                onClick={handleRemove}
                disabled={disabled || compressing}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:border-rose-300 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Retirer
              </button>
            )}
          </div>

          {value && finalKb !== null && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Capture prête ({finalKb} Ko en WebP).
            </p>
          )}

          {error && (
            <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-rose-700">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}


---

## src/components/admin/AdminNavShell.tsx


'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  ClipboardList,
  ExternalLink,
  Gift,
  Info,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  Store,
  X,
  ChevronRight,
  Settings,
  BarChart2,
  LayoutDashboard,
} from 'lucide-react';
import { signOutAdminAction } from '@/modules/admin/admin.actions';
import type { AdminSession } from '@/modules/admin/admin-auth';

interface AdminNavShellProps {
  session: AdminSession | null;
  storeName: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: '/admin#commandes', label: 'Commandes & Reçus', icon: ClipboardList, iconActive: LayoutDashboard },
  { href: '/admin#produits', label: 'Catalogue Produits', icon: Package, iconActive: Package },
  { href: '/admin#services', label: 'Emballage & Livraison', icon: Gift, iconActive: Gift },
  { href: '/admin#boutique', label: 'Identité & Comptes MoMo', icon: Store, iconActive: Settings },
] as const;

export function AdminNavShell({ session, storeName, children }: AdminNavShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!session || pathname === '/admin/login') {
    return <>{children}</>;
  }

  const isLocalPreview = session.mode === 'local-dev-preview';

  // Get current hash for active tab
  const getCurrentTab = () => {
    if (typeof window === 'undefined') return 'commandes';
    const raw = window.location.hash.replace(/^#/, '');
    return ['commandes', 'produits', 'services', 'boutique'].includes(raw) ? raw : 'commandes';
  };

  const currentTab = getCurrentTab();

  return (
    <div className="min-h-screen bg-surface text-ink lg:flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:border-r lg:border-border lg:bg-white">
        {/* Sidebar Header */}
        <div className="border-b border-border bg-brand-night px-5 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-xs">
              <img
                src="/brand/event-gift-emblem-transparent.png"
                alt={storeName}
                className="h-10 w-10 object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-gold">
                Back-Office Event Gift
              </p>
              <p className="truncate text-sm font-bold text-white">{storeName}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Navigation administration" className="flex-1 space-y-1 p-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const IconActive = item.iconActive;
            const isActive = currentTab === item.href.split('#')[1];
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.history.replaceState(null, '', item.href);
                  }
                }}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-night text-white shadow-brand-sm'
                    : 'text-ink-muted hover:bg-surface-muted hover:text-brand-night'
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors">
                  {isActive ? (
                    <IconActive className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Icon className="h-5 w-5 text-brand-night/50" aria-hidden="true" />
                  )}
                </span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="space-y-3 border-t border-border p-4">
          <div className="rounded-xl bg-surface p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Compte connecté ({session.role})
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-ink">
              {session.email}
            </p>
          </div>

          <Link
            href="/"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-semibold text-ink-muted transition-colors hover:border-brand-night hover:text-brand-night hover:bg-brand-night/5"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            Retour à la vitrine
          </Link>

          <form action={signOutAdminAction}>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-error-border bg-error-bg px-3.5 py-2.5 text-sm font-semibold text-error transition-colors hover:bg-error-bg/80"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Déconnexion
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-sticky border-b border-border bg-brand-night text-white lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-brand-gold" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-gold">
                  Back-Office Event Gift
                </p>
                <p className="truncate text-sm font-bold">{storeName}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Ouvrir le menu d'administration"
              className="icon-btn-ghost text-white/90 hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="space-y-1 border-t border-white/15 bg-brand-night/95 px-4 py-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.href.split('#')[1];
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-white/10 text-white'
                        : 'text-white/90 hover:bg-white/10'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? 'text-brand-gold' : 'text-brand-gold/70'}`} aria-hidden="true" />
                    {item.label}
                  </a>
                );
              })}

              <div className="mt-2 flex items-center gap-2 border-t border-white/15 pt-3">
                <Link
                  href="/"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Vitrine
                </Link>
                <form action={signOutAdminAction} className="flex-1">
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-error px-3 py-2 text-xs font-semibold text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Déconnexion
                  </button>
                </form>
              </div>
            </div>
          )}
        </header>

        {/* Local Preview Banner */}
        {isLocalPreview && (
          <div className="border-b border-brand-gold/50 bg-brand-gold-light px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-6xl items-start gap-2.5 text-xs text-brand-gold-hover">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" aria-hidden="true" />
              <p>
                <strong>Mode Aperçu Développement Local</strong> ({session.email}) : Supabase
                Auth n'est pas encore configuré dans <code className="font-mono">.env.local</code>.
                En production, l'accès est strictement verrouillé par Supabase Auth (
                <code className="font-mono">app_metadata.role = 'owner'</code>).
              </p>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

---

## src/components/admin/AdminDashboardClient.tsx


'use client';

import { useEffect, useState } from 'react';
import {
  Banknote,
  ClipboardList,
  Database,
  Gift,
  Package,
  Receipt,
  Store,
  LayoutDashboard,
  Box,
  Truck,
  Settings,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { AdminDashboardData } from '@/modules/admin/admin.service';
import { formatXAF } from '@/shared/domain/money-xaf';
import { OrdersFulfillmentBoard } from './OrdersFulfillmentBoard';
import { ProductsManager } from './ProductsManager';
import { ServicesPricingManager } from './ServicesPricingManager';
import { StoreSettingsForm } from './StoreSettingsForm';

type AdminTabKey = 'commandes' | 'produits' | 'services' | 'boutique';

interface AdminDashboardClientProps {
  data: AdminDashboardData;
}

const VALID_TABS: readonly AdminTabKey[] = ['commandes', 'produits', 'services', 'boutique'];

function readTabFromHash(): AdminTabKey {
  if (typeof window === 'undefined') return 'commandes';
  const raw = window.location.hash.replace(/^#/, '') as AdminTabKey;
  return VALID_TABS.includes(raw) ? raw : 'commandes';
}

export function AdminDashboardClient({ data }: AdminDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<AdminTabKey>('commandes');

  useEffect(() => {
    setActiveTab(readTabFromHash());
    const onHashChange = () => {
      setActiveTab(readTabFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function selectTab(tab: AdminTabKey) {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${tab}`);
    }
  }

  const { kpis } = data;

  const tabs = [
    {
      key: 'commandes' as AdminTabKey,
      label: 'Commandes & Reçus',
      badge: kpis.awaitingVerificationCount > 0
        ? kpis.awaitingVerificationCount
        : kpis.ordersToPrepareCount,
      icon: ClipboardList,
      iconActive: LayoutDashboard,
      color: 'brand-night',
    },
    {
      key: 'produits' as AdminTabKey,
      label: 'Produits',
      badge: null,
      icon: Package,
      iconActive: Box,
      color: 'brand-gold',
    },
    {
      key: 'services' as AdminTabKey,
      label: 'Emballage & Livraison',
      badge: null,
      icon: Gift,
      iconActive: Truck,
      color: 'whatsapp',
    },
    {
      key: 'boutique' as AdminTabKey,
      label: 'Identité de la boutique',
      badge: null,
      icon: Store,
      iconActive: Settings,
      color: 'brand-night',
    },
  ] as const;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Dashboard Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-display-sm font-extrabold tracking-tight text-ink">
            Tableau de bord
          </h1>
          <p className="text-body text-ink-muted">
            Suivi des commandes WhatsApp et gestion du catalogue —{' '}
            <span className="font-medium">{data.storeSettings.storeName}</span>
          </p>
        </div>

        <span className="badge badge-primary shrink-0">
          <Database className="h-3 w-3" aria-hidden="true" />
          Source : {data.storageBackend === 'supabase' ? 'Supabase PostgreSQL' : 'Dépôt local dev'}
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className={`card p-5 ${kpis.awaitingVerificationCount > 0 ? 'border-warning-border bg-warning-bg' : ''}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                En attente WhatsApp
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                {kpis.ordersToPrepareCount} à préparer
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning-bg text-warning">
              <Receipt className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-extrabold text-ink">
            {kpis.awaitingVerificationCount}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Chiffre d'affaires encaissé
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                Sur {kpis.paidOrdersCount} commande(s) acquittée(s)
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success-bg text-success">
              <Banknote className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-extrabold text-brand-night">
            {formatXAF(kpis.collectedRevenueXaf)}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Produits actifs
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                {kpis.totalProductsCount} au total
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-night/10 text-brand-night">
              <Package className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-extrabold text-ink">
            {kpis.activeProductsCount}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Cadeaux à emballer
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                Commandes avec emballage
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gold-light text-brand-gold">
              <Gift className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-extrabold text-ink">
            {kpis.giftOrdersPendingCount}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Sections du back-office"
        className="tabs-list"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const IconActive = tab.iconActive;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(tab.key)}
              className={`tab-trigger ${isActive ? 'tab-trigger-active' : 'tab-trigger-inactive'}`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors">
                {isActive ? (
                  <IconActive className="h-4.5 w-4.5" aria-hidden="true" />
                ) : (
                  <Icon className="h-4.5 w-4.5 text-brand-night/50" aria-hidden="true" />
                )}
              </span>
              <span>{tab.label}</span>
              {tab.badge !== null && tab.badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? 'bg-brand-gold text-white'
                      : 'bg-brand-night/10 text-brand-night'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="animate-slide-up">
        {activeTab === 'commandes' && (
          <OrdersFulfillmentBoard initialOrders={data.orders} />
        )}
        {activeTab === 'produits' && (
          <ProductsManager
            initialProducts={data.products}
            categories={data.categories}
          />
        )}
        {activeTab === 'services' && (
          <ServicesPricingManager
            initialPackagingOptions={data.packagingOptions}
            initialDeliveryZones={data.deliveryZones}
          />
        )}
        {activeTab === 'boutique' && (
          <StoreSettingsForm initialSettings={data.storeSettings} />
        )}
      </div>
    </div>
  );
}

---

## src/components/admin/AdminLoginForm.tsx


'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Lock,
} from 'lucide-react';
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from '@/shared/supabase/browser';

interface AdminLoginFormProps {
  storeName: string;
  supabaseConfigured: boolean;
  isProduction: boolean;
}

export function AdminLoginForm({
  storeName,
  supabaseConfigured,
  isProduction,
}: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canUseSupabaseAuth = supabaseConfigured && isBrowserSupabaseConfigured();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!canUseSupabaseAuth) {
      setError("La configuration Supabase Auth n'est pas active sur cet environnement.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError || !data.user) {
        setError('Identifiants invalides. Vérifiez votre adresse e-mail et votre mot de passe.');
        return;
      }

      const appMeta = data.user.app_metadata as Record<string, unknown> | undefined;
      if (appMeta?.role !== 'owner') {
        await supabase.auth.signOut();
        setError(
          'Accès refusé : ce compte ne dispose pas des privilèges administrateur.'
        );
        return;
      }

      router.push('/admin');
      router.refresh();
    } catch {
      setError('Impossible de joindre le service d’authentification. Réessayez.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#D2932D]/40 bg-white p-2 shadow-md">
            <img
              src="/brand/event-gift-emblem-transparent.png"
              alt={storeName}
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-900">
            Espace Administration
          </h1>
          <p className="mt-1 text-sm font-medium text-[#01255F]">{storeName}</p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          <div className="border-b border-zinc-100 bg-[#01255F] px-6 py-3.5 text-center">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-white">
              <Lock className="h-3.5 w-3.5 text-[#D2932D]" aria-hidden="true" />
              Accès restreint — Compte administrateur unique
            </p>
          </div>

          <div className="p-6">
            {canUseSupabaseAuth ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-email"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Adresse e-mail administrateur
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@exemple.cm"
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#01255F] focus:outline-none focus:ring-2 focus:ring-[#01255F]/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    Mot de passe
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#01255F] focus:outline-none focus:ring-2 focus:ring-[#01255F]/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#01255F] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#011b47] disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Vérification sécurisée…
                    </>
                  ) : (
                    <>
                      Se connecter au back-office
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>

                <p className="pt-2 text-center text-[11px] text-zinc-500">
                  Les inscriptions publiques sont désactivées. Seul le compte doté du rôle
                  serveur <code className="font-mono">owner</code> est autorisé.
                </p>
              </form>
            ) : isProduction ? (
              <div className="space-y-3 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-700">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="text-sm font-bold text-zinc-900">
                  Authentification Supabase non configurée
                </h2>
                <p className="text-xs text-zinc-600">
                  Par sécurité, le back-office est verrouillé en production tant que{' '}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> et{' '}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> ne sont pas
                  configurées avec un compte <code className="font-mono">owner</code>.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#D2932D]/50 bg-[#fdf8ec] p-4 text-xs text-zinc-800">
                  <p className="font-bold text-[#8a5e14]">
                    Mode Aperçu Développement Local actif
                  </p>
                  <p className="mt-1 leading-relaxed text-zinc-700">
                    Les clés Supabase ne sont pas encore renseignées dans{' '}
                    <code className="font-mono">.env.local</code>. Hors production, vous pouvez
                    accéder à l’interface d’administration sur le dépôt local pré-rempli. En
                    production, l’authentification Supabase Auth (
                    <code className="font-mono">app_metadata.role = &apos;owner&apos;</code>)
                    est strictement obligatoire.
                  </p>
                </div>

                <Link
                  href="/admin"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#01255F] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#011b47]"
                >
                  Ouvrir le back-office (aperçu dev local)
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 transition hover:text-[#01255F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Retourner sur la boutique publique
          </Link>
        </div>
      </div>
    </div>
  );
}


---

## src/components/admin/OrdersFulfillmentBoard.tsx


'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  MessageCircle,
  Package,
  Phone,
  Search,
  User,
  XCircle,
  Truck,
  Gift,
  ShieldCheck,
  MoreVertical,
} from 'lucide-react';
import { advanceOrderStatusAction } from '@/modules/admin/admin.actions';
import { formatXAF } from '@/shared/domain/money-xaf';
import {
  getNextAdminTransitions,
  ORDER_STATUS_META,
  type OrderStatus,
} from '@/shared/domain/order-state';
import type { AdminOrderDTO } from '@/shared/types/commerce';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

interface OrdersFulfillmentBoardProps {
  initialOrders: AdminOrderDTO[];
}

type OrderFilterKey = 'all' | 'awaiting_whatsapp' | 'confirmed' | 'delivered' | 'cancelled';

const TRANSITION_BUTTON_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'En attente sur WhatsApp',
  AWAITING_PAYMENT_VERIFICATION: 'Vérification en cours',
  PAID: 'Confirmer le paiement',
  PAYMENT_FAILED: 'Règlement non abouti',
  IN_PREPARATION: 'Démarrer la préparation',
  GIFT_WRAPPED: 'Valider l\'emballage',
  READY_TO_SHIP: 'Marquer prête pour remise',
  SHIPPED: 'Marquer en cours d\'acheminement',
  DELIVERED: 'Marquer remise / livrée',
  CANCELLED: 'Annuler (remettre en stock)',
};

const STATUS_ICONS: Record<OrderStatus, React.ComponentType<{ className?: string }>> = {
  PENDING_PAYMENT: Clock,
  AWAITING_PAYMENT_VERIFICATION: Clock,
  PAID: CheckCircle2,
  PAYMENT_FAILED: XCircle,
  IN_PREPARATION: Package,
  GIFT_WRAPPED: Gift,
  READY_TO_SHIP: Truck,
  SHIPPED: Truck,
  DELIVERED: CheckCircle2,
  CANCELLED: XCircle,
};

function formatDateTimeFr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function OrdersFulfillmentBoard({ initialOrders }: OrdersFulfillmentBoardProps) {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrderDTO[]>(initialOrders);
  const [filter, setFilter] = useState<OrderFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const counts = useMemo(() => {
    let awaitingWhatsapp = 0;
    let confirmed = 0;
    let delivered = 0;
    let cancelled = 0;

    for (const order of orders) {
      if (
        order.status === 'PENDING_PAYMENT' ||
        order.status === 'AWAITING_PAYMENT_VERIFICATION'
      ) {
        awaitingWhatsapp += 1;
      } else if (order.status === 'DELIVERED') {
        delivered += 1;
      } else if (order.status === 'CANCELLED' || order.status === 'PAYMENT_FAILED') {
        cancelled += 1;
      } else {
        confirmed += 1;
      }
    }

    return {
      all: orders.length,
      awaitingWhatsapp,
      confirmed,
      delivered,
      cancelled,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (
        filter === 'awaiting_whatsapp' &&
        order.status !== 'PENDING_PAYMENT' &&
        order.status !== 'AWAITING_PAYMENT_VERIFICATION'
      ) {
        return false;
      }
      if (
        filter === 'confirmed' &&
        !['PAID', 'IN_PREPARATION', 'GIFT_WRAPPED', 'READY_TO_SHIP', 'SHIPPED'].includes(
          order.status
        )
      ) {
        return false;
      }
      if (filter === 'delivered' && order.status !== 'DELIVERED') {
        return false;
      }
      if (
        filter === 'cancelled' &&
        order.status !== 'CANCELLED' &&
        order.status !== 'PAYMENT_FAILED'
      ) {
        return false;
      }

      if (!q) return true;
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        (order.customerPhone?.toLowerCase().includes(q) ?? false) ||
        (order.giftMessage?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [orders, filter, searchQuery]);

  function handleTransition(orderId: string, nextStatus: OrderStatus) {
    setFeedback(null);
    setBusyOrderId(orderId);

    startTransition(async () => {
      try {
        const result = await advanceOrderStatusAction({ orderId, nextStatus });
        if (!result.ok) {
          setFeedback({ type: 'error', text: result.error });
          return;
        }
        setOrders((prev) =>
          prev.map((item) => (item.id === result.data.id ? result.data : item))
        );
        setFeedback({ type: 'success', text: result.message });
        router.refresh();
      } finally {
        setBusyOrderId(null);
      }
    });
  }

  const filterTabs = [
    { key: 'all' as OrderFilterKey, label: `Toutes (${counts.all})` },
    {
      key: 'awaiting_whatsapp' as OrderFilterKey,
      label: `En attente WhatsApp (${counts.awaitingWhatsapp})`,
    },
    { key: 'confirmed' as OrderFilterKey, label: `Confirmées (${counts.confirmed})` },
    { key: 'delivered' as OrderFilterKey, label: `Terminées (${counts.delivered})` },
    { key: 'cancelled' as OrderFilterKey, label: `Annulées (${counts.cancelled})` },
  ] as const;

  return (
    <section id="commandes" className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink">
            Trace des commandes WhatsApp
          </h2>
          <p className="text-sm text-ink-muted">
            Retrouvez chaque sélection envoyée vers WhatsApp, confirmez le règlement ou remettez
            les articles en stock en un clic.
          </p>
        </div>

        <div className="relative w-full sm:w-72 search-input-wrapper">
          <Search className="search-icon" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="N° commande, nom ou téléphone…"
            className="search-input"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="tabs-list">
        {filterTabs.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`tab-trigger ${active ? 'tab-trigger-active' : 'tab-trigger-inactive'}`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium animate-fade-in ${
            feedback.type === 'success'
              ? 'border-success-border bg-success-bg text-success'
              : 'border-error-border bg-error-bg text-error'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {filteredOrders.length === 0 ? (
        <div className="empty-state">
          <Package className="empty-state-icon" />
          <h3 className="empty-state-title">Aucune commande ne correspond à ce filtre.</h3>
          <p className="empty-state-description">
            Dès qu'un client clique sur le bouton WhatsApp de la boutique, sa sélection est
            enregistrée ici.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.status];
            const nextTransitions = getNextAdminTransitions(
              order.status,
              order.packagingFeeXaf > 0
            );
            const isUpdatingThis = isPending && busyOrderId === order.id;

            const hasClientPhone = Boolean(order.customerPhone);
            const clientWhatsappUrl = hasClientPhone
              ? buildWhatsAppShareUrl(
                  `Bonjour ${order.customerName}, je fais suite à votre commande ${order.orderNumber} (${formatXAF(order.subtotalXaf)}).`,
                  order.customerPhone
                )
              : null;

            const StatusIcon = STATUS_ICONS[order.status] || Package;

            return (
              <article
                key={order.id}
                className="card card-hover overflow-hidden"
              >
                {/* Order Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/50 bg-surface/50 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-brand-night">
                      {order.orderNumber}
                    </span>
                    <span className="badge gap-1.5">
                      <StatusIcon className="h-3.5 w-3.5" />
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-xs text-ink-muted hidden sm:inline">
                      {formatDateTimeFr(order.createdAt)}
                    </span>
                    <span className="text-lg font-extrabold text-brand-night tabular-nums">
                      {formatXAF(order.subtotalXaf)}
                    </span>
                  </div>
                </div>

                {/* Order Body */}
                <div className="p-5 grid gap-5 lg:grid-cols-12">
                  {/* Items List */}
                  <div className="lg:col-span-7">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-3">
                      Liste des articles ({order.items.length})
                    </h3>
                    <ul className="divide-y divide-border/50 rounded-xl border border-border/50 bg-surface/50">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">
                              {item.productNameSnapshot}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <p className="text-xs text-ink-muted">
                                {item.quantity} × {formatXAF(item.unitPriceXaf)}
                              </p>
                              <span className={`badge ${
                                item.sizeTierSnapshot === 'SMALL' ? 'tier-small' :
                                item.sizeTierSnapshot === 'MEDIUM' ? 'tier-medium' : 'tier-large'
                              } text-micro`}>
                                {item.sizeTierSnapshot}
                              </span>
                              {item.isFragileSnapshot && (
                                <span className="badge badge-error text-micro">Fragile</span>
                              )}
                            </div>
                          </div>
                          <span className="shrink-0 font-semibold text-ink tabular-nums">
                            {formatXAF(item.lineTotalXaf)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Customer Info & Actions */}
                  <div className="lg:col-span-5">
                    <div className="card p-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted mb-3">
                        <User className="h-3.5 w-3.5 text-brand-night" aria-hidden="true" />
                        Client
                      </div>
                      <p className="font-bold text-ink">{order.customerName}</p>
                      {order.customerPhone && (
                        <p className="flex items-center gap-1.5 text-sm text-ink-muted mt-1">
                          <Phone className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                          {order.customerPhone}
                        </p>
                      )}
                      {order.giftMessage && (
                        <div className="mt-3 p-3 rounded-lg bg-surface border border-border/50">
                          <p className="text-xs font-medium text-ink-muted">Note pour le destinataire</p>
                          <p className="mt-1 text-sm text-ink italic">« {order.giftMessage} »</p>
                        </div>
                      )}

                      {hasClientPhone && clientWhatsappUrl ? (
                        <a
                          href={clientWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 btn btn-whatsapp btn-sm w-full gap-2 justify-center"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Joindre le client sur WhatsApp
                        </a>
                      ) : (
                        <p className="mt-4 text-xs text-ink-muted text-center">
                          Numéro client non enregistré — réponse dans la conversation WhatsApp.
                        </p>
                      )}
                    </div>

                    {/* Status Actions */}
                    {nextTransitions.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-xs text-ink-muted">{statusMeta.description}</p>
                        <div className="flex flex-wrap gap-2">
                          {nextTransitions.map((nextStatus) => {
                            const isCancel = nextStatus === 'CANCELLED';
                            const isConfirmPaid = nextStatus === 'PAID';
                            return (
                              <button
                                key={nextStatus}
                                type="button"
                                disabled={isUpdatingThis}
                                onClick={() => handleTransition(order.id, nextStatus)}
                                className={`btn btn-sm gap-1.5 ${
                                  isCancel
                                    ? 'btn-ghost text-error hover:bg-error-bg border-error-border'
                                    : isConfirmPaid
                                      ? 'btn-success'
                                      : 'btn-primary'
                                }`}
                              >
                                {isUpdatingThis ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                ) : isCancel ? (
                                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : isConfirmPaid ? (
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                <span className="hidden sm:inline">
                                  {TRANSITION_BUTTON_LABELS[nextStatus]}
                                </span>
                                <span className="sm:hidden">
                                  {isCancel ? 'Annuler' : isConfirmPaid ? 'Valider' : 'Suivant'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

---

## src/app/layout.tsx


import type { Metadata, Viewport } from 'next';
import { getCachedStoreSettings } from '@/modules/catalog/catalog.service';
import { CartProvider } from '@/shared/cart/cart-context';
import { getAppBaseUrl } from '@/shared/supabase/config';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#01255F',
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const baseUrl = getAppBaseUrl();

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: settings.storeName,
      template: `%s | ${settings.storeName}`,
    },
    description: settings.tagline,
    icons: {
      icon: '/brand/event-gift-favicon-transparent.png',
      shortcut: '/brand/event-gift-favicon-transparent.png',
      apple: '/brand/event-gift-favicon-transparent.png',
    },
    openGraph: {
      type: 'website',
      locale: 'fr_CM',
      siteName: settings.storeName,
      title: settings.storeName,
      description: settings.tagline,
      images: [
        {
          url: settings.logoPath || '/brand/event-gift-logo-transparent.png',
          alt: settings.storeName,
        },
      ],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className="min-h-screen bg-[#FAF8F5] text-zinc-900 antialiased selection:bg-[#01255F] selection:text-white">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}


---

## src/app/(storefront)/layout.tsx


import { StorefrontFooter } from '@/components/storefront/StorefrontFooter';
import { StorefrontHeader } from '@/components/storefront/StorefrontHeader';
import { getCachedStoreSettings } from '@/modules/catalog/catalog.service';

export default async function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getCachedStoreSettings();

  return (
    <div className="flex min-h-screen flex-col">
      <StorefrontHeader
        storeName={settings.storeName}
        whatsappPhone={settings.whatsappPhone}
        logoPath={settings.logoPath}
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <StorefrontFooter settings={settings} />
    </div>
  );
}


---

## src/app/(storefront)/page.tsx


import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  ClipboardList,
  Gift,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  ShieldCheck,
  Truck,
  Star,
} from 'lucide-react';
import { ProductCard } from '@/components/storefront/ProductCard';
import {
  getCachedCategories,
  getCachedProducts,
  getCachedStoreSettings,
} from '@/modules/catalog/catalog.service';
import { getAppBaseUrl } from '@/shared/supabase/config';
import { buildWhatsAppShareUrl } from '@/shared/whatsapp/links';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const baseUrl = getAppBaseUrl();
  const title = settings.storeName;
  const description = `${settings.tagline}. Sélectionnez vos articles en FCFA et finalisez votre commande directement sur WhatsApp.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      locale: 'fr_CM',
      type: 'website',
      url: baseUrl,
      siteName: settings.storeName,
      images: [
        {
          url: settings.logoPath || '/brand/event-gift-logo-transparent.png',
          alt: settings.storeName,
        },
      ],
    },
  };
}

export default async function StorefrontHomePage() {
  const [settings, categories, featuredProducts] = await Promise.all([
    getCachedStoreSettings(),
    getCachedCategories(),
    getCachedProducts({ featuredOnly: true }),
  ]);

  const displayedProducts =
    featuredProducts.length > 0
      ? featuredProducts.slice(0, 6)
      : (await getCachedProducts()).slice(0, 6);

  const whatsappContactUrl = buildWhatsAppShareUrl(
    `Bonjour ! 🎁 Je souhaite être conseillé(e) pour un cadeau sur mesure.`,
    settings.whatsappPhone
  );

  return (
    <main className="container-page space-y-14 pb-16 pt-8 sm:pt-12 lg:pt-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl gradient-hero px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-18">
        {/* Decorative orbs */}
        <div
          className="hero-orb-gold -right-20 -top-20 h-64 w-64 sm:-right-32 sm:-top-32 sm:h-80 sm:w-80"
          aria-hidden="true"
        />
        <div
          className="hero-orb-night -left-20 -bottom-20 h-64 w-64 sm:-left-32 sm:-bottom-32 sm:h-80 sm:w-80"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-brand-gold-light">
              <Sparkles className="h-3.5 w-3.5 text-brand-gold" aria-hidden="true" />
              <span>{settings.storeName} · {settings.city}</span>
            </div>

            <h1 className="text-display-md font-extrabold tracking-tight text-white text-balance">
              {settings.tagline}
            </h1>

            <p className="text-body-lg leading-relaxed text-stone-200 max-w-xl">
              Cadeaux sur mesure, électroménager et high-tech au meilleur prix.
              Sélectionnez vos articles et envoyez votre liste sur WhatsApp.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/catalogue"
                className="btn btn-gold btn-lg gap-2"
              >
                <span>Voir le catalogue</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>

              <Link
                href="/catalogue?evenement=1"
                className="btn bg-white/10 text-white border border-white/20 hover:bg-white/20 btn-lg gap-2"
              >
                <Gift className="h-5 w-5 text-brand-gold-light" aria-hidden="true" />
                <span>Idées Cadeaux</span>
              </Link>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="relative hidden lg:block">
            <div className="relative aspect-square max-w-md mx-auto">
              <div className="absolute inset-0 bg-gradient-to-br from-brand-gold/20 via-transparent to-brand-night/10 rounded-3xl blur-2xl" />
              <div className="relative aspect-square bg-white/5 rounded-3xl border border-white/10 flex items-center justify-center p-2">
                <div className="w-full h-full bg-gradient-to-br from-brand-night/10 via-white/5 to-brand-gold/10 rounded-2xl flex items-center justify-center">
                  <svg
                    viewBox="0 0 200 200"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-3/4 h-3/4 text-brand-gold/30"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="heroRibbon" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#e6b85c" />
                        <stop offset="50%" stopColor="#D2932D" />
                        <stop offset="100%" stopColor="#a36c17" />
                      </linearGradient>
                    </defs>
                    <rect x="50" y="50" width="100" height="100" rx="15" fill="#01255F" stroke="#D2932D" strokeWidth="2" />
                    <rect x="50" y="50" width="100" height="15" rx="15" fill="#011940" />
                    <rect x="95" y="35" width="10" height="115" rx="5" fill="url(#heroRibbon)" />
                    <rect x="50" y="105" width="100" height="12" rx="6" fill="url(#heroRibbon)" fillOpacity="0.9" />
                    <path d="M100 35C85 35 70 20 78 8C86 -4 106 14 100 35Z" fill="url(#heroRibbon)" />
                    <path d="M100 35C115 35 130 20 122 8C114 -4 94 14 100 35Z" fill="url(#heroRibbon)" />
                    <circle cx="100" cy="33" r="6" fill="#f7e2a8" stroke="#a36c17" strokeWidth="1.5" />
                  </svg>
                </div>
              </div>
              {/* Floating badges */}
              <div className="absolute -top-4 -right-4 animate-pulse-soft">
                <span className="badge badge-gold shadow-lg">Idée Cadeau</span>
              </div>
              <div className="absolute -bottom-4 -left-4 animate-pulse-soft" style={{ animationDelay: '1s' }}>
                <span className="badge badge-primary shadow-lg">Livraison Yaoundé</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Indicators / Value Props */}
      <section aria-labelledby="trust-heading" className="hidden lg:block">
        <div className="grid grid-cols-3 gap-4">
          {[
            {
              icon: ShieldCheck,
              title: 'Produits au meilleur prix',
              desc: 'Tarifs transparents en FCFA, sans surprise',
            },
            {
              icon: Gift,
              title: 'Emballage cadeau sur mesure',
              desc: '3 dimensions × 2 qualités, carte de vœux incluse',
            },
            {
              icon: Truck,
              title: 'Livraison partout au Cameroun',
              desc: 'Yaoundé & hors-ville, retrait gratuit en boutique',
            },
          ].map((item, index) => (
            <div
              key={index}
              className="card p-6 text-center hover:border-brand-gold/40 transition-all duration-300"
            >
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-night/10 text-brand-night">
                <item.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-ink">{item.title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works - Visual Steps */}
      <section aria-labelledby="guide-heading" className="space-y-8">
        <div className="section-header">
          <div className="section-header-title">
            <p className="section-header-label">Comment ça marche ?</p>
            <h2 id="guide-heading" className="section-header-heading">
              Simple, rapide et sans création de compte
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              number: '1',
              icon: ShoppingBag,
              title: 'Choisissez vos articles',
              desc: 'Parcourez le catalogue et ajoutez ce qui vous plaît au panier.',
              color: 'brand-night',
              bg: 'brand-night/10',
            },
            {
              number: '2',
              icon: ClipboardList,
              title: 'Vérifiez votre total',
              desc: 'Le récapitulatif s\'actualise en direct avec emballage et livraison.',
              color: 'brand-gold',
              bg: 'brand-gold-light',
            },
            {
              number: '3',
              icon: MessageCircle,
              title: 'Finalisez sur WhatsApp',
              desc: 'Votre récapitulatif est envoyé à l\'équipe Event Gift pour le règlement.',
              color: 'whatsapp',
              bg: 'whatsapp-light',
            },
          ].map((step, index) => (
            <article
              key={index}
              className="group relative card p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="relative mb-5">
                <span className="absolute -top-3 -left-3 h-10 w-10 rounded-full bg-surface border-2 border-current text-2xl font-black text-current/20">
                  {step.number}
                </span>
                <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${step.bg} text-${step.color}`}>
                  <step.icon className="h-7 w-7" aria-hidden="true" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-ink mb-2">{step.title}</h3>
              <p className="text-sm leading-relaxed text-ink-muted">{step.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Mobile How It Works */}
      <section aria-labelledby="guide-heading-mobile" className="lg:hidden space-y-4">
        <h2 id="guide-heading-mobile" className="section-header-heading text-center">
          Comment ça marche ?
        </h2>
        <div className="space-y-4">
          {[
            {
              number: '1',
              icon: ShoppingBag,
              title: 'Choisissez vos articles',
              desc: 'Parcourez le catalogue et ajoutez ce qui vous plaît au panier.',
              color: 'brand-night',
              bg: 'brand-night/10',
            },
            {
              number: '2',
              icon: ClipboardList,
              title: 'Vérifiez votre total',
              desc: 'Le récapitulatif s\'actualise en direct avec emballage et livraison.',
              color: 'brand-gold',
              bg: 'brand-gold-light',
            },
            {
              number: '3',
              icon: MessageCircle,
              title: 'Finalisez sur WhatsApp',
              desc: 'Votre récapitulatif est envoyé à l\'équipe Event Gift pour le règlement.',
              color: 'whatsapp',
              bg: 'whatsapp-light',
            },
          ].map((step, index) => (
            <article
              key={index}
              className="group flex items-start gap-4 card p-4 transition-all duration-300 hover:border-brand-gold/40"
            >
              <div className="relative shrink-0 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-night text-white font-black text-xl">
                {step.number}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-ink">{step.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{step.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Categories Section */}
      <section aria-labelledby="categories-heading" className="space-y-8">
        <div className="section-header">
          <div className="section-header-title">
            <p className="section-header-label">Explorer par univers</p>
            <h2 id="categories-heading" className="section-header-heading">
              Nos catégories phares
            </h2>
          </div>
          <Link
            href="/catalogue"
            className="section-header-action inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-white px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted hover:border-brand-night"
          >
            <span>Voir tout</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {categories.length === 0 ? (
          <div className="empty-state">
            <FolderKanban className="empty-state-icon" />
            <h3 className="empty-state-title">Catégories en préparation</h3>
            <p className="empty-state-description">Notre équipe prépare les rayons du catalogue.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/catalogue?categorie=${encodeURIComponent(category.slug)}`}
                className="group card card-hover p-6 text-center"
              >
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-night/10 text-brand-night">
                  {category.slug.includes('evenement') && <Gift className="h-8 w-8" />}
                  {category.slug.includes('cuisine') && <ShoppingBag className="h-8 w-8" />}
                  {category.slug.includes('electronique') && <Star className="h-8 w-8" />}
                </div>
                <h3 className="text-lg font-bold text-ink transition-colors group-hover:text-brand-night">
                  {category.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {category.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-night">
                  <span>Parcourir</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Products */}
      <section aria-labelledby="vedettes-heading" className="space-y-8">
        <div className="section-header">
          <div className="section-header-title">
            <p className="section-header-label">Notre sélection coup de cœur</p>
            <h2 id="vedettes-heading" className="section-header-heading">
              Nos articles vedettes en stock
            </h2>
          </div>
          <Link
            href="/catalogue"
            className="section-header-action inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-white px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
          >
            <span>Tout le catalogue</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {displayedProducts.length === 0 ? (
          <div className="empty-state">
            <Gift className="empty-state-icon" />
            <h3 className="empty-state-title">Le catalogue est en cours de mise à jour</h3>
            <p className="empty-state-description">
              De nouveaux cadeaux et appareils arrivent très vite. Écrivez-nous sur WhatsApp pour
              toute demande immédiate.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* CTA WhatsApp Section */}
      <section className="rounded-3xl gradient-gold-subtle p-8 sm:p-10 lg:p-12">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-night">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Conseil personnalisé — {settings.storeName}
            </span>
            <h2 className="text-display-sm font-extrabold tracking-tight text-ink">
              Besoin d'un conseil pour composer votre sélection ?
            </h2>
            <p className="text-body-lg leading-relaxed text-ink-muted">
              Mariage, anniversaire, naissance, crémaillère ou fête : écrivez
              directement sur WhatsApp pour être accompagné(e) dans
              vos choix et finaliser votre commande.
            </p>
          </div>

          <a
            href={whatsappContactUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-lg gap-2 shrink-0 whatsapp-pulse"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span>Discuter sur WhatsApp</span>
          </a>
        </div>
      </section>
    </main>
  );
}

// Import FolderKanban for empty state
import { FolderKanban } from 'lucide-react';

---

## src/app/(storefront)/panier/cart-view.tsx


'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Gift,
  Truck,
} from 'lucide-react';
import { CheckoutModal } from '@/components/storefront/CheckoutModal';
import { useCart } from '@/shared/cart/cart-context';
import { formatXAF } from '@/shared/domain/money-xaf';

export function CartView() {
  const {
    items,
    totalItems,
    estimatedSubtotalXaf,
    hydrated,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const [confirmingClear, setConfirmingClear] = useState(false);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [itemAnimations, setItemAnimations] = useState<Record<string, string>>({});

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    };
  }, []);

  function handleClearRequest() {
    if (!confirmingClear) {
      setConfirmingClear(true);
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      clearTimerRef.current = setTimeout(() => setConfirmingClear(false), 4000);
      return;
    }
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    setConfirmingClear(false);
    clearCart();
  }

  function handleClearCancel() {
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    setConfirmingClear(false);
  }

  function handleQuantityChange(productId: string, newQuantity: number) {
    setItemAnimations(prev => ({ ...prev, [productId]: 'updating' }));
    updateQuantity(productId, newQuantity);
    setTimeout(() => {
      setItemAnimations(prev => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
    }, 300);
  }

  function handleRemoveItem(productId: string) {
    setItemAnimations(prev => ({ ...prev, [productId]: 'removing' }));
    setTimeout(() => {
      removeItem(productId);
      setItemAnimations(prev => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
    }, 200);
  }

  const [checkoutOpen, setCheckoutOpen] = useState(false);

  if (!hydrated) {
    return (
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
        <div className="skeleton h-64 rounded-2xl border border-border/50" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-night/10 text-brand-night">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h2 className="empty-state-title">Votre sélection est vide</h2>
        <p className="empty-state-description">
          Parcourez le catalogue et ajoutez ce qui vous plaît.
        </p>
        <Link
          href="/catalogue"
          className="btn btn-primary btn-lg gap-2 mt-2"
        >
          Voir le catalogue
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Cart Items */}
        <div className="space-y-4 lg:col-span-2">
          <div className="space-y-2">
            <p className="text-sm text-ink-muted">
              {totalItems} {totalItems > 1 ? 'articles' : 'article'} dans votre panier
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearRequest}
                  aria-label={
                    confirmingClear
                      ? 'Confirmer la suppression de tous les articles'
                      : 'Vider le panier'
                  }
                  className={`btn btn-sm gap-1.5 ${
                    confirmingClear
                      ? 'btn-danger border-error bg-error-bg text-error hover:bg-error-bg/80'
                      : 'btn-ghost text-ink-muted hover:text-error hover:bg-error-bg'
                  }`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {confirmingClear ? 'Confirmer la suppression' : 'Vider le panier'}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3" role="list" aria-label="Articles du panier">
            {items.map((item, index) => {
              const lineTotal = item.unitPriceXaf * item.quantity;
              const animation = itemAnimations[item.productId];

              return (
                <article
                  key={item.productId}
                  className={`card card-hover p-4 relative overflow-hidden transition-all duration-300 ${
                    animation === 'removing' ? 'opacity-0 translate-x-4 scale-95' : ''
                  } ${animation === 'updating' ? 'ring-2 ring-brand-gold/30' : ''}`}
                  role="listitem"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:p-5">
                    {/* Product Image */}
                    <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface">
                      {item.imagePath ? (
                        <img
                          src={item.imagePath}
                          alt={item.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <Package className="h-8 w-8 text-brand-night/30" />
                      )}
                      {item.isFragile && (
                        <span className="absolute -top-1 -right-1 badge badge-error badge-neutral text-micro">
                          Fragile
                        </span>
                      )}
                      {item.isWeddingGift && (
                        <span className="absolute -top-1 -left-1 gift-badge text-micro">
                          Cadeau
                        </span>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <Link
                          href={`/produit/${item.slug}`}
                          className="text-base font-semibold text-ink transition-colors hover:text-brand-night"
                        >
                          {item.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <p className="text-sm font-medium text-brand-night">
                            {formatXAF(item.unitPriceXaf)}
                            <span className="font-normal text-ink-muted"> / unité</span>
                          </p>
                          <span className={`badge ${
                            item.sizeTier === 'SMALL' ? 'tier-small' :
                            item.sizeTier === 'MEDIUM' ? 'tier-medium' : 'tier-large'
                          } text-micro`}>
                            {item.sizeTier}
                          </span>
                        </div>
                      </div>

                      {/* Quantity & Actions */}
                      <div className="flex items-center justify-between gap-4 w-full sm:w-auto">
                        <div className="flex items-center gap-2">
                          <div className="quantity-selector">
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item.productId, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                              aria-label={`Diminuer la quantité de ${item.name}`}
                              className="quantity-btn rounded-l-xl"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span
                              aria-live="polite"
                              className="quantity-value"
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item.productId, item.quantity + 1)}
                              disabled={item.quantity >= 50}
                              aria-label={`Augmenter la quantité de ${item.name}`}
                              className="quantity-btn rounded-r-xl"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.productId)}
                            aria-label={`Retirer ${item.name} du panier`}
                            className="icon-btn-ghost text-ink-muted hover:text-error hover:bg-error-bg"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="text-right min-w-[100px]">
                          <p className="text-lg font-bold text-ink tabular-nums">
                            {formatXAF(lineTotal)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <aside className="h-fit rounded-2xl border border-border/90 bg-white p-6 shadow-sm lg:sticky lg:top-24 animate-slide-up">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-brand-night" />
            Liste de paiement
          </h2>

          <ul className="mt-4 divide-y divide-border/50 border-b border-border/50 pb-4 text-sm">
            {items.map((item) => (
              <li key={item.productId} className="flex items-start justify-between gap-3 py-3">
                <span className="text-ink-muted">
                  {item.quantity} × {item.name}
                </span>
                <span className="shrink-0 font-semibold text-ink tabular-nums">
                  {formatXAF(item.unitPriceXaf * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          {/* Subtotal */}
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-sm font-semibold text-ink">
              Sous-total ({totalItems} {totalItems > 1 ? 'articles' : 'article'})
            </span>
            <span className="text-2xl font-extrabold text-brand-night tabular-nums">
              {formatXAF(estimatedSubtotalXaf)}
            </span>
          </div>

          <p className="mt-1.5 text-xs text-ink-muted">
            Montant des articles (hors emballage cadeau et livraison).
          </p>

          {/* Estimated extras notice */}
          <div className="mt-4 p-3 rounded-xl bg-brand-gold-light border border-brand-gold/30">
            <div className="flex items-start gap-2">
              <Gift className="mt-0.5 h-4 w-4 text-brand-gold shrink-0" />
              <div className="text-xs text-brand-gold-hover space-y-1">
                <p className="font-semibold">Emballage cadeau</p>
                <p>Sélectionné par article au moment de la commande (Standard ou Premium + carte).</p>
              </div>
            </div>
            <div className="mt-3 flex items-start gap-2">
              <Truck className="mt-0.5 h-4 w-4 text-brand-gold shrink-0" />
              <div className="text-xs text-brand-gold-hover space-y-1">
                <p className="font-semibold">Livraison</p>
                <p>Calculée selon votre zone (Yaoundé ou hors-ville) au moment de la commande.</p>
              </div>
            </div>
          </div>

          {/* Checkout Button */}
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="mt-6 btn btn-whatsapp btn-lg w-full gap-2"
          >
            <MessageCircle className="h-5 w-5" />
            Commander sur WhatsApp
            <ArrowRight className="h-4 w-4" />
          </button>

          <Link
            href="/catalogue"
            className="mt-3 btn btn-secondary w-full gap-2 justify-center"
          >
            <ShoppingBag className="h-4 w-4" />
            Ajouter d'autres articles
          </Link>
        </aside>
      </div>

      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
    </>
  );
}

// Need to import ClipboardList
import { ClipboardList } from 'lucide-react';