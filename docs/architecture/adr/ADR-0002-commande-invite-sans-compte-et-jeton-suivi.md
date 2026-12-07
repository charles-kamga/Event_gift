---
status: "superseded-in-part by ADR-0006"
date: "2026-11-24"
updated: "2026-12-07"
decision-makers: ["Charles Kamga"]
consulted: ["Architecte logiciel Antigravity"]
informed: ["Dr KENGNE F. Ange"]
---

> **Mise à jour (ADR-0006, 2026-12-07)** : Le checkout invité sans compte demeure inchangé, mais le `trackingToken` et la route `/suivi/[token]` ne sont plus exposés au client ; `/suivi/[token]` est désormais réservé au gestionnaire authentifié (complété par `/admin/commandes/[orderId]`).

# ADR-0002 : Commande Invité sans Compte Obligatoire et Suivi par Jeton Secret

## Contexte et Énoncé du Problème

Dans sa première note vocale, Dr Kengne explique que l'accès au site se fera via un **lien envoyé directement à la personne dans le besoin** (typiquement sur WhatsApp) afin qu'elle choisisse ses articles, ses options (emballage cadeau, livraison) et son mode de paiement, puis reçoive sa facture (`REQ-F-01`, `REQ-F-06`, `REQ-F-10`). Comment concilier zéro friction d'achat sur mobile et confidentialité stricte des factures (`RG-08`) ?

## Facteurs de Décision (Decision Drivers)

* **Taux de conversion maximal sur mobile** : ne pas décourager un acheteur pressé par un formulaire d'inscription/mot de passe.
* **Protection des données personnelles (OWASP ASVS V8 — anti-BOLA/IDOR)** : empêcher quiconque de deviner l'URL de la facture d'un autre client.
* **Séparation claire avec l'espace d'administration** réservé à Dr Kengne et son équipe.

## Options Envisagées

1. **Commande Invité (*Guest Checkout*) + Jeton secret de suivi haute entropie (`tracking_token` 256 bits hashé en base) + Auth réservée à l'Admin**
2. **Création de compte client obligatoire (e-mail + mot de passe ou OTP SMS) avant toute commande**
3. **Commande Invité avec suivi par simple numéro séquentiel (`/commande/CMD-0001`)**

## Résultat de la Décision

Option choisie : **« Commande Invité + Jeton secret de suivi 256 bits hashé (`SHA-256`) + Auth Admin dédiée »**, car elle respecte exactement le parcours fluide décrit par Dr Kengne tout en garantissant un niveau de sécurité de production équivalent à un lien privé bancaire ou de billetterie.

### Conséquences

* **Bon**, car le client commande en moins d'une minute depuis WhatsApp en saisissant simplement son nom, son téléphone et ses options.
* **Bon**, car même en cas de lecture accidentelle de la table `orders`, seul `tracking_token_hash` est stocké.
* **Mauvais / Compromis**, car si le client perd son lien de suivi et n'a pas fourni d'e-mail, Dr Kengne devra lui renvoyer le lien ou le PDF sur WhatsApp depuis le back-office ; prévu explicitement dans `admin`.

### Confirmation

Tests automatisés d'intégration vérifiant qu'un accès sans `tracking_token` valide ou avec le seul `order_number` retourne `404 / 403`.

## Pour et Contre des Options

### Option 1 — Commande Invité + Jeton secret haute entropie

* `+` **Bon**, car conversion immédiate et sécurité anti-énumération robuste.
* `-` **Mauvais**, car pas d'historique multi-commandes rattaché à un profil client en V1 (ajoutable plus tard par rattachement téléphone/e-mail sans casser le schéma).

### Option 2 — Compte client obligatoire

* `+` **Bon**, car historique client centralisé.
* `-` **Mauvais**, car forte perte de clients sur mobile (oubli mot de passe, coût SMS OTP au Cameroun).

### Option 3 — Suivi par numéro séquentiel public

* `+` **Bon**, car trivial à coder.
* `-` **Mauvais**, car faille critique `IDOR/BOLA` exposant noms, téléphones et adresses de livraison de tous les clients.

## Informations Complémentaires

* **Références** : OWASP ASVS 5.0.0 Chapitre V8 (*Authorization*), `01-CAHIER-DES-CHARGES-ET-TRACABILITE.md` (`REQ-F-06`, `REQ-F-10`, `RG-08`).
* **Conditions de révision** : si Dr Kengne lance ultérieurement un programme de fidélité ou des listes de mariage partagées multi-contributeurs nécessitant un espace client optionnel.
