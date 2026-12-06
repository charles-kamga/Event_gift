# AGENTS.md — Règles & Contexte Projet (« Event Gift — Ton cadeau sur mesure »)

Ce dépôt contient l'architecture et l'application e-commerce **Event Gift — Ton cadeau sur mesure** de **Dr KENGNE F. Ange** : vente en ligne d'électroménager, d'appareils électroniques et de **cadeaux d'événements sur mesure** (mariages, anniversaires, naissances, crémaillères, diplômes, fêtes) au Cameroun (siège à **Yaoundé**, `+237`, devise entière `FCFA / XAF`), avec **emballage cadeau matriciel sur mesure**, **livraison Yaoundé & hors-ville**, règlement par **dépôt privé Orange Money / MTN MoMo + preuve de reçu** (ou **Notch Pay** via `PaymentGatewayPort`) et **facturation PDF à la volée**.

## 1. Sources de Vérité Obligatoires

Avant toute création ou modification de schéma SQL, de route serveur ou d'interface, consulter :
- Cahier des charges & règles métier (`REQ-F-*`, `RG-*`, `AMB-*`) : `docs/architecture/01-CAHIER-DES-CHARGES-ET-TRACABILITE.md`
- Dossier d'architecture & diagrammes UML/C4 (`DIAG-01` à `DIAG-09`) : `docs/architecture/02-DOSSIER-ARCHITECTURE-ARC42-ET-UML.md`
- Sécurité OWASP ASVS L2, Supabase RLS & tests : `docs/architecture/03-SECURITE-QUALITE-ET-MISE-EN-PRODUCTION.md`
- Décisions structurantes (`ADR-0001` à `ADR-0005`) : `docs/architecture/adr/`

## 2. Charte Visuelle & Paramètres Métier V1 Non Négociables

- **Identité & Charte** : **Event Gift — Ton cadeau sur mesure** (administrable dynamiquement dans `store_settings`), Bleu Nuit Royal `#01255F`, Or Prestige `#D2932D`, surface claire `#FAF8F5`, logos transparents dans `public/brand/`, 3 engagements (*Produits au meilleur prix*, *Emballage soigné*, *Livraison partout où vous êtes*).
- **Devise** : `FCFA (XAF)` stockée et calculée exclusivement en entiers (`bigint` SQL / `MoneyXAF`), jamais en nombres flottants.
- **Stocks** : chaque produit possède un stock suivi initialisé à **`10` unités par défaut** (`stock_quantity >= 0`), bloquant automatiquement l'achat à `0`.
- **Emballage cadeau matriciel (`packaging_options` × `products.size_tier`)** : chaque produit possède une dimension (`SMALL | MEDIUM | LARGE`). Le client choisit *Aucun* (`0`), *Standard* (`1 000` / `2 000` / `3 500 XAF`) ou *Premium Prestige + Carte de vœux* (`2 000` / `3 500` / `6 000 XAF`), calculé par le serveur pour chaque article.
- **Livraison (`delivery_zones`) & blocage « Produit Fragile »** : zones Yaoundé (`is_intercity = false` : Retrait `0`, Zone Centrale `2 000`, Périphérie `3 500 XAF`) et hors-ville (`is_intercity = true` : Douala `6 000`, Bafoussam `7 500`, Autres villes `9 000 XAF`). **Invariant critique** : si le panier contient au moins un article `is_fragile = true`, toute zone `is_intercity = true` est bloquée côté UI et rejetée côté serveur.
- **Paiements (`PaymentGatewayPort`)** :
  - **Actif par défaut V1 (`DirectDepositReceiptAdapter`)** : dépôt privé vers les numéros Orange Money / MTN MoMo configurés dans `store_settings`, saisie de référence SMS et/ou capture reçu compressée en `WebP <= 150 Ko`, création à l'état `AWAITING_PAYMENT_VERIFICATION` et validation 1 clic par Dr Kengne dans `/admin` (`PAID`).
  - **Évolutif (`NotchPayAdapter`)** : conservé prêt derrière `PaymentGatewayPort` (`PAYMENT_GATEWAY_MODE=live|sandbox`, webhook `x-notch-signature` HMAC-SHA256).
- **Factures PDF** : générées **à la volée en mémoire** (`pdf-lib` via `InvoiceGeneratorPort` avec emblème officiel) à partir des colonnes *snapshots* immuables (`orders` + `order_items`), uniquement après `PAID`.
- **Administration** : compte unique réservé à **Dr Kengne** (`role = 'owner'` dans `app_metadata`, inscriptions publiques Supabase Auth désactivées).

## 3. Règles Détaillées & Outils Projet

- Architecture modulaire & sobriété : `.agents/rules/architecture-and-modules.md`
- Invariants financiers & sécurité Supabase/Webhooks : `.agents/rules/financial-and-security-invariants.md`
- Versionnement, branches & releases : `.agents/rules/versioning-and-releases.md`
- Compétence métier dédiée au checkout/facturation : `.agents/skills/order-checkout-and-invoicing/SKILL.md`
- Agent d'audit sécurité e-commerce : `.agents/agents/commerce-security-auditor.md`
