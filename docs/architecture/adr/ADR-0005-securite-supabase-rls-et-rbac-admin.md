---
status: "updated by ADR-0006"
date: "2026-11-25"
updated: "2026-12-07"
decision-makers: ["Charles Kamga"]
consulted: ["Architecte logiciel Antigravity"]
informed: ["Dr KENGNE F. Ange"]
---

> **Mise à jour (ADR-0006, 2026-12-07)** : L'authentification back-office mono-gestionnaire s'appuie désormais sur des sessions persistantes révocables en base (`public.admin_sessions`, TTL 90 jours glissants) et une protection anti brute-force persistée (`public.admin_login_attempts`), protégeant `/admin/*`, `/suivi/[token]` et toutes les APIs internes.

# ADR-0005 : Sécurité Supabase RLS Systématique et Administration Unique Verrouillée (Dr Kengne)

## Contexte et Énoncé du Problème

En V1, **Dr Kengne est la seule administratrice** de l'arrière-boutique (`AMB-06`), tandis que les clients passent commande sans compte (`ADR-0002`). Toutes les tables PostgreSQL résidant dans le schéma `public` de Supabase doivent être protégées contre tout accès direct non autorisé (`REQ-F-11`, `REQ-F-12`, `REQ-NF-03`, `RISK-03`).

## Facteurs de Décision (Decision Drivers)

* **Surface d'attaque minimale** : puisqu'une seule personne administre la boutique, personne sur Internet ne doit pouvoir créer de compte utilisateur.
* **Défense en profondeur au niveau SQL** via PostgreSQL `Row-Level Security (RLS)`.
* **Respect des standards de sécurité Supabase** : rôle stocké dans `app_metadata` (non modifiable par le client) et jamais dans `user_metadata`.

## Options Envisagées

1. **`RLS` sur 100 % des tables `public` + Inscriptions publiques désactivées (`enable_signup = false`) + Compte unique `owner` (`app_metadata`) pour Dr Kengne + Commandes invités traitées côté serveur**
2. **Système d'inscription ouvert avec gestion multi-rôles complexe dès la V1**
3. **Protection applicative seule sans politiques `RLS` en base de données**

## Résultat de la Décision

Option choisie : **« `RLS` intégral + Inscriptions fermées + Compte unique `owner` (`app_metadata`) + Mutations commandes côté serveur »**, car elle élimine toute surface d'attaque liée à l'inscription publique tout en laissant la porte ouverte à l'invitation ultérieure d'un collaborateur si l'activité grandit.

### Conséquences

* **Bon**, car simple à auditer, ultra-sécurisé et conforme au besoin exact de Dr Kengne.
* **Bon**, car aucune donnée de commande, de paiement ou de facture n'est lisible via la clé publique `anon`.
* **Mauvais / Compromis**, car la création initiale du compte de Dr Kengne s'effectue par provisioning administrateur (tableau de bord ou script d'initialisation).

### Confirmation

Exécution de `supabase db advisors` sans alerte de sécurité et tests d'intégration SQL vérifiant le rejet d'accès `anon` sur `orders`, `order_items`, `payments` et `invoices`.

## Pour et Contre des Options

### Option 1 — RLS intégral + Inscriptions fermées + Compte Owner unique

* `+` **Bon**, car sécurité maximale et zéro code d'administration d'équipe superflu en V1.
* `-` **Mauvais**, car nécessite d'activer un second compte côté admin si un livreur dédié rejoint plus tard l'équipe (opération de 2 minutes).

### Option 2 — Multi-comptes et invitations dès la V1

* `+` **Bon**, car prêt pour une grande équipe.
* `-` **Mauvais**, car sur-ingénierie inutile puisque seule Dr Kengne gère le back-office.

### Option 3 — Sans RLS

* `+` **Bon**, car pas de politiques SQL à rédiger.
* `-` **Mauvais**, car vulnérabilité critique sur Supabase dès que le schéma `public` est exposé.

## Informations Complémentaires

* **Références** : Documentation officielle Supabase Row-Level Security, `03-SECURITE-QUALITE-ET-MISE-EN-PRODUCTION.md` (§3.2).
* **Conditions de révision** : recrutement d'un préparateur de commandes dédié nécessitant un rôle `staff` restreint aux expéditions.
