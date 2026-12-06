# Changelog

Toutes les modifications notables de ce projet sont documentées dans ce fichier.
Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le versionnement respecte [Semantic Versioning](https://semver.org/lang/fr/).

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
