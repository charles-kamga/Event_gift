---
status: "accepted"
date: "2026-11-25"
decision-makers: ["Charles Kamga"]
consulted: ["Architecte logiciel Antigravity"]
informed: ["Dr KENGNE F. Ange"]
---

# ADR-0004 : Arithmétique Entière XAF, Snapshots Historiques Immuables et Facturation PDF à la Volée

## Contexte et Énoncé du Problème

Chaque commande validée combine des articles en **FCFA (`XAF`)** et des options secondaires (**emballage cadeau matriciel `size_tier × quality`** et **livraison Yaoundé / hors-ville avec blocage fragile**), puis donne lieu à l'émission d'une **facture PDF récapitulative** téléchargeable, envoyée par e-mail et partageable sur WhatsApp (`REQ-F-02`, `REQ-F-04`, `REQ-F-05`, `REQ-F-08`, `REQ-F-09`). Comment garantir une exactitude comptable perpétuelle, une confidentialité stricte et une empreinte de stockage minimale ?

## Facteurs de Décision (Decision Drivers)

* **Exactitude comptable au franc près** sans erreur de virgule flottante (`RG-01`, `RG-02`, `RG-04`).
* **Immutabilité historique absolue** lorsque Dr Kengne modifie ses prix ou ses tarifs d'options (`RG-03`).
* **Sobriété d'infrastructure et rapidité Serverless** : éviter d'accumuler des milliers de fichiers PDF redondants dans le stockage objet.
* **Confidentialité des factures** (`RG-08`).

## Options Envisagées

1. **Entiers `bigint` (`XAF`) + Colonnes Snapshot immuables dans `orders`/`order_items` + Génération PDF déterministe en mémoire à la volée (`pdf-lib` derrière `InvoiceGeneratorPort`)**
2. **Stockage permanent de chaque fichier PDF généré dans un bucket S3/Storage**
3. **Page HTML simple imprimable sans génération de véritable fichier PDF**

## Résultat de la Décision

Option choisie : **« Entiers `bigint` (`XAF`) + Snapshots SQL immuables + Rendu PDF déterministe à la volée en mémoire (`pdf-lib`) »**, car les données figées dans PostgreSQL suffisent à produire en moins de 100 ms un document PDF strictement identique à chaque téléchargement, sans consommer le moindre espace disque de stockage objet.

### Conséquences

* **Bon**, car zéro espace de stockage n'est consommé par l'archivage des PDF, tout en conservant la capacité de télécharger ou renvoyer n'importe quelle facture des années plus tard.
* **Bon**, car `pdf-lib` est une bibliothèque pure JavaScript légère, rapide et parfaitement adaptée aux fonctions Serverless Node.js.
* **Mauvais / Compromis**, car re-génère les octets PDF lors du téléchargement ; mitigé par sa très grande rapidité (< 100 ms) et l'en-tête HTTP `Cache-Control: private, immutable, max-age=86400` sur le navigateur du client.

### Confirmation

Tests unitaires sur `MoneyXAF` + test d'intégration prouvant qu'après modification d'un prix produit ou d'un tarif d'emballage, la route `/api/invoices/[trackingToken]/pdf` produit exactement les montants initiaux.

## Pour et Contre des Options

### Option 1 — Entiers XAF + Snapshots SQL + PDF à la volée en mémoire

* `+` **Bon**, car sobre, sans état (*stateless*), infaillible comptablement et sans gestion de fichiers orphelins.
* `-` **Mauvais**, car nécessite de figer proprement les libellés et tarifs dans `orders` et `order_items`.

### Option 2 — Stockage permanent de fichiers PDF dans Storage

* `+` **Bon**, car le fichier n'est rendu qu'une seule fois.
* `-` **Mauvais**, car consomme inutilement du quota de stockage et de bande passante pour des informations déjà présentes en base relationnelle.

### Option 3 — Page HTML seule sans fichier PDF

* `+` **Bon**, car aucune librairie PDF requise.
* `-` **Mauvais**, car inutilisable proprement dans le navigateur intégré de WhatsApp sur mobile et impossible à joindre en pièce jointe d'e-mail.

## Informations Complémentaires

* **Références** : `DIAG-05`, `DIAG-06`, `DIAG-07`, The Twelve-Factor App (Facteur VI — *Stateless Processes*).
* **Conditions de révision** : aucune tant que le volume de téléchargements simultanés par seconde reste celui d'une boutique e-commerce spécialisée.
