# 📂 Récapitulatif complet des fichiers visuels du projet

Ce document répertorie tous les fichiers qui gèrent le visuel de l'application Event Gift.

---

## 🎨 1. Design System & CSS Global

### `src/app/globals.css` (1800+ lignes)
**Fichier central du design system**

**Contenu :**
- **@theme (lignes 7-249)** : Design tokens Tailwind CSS v4
  - Couleurs brand : `--color-brand-night` (#01255F), `--color-brand-gold` (#D2932D)
  - Couleurs sémantiques : surface, ink, border, success, warning, error, info
  - Couleurs WhatsApp : `--color-whatsapp` (#25D366)
  - Typographie : font families (Inter, Inter Display, JetBrains Mono), scale, weights, line heights
  - Espacement : scale 4px (0 à 32)
  - Border radius : none à full
  - Shadows : xs à 2xl, plus shadows brand (night/gold)
  - Transitions : durations (instant à slowest), easing functions
  - Z-index scale : base à toast
  - Animations : fade-in/out, slide directions, scale, checkout-modal-in, pulse-soft, shimmer, spin

- **@utility (lignes 252-281)** : Classes utilitaires générées depuis @theme
  - Brand : `bg-brand-night`, `text-brand-night`, `bg-brand-gold`, `text-brand-gold`
  - Ink/Surface : `text-ink`, `text-ink-muted`, `bg-surface`, `bg-surface-muted`
  - Border : `border-border`
  - WhatsApp : `bg-whatsapp`, `bg-whatsapp-hover`
  - Shadows : `shadow-gold-xs`
  - Success : `bg-success`, `text-success`, `bg-success-bg`, `border-success-border`

- **@layer base (lignes 287-423)** : Styles de base
  - Reset CSS, scrollbar personnalisé, focus visible, headings, links, images, form elements

- **Composants CSS (lignes 429-768)** :
  - **Buttons** : `.btn`, `.btn-primary`, `.btn-gold`, `.btn-whatsapp`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.btn-success` + variants sm/lg
  - **Inputs** : `.input`, `.input-sm`, `.input-lg`, `.label`, `.input-error`, `.input-hint`
  - **Cards** : `.card`, `.card-elevated`, `.card-interactive`
  - **Badges** : `.badge`, `.badge-primary`, `.badge-gold`, `.badge-success`, `.badge-warning`, `.badge-error`, `.badge-info`, `.badge-neutral`
  - **Containers** : `.container-page`, `.container-narrow`, `.container-wide`
  - **Sections** : `.section`, `.section-sm`, `.section-lg`
  - **Dividers** : `.divider`, `.divider-strong`, `.divider-brand`
  - **Loading** : `.skeleton`, `.skeleton-text`, `.skeleton-text-short`

- **Styles personnalisés produits (lignes 1300-1400)** :
  - `.tier-small`, `.tier-medium`, `.tier-large` (badges taille produit)
  - `.fragile-badge` (indicateur article fragile)
  - `.gift-badge` (badge cadeau événement)
  - `.featured-badge` (badge vedette)

- **Timeline suivi (lignes 1727-1803)** :
  - `.progress-steps`, `.progress-step`, `.progress-step-circle`, `.progress-step-label`

- **Styles admin (lignes 800-1300)** :
  - `.tabs-list`, `.tab-trigger`, `.tab-trigger-active`, `.tab-trigger-inactive`
  - `.empty-state`, `.empty-state-icon`, `.empty-state-title`, `.empty-state-description`
  - `.search-input-wrapper`, `.search-icon`, `.search-input`
  - `.skeleton-card`
  - `.quantity-selector`, `.quantity-btn`, `.quantity-value`
  - `.icon-btn-ghost`
  - `.mobile-drawer-backdrop`, `.mobile-drawer-panel`
  - `.header-scrolled`, `.cart-badge`, `.whatsapp-pulse`
  - `.gradient-hero`, `.hero-orb-gold`, `.hero-orb-night`
  - `.gradient-gold-subtle`
  - `.section-header`, `.section-header-title`, `.section-header-label`, `.section-header-heading`, `.section-header-action`
  - `.card-hover`

---

## 🖼️ 2. Composants Visuels Storefront

### `src/components/storefront/StorefrontHeader.tsx` (288 lignes)
**Header de la boutique avec navigation**

**Fonctionnalités :**
- Barre supérieure avec promesse de marque (top bar bleu nuit)
- Logo dynamique avec parsing du nom de marque
- Navigation desktop avec liens actifs
- Bouton WhatsApp contact
- Badge panier avec compteur
- Lien admin (ShieldCheck)
- Menu mobile responsive avec drawer
- Scroll effect (header-scrolled)
- WhatsApp pulse animation

**Props :** `storeName`, `whatsappPhone`, `logoPath?`

---

### `src/components/storefront/StorefrontFooter.tsx` (134 lignes)
**Footer de la boutique**

**Fonctionnalités :**
- Identité (logo + nom + tagline + localisation)
- Navigation (Accueil, Catalogue, Idées Cadeaux, Panier)
- Section "Comment commander ?" (3 étapes)
- Contact WhatsApp avec numéro
- Lien admin
- Copyright + note de pied de facture

**Props :** `settings: StoreSettingsDTO`

---

### `src/components/storefront/ProductCard.tsx` (155 lignes)
**Carte produit pour affichage en grille**

**Fonctionnalités :**
- Lien vers page détail produit
- ProductVisual (image ou illustration SVG)
- Badges overlay (gift-badge, featured-badge)
- Bouton quick add au hover
- Nom produit avec line-clamp-2
- Badge catégorie + badge tier (small/medium/large)
- Indicateur fragile (fragile-badge)
- Prix en FCFA
- Bouton ajouter au panier avec animation pulse
- État "ajouté au panier" (bg-success + check icon)

**Props :** `product: ProductDTO`

---

### `src/components/storefront/ProductVisual.tsx` (365 lignes)
**Composant visuel des produits avec illustrations SVG premium**

**Fonctionnalités :**
- Résolution thématique (wedding/kitchen/electronics) basée sur nom/catégorie
- 3 illustrations SVG premium :
  - `WeddingGiftSvg` : Cadeau avec ruban doré et nœud
  - `KitchenAppplianceSvg` : Appareil électroménager inox
  - `ElectronicsHomeSvg` : TV/écran avec ambiance tech
- Support image WebP si imagePath fourni
- 3 aspects : card (4/3), detail (responsive), square
- Badge catégorie en overlay sur illustration
- Lazy loading sauf priority

**Props :** `name`, `imagePath`, `categorySlug?`, `categoryName?`, `isWeddingGift?`, `aspect?`, `priority?`, `className?`

---

### `src/components/storefront/AddToCartPanel.tsx` (194 lignes)
**Panneau d'ajout au panier avec sélecteur de quantité**

**Fonctionnalités :**
- Sélecteur quantité (1 à 50) avec boutons +/- et affichage in-cart
- Sous-total dynamique
- Bouton "Ajouter au panier" avec état success (bg-success)
- Bouton "Commander maintenant" (gold avec arrow)
- Message de confirmation avec lien vers panier
- Animation de succès (2200ms)

**Props :** `product: ProductDTO`

---

### `src/components/storefront/CheckoutModal.tsx` (257 lignes)
**Modal de checkout avec formulaire de commande**

**Fonctionnalités :**
- Header avec icône WhatsApp + compteur articles
- Liste des articles du panier
- Sous-total des articles (bg-brand-night)
- Info badges (emballage, livraison)
- Formulaire nom client (required, 2-120 caractères)
- Bouton submit WhatsApp avec loading state
- Messages d'erreur
- Trust indicators (paiement sécurisé, livraison garantie)
- Animation checkout-modal-in
- Escape key pour fermer
- Prevention body scroll quand ouvert
- Idempotency key

**Props :** `open: boolean`, `onClose: () => void`

---

### `src/components/storefront/ShareButtons.tsx` (135 lignes)
**Boutons de partage social**

**Fonctionnalités :**
- Bouton copier lien (clipboard API + fallback textarea)
- État copié avec feedback (Check + text-success)
- Bouton partager sur WhatsApp
- Bouton poser question au vendeur sur WhatsApp
- Animation de succès (2500ms)

**Props :** `storeName`, `whatsappPhone`, `productName`, `unitPriceXaf`, `productUrl`

---

### `src/components/storefront/ReceiptWebpUploader.tsx` (236 lignes)
**Upload de reçu Mobile Money avec compression WebP**

**Fonctionnalités :**
- Compression automatique WebP ≤ 150 Ko
- Redimensionnement progressif (max 1280px)
- Steps qualité : [0.85, 0.76, 0.66, 0.56, 0.46, 0.36, 0.26]
- Aperçu image uploadée
- Affichage taille finale en Ko
- États : compressing, error, success
- Validation type image (jpeg/png/webp/avif)

**Props :** `value: string | null`, `onChange: (dataUrl: string | null) => void`, `disabled?`

---

## 🛠️ 3. Composants Visuels Admin

### `src/components/admin/AdminNavShell.tsx` (237 lignes)
**Navigation admin avec sidebar desktop et mobile**

**Fonctionnalités :**
- Sidebar desktop sticky avec header brand
- Navigation items (Commandes, Produits, Services, Boutique)
- Active state basé sur hash URL
- Badge compteur pour commandes en attente
- Footer sidebar : compte connecté, lien vitrine, déconnexion
- Header mobile avec hamburger menu
- Banner preview mode local
- Form signOutAdminAction

**Props :** `session: AdminSession | null`, `storeName`, `children`

---

### `src/components/admin/AdminDashboardClient.tsx` (263 lignes)
**Dashboard admin avec KPIs et tabs**

**Fonctionnalités :**
- Header avec store name + storage backend badge
- 4 KPI cards :
  - En attente WhatsApp (highlight si >0)
  - Chiffre d'affaires encaissé
  - Produits actifs
  - Cadeaux à emballer
- Navigation tabs avec hash-based routing
- 4 panels : OrdersFulfillmentBoard, ProductsManager, ServicesPricingManager, StoreSettingsForm
- Animation fade-in + slide-up

**Props :** `data: AdminDashboardData`

---

### `src/components/admin/AdminLoginForm.tsx` (230 lignes)
**Formulaire de connexion admin**

**Fonctionnalités :**
- Logo emblème + nom boutique
- Header verrouillé (Lock icon)
- Formulaire email/password
- Validation Supabase Auth
- Vérification role = 'owner' dans app_metadata
- 3 états :
  - Supabase configuré : formulaire normal
  - Production non configuré : alerte
  - Dev local : banner preview + lien direct
- Lien retour vitrine

**Props :** `storeName`, `supabaseConfigured`, `isProduction`

---

### `src/components/admin/OrdersFulfillmentBoard.tsx` (400+ lignes)
**Tableau de suivi des commandes**

**Fonctionnalités :**
- Filtres : all, awaiting_whatsapp, confirmed, delivered, cancelled
- Search par numéro, nom, téléphone, message
- Cartes commande avec :
  - Header : numéro, badge status, date, montant
  - Info client : nom, téléphone, destinataire
  - Liste articles avec badges (tier, fragile)
  - Actions : boutons transition de statut
  - Lien WhatsApp client
  - Badge fragile si articles fragiles
- Transition buttons avec loading state
- Feedback success/error
- Formatage date/heure fr-FR

**Props :** `initialOrders: AdminOrderDTO[]`

---

### `src/components/admin/ProductsManager.tsx` (1000+ lignes)
**Gestion des produits (CRUD)**

**Fonctionnalités :**
- Tableau produits avec filtres
- Modal création/édition produit
- Upload image WebP
- Sélecteur catégorie
- Toggle wedding gift, featured, fragile
- Sélecteur size tier
- Prix en FCFA
- Actions : créer, modifier, supprimer

**Props :** `initialProducts`, `categories`

---

### `src/components/admin/ServicesPricingManager.tsx` (600+ lignes)
**Gestion emballage et livraison**

**Fonctionnalités :**
- Deux sections : Packaging Options, Delivery Zones
- Packaging : nom, prix par tier (small/medium/large)
- Delivery : nom, prix, is_intercity (Yaoundé/hors-ville)
- Toggle fragile blocking
- CRUD complet

**Props :** `initialPackagingOptions`, `initialDeliveryZones`

---

### `src/components/admin/StoreSettingsForm.tsx` (300+ lignes)
**Configuration boutique**

**Fonctionnalités :**
- Nom boutique, tagline, ville
- Téléphone WhatsApp
- Logo upload
- Note pied de facture
- Comptes MoMo (Orange Money, MTN MoMo)
- Validation champs

**Props :** `initialSettings: StoreSettingsDTO`

---

### `src/components/admin/CategoriesManagerPanel.tsx` (200+ lignes)
**Gestion catégories**

**Fonctionnalités :**
- Liste catégories
- Création/édition nom, slug, description
- CRUD complet

---

### `src/components/admin/ImageWebpUploader.tsx` (200+ lignes)
**Upload images produits WebP**

**Fonctionnalités :**
- Compression WebP
- Aperçu image
- Drag & drop
- Validation taille/format

---

## 📄 4. Pages avec Visuel

### `src/app/layout.tsx` (57 lignes)
**Layout racine**

**Contenu :**
- Metadata (title, description, icons, OpenGraph)
- Viewport settings
- CartProvider wrapper
- HTML lang="fr" avec body class

---

### `src/app/(storefront)/layout.tsx` (25 lignes)
**Layout storefront**

**Contenu :**
- StorefrontHeader
- Main content area
- StorefrontFooter
- Fetch settings via getCachedStoreSettings

---

### `src/app/(storefront)/page.tsx` (423 lignes)
**Page d'accueil**

**Sections :**
- Hero section avec gradient et SVG cadeau
- Trust indicators (3 cartes)
- How it works (3 étapes visuel + mobile)
- Categories grid
- Featured products grid
- CTA WhatsApp section
- Empty states

---

### `src/app/(storefront)/catalogue/page.tsx` (200+ lignes)
**Page catalogue**

**Contenu :**
- Filtres catégories
- Toggle wedding gift
- Grille produits
- Pagination
- Empty state

---

### `src/app/(storefront)/produit/[slug]/page.tsx` (350+ lignes)
**Page détail produit**

**Contenu :**
- ProductVisual (detail aspect)
- Badges (gift, featured, fragile)
- Prix + description
- AddToCartPanel
- ShareButtons
- Breadcrumbs

---

### `src/app/(storefront)/panier/page.tsx` (50 lignes)
**Page panier wrapper**

**Contenu :**
- CartView component
- Page layout simple

---

### `src/app/(storefront)/panier/cart-view.tsx` (346 lignes)
**Vue panier**

**Contenu :**
- Liste articles avec quantité (remove/update)
- Skeleton loading
- Empty state
- Sidebar récapitulatif
- Info emballage/livraison
- Bouton commander WhatsApp
- CheckoutModal

---

### `src/app/(storefront)/suivi/[token]/order-tracking-client.tsx` (408 lignes)
**Page suivi de commande**

**Contenu :**
- Header commande + badge status
- Bouton WhatsApp primary
- Timeline visuelle (progress-steps)
- Liste articles
- Totaux (articles, emballage, livraison)
- Message cadeau
- Coordonnées client
- Info livraison
- Lien facture PDF (si paid)

---

### `src/app/admin/page.tsx` (50 lignes)
**Page admin wrapper**

**Contenu :**
- AdminNavShell
- AdminDashboardClient

---

### `src/app/admin/login/page.tsx` (40 lignes)
**Page login admin**

**Contenu :**
- AdminLoginForm
- Fetch settings + config

---

### `src/app/admin/layout.tsx` (30 lignes)
**Layout admin**

**Contenu :**
- Simple wrapper
- AdminNavShell

---

## 🖼️ 5. Ressources Statiques

### `public/brand/`
**Logos et emblèmes**

- `event-gift-logo-transparent.png`
- `event-gift-emblem-transparent.png`
- `event-gift-favicon-transparent.png`
- `wedding-gift-logo-transparent.png`
- `wedding-gift-emblem-transparent.png`
- `wedding-gift-wordmark-transparent.png`
- `wedding-gift-favicon-transparent.png`

### `public/products/`
**Images produits WebP**

- `blender-haute-puissance.webp`
- `ecouteurs-sans-fil.webp`
- `televiseur-smart-led.webp`
- `laptop-pro.webp`
- `smartphone-128go.webp`
- `machine-cafe-expresso.webp`
- `refrigerateur-double-porte.webp`
- `air-fryer-xxl.webp`
- `CREDITS.md`

---

## 📋 6. Fichiers de Configuration

### `package.json`
**Dépendances**

- Tailwind CSS v4
- Next.js 15
- lucide-react (icônes)
- pdf-lib (factures)
- Supabase

### `next.config.ts`
**Configuration Next.js**

### `tsconfig.json`
**Configuration TypeScript**

---

## 📊 Statistiques

- **Total fichiers visuels** : 37
- **Lignes CSS globales** : 1800+
- **Composants React** : 21
- **Pages** : 9
- **Illustrations SVG** : 3 (premium)
- **Classes CSS personnalisées** : 60+

---

## 🔍 Notes

1. **Tailwind CSS v4** : Utilise `@theme` pour les tokens + `@utility` pour les classes générées
2. **Design system complet** : Couleurs, typographie, espacement, shadows, animations
3. **Responsive** : Mobile-first avec breakpoints sm/md/lg/xl/2xl
4. **Accessibilité** : ARIA labels, focus visible, reduced motion
5. **Performance** : Lazy loading images, skeleton states, animations CSS
