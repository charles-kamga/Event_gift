# Invariants Financiers, Sécurité Supabase & Webhooks Mobile Money

Ces règles appliquent `RG-01` à `RG-08`, `ADR-0002` à `ADR-0005` et **OWASP ASVS 5.0.0 Niveau 2**. Aucune exception n'est permise.

## 1. Intégrité des Montants & Stocks (`RG-01` à `RG-05`)

1. **Server Actions = Endpoints publics non fiables** : ne jamais accepter un prix unitaire, un frais d'emballage, un frais de livraison Yaoundé ou un total provenant du client. Toujours relire les tarifs actifs en base PostgreSQL et recalculer côté serveur.
2. **Entiers `XAF` uniquement** : utiliser `bigint` en SQL et des entiers sûrs validés (`Number.isSafeInteger(x) && x >= 0` ou `bigint`) via `MoneyXAF`. Interdiction de tout calcul flottant sur les prix.
3. **Snapshots obligatoires** : lors de la création dans `orders` et `order_items`, copier `product_name_snapshot`, `unit_price_xaf`, `packaging_fee_xaf` et `delivery_fee_xaf` afin qu'aucune modification ultérieure du catalogue n'altère les factures émises.
4. **Stock atomique** : décrémenter `products.stock_quantity` dans une opération SQL atomique vérifiant `stock_quantity >= requested_quantity` (`CHECK (stock_quantity >= 0)`). Restituer le stock si le paiement passe à `PAYMENT_FAILED` ou `CANCELLED`.

## 2. Sécurité Commandes Invités & Factures (`RG-08`, `ADR-0002`)

1. Générer à chaque commande un `tracking_token` cryptographique aléatoire d'au moins 32 octets (`crypto.randomBytes(32).toString('hex')`).
2. Stocker **uniquement** son condensat `SHA-256` (`tracking_token_hash`) dans `orders`.
3. Interdire toute route publique de consultation de commande ou de téléchargement PDF indexée par `id` ou `order_number` seul (prévention stricte BOLA / IDOR).

## 3. Sécurité Supabase & PostgreSQL (`ADR-0005`)

1. Activer `ROW LEVEL SECURITY` (`RLS`) sur **100 %** des tables du schéma `public` dès leur migration de création, et créer les index sur toutes les clés étrangères.
2. Désactiver l'inscription publique (`enable_signup = false`) : seule **Dr Kengne** dispose d'un compte administrateur.
3. Stocker et vérifier le rôle `'owner'` exclusivement dans `app_metadata` (`(auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'` avec clause `TO authenticated`). Ne **jamais** utiliser `user_metadata` ni `auth.role()` pour l'autorisation.
4. Côté serveur Next.js (`@supabase/ssr`), vérifier l'authentification admin avec `supabase.auth.getClaims()` ou `supabase.auth.getUser()` — jamais `getSession()` seul.
5. Aucun secret (`SUPABASE_SECRET_KEY`, clés Mobile Money, secret HMAC, clé SMTP/Email) ne doit porter le préfixe `NEXT_PUBLIC_`.

## 4. Sécurité Paiements Orange Money & MTN Mobile Money via Notch Pay (`RG-06`, `ADR-0003`)

1. Sur `/api/webhooks/payment`, lire impérativement le **corps brut** de la requête (`await request.text()`) **avant** tout `JSON.parse` afin de vérifier l'en-tête **`x-notch-signature`** en `HMAC-SHA256` avec `NOTCHPAY_HASH_KEY` et `crypto.timingSafeEqual`.
2. Les frais de transaction Notch Pay sont **inclus dans le prix affiché** par défaut : ne jamais ajouter de surcharge cachée côté code ; toute bascule future vers des frais payés par le client se pilote depuis les paramètres du compte marchand Notch Pay.
3. Garantir l'idempotence via contrainte `UNIQUE` sur `provider_reference` et `idempotency_key` : un webhook reçu deux fois doit répondre `200 OK` sans retraiter la commande.
