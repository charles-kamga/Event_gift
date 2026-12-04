# Dossier Complet de Contexte & Passation (« Handoff ») pour OpenCode

Ce document regroupe **100 % du contexte métier, commercial, visuel, architectural et technique** du projet à jour au **4 décembre 2026**, prêt à être transmis à **OpenCode** pour continuer sans aucune perte d'information.

---

## 1. Identité des Parties & Contexte Commercial

| Élément | Détail |
| :--- | :--- |
| **Chemin du dépôt** | `/home/charles/Documents/Work/Vitrine_M_Kengne(nom_temporaire)` *(alias symlink éventuel : `/home/charles/Projects/Vitrine_M_Kengne(nom_temporaire)`)* |
| **Prestataire** | **Charles KAMGA** — Ingénieur / Développeur Web (`charleskamgapr@gmail.com`, `+237 654 17 57 25`, Yaoundé, Cameroun) |
| **Cliente (Administratrice unique)** | **Dr KENGNE F. Ange** (`+237 97 01 93 99`, Yaoundé, Cameroun) |
| **Recommandation commerciale** | **M. Abdoulaye** *(utilisé pour justifier une remise commerciale dédiée de `-50 000 FCFA` sur le devis)* |
| **Nom commercial retenu** | **Event Gift — Ton cadeau sur mesure** *(initialement « Wedding Gift », élargi à tous les événements à la demande de la cliente ; modifiable dynamiquement dans `/admin`)* |
| **Chiffrage commercial actuel** | Sous-total `350 000 FCFA` − Remise M. Abdoulaye `50 000 FCFA` = **`300 000 FCFA` net** (`50 %` acompte `150 000 FCFA` à la signature / `50 %` solde `150 000 FCFA` à la recette avant branchement domaine & remise accès `/admin`). Forfait annuel dès la 2e année : **`30 000 FCFA / an`** (renouvellement domaine + supervision technique). |
| **Règle contractuelle catalogue** | **C'est Dr Kengne qui remplit et gère elle-même son catalogue** (catégories, produits, prix, stocks, photos) via `/admin` (+ 1 séance de formation incluse). Aucune saisie massive de produits n'est due par le Prestataire. |

> [!CAUTION]
> **RÈGLE STRICTE DE CONFIDENTIALITÉ COMMERCIALE (À RESPECTER PAR TOUT AGENT)**  
> Ne **JAMAIS** mentionner les coûts réels d'infrastructure ni les offres d'hébergement sans frais dans **aucun** fichier du dépôt (`README.md`, `AGENTS.md`, `docs/**`, commentaires de code) ni dans aucun document destiné à la cliente. Toujours justifier les choix d'architecture uniquement par la **performance réseau mobile 3G/4G au Cameroun**, la **sobriété serverless** et la **fiabilité**.

---

## 2. Chronologie Exacte des Spécifications Métier (État Réel du Code au 04/12/2026)

Le projet a connu **3 jalons successifs** (essentiel pour comprendre pourquoi certaines briques existent en réserve dans `src/modules/`) :

1. **Jalon 1 (24–25 nov. 2026) — Socle E-Commerce & Autonomie Catalogue `/admin`** :
   - Extraction de la charte visuelle officielle appréciée par Dr Kengne : **Bleu Nuit Royal `#01255F`**, **Or Prestige `#D2932D`**, fond **Ivoire `#FAF8F5`**, et les 3 engagements (*« Produits au meilleur prix »*, *« Emballage soigné »*, *« Livraison partout où vous êtes »*).
   - Stock initialisé par défaut à **`10` unités** par produit (`stock_quantity >= 0`), blocage d'achat automatique à `0`.
   - Ajout du **CRUD autonome complet des catégories et produits** dans `/admin#produits` avec compression automatique des images côté navigateur en `WebP <= 200 Ko`.
2. **Jalon 2 (26 nov. 2026) — Ouverture aux « Cadeaux d'Événements en Général » (`Event Gift`)** :
   - Retour de Dr Kengne à la lecture du contrat : *« J'apprécie déjà le visuel que vous me proposez [...] Je pense néanmoins à ne pas réduire le site à des cadeaux de mariage mais à des cadeaux d'événement en général »*.
   - Généralisation complète de la vitrine, des filtres (`/catalogue?evenement=1` + alias rétrocompatible `?mariage=1`), des catégories (*Cadeaux d'Événements & Coffrets*), des pastilles d'occasions (*Mariages & Dots, Anniversaires, Naissances & Baptêmes, Crémaillères, Diplômes & Fêtes*) et création des logos PNG transparents `event-gift-*.png` dans `public/brand/`.
3. **Jalon 3 (03 déc. 2026) — Pivot vers le Flux de Commande Directe sur WhatsApp (`20261203000005`)** :
   - **Fonctionnement actif dans le code actuel** :
     - Le site établit la sélection d'articles et recalcule côté serveur le **total exact des articles en entiers `FCFA` (hors emballage et livraison)**.
     - Sur `/commande` ([checkout-form.tsx](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/app/%28storefront%29/commande/checkout-form.tsx)), le client saisit uniquement son **nom**, son **téléphone camerounais (`+237...`)** et une **note optionnelle** (quartier souhaité, emballage souhaité, disponibilité).
     - `POST /api/checkout` appelle `createWhatsAppOrder` ([ordering.service.ts](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/modules/ordering/ordering.service.ts)) : décrémente atomiquement le stock, enregistre la trace de commande dans `/admin` à l'état `PENDING_PAYMENT` (*« En attente sur WhatsApp »*) avec un jeton secret `tracking_token` (seul `SHA-256(token)` est stocké en base), et renvoie une URL **`https://wa.me/237...` pré-remplie** vers le WhatsApp de Dr Kengne contenant la liste détaillée, le total `FCFA` et le lien `/suivi/[token]`.
     - Le règlement, les frais éventuels d'emballage/livraison et la remise se finalisent directement sur WhatsApp avec Dr Kengne, qui valide ensuite l'avancement dans `/admin#commandes` (`PAID` → `IN_PREPARATION` → `READY_TO_SHIP` → `SHIPPED` → `DELIVERED`, ou `CANCELLED` avec remise en stock automatique).
     - La route `/api/invoices/[token]/pdf` renvoie désormais volontairement **`HTTP 410 Gone`** ([route.ts](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/app/api/invoices/%5Btoken%5D/pdf/route.ts)), tandis que les adaptateurs `PaymentGatewayPort` (`NotchPayAdapter`, `DirectDepositReceiptAdapter`) et `PdfLibInvoiceGenerator` restent conservés dans `src/modules/` pour évolution future sur devis.

---

## 3. Environnement Technique & Commandes

- **OS** : Linux
- **Runtime & Gestionnaire de paquets** : `Node.js v22.23.1` + **`npm` (`10.9.8`) uniquement** (`pnpm` et `bun` ne sont **pas** installés).
- **Stack** :
  - `Next.js 15.5.29` (App Router, Server Components + Server Actions)
  - `React 19.1` + `TypeScript 5.8` (`strict: true`)
  - `Tailwind CSS v4` (`@tailwindcss/postcss`) + `lucide-react`
  - `Supabase` (`@supabase/supabase-js`, `@supabase/ssr`) — PostgreSQL + Auth + Storage + politiques `RLS`
  - `Zod 3.24` (validation stricte `.strip()`) + `Vitest 3.2` (tests unitaires et d'intégration)
- **Mode développement sans Supabase distant** : si `NEXT_PUBLIC_SUPABASE_URL` n'est pas configuré (`.env.local` absent), le dépôt bascule automatiquement en développement sur un magasin JSON local persistant (`.local-data/store-v2.json` via [local-store.ts](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/shared/data/local-store.ts)) et prévisualise `/admin` en mode `local-dev-preview`. En `NODE_ENV=production`, ce repli local est verrouillé (`assertLocalFallbackAllowed` lève une erreur).
- **Commandes de vérification (toutes au vert au 04/12/2026 : `22/22` tests PASS)** :
  ```bash
  npm run dev        # Serveur local sur http://localhost:3000
  npm run typecheck  # tsc --noEmit
  npm test           # vitest run (3 fichiers, 22 tests)
  npm run build      # Build de production Next.js 15
  ```

---

## 4. Architecture Modulaire & Cartographie du Dépôt

```text
Vitrine_M_Kengne(nom_temporaire)/
├── AGENTS.md                                 # Règles globales lues automatiquement par OpenCode (à resynchroniser avec le Jalon 3 WhatsApp, voir §6)
├── .env.example                              # Variables Supabase, URL publique et clés optionnelles NotchPay
├── next.config.ts                            # Headers sécurité + Content-Security-Policy stricte
├── vercel.json                               # Cron quotidien sur /api/health
├── public/brand/                             # Logos PNG détourés transparents (event-gift-*.png + wedding-gift-*.png)
├── Modelisation/                             # 8 captures d'écran récentes du flux mis à jour (03/12/2026)
├── docs/
│   ├── 00-GUIDE-PEDAGOGIQUE-ARCHITECTURE-ET-UML.md
│   └── architecture/
│       ├── 01-CAHIER-DES-CHARGES-ET-TRACABILITE.md
│       ├── 02-DOSSIER-ARCHITECTURE-ARC42-ET-UML.md   # DIAG-01 à DIAG-09 (Mermaid validés)
│       ├── 03-SECURITE-QUALITE-ET-MISE-EN-PRODUCTION.md
│       └── adr/ADR-0001..0005.md
├── .agents/
│   ├── rules/                                # architecture-and-modules.md, financial-and-security-invariants.md
│   ├── skills/order-checkout-and-invoicing/  # SKILL.md métier
│   └── agents/commerce-security-auditor.md   # Grille d'audit sécurité e-commerce
├── supabase/
│   ├── seed.sql                              # Paramètres Event Gift, 3 catégories, grille 3x2, 6 zones, 8 produits phares
│   └── migrations/
│       ├── 20261125000001_initial_schema.sql                       # 9 tables public + RLS owner + RPC stock
│       ├── 20261125000002_atomic_transactions_and_storage.sql      # Séquences CMD/FAC, RPC atomiques, bucket product-images
│       ├── 20261125000003_wedding_gift_matrix_intercity_receipt.sql# size_tier, is_fragile, is_intercity, bucket payment-receipts
│       ├── 20261127000004_event_gifts_generalization.sql           # Passage Event Gift & cadeaux d'événements
│       └── 20261203000005_whatsapp_order_flow.sql                  # Rend delivery_zone_id nullable pour commandes WhatsApp
├── src/
│   ├── middleware.ts                         # Protection SSR /admin via supabase.auth.getUser() + app_metadata.role === 'owner'
│   ├── app/
│   │   ├── (storefront)/                     # /, /catalogue, /produit/[slug], /panier, /commande, /suivi/[token]
│   │   ├── admin/                            # /admin (Dashboard 4 onglets) & /admin/login
│   │   └── api/                              # /api/checkout, /api/orders/[token], /api/invoices/[token]/pdf (410), /api/webhooks/payment, /api/health
│   ├── components/
│   │   ├── storefront/                       # StorefrontHeader, StorefrontFooter, ProductCard, ProductVisual, AddToCartButton
│   │   └── admin/                            # AdminDashboardClient, CategoriesManagerPanel, ProductsManager, OrdersFulfillmentBoard, ServicesPricingManager, StoreSettingsForm, ImageWebpUploader
│   ├── modules/                              # Tous protégés par `import 'server-only'` (sauf Server Actions `'use server'` & schémas Zod purs)
│   │   ├── catalog/catalog.service.ts        # Cache ISR taggé `catalog` + filtres eventGiftOnly / weddingOnly / search
│   │   ├── ordering/                         # checkout.schema.ts, ordering.service.ts (createWhatsAppOrder, suivi token)
│   │   ├── admin/                            # admin-auth.ts, admin-schemas.ts, admin.service.ts, admin.actions.ts
│   │   ├── payment/                          # PaymentGatewayPort, direct-deposit-receipt.adapter.ts, notchpay.adapter.ts
│   │   └── invoicing/                        # pdf-lib-invoice.generator.ts, notification.port.ts
│   └── shared/
│       ├── domain/                           # money-xaf.ts, phone-cm.ts, order-state.ts, packaging-matrix.ts
│       ├── data/                             # seed-data.ts, local-store.ts, repository.ts
│       ├── security/                         # crypto.ts (SHA-256 tokens), rate-limit.ts, webp.ts (magic bytes RIFF/WEBP)
│       ├── cart/cart-context.tsx             # Panier client React + localStorage
│       └── whatsapp/links.ts                 # Génération messages & liens wa.me
└── tests/
    ├── domain.test.ts                        # MoneyXAF, PhoneNumberCM, transitions d'états, matrice 3x2
    ├── admin-security.test.ts                # Garde UNAUTHORIZED_OWNER, CRUD catégories/produits, filtre eventGiftOnly
    └── checkout-and-security.test.ts         # Flux WhatsApp RG-01, stock concurrent RG-05, confidentialité RG-08, 410 PDF
```

---

## 5. Invariants Non Négociables (À Préserver Toujours)

1. **Zéro flottant sur la monnaie (`RG-02`)** : tous les montants `FCFA / XAF` sont des entiers stricts (`bigint` SQL, `MoneyXAF` côté TS).
2. **Zéro confiance envers le client (`RG-01`)** : `checkoutSchema` (`.strip()`) ignore tout prix envoyé par le navigateur ; le serveur relit les produits actifs en base et recalcule le total.
3. **Stock atomique & initialisé à `10` (`RG-05`)** : contrainte `CHECK (stock_quantity >= 0)`, réservation verrouillée par ordre croissant de `product_id` (anti-deadlock), et restitution atomique une seule fois (`stock_released`) en cas d'annulation (`CANCELLED` / `PAYMENT_FAILED`).
4. **Confidentialité des commandes invités (`RG-08`, `ADR-0002`)** : aucun accès public par `id` ou `order_number` ; seul un `tracking_token` aléatoire 32 octets (`64` caractères hex) hashé en `SHA-256` (`tracking_token_hash`) donne accès à `/suivi/[token]`.
5. **Sécurité Supabase `RLS` & Compte Unique (`ADR-0005`)** : `RLS` activé sur 100 % des tables `public` ; rôle vérifié uniquement via `(auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'` avec `TO authenticated` et `supabase.auth.getUser()` côté serveur (jamais `user_metadata` ni `getSession()`).

---

## 6. Points d'Attention & Backlog Prêt à Traiter dans OpenCode

Voici les points identifiés lors de notre audit qui **s'appliquent toujours à l'état actuel du code (04/12/2026)** et qu'OpenCode pourra traiter en priorité :

1. **Synchronisation documentaire `AGENTS.md` avec le Jalon 3 WhatsApp** :
   - [AGENTS.md](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/AGENTS.md) et [01-CAHIER-DES-CHARGES-ET-TRACABILITE.md](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/docs/architecture/01-CAHIER-DES-CHARGES-ET-TRACABILITE.md) décrivent encore l'ancien paiement par upload de reçu + facture PDF active, alors que le code du 03/12 utilise le **flux de commande directe vers WhatsApp** (`createWhatsAppOrder` + `/api/invoices` en `410`). Mettre `AGENTS.md` à jour dès l'ouverture dans OpenCode évitera toute confusion.
2. **Cohérence SQL de la RPC `create_order_with_reserved_stock` avec `delivery_zone_id` nullable (`0005`)** :
   - Dans [ordering.service.ts](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/modules/ordering/ordering.service.ts#L273), `deliveryZoneId: fallbackZone?.id ?? ''` passerait une chaîne vide `''` (invalide pour un type `uuid` PostgreSQL) si toutes les zones étaient supprimées. Passer `null` (autorisé par `20261203000005_whatsapp_order_flow.sql`) dans le type et dans [repository.ts](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/shared/data/repository.ts).
3. **Rafraîchissement des prix/disponibilités du panier sur `/commande`** :
   - [commande/page.tsx](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/app/%28storefront%29/commande/page.tsx) ne passe que `storeSettings` à [checkout-form.tsx](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/app/%28storefront%29/commande/checkout-form.tsx), qui affiche `estimatedSubtotalXaf` depuis `localStorage`. Si Dr Kengne modifie un prix ou masque un article dans `/admin` pendant qu'un client a déjà rempli son panier, l'aperçu avant clic affiche l'ancien montant. Passer le catalogue frais à `CheckoutForm` permet d'actualiser l'aperçu en direct et d'avertir si un article n'est plus disponible.
4. **Masquage complet des produits d'une catégorie désactivée (`is_active = false`)** :
   - Quand Dr Kengne masque une catégorie dans [CategoriesManagerPanel.tsx](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/components/admin/CategoriesManagerPanel.tsx), filtrer aussi ses produits dans la politique RLS `products_public_read`, dans [repository.ts](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/shared/data/repository.ts), dans [local-store.ts](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/shared/data/local-store.ts) et dans `createWhatsAppOrder` ([ordering.service.ts](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/modules/ordering/ordering.service.ts#L214-L219)).
5. **Boutons `+` / `-` de stock atomiques & fiabilisation `deleteProduct`** :
   - Remplacer l'écrasement absolu de stock dans `handleQuickStockDelta` ([ProductsManager.tsx](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/components/admin/ProductsManager.tsx#L148-L176)) par un delta atomique côté serveur afin de ne pas écraser les réservations de commandes simultanées.
   - Passer `'owner-ssr'` à `commerceRepo.getProductById` dans [admin.service.ts](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/modules/admin/admin.service.ts#L353-L407) et vérifier l'erreur du fallback `.update({ is_active: false })` dans `deleteProduct` ([repository.ts](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/shared/data/repository.ts#L712-L723)).
6. **Sécurisation SQL de `seed.sql` & Migration `0004` + Petites finitions** :
   - Retirer `DELETE FROM public.products WHERE slug NOT IN (...)` dans [seed.sql](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/supabase/seed.sql#L176-L186) et utiliser `ON CONFLICT (id) DO UPDATE`.
   - Ajouter `AND NOT EXISTS (SELECT 1 FROM public.categories WHERE slug = 'cadeaux-evenements')` dans [20261127000004_event_gifts_generalization.sql](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/supabase/migrations/20261127000004_event_gifts_generalization.sql).
   - Dans [StorefrontHeader.tsx](file:///home/charles/Documents/Work/Vitrine_M_Kengne%28nom_temporaire%29/src/components/storefront/StorefrontHeader.tsx#L55), couper `storeName` avec `/\s+[—–-]\s+|\s*[—–]\s*/` (pour ne pas scinder un nom avec trait d'union comme `E-Shop`), et supporter l'alias `/catalogue?categorie=cadeaux-de-mariage` → `cadeaux-evenements`.

---

## 7. Emplacement des Documents Commerciaux & Médias Hors-Dépôt

Si tu souhaites les copier dans un dossier privé hors Git ou les consulter depuis OpenCode, tous les livrables commerciaux générés se trouvent ici :
- **Devis & Contrat Prêts à Signer :** `/home/charles/.gemini/antigravity/brain/f4545f2c-c82d-4b39-9e5d-a55c8ec7eb32/devis_et_contrat_wedding_gift.md` *(à adapter si besoin pour refléter aussi la simplification WhatsApp du 03/12)*
- **Référentiel Cahier des Charges & Tarification :** `/home/charles/.gemini/antigravity/brain/f4545f2c-c82d-4b39-9e5d-a55c8ec7eb32/synthese_exploitable_cahier_des_charges_et_devis.md`
- **Rapport d'Audit Détaillé :** `/home/charles/.gemini/antigravity/brain/f4545f2c-c82d-4b39-9e5d-a55c8ec7eb32/rapport_audit_systeme_event_gift.md`
- **Captures HD & Logos Détourés :** `/home/charles/.gemini/antigravity/brain/f4545f2c-c82d-4b39-9e5d-a55c8ec7eb32/screenshots/` et `public/brand/`

---
