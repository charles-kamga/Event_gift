# Changelog

Toutes les modifications notables de ce projet sont documentées dans ce fichier.
Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le versionnement respecte [Semantic Versioning](https://semver.org/lang/fr/).

## [1.4.0] - 2026-12-25

### Ajouté
- **Panier & Emballage (`CartItemSpotlight`)** : mise en scène unitaire des articles du panier avec aperçu dynamique en arrière-plan du motif d'emballage sélectionné.

### Modifié
- **Identité commerciale (`ELECTROLUX`)** : remplacement intégral de l'ancienne appellation par **`ELECTROLUX`** sur l'ensemble de la vitrine, de la console `/admin`, des messages WhatsApp, des notifications e-mail Brevo, des reçus PDF (`pdf-lib`), des métadonnées SEO/OpenGraph, des cookies de session (`electrolux_admin_session`) et des visuels officiels (`public/brand/electrolux-*.png`).

### Migrations Supabase associées
- `20261224000001_rebrand_electrolux.sql` : mise à jour des valeurs par défaut et migration idempotente de `public.store_settings` vers `ELECTROLUX`.

## [1.3.0] - 2026-12-06

### Ajouté
- **Emballage & Motifs** : sélection de motif visuel par article (`ItemPackagingPicker`, `packaging-motifs.ts`, visuels dans `public/packaging/`) avec taille d'emballage imposée automatiquement selon le gabarit réel de chaque produit.
- **Livraison dans le panier** : sélecteur Oui/Non pour la livraison dans `CartDrawer` et `CartView` avant la redirection vers WhatsApp.
- **Reçu PDF (`/suivi/[token]`)** : saisie des frais de livraison convenus en plus des montants d'emballage par produit et des deux numéros Mobile Money pour générer le reçu PDF avec le total exact.

### Migrations Supabase associées
- `20261206000001_per_item_packaging_motif.sql` : ajout du motif d'emballage par ligne de commande et de l'option de livraison.

## [1.2.0] - 2026-12-06

### Ajouté
- **Catalogue** : enrichissement avec 6 nouveaux produits et leurs visuels `WebP` libres de droits (`public/products/`, `seed-data.ts`, `seed.sql`).
- **Configuration WhatsApp** : numéro du service client pilotable dynamiquement via `WHATSAPP_PHONE` dans `.env` (`.env.example`, `phone-cm.ts`, `repository.ts`).
- **Facturation & Suivi (`/suivi/[token]`)** : génération et téléchargement du reçu PDF (`pdf-lib`) à partir des deux numéros Mobile Money (réception et envoi) via `ReceiptPdfGenerator` et `/api/invoices/[token]/pdf`.

### Modifié
- **Parcours de commande** : suppression des mentions de paiement en ligne afin de finaliser toute commande après échange sur WhatsApp.
- **Sécurité `/suivi/[token]`** : exigence du mot de passe administrateur à chaque ouverture via `RecapGate` (sans session persistante).

### Migrations Supabase associées
- Aucune nouvelle migration SQL (données de démonstration mises à jour dans `supabase/seed.sql`).

## [1.1.0] - 2026-12-06

### Ajouté
- **Storefront** : tiroir panier latéral (`CartDrawer`), barre d'achat mobile (`MobileCartBar`), panneau d'achat produit (`ProductPurchasePanel`), affichage prix (`PriceDisplay`), catalogue interactif (`CatalogueClient`) et recherche produit (`product-search.ts`).
- **Administration** : nouvelle console d'administration modulaire (`AdminShell`, `CategoriesManager`, `OrdersBoard`, `ProductsManager`, `ServicesManager`, `StoreSettingsForm`, `WebpUploader`).
- **Gouvernance & CI** : mise en place du workflow GitHub Actions (`.github/workflows/ci.yml`) pour `typecheck`, tests Vitest et build Next.js.

### Modifié
- Refonte complète de l'identité visuelle **Event Gift — Ton cadeau sur mesure** (`globals.css`, `layout.tsx`, `SiteHeader`, `SiteFooter`, `ProductCard`, `CartView` et `DESIGN_PLAN.md`).
- Amélioration de l'authentification admin (`admin-auth.ts`, session cookie + fallback middleware).

### Migrations Supabase associées
- `20261125000001_initial_schema.sql` → `20261204000002_orders_customer_phone_nullable.sql` (socle V1 complet).

## [1.0.0] - 2026-11-25

### Ajouté
- Socle initial e-commerce Next.js 15 + Supabase (catalogue, panier invité, emballage matriciel, livraison Yaoundé/inter-villes, paiement dépôt direct / `PaymentGatewayPort`, génération de facture PDF `pdf-lib`).
