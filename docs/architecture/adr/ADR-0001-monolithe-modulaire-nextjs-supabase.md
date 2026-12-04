---
status: "accepted"
date: "2026-11-25"
decision-makers: ["Charles Kamga"]
consulted: ["Architecte logiciel Antigravity"]
informed: ["Dr KENGNE F. Ange"]
---

# ADR-0001 : Adoption d'un Monolithe Modulaire Full-Stack (Next.js + Supabase + Vercel)

## Contexte et Énoncé du Problème

Dr Kengne souhaite mettre en ligne rapidement (*« le plus tôt sera le mieux »*) une boutique d'électroménager, d'électronique et de cadeaux de mariage ciblant **Yaoundé** en V1, avec services d'emballage cadeau, livraison, paiement Mobile Money et facturation PDF (`REQ-F-01` à `REQ-F-12`, `REQ-NF-01`, `REQ-NF-06`). Le système doit combiner rapidité de livraison, sobriété opérationnelle et fiabilité transactionnelle en production.

## Facteurs de Décision (Decision Drivers)

* **Délai de mise sur le marché court** demandé par la cliente.
* **Simplicité d'exploitation et de maintenance** par un ingénieur principal unique.
* **Performance mobile et aperçu social (OpenGraph WhatsApp)** grâce au cache incrémental `ISR` (`REQ-F-01`, `REQ-NF-01`).
* **Intégrité transactionnelle ACID** pour la gestion stricte des stocks (`10` unités par défaut) et des commandes (`RG-01`, `RG-05`).

## Options Envisagées

1. **Monolithe Modulaire Full-Stack (`Next.js App Router` TypeScript + `Supabase PostgreSQL/Storage/Auth` + `Vercel`)**
2. **Backend API séparé (`FastAPI` / `Django` ou `NestJS`) + Frontend SPA/SSR séparé + Base PostgreSQL gérée à part**
3. **Architecture Microservices distribuée** (service catalogue, service commande, service paiement, service facturation)

## Résultat de la Décision

Option choisie : **« Monolithe Modulaire Full-Stack (`Next.js` + `Supabase` + `Vercel`) »**, car elle offre un déploiement unifié rapide, un rendu serveur mis en cache très économe en ressources et un découpage interne propre en 5 modules métier étanches (`catalog`, `ordering`, `payment`, `invoicing`, `admin`).

### Conséquences

* **Bon**, car un seul dépôt TypeScript partage les contrats de types de bout en bout et déploie chaque version de façon atomique.
* **Bon**, car PostgreSQL garantit des transactions ACID strictes sur le stock et les commandes, complétées par une sonde de santé quotidienne `/api/health`.
* **Mauvais / Compromis**, car impose une discipline d'organisation interne pour ne pas mélanger UI et SQL ; garanti par `src/modules/` et `import 'server-only'`.

### Confirmation

Vérification structurelle garantissant que toute logique métier et d'accès aux données réside dans `src/modules/` derrière `server-only`.

## Pour et Contre des Options

### Option 1 — Monolithe Modulaire Next.js + Supabase + Vercel

* `+` **Bon**, car sobre, rapide à livrer et optimal pour le mobile et les aperçus WhatsApp.
* `-` **Mauvais**, car exige le respect strict des frontières entre dossiers internes.

### Option 2 — Backend séparé + Frontend séparé

* `+` **Bon**, car séparation physique entre API et interface.
* `-` **Mauvais**, car double infrastructure à superviser, gestion CORS et duplication des schémas de validation.

### Option 3 — Microservices distribués

* `+` **Bon**, car adapté aux grandes organisations multi-équipes.
* `-` **Mauvais**, car complexité distribuée injustifiée pour ce périmètre (*Microservice Envy*).

## Informations Complémentaires

* **Références** : Martin Fowler (*MonolithFirst*), `02-DOSSIER-ARCHITECTURE-ARC42-ET-UML.md` (§4, §5, §7).
* **Conditions de révision** : ouverture à plusieurs équipes autonomes travaillant en parallèle.
