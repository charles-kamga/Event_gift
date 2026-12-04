---
status: "accepted"
date: "2026-11-25"
decision-makers: ["Charles Kamga"]
consulted: ["Architecte logiciel Antigravity"]
informed: ["Dr KENGNE F. Ange"]
---

# ADR-0003 : Paiement Orange Money & MTN Mobile Money Isolé par Ports & Adapters

## Contexte et Énoncé du Problème

Pour le lancement à Yaoundé, la boutique doit accepter les deux modes de règlement mobiles de référence au Cameroun : **Orange Money** et **MTN Mobile Money** en `FCFA (XAF)` (`REQ-F-07`, `AMB-03`). L'agrégateur retenu pour la V1 est **Notch Pay** (basé à Yaoundé, signature webhook native `x-notch-signature` en `HMAC-SHA256`), avec **frais de transaction inclus** dans le prix affiché au client par défaut (absorbé par le marchand jusqu'à décision contraire éventuelle de Dr Kengne dans son tableau de bord Notch Pay). L'architecture reste découplée derrière `PaymentGatewayPort` pour tester en *Sandbox* immédiatement et conserver la réversibilité.

## Facteurs de Décision (Decision Drivers)

* **Couverture native d'Orange Money et MTN Mobile Money** via une intégration unifiée.
* **Testabilité complète en mode Sandbox** pendant tout le cycle de développement.
* **Indépendance vis-à-vis de l'agrégateur tiers** grâce à une interface interne propre.
* **Sécurité anti-fraude et anti-doublon** sur les notifications de paiement (`RG-06`).

## Options Envisagées

1. **Architecture Hexagonale (`PaymentGatewayPort`) avec `SandboxMobileMoneyAdapter` (tests locaux) et `NotchPayAdapter` (Orange Money & MTN MoMo via Notch Pay, vérification `x-notch-signature` HMAC-SHA256 sur corps brut, frais inclus par défaut)**
2. **Appels HTTP spécifiques à un seul agrégateur codés directement dans le tunnel de commande**
3. **Intégration séparée directe auprès des APIs opérateurs MTN et Orange sans agrégateur**

## Résultat de la Décision

Option choisie : **« Architecture Hexagonale (`PaymentGatewayPort`) avec `DirectDepositReceiptAdapter` actif par défaut en V1 et `NotchPayAdapter` prêt pour bascule future »**.

- En V1 (sans code marchand agrégateur), `DirectDepositReceiptAdapter` affiche les numéros privés Orange Money et MTN MoMo de Dr Kengne (`store_settings`), recueille la référence SMS et/ou une capture de reçu (`WebP <= 150 Ko` stockée dans le bucket privé `payment-receipts`), place la commande en `AWAITING_PAYMENT_VERIFICATION` et permet à Dr Kengne de valider en 1 clic (`PAID`) dans `/admin` pour débloquer la facture PDF.
- Dès qu'un compte marchand Notch Pay est activé (`PAYMENT_GATEWAY_MODE=live`), `NotchPayAdapter` prend le relais sans modifier le domaine `ordering` ni `invoicing`.

### Conséquences

* **Bon**, car le passage du mode Sandbox de développement au mode Production (ou le changement d'agrégateur) s'effectue uniquement par configuration et adaptateur dédié, sans toucher à `ordering` ni `invoicing`.
* **Bon**, car en cas de délai de validation administrative (*KYC*) du compte marchand (`RISK-01`), un adaptateur de transition peut être activé derrière le même `Port` sans modifier l'interface client.
* **Mauvais / Compromis**, car requiert la gestion asynchrone de l'état `PENDING_PAYMENT` jusqu'à réception du webhook confirmé (`DIAG-07`, `DIAG-08`).

### Confirmation

Tests de contrat sur `PaymentGatewayPort` et tests d'intégration vérifiant la validation `HMAC` sur corps brut, la contre-vérification API et la restitution du stock en cas d'expiration du paiement.

## Pour et Contre des Options

### Option 1 — Port Hexagonal + Agrégateur OM/MoMo

* `+` **Bon**, car propre, modulaire, testable hors-ligne/Sandbox et adapté au Cameroun.
* `-` **Mauvais**, car introduit une interface d'abstraction à maintenir (faible coût : 1 fichier).

### Option 2 — Couplage direct dans le code de commande

* `+` **Bon**, car légèrement plus direct à l'écriture initiale.
* `-` **Mauvais**, car rend les tests automatisés fragiles et impose une refonte lourde si l'agrégateur change ses endpoints.

### Option 3 — Intégrations opérateurs directes séparées (MTN + Orange)

* `+` **Bon**, car aucun intermédiaire technique.
* `-` **Mauvais**, car démarches contractuelles longues et double maintenance technique incompatible avec un lancement rapide.

## Informations Complémentaires

* **Références** : Alistair Cockburn (*Hexagonal Architecture*), `DIAG-04`, `DIAG-07`, `DIAG-08`.
* **Conditions de révision** : ajout éventuel du paiement par carte bancaire internationale si la clientèle diaspora devient significative.
