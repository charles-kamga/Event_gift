# Design Plan — Event Gift (Cameroon)

## Subject & Audience
**Event Gift — Ton cadeau sur mesure** — E-commerce de cadeaux d'événements sur mesure (mariages, anniversaires, naissances, crémaillères, diplômes) + électroménager/high-tech sélectionné. Siège à Yaoundé, Cameroun. Clientèle : particuliers préparant des événements, acheteurs de cadeaux, entreprises. Paiement Orange Money / MTN MoMo, finalisation WhatsApp.

## Core Identity
- **Marque** : Event Gift — "Ton cadeau sur mesure"
- **3 engagements** : Produits au meilleur prix · Emballage soigné · Livraison partout où vous êtes
- **Devise** : FCFA (entiers uniquement)
- **Tonalité** : Chaleureuse, fiable, prestigieuse mais accessible, célébratoire

---

## 1. PALETTE COULEUR (6 valeurs nommées)

| Token | Hex | Rôle | Usage |
|-------|-----|------|-------|
| `--color-night` | `#01255F` | Primary brand | Headers, CTA primaires, navigation active |
| `--color-night-deep` | `#001A3A` | Primary dark | Hover states, emphasis, footer |
| `--color-gold` | `#D2932D` | Accent prestige | CTA secondaires, badges "Cadeau", focus rings, lignes décoratives |
| `--color-gold-soft` | `#E8C98A` | Accent light | Hover gold, backgrounds subtils |
| `--color-gold-pale` | `#F7EFE0` | Accent pale | Badge backgrounds, cartes hover |
| `--color-terracotta` | `#C85C3A` | Accent chaleureux | **NOUVEAU** — CTAs WhatsApp, alertes importantes, touche camerounaise |
| `--color-terracotta-soft` | `#E8A894` | Accent warm light | Hover terracotta |
| `--color-surface` | `#FAF8F5` | Fond principal | Page background |
| `--color-paper` | `#FFFFFF` | Cartes, modales | Card backgrounds, dropdowns |
| `--color-ink` | `#141414` | Texte principal | Body text, headings |
| `--color-muted` | `#6B6B6B` | Texte secondaire | Labels, descriptions, placeholders |
| `--color-line` | `#E7E1D8` | Borders, dividers | Card borders, input borders, hr |
| `--color-success` | `#059669` | Succès | Validation paiement, confirmations |
| `--color-warning` | `#D97706` | Attention | Fragile, stock bas |
| `--color-error` | `#DC2626` | Erreur | Erreurs formulaires, suppressions |

**Rationale** : On garde le bleu nuit + or (identité forte) mais on ajoute **terracotta** comme accent chaleureux — évoque la terre cuite, les toits de Yaoundé, la chaleur camerounaise. Utilisé pour WhatsApp (canal principal) et moments célébratoires.

---

## 2. TYPOGRAPHIE

| Rôle | Police | Poids | Usage |
|------|--------|-------|-------|
| **Display / Headlines** | **Cormorant Garamond** (serif) | 600 (semibold) | H1, H2, hero, numéros de commande, prix |
| **UI / Body** | **Inter** (sans) | 400/500/600 | Body, boutons, formulaires, navigation |
| **Data / Mono** | **JetBrains Mono** | 400/500 | Prix FCFA (tabular-nums), références, codes |

**Échelle type (clamp fluid)** :
- `--text-xs`: `0.75rem` / `1.4` — labels, badges, meta
- `--text-sm`: `0.875rem` / `1.5` — body small, descriptions
- `--text-base`: `1rem` / `1.6` — body default
- `--text-lg`: `1.125rem` / `1.6` — body large, lead
- `--text-xl`: `1.5rem` / `1.3` — H3, card titles
- `--text-2xl`: `clamp(1.875rem, 1.5rem + 1.5vw, 2.5rem)` — H2 section
- `--text-3xl`: `clamp(2.5rem, 2rem + 2vw, 3.5rem)` — H1 hero
- `--text-4xl`: `clamp(3rem, 2.5rem + 3vw, 4.5rem)` — Hero principal

**Principe** : Une seule famille serif (Cormorant) pour l'émotion/identité, une sans (Inter) pour la fonction. JetBrains Mono pour les données chiffrées (FCFA). Pas de all-caps systématique — sentence case par défaut.

---

## 3. LAYOUT & ESPACEMENT

### Grille & Conteneurs
- **Container principal** : `max-w-7xl` (1280px) — plus large que `6xl` pour respirer
- **Container étroit** : `max-w-3xl` (768px) — lecture confortable (≤75 chars)
- **Gouttières** : `gap-6` (24px) mobile, `gap-8` (32px) desktop
- **Padding page** : `px-4 sm:px-6 lg:px-10 xl:px-12`

### Rythme vertical (spacing scale)
- `--space-1`: `0.25rem` (4px) — micro gaps
- `--space-2`: `0.5rem` (8px) — intra-component
- `--space-3`: `1rem` (16px) — base rhythm
- `--space-4`: `1.5rem` (24px) — section inner
- `--space-5`: `2rem` (32px) — section gap
- `--space-6`: `3rem` (48px) — major sections
- `--space-7`: `4rem` (64px) — hero, landing

### Alignement
- **Hero / Sections éditoriales** : **Center-aligned** (texte centré, max-w-2xl/3xl) — lecture lente, émotion
- **Catalogue / Grilles produits** : **Left-aligned** — scan rapide, e-commerce
- **Admin / Dashboards** : **Left-aligned** — densité, fonctionnel
- **Formulaires** : **Left-aligned** labels au-dessus des champs

### Wireframes ASCII (concepts)

```
HOME — Hero éditorial (center)
┌─────────────────────────────────────┐
│   ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░   │  ← gradient aura or/terracotta
│   ✦ Event Gift · Yaoundé            │  ← eyebrow
│   Des cadeaux qui restent           │  ← H1 serif, center
│   dans les mémoires.                │
│   Mariages, anniversaires…          │  ← lead text
│   ┌───────────┐ ┌───────────┐       │  ← 2 CTA: Primary (night) + Outline (gold)
│   │ Catalogue │ │ Idées ⋅🎁 │       │
│   └───────────┘ └───────────┘       │
│   ┌───┬───┬───┐                     │  ← 3 piliers: Prix · Emballage · Livraison
│   │FCFA│ 🎁 │ 🚚 │                   │
│   └───┴───┴───┘                     │
│        [Image produit hero]         │  ← Image full-bleed, rounded-2xl, shadow-soft
└─────────────────────────────────────┘

CATALOGUE — Grille fonctionnelle (left)
┌─────────────────────────────────────┐
│ Catalogue              [Recherche]  │  ← Header: titre + search
│ Électroménager, high-tech…          │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐         │  ← Filtres pills: Tout | Cat1 | Cat2 | Idées🎁
│ │Tout│ │Cat1│ │Cat2│ │🎁  │         │
│ └────┘ └────┘ └────┘ └────┘         │
│ ┌─────────┐ ┌─────────┐ ┌─────────┐ │  ← Grid 1/2/3 cols: ProductCard
│ │  📷   │ │  📷   │ │  📷   │       │
│ │ Nom   │ │ Nom   │ │ Nom   │       │
│ │ 25k   │ │ 45k   │ │ 12k   │       │
│ │ [+]   │ │ [+]   │ │ [+]   │       │
│ └─────────┘ └─────────┘ └─────────┘ │
└─────────────────────────────────────┘

ADMIN — Dashboard dense (left)
┌─────┬───────────────────────────────┐
│Logo │ Bonjour, Dr Kengne    [🔔]    │  ← Sidebar fixe (280px) + Topbar
│Nav  │ ───────────────────────────   │
│     │ ████ ████ ████ ████           │  ← 4 KPIs cards
│     │ ┌─────────────┐ ┌─────────┐   │  ← 2 sections: À vérifier | Dernières
│     │ │ Commandes   │ │ Commandes │   │
│     │ │ ▼ Filtres   │ │ récentes  │   │
│     │ │ [🔍]        │ │           │   │
│     │ └─────────────┘ └─────────┘   │
└─────┴───────────────────────────────┘
```

---

## 4. COMPOSANTS — PRINCIPES DISTINCTIFS

### Boutons (3 variants seulement)
| Variant | Fond | Texte | Border | Usage |
|---------|------|-------|--------|-------|
| **Primary** | `night` | `white` | — | Action principale (Ajouter, Commander) |
| **Gold** | `gold` | `night` | — | Action secondaire prestigieuse (WhatsApp, Cadeau) |
| **Terracotta** | `terracotta` | `white` | — | **NOUVEAU** — WhatsApp, finalisation, célébration |
| **Outline** | `transparent` | `night` | `line` → `night` | Navigation, actions mineures |
| **Ghost** | `transparent` | `ink` | — | Toolbar, actions destructrices (hover: `night/5`) |

**États** : `hover` (fond plus foncé), `active` (scale 0.98), `focus-visible` (ring 2px `gold`), `disabled` (opacity 0.4). **Pas de `btn-lg/md/sm` multiples** — 3 tailles seulement : `btn-sm` (32px), `btn-md` (44px), `btn-lg` (52px).

### Cartes (2 styles)
| Style | Border | Radius | Shadow | Usage |
|-------|--------|--------|--------|-------|
| **Card** | `1px line` | `2xl` (32px) | `shadow-card` | Produits, commandes, sections |
| **Card-elevated** | `none` | `2xl` | `shadow-soft` | Hero images, modales, dropdowns |

**Pas de `shadow-sm` partout** — ombres réservées aux cartes élevées et interactions.

### Badges (sémantique, pas décoratif)
- `badge-gold` : Cadeau, Idée cadeau, Premium
- `badge-terracotta` : **NOUVEAU** — WhatsApp, Urgent, Célébration
- `badge-night` : Admin, Inactif, Technique
- `badge-success` : Payé, Validé, Livré
- `badge-warning` : Fragile, Stock bas, En attente
- `badge-error` : Annulé, Erreur, Refusé

### Formulaires
- Labels **au-dessus** (pas à gauche), `text-xs uppercase tracking-wider muted`
- Inputs : `rounded-xl`, border `line` → `night` focus, `ring-2 ring-night/10`
- Error state : border `error`, bg `error/5`, texte `error`
- Aide texte : `text-xs muted` sous le champ

### Navigation
- **Header** : Sticky, `backdrop-blur-md` au scroll, logo + 3 liens + WhatsApp + Panier
- **Mobile drawer** : Portal sur `<body>`, `bg-paper`, animation slide-in right
- **Admin sidebar** : Fixe 280px, `bg-night text-white`, icônes + labels, état actif `bg-white/10`

---

## 5. MOTION & INTERACTION

**Un seul moment orchestré par page** :
- **Home** : Hero fade-up (texte) + fade-in (image) — 600ms staggered
- **Catalogue** : Staggered card entrance (100ms delay each) — une seule fois au load
- **Cart/Admin** : Pas d'entrée animée — densité prioritaire

**Micro-interactions** (respect `prefers-reduced-motion`) :
- Hover cartes : `translateY(-4px)` + `shadow-card` (300ms cubic-bezier)
- Boutons : `scale(0.98)` active, `background` transition 150ms
- Focus visible : `ring-2 ring-gold offset-2` (instant)
- Mobile drawer : slide-in 300ms ease-out, backdrop fade-in

**Pas de** : fade-up sur chaque section, hover sur tout, parallax, scroll-reveal libraries.

---

## 6. CONTENU & COPYWRITING

**Voix** : Conversationnelle, respectueuse, directrice. "Vous" pour l'utilisateur, "Nous" pour la marque.
- **CTA** : Verbe d'action précis — "Ajouter au panier", "Discuter sur WhatsApp", "Valider le règlement"
- **Erreurs** : Expliquer + guider — "Le prix doit être un entier FCFA positif" (pas "Erreur de saisie")
- **Vide** : Invitation — "Votre sélection est vide. Parcourez le catalogue…"
- **Chiffres** : Toujours `formatXAF()` — "25 000 FCFA" (espace insécable)

**Français camerounais** : "Cadeau sur mesure", "Emballage matriciel", "Règlement", "Retrait en boutique", "Hors-ville".

---

## 7. ACCESSIBILITÉ (floor qualité)
- Contraste AA minimum sur tous les textes
- Focus visible sur tous les éléments interactifs
- `prefers-reduced-motion` : désactive transitions/animations
- Labels explicites sur tous les inputs
- `aria-label` sur icon-only buttons
- Images décoratives : `aria-hidden="true"`, alt="" ou role="presentation"
- Structure heading hiérarchique (h1 → h2 → h3)

---

## 8. RÉVISION CONTRE BRIEF — CE QUI CHANGE vs ACTUEL

| Aspect | Actuel (générique) | Nouveau (spécifique Event Gift) |
|--------|-------------------|--------------------------------|
| Accent unique | Or seulement | **Or + Terracotta** (chaleur camerounaise) |
| Typo display | Cormorant (ok) | Cormorant **seulement pour display**, Inter pour UI |
| Mono | Pas utilisé | **JetBrains Mono pour FCFA/références** |
| Alignement hero | Center (ok) | **Center assumé** max-w-2xl, pas full-width |
| Alignement catalogue | Left (ok) | **Left assumé**, grille dense |
| Ombres | Partout `shadow-sm` | **Réservées** : `shadow-card` hover, `shadow-soft` elevated |
| Boutons | 5 variants + 3 tailles | **3 variants × 3 tailles** (Primary, Gold, Terracotta) |
| Badges | Décoratifs | **Sémantiques** (couleur = meaning) |
| Motion | Fade-up partout | **1 moment/page**, micro-interactions seulement |
| WhatsApp CTA | Outline gold | **Terracotta fill** (canal principal = accent chaleureux) |
| Admin | Cards identiques | **KPIs colorés par sens** (amber/indigo/emerald/night) |

---

## 9. PLAN D'IMPLÉMENTATION (ordre)

1. **globals.css** — Nouveaux tokens (couleurs, typo, spacing, composants)
2. **Layout storefront** — Header, Footer, container-page
3. **Home page** — Hero, piliers, catégories, sélection, CTA WhatsApp
4. **ProductCard** — Image, badges sémantiques, prix mono, bouton +
5. **Catalogue** — Search, filtres pills, grille responsive
6. **Panier** — Récapitulatif, formulaire, CTA terracotta WhatsApp
7. **Admin layout** — Sidebar, topbar, KPIs cards colorées
8. **Admin pages** — OrdersBoard, ProductsManager, CategoriesManager
9. **Vérification browser** — Responsive, motion, accessibilité