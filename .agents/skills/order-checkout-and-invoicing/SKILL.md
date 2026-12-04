---
name: order-checkout-and-invoicing
description: >-
  Implémente, modifie ou vérifie le flux critique de commande invité de la boutique
  Dr Kengne : sélection d'articles (stock défaut 10), options secondaires (emballage
  cadeau et livraison à Yaoundé), paiement Orange Money / MTN Mobile Money via
  PaymentGatewayPort et génération de facture PDF à la volée avec pdf-lib.
---

# Tunnel de Commande, Options Secondaires, Mobile Money & Facturation PDF

Utiliser cette compétence dès qu'une tâche touche à `src/modules/ordering/`, `src/modules/payment/`, `src/modules/invoicing/`, au webhook `/api/webhooks/payment` ou à la route `/api/invoices/[token]/pdf`.

---

## Procédure d'Implémentation Pas-à-Pas

### Étape 1 : Valider et Tarifer Côté Serveur (`ordering`)
1. Valider la charge utile avec **Zod** : liste `{ productId, quantity >= 1 }`, `packagingOptionId` optionnel, `deliveryZoneId` (zones de Yaoundé ou retrait), coordonnées client (`+237...`), opérateur (`ORANGE_MONEY` | `MTN_MOMO`), `idempotencyKey`.
2. Lire en base `products`, `packaging_options` et `delivery_zones` actifs. Ignorer tout prix transmis par le client.
3. Calculer avec `MoneyXAF` :
   - `subtotal_xaf = sum(unit_price_xaf * quantity)`
   - `total_xaf = subtotal_xaf + packaging_fee_xaf + delivery_fee_xaf`
4. Dans une transaction SQL atomique :
   - Vérifier et décrémenter `stock_quantity` pour chaque produit (`stock_quantity >= quantity`) ;
   - Générer `order_number` lisible (`CMD-YYYY-XXXX`) et `tracking_token` aléatoire 32 octets (stocker uniquement `sha256(tracking_token)` dans `tracking_token_hash`) ;
   - Insérer `orders` et `order_items` avec toutes les colonnes *snapshots* figées (`status = 'PENDING_PAYMENT'`).

### Étape 2 : Initier et Confirmer le Paiement Mobile Money via Notch Pay (`payment`)
1. Appeler `PaymentGatewayPort.initiateMobileMoney` (`NotchPayAdapter`) avec le montant serveur exact `total_xaf` (frais inclus par défaut) et l'opérateur choisi (`ORANGE_MONEY` ou `MTN_MOMO`).
2. En développement local et en tests CI, utiliser les clés Test/Sandbox Notch Pay ou `SandboxMobileMoneyAdapter` permettant de simuler succès, refus et double webhook.
3. Sur réception de `POST /api/webhooks/payment` :
   - Extraire le corps brut (`request.text()`) et valider l'en-tête `x-notch-signature` (`HMAC-SHA256` avec `NOTCHPAY_HASH_KEY` via `crypto.timingSafeEqual`) ;
   - Si `provider_reference` est déjà `CONFIRMED`, retourner immédiatement `200 OK` (idempotence) ;
   - Si paiement réussi (`payment.complete`) : passer `payments.status = 'CONFIRMED'`, `orders.status = 'PAID'`, créer l'entrée `invoices` (`FAC-YYYY-XXXX`), et si `customer_email` est présent, envoyer l'e-mail via `NotificationPort` ;
   - Si paiement échoué/expiré : passer `orders.status = 'PAYMENT_FAILED'` et restituer atomiquement `stock_quantity`.

### Étape 3 : Générer la Facture PDF à la Volée (`invoicing`)
1. Sur `GET /api/invoices/[token]/pdf`, calculer `sha256(token)` et charger la commande `PAID` + ses `order_items` + `invoices` + `store_settings`. Retourner `404` si introuvable.
2. Générer le PDF en mémoire avec `pdf-lib` contenant obligatoirement :
   - En-tête boutique (`store_settings.store_name`, téléphone WhatsApp, Yaoundé) ;
   - Numéro de facture, date, client et destinataire/quartier de Yaoundé ;
   - Tableau des articles (`product_name_snapshot`, quantité, prix unitaire `XAF`, total ligne) ;
   - Ligne **Service d'emballage cadeau** (formule + tarif `XAF` + mention de carte message) ;
   - Ligne **Service de livraison Yaoundé** (zone + tarif `XAF` ou retrait) ;
   - Total général en `FCFA`, opérateur (`Orange Money` / `MTN MoMo`) et mention `PAYÉE`.
3. Retourner `Content-Type: application/pdf` et `Cache-Control: private, immutable, max-age=86400`.

---

## Vérifications Obligatoires Avant Clôture

- [ ] Test unitaire prouvant qu'un prix falsifié dans la requête client est ignoré (`RG-01`).
- [ ] Test d'intégration prouvant que 2 achats concurrents ne font jamais passer `stock_quantity` sous `0` (`RG-05`).
- [ ] Test d'intégration prouvant qu'un double appel webhook ne crée ni double paiement ni double e-mail (`RG-06`).
- [ ] Test d'intégration prouvant qu'après modification du prix d'un produit, le PDF généré conserve le montant initial (`RG-03`).
- [ ] Test de sécurité prouvant que `/api/invoices/mauvais-token/pdf` retourne `404` (`RG-08`).
