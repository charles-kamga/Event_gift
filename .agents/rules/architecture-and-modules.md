# Règles d'Architecture Modulaire & Sobriété d'Exécution

## 1. Monolithe Modulaire Strict (`ADR-0001`)

Tout le code applicatif `Next.js (TypeScript strict)` doit respecter la séparation suivante :

- `src/app/` : uniquement le routage Next.js App Router, les composants React, la validation d'entrée de surface et l'appel aux cas d'usage de `src/modules/`. Aucune requête SQL directe ni logique de tarification dans `src/app/`.
- `src/modules/catalog/` : lecture/écriture de `store_settings`, `categories`, `products` (stock défaut `10`), `packaging_options` et `delivery_zones`.
- `src/modules/ordering/` : validation du panier, réservation/décrémentation atomique du stock, recalcul serveur des montants `XAF`, écriture des *snapshots* et machine à états de la commande (`DIAG-08`).
- `src/modules/payment/` : interface `PaymentGatewayPort` et ses adaptateurs (`SandboxMobileMoneyAdapter`, `CameroonAggregatorAdapter` pour Orange Money & MTN MoMo).
- `src/modules/invoicing/` : interface `InvoiceGeneratorPort` (`pdf-lib` en mémoire) et `NotificationPort` (envoi e-mail et génération de lien de partage WhatsApp `wa.me`).
- `src/modules/admin/` : opérations d'administration réservées au rôle `owner` (Dr Kengne).
- `src/shared/` : Value Objects purs (`MoneyXAF`, `PhoneNumberCM`), schémas partagés et clients techniques Supabase SSR.

## 2. Frontière Serveur (`server-only`)

1. Chaque fichier de `src/modules/**` accédant à Supabase, aux variables secrètes ou aux adaptateurs externes doit débuter par `import 'server-only';`.
2. Les composants clients (`'use client'`) ne reçoivent que des DTO minimaux sérialisables (jamais `tracking_token_hash` ni clés internes).

## 3. Sobriété Média, Cache & Disponibilité

1. **Catalogue mis en cache (`ISR` / `revalidateTag('catalog')`)** : éviter les requêtes SQL répétitives à chaque ouverture d'un lien produit partagé sur WhatsApp ; invalider le tag `catalog` uniquement lors d'une modification admin ou d'un épuisement de stock.
2. **Photos produits légères** : convertir et compresser les visuels en `WebP` (`<= 200 Ko`) avant upload vers le bucket public `product-images`, avec en-têtes `Cache-Control` longs.
3. **Zéro stockage PDF persistant** : générer les factures PDF à la demande en mémoire (`Uint8Array`) depuis les colonnes *snapshots* SQL immuables (`ADR-0004`).
4. **Sonde de santé (`/api/health`)** : maintenir une route légère vérifiant la connectivité PostgreSQL (`SELECT 1`), appelée par tâche planifiée quotidienne.
