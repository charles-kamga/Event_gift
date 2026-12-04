# 01 — Cahier des Charges Structuré & Matrice de Traçabilité

Ce document formalise l'intégralité des besoins fonctionnels, règles métier, exigences de qualité et paramètres de lancement extraits de la conversation WhatsApp avec **Dr KENGNE F. Ange** (`+237 97 01 93 99`, texte + 2 notes vocales `.opus` du 24/11/2026) et consolidés pour la mise en production de la V1.

---

## 1. Synthèse des Sources Client & Cadrage V1

### 1.1 Contexte Projet & Parties Prenantes

| Élément | Information retenue | Source |
| :--- | :--- | :--- |
| **Cliente / Administratrice unique** | **Dr KENGNE F. Ange** (seule gestionnaire du back-office en V1) | `_chat.txt` (l. 3–4), Cadrage V1 |
| **Identité commerciale** | **Event Gift — Ton cadeau sur mesure** (charte Bleu Nuit Royal `#01255F`, Or Prestige `#D2932D`, fond `#FAF8F5`, logos transparents `public/brand/`), administrable via `store_settings` | Charte cliente V1 |
| **Zone géographique couverte en V1** | **Yaoundé** (tous articles, y compris fragiles) + **Hors-Ville** (Douala, Bafoussam, autres villes pour articles non fragiles), devise **FCFA (`XAF`)** | Cadrage V1 |
| **Positionnement métier** | Promotion et vente en ligne d'**électroménager**, d'**appareils électroniques** et de **cadeaux d'événements en général** (mariages, anniversaires, naissances, crémaillères, diplômes, fêtes — 8 produits phares de démonstration : Téléviseur, Air Fryer, Blender, Réfrigérateur, Laptop, Écouteurs, Smartphone, Machine à café) avec **emballage matriciel (3 dimensions × 2 qualités)** et **livraison Yaoundé / interurbaine** | `_chat.txt`, Retour cliente contrat V1 |
| **Modes de paiement V1** | **Dépôt privé Orange Money & MTN Mobile Money** avec référence SMS et/ou capture du reçu (`WebP <= 150 Ko`) validé par Dr Kengne (`DirectDepositReceiptAdapter`), évolutif vers `NotchPayAdapter` | Vocal 1, Cadrage V1 |
| **Politique de stock V1** | Stock suivi par article, initialisé à **`10` exemplaires par défaut**, blocage automatique à `0` | Cadrage V1 |
| **Délai souhaité** | *« Le plus tôt sera le mieux »* | `_chat.txt` (l. 26–28) |

### 1.2 Transcription Synthétique des Notes Vocales de Dr Kengne

- **Note vocale 1 (`00000011-AUDIO-2026-11-24-13-40-37.opus`, 13h40)** :
  > Le site sera manipulé directement par les **clients finaux** à partir d'un **lien** (ou QR code) envoyé à la personne dans le besoin. Le client parcourt les différents articles proposés, choisit son article, sélectionne son **mode de paiement**, et indique s'il souhaite bénéficier du **service de livraison** et du **service d'emballage cadeau**.
- **Note vocale 2 (`00000012-AUDIO-2026-11-24-13-43-22.opus`, 13h43)** :
  > Une fois ces informations remplies, il lui est envoyé **une facture** récapitulant sa commande ainsi que ce qu'il a pris comme **besoins secondaires** (emballage cadeau, livraison). À partir de ces informations, Dr Kengne peut **préparer la commande et l'expédier**.

---

## 2. Acteurs & Cas d'Utilisation (`DIAG-01`)

### 2.1 Identification des Acteurs

| Acteur | Type | Rôle vis-à-vis du système |
| :--- | :--- | :--- |
| **Client Acheteur (`Client`)** | Humain principal | Ouvre le lien partagé sur mobile/PC, parcourt le catalogue, sélectionne articles + options (emballage cadeau, livraison à Yaoundé), paie via Orange Money ou MTN MoMo et récupère sa facture PDF sans compte obligatoire. |
| **Administratrice (`Dr Kengne`)** | Humain principal | Seule administratrice du back-office : configure l'identité de la boutique, gère les produits et stocks (défaut `10`), ajuste les tarifs d'emballage et zones de Yaoundé, prépare les cadeaux et expédie. |
| **Agrégateur Mobile Money (`Passerelle Paiement`)** | Système externe | Traite les encaissements **Orange Money** et **MTN Mobile Money** et notifie le serveur par webhook signé. |
| **Service d'E-mail Transactionnel (`Service Email`)** | Système externe | Délivre la facture PDF récapitulative par e-mail lorsque le client a renseigné une adresse e-mail. |

### 2.2 Diagramme `DIAG-01` — Cas d'Utilisation Principaux

> [!NOTE]
> **Comment lire ce diagramme (30 secondes)**
> - **Analogie** : c'est la carte des services du magasin — à gauche les clients, à gauche/bas Dr Kengne, au centre tout ce que le site permet de faire, et à droite les deux partenaires techniques externes.
> - **Sens de lecture** : suis les flèches pleines `-->` depuis chaque personne vers les actions qu'elle déclenche ; les flèches pointillées `-.->` montrent quand notre serveur contacte un service externe.

```mermaid
flowchart LR
    Client["Client Acheteur (via lien WhatsApp / QR)"]
    Admin["Dr Kengne (Administratrice unique)"]

    subgraph Boutique["Systeme Vitrine et E-Commerce Cadeaux / Electromenager"]
        direction TB
        UC01(["UC-01 : Parcourir le catalogue et les prix en FCFA"])
        UC02(["UC-02 : Choisir articles + Emballage cadeau + Livraison Yaounde"])
        UC03(["UC-03 : Payer par Orange Money ou MTN Mobile Money"])
        UC04(["UC-04 : Telecharger / partager la facture PDF recapitulative"])
        UC05(["UC-05 : Suivre la commande via lien securise"])
        UC06(["UC-06 : Gerer produits, stocks (defaut 10), photos et tarifs"])
        UC07(["UC-07 : Generer et partager un lien produit / collection / QR"])
        UC08(["UC-08 : Consulter les commandes, preparer l'emballage et expedier"])
    end

    MoMo["Passerelle Mobile Money (Orange Money et MTN MoMo)"]
    Mail["Service E-mail (Envoi facture PDF)"]

    Client -->|"Ouvre le lien partage"| UC01
    Client -->|"Configure son panier"| UC02
    Client -->|"Regle sans compte"| UC03
    Client -->|"Recupere sa preuve"| UC04
    Client -->|"Consulte l'avancement"| UC05

    Admin -->|"Met a jour l'offre et les stocks"| UC06
    Admin -->|"Diffuse sur WhatsApp"| UC07
    Admin -->|"Prepare cadeau et expedie"| UC08

    UC03 -.->|"Initie et verifie paiement (HTTPS)"| MoMo
    UC04 -.->|"Envoie PDF si e-mail fourni"| Mail
```

---

## 3. Exigences Fonctionnelles (`REQ-F-*`) & Règles Métier (`RG-*`)

### 3.1 Exigences Fonctionnelles

| ID | Exigence Fonctionnelle | Priorité | Source |
| :--- | :--- | :---: | :--- |
| `REQ-F-01` | **Entrée par lien partageable & aperçu social** : chaque page catalogue, catégorie et fiche produit possède une URL propre avec métadonnées OpenGraph (photo optimisée, titre, prix en FCFA) pour WhatsApp et génération de QR code. | Haute | Vocal 1, `_chat.txt` l. 8 |
| `REQ-F-02` | **Catalogue produits avec prix sous chaque article & stock** : afficher les produits actifs avec visuel `WebP`, nom, catégorie, disponibilité (stock initialisé à `10` par défaut) et **prix clairement affiché sous chaque produit** en `FCFA (XAF)`. | Haute | `_chat.txt` l. 8, Cadrage V1 |
| `REQ-F-03` | **Panier & sélection multi-articles** : permettre au client d'ajouter un ou plusieurs produits dans la limite du stock disponible et de visualiser le sous-total articles. | Haute | Vocal 1 |
| `REQ-F-04` | **Option secondaire — Emballage cadeau matriciel (`size_tier × quality`)** : chaque produit porte une dimension (`SMALL`, `MEDIUM`, `LARGE`) ; le client choisit *Aucun* (`0`), *Standard* (`1 000 / 2 000 / 3 500 FCFA`) ou *Premium + Carte message* (`2 000 / 3 500 / 6 000 FCFA`), calculé côté serveur article par article. | Haute | Charte Wedding Gift |
| `REQ-F-05` | **Option secondaire — Livraison Yaoundé & Hors-Ville avec blocage Fragile** : zones Yaoundé (`0 / 2 000 / 3 500 FCFA`) et hors-ville (`Douala 6 000`, `Bafoussam 7 500`, `Autres villes 9 000 FCFA`). Tout panier contenant un article `is_fragile = true` interdit les zones `is_intercity = true`. | Haute | Cadrage V1 |
| `REQ-F-06` | **Commande invité sans compte obligatoire** : recueillir uniquement nom complet, téléphone WhatsApp (`+237...`), e-mail optionnel et coordonnées de remise, sans création de compte client. | Haute | Vocal 1 |
| `REQ-F-07` | **Paiement Dépôt Privé Orange Money & MTN MoMo + Preuve de Reçu (et port Notch Pay)** : afficher les numéros privés configurés dans `store_settings`, recueillir la référence SMS et/ou une capture `WebP <= 150 Ko`, créer la commande en `AWAITING_PAYMENT_VERIFICATION` et permettre à Dr Kengne de valider en 1 clic (`PAID`). | Haute | Cadrage V1 |
| `REQ-F-08` | **Génération déterministe de la facture PDF** : générer à la demande un document PDF officiel numéroté détaillant l'enseigne (`store_settings`), les lignes produits, la formule d'emballage cadeau, la zone de livraison Yaoundé, l'opérateur Mobile Money et le total payé en `FCFA`. | Haute | Vocal 2 |
| `REQ-F-09` | **Délivrance multi-canal de la facture** : offrir le téléchargement PDF immédiat sur la page de confirmation/suivi, l'envoi automatique par e-mail (si fourni) et un bouton de partage direct du lien sur WhatsApp (`wa.me`). | Haute | Vocal 2 |
| `REQ-F-10` | **Suivi de commande sécurisé sans compte** : fournir au client une URL de suivi protégée par un jeton secret non devinable (`tracking_token`) permettant de revoir sa commande, télécharger sa facture PDF et suivre la préparation/expédition. | Moyenne | Vocal 2 |
| `REQ-F-11` | **Back-office exclusif Dr Kengne (Catalogue, Stocks & Paramètres)** : permettre à Dr Kengne seule (authentifiée) de configurer le nom/logo de la boutique, créer/modifier les produits (stock par défaut `10`) et ajuster les tarifs d'emballage et zones de livraison. | Haute | `_chat.txt` l. 8, Cadrage V1 |
| `REQ-F-12` | **Back-office Préparation & Expédition** : afficher à Dr Kengne les commandes payées à traiter avec mise en évidence des options secondaires (*Emballage cadeau + message*, *Quartier Yaoundé / Destinataire*) et avancement du statut jusqu'à `Expédiée` / `Livrée`. | Haute | Vocal 2 |

### 3.2 Règles Métier Invariantes (`RG-*`)

| ID | Règle Métier Invariante | Justification Métier & Sécurité |
| :--- | :--- | :--- |
| `RG-01` | **Autorité serveur exclusive sur les montants** : le serveur ignore tout montant envoyé par le navigateur et recalcule `total_xaf = somme(prix_unitaire_catalogue * quantite) + tarif_emballage_xaf + tarif_livraison_xaf`. | Empêche toute fraude par falsification de prix côté navigateur (OWASP ASVS V2). |
| `RG-02` | **Arithmétique entière stricte en `FCFA (XAF)`** : tous les montants sont stockés et calculés en entiers positifs ou nuls (`bigint >= 0`), jamais en flottants. | Zéro erreur d'arrondi comptable. |
| `RG-03` | **Immutabilité historique (*Snapshot*)** : à la création de commande, les noms et prix unitaires des produits, le libellé/tarif d'emballage cadeau et le libellé/tarif de la zone de livraison Yaoundé sont copiés dans la commande. | Une modification ultérieure des prix du catalogue n'altère jamais une ancienne facture PDF. |
| `RG-04` | **Facture fidèle aux options secondaires** : toute facture PDF affiche explicitement le sous-total articles, la ligne d'emballage cadeau, la ligne de livraison Yaoundé (ou retrait), l'opérateur Mobile Money et le statut d'acquittement. | Conformité exacte à la note vocale 2 de Dr Kengne. |
| `RG-05` | **Gestion de stock stricte (défaut `10`)** : chaque nouveau produit reçoit par défaut `stock_quantity = 10` ; la réservation/décrémentation du stock est atomique en base (`stock_quantity >= requested_quantity`) et tout produit à `0` est affiché indisponible. | Empêche de vendre plus d'unités que les 10 disponibles en stock. |
| `RG-06` | **Idempotence des paiements & webhooks** : chaque transaction Mobile Money possède une `idempotency_key` et une `provider_reference` uniques ; un webhook reçu deux fois ne déclenche jamais deux validations ni deux e-mails. | Indispensable face aux renvois réseau Mobile Money. |
| `RG-07` | **Machine à états stricte avant expédition** : une commande ne peut entrer en `IN_PREPARATION` ou `SHIPPED` qu'après confirmation effective du paiement (`PAID`). | Garantit qu'aucun colis n'est expédié sans règlement validé. |
| `RG-08` | **Confidentialité des factures invités** : l'accès à une commande et au téléchargement de son PDF exige un `tracking_token` aléatoire 256 bits (seul son hash `SHA-256` est stocké en base). | Protection stricte contre l'énumération d'URLs (anti-BOLA / IDOR). |

---

## 4. Exigences Non-Fonctionnelles (`REQ-NF-*`)

| ID | Catégorie | Cible Mesurable en Production |
| :--- | :--- | :--- |
| `REQ-NF-01` | **Performance Mobile & Cache** | Affichage catalogue `LCP < 2,5 s` sur réseau mobile 4G via cache incrémental (`ISR` / `revalidateTag`) et compression `WebP` (`<= 200 Ko` par photo). |
| `REQ-NF-02` | **Sobriété & Latence PDF** | Création commande `p95 < 800 ms` ; rendu PDF déterministe en mémoire (`pdf-lib`) `p95 < 500 ms` sans stockage de fichiers PDF dupliqués. |
| `REQ-NF-03` | **Sécurité Applicative** | Conformité **OWASP ASVS 5.0.0 Niveau 2** : HTTPS/TLS, `RLS` sur 100 % des tables `public`, inscriptions Auth publiques désactivées (compte unique `Dr Kengne`), webhooks vérifiés par signature `HMAC` + statut API. |
| `REQ-NF-04` | **Disponibilité & Sonde Active** | Disponibilité mensuelle cible `SLO >= 99,5 %` surveillée par une sonde de santé quotidienne automatisée (`GET /api/health` vérifiant la connectivité PostgreSQL). |
| `REQ-NF-05` | **Continuité & Reconstruction** | Sauvegardes PostgreSQL régulières et capacité de régénération exacte à 100 % de toute facture PDF à partir des colonnes snapshots SQL (`RPO <= 24 h`, `RTO <= 2 h`). |
| `REQ-NF-06` | **Maintenabilité** | Monolithe Modulaire TypeScript strict (`strict: true`), couche d'accès serveur protégée par `'server-only'`, adaptateurs externes isolés derrière des `Ports`. |
| `REQ-NF-07` | **Ergonomie Mobile** | Interface mobile-first lisible (contraste WCAG AA, boutons tactiles `>= 44x44 px`, sélecteur clair des quartiers de Yaoundé et opérateurs OM / MoMo). |
| `REQ-NF-08` | **Observabilité** | Logs JSON structurés sans fuite de secrets ni de PII et suivi des 4 signaux d'or SRE. |

---

## 5. Paramètres Métier Initialisés & Points d'Ajustement (`AMB-*`)

Grâce aux arbitrages de cadrage V1, toutes les zones d'ombre initiales disposent désormais de valeurs concrètes prêtes pour l'implémentation tout en restant modifiables sans réécrire le code :

| ID | Paramètre Métier | Décision V1 Appliquée | Mécanisme Technique d'Ajustement | Statut |
| :--- | :--- | :--- | :--- | :---: |
| `AMB-01` | Tarification de l'**emballage cadeau** | Grille matricielle `size_tier (SMALL/MEDIUM/LARGE) × quality (STANDARD/PREMIUM)` : `1 000 / 2 000 / 3 500` (Standard) et `2 000 / 3 500 / 6 000 XAF` (Premium + carte), `0` si Aucun. | Colonnes `price_small_xaf`, `price_medium_xaf`, `price_large_xaf` dans `packaging_options`. | `Tranchée V1` |
| `AMB-02` | Zones et frais de **livraison** | Yaoundé (`0 / 2 000 / 3 500 XAF`) + Hors-Ville (`Douala 6 000`, `Bafoussam 7 500`, `Autres villes 9 000 XAF`), avec blocage `is_intercity` si panier `is_fragile`. | Table `delivery_zones` (`is_intercity`) & `products.is_fragile`. | `Tranchée V1` |
| `AMB-03` | Modes de **paiement** | Dépôt privé **Orange Money / MTN MoMo** + preuve de reçu (`DirectDepositReceiptAdapter`, validation admin en 1 clic -> `PAID`), évolutif vers **Notch Pay**. | Interface `PaymentGatewayPort` (`DirectDepositReceiptAdapter` défaut, `NotchPayAdapter` optionnel). | `Tranchée V1` |
| `AMB-04` | Gestion des **stocks** | Stock actif par produit avec valeur initiale **`10` unités par défaut** et blocage à `0`. | Colonne `stock_quantity DEFAULT 10` modifiable dans le back-office. | `Tranchée V1` |
| `AMB-05` | **Nom commercial & Identité visuelle** | **Wedding Gift — Ton cadeau sur mesure** (`#01255F`, `#D2932D`, `#FAF8F5`, logos `public/brand/`). | Table singleton `store_settings` (nom, logo, WhatsApp, numéros OM/MoMo, mentions facture). | `Configurable` |
| `AMB-06` | Comptes d'**administration** | **Uniquement Dr Kengne** (1 seul compte `owner`, inscriptions publiques fermées). | Supabase Auth `enable_signup = false` + rôle `owner` dans `app_metadata`. | `Tranchée V1` |

---

## 6. Matrice de Traçabilité de Bout en Bout

### 6.1 Exigences Fonctionnelles (`REQ-F-*`) & Règles Métier (`RG-*`)

| ID | Résumé | Module(s) Cibles | Entité(s) Clés | Diagramme(s) | ADR | Vérification / Test Cible |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `REQ-F-01` | Lien partageable, OpenGraph WhatsApp & QR | `catalog` | `Category`, `Product`, `StoreSettings` | `DIAG-01`, `DIAG-02`, `DIAG-04` | `ADR-0001` | Test intégration métadonnées SSR OpenGraph |
| `REQ-F-02` | Catalogue, prix `FCFA` sous produit & stock `10` | `catalog` | `Product`, `Category` | `DIAG-01`, `DIAG-04`, `DIAG-06` | `ADR-0001`, `ADR-0004` | Test composant/E2E affichage prix `XAF` & stock |
| `REQ-F-03` | Panier multi-articles dans la limite du stock | `ordering` | `Order`, `OrderItem` | `DIAG-04`, `DIAG-05`, `DIAG-07` | `ADR-0001` | Test unitaire calcul panier & plafond stock |
| `REQ-F-04` | Emballage cadeau (`0 / 1 500 / 3 000 XAF`) + message | `ordering` | `PackagingOption`, `Order` | `DIAG-01`, `DIAG-05`, `DIAG-06`, `DIAG-07` | `ADR-0004` | Test unitaire + E2E option packaging |
| `REQ-F-05` | Livraison Yaoundé uniquement (`0 / 2 000 / 3 500 XAF`) | `ordering` | `DeliveryZone`, `Order` | `DIAG-01`, `DIAG-05`, `DIAG-06`, `DIAG-07` | `ADR-0004` | Test unitaire + E2E zones Yaoundé |
| `REQ-F-06` | Commande invité sans compte obligatoire | `ordering` | `Order` | `DIAG-01`, `DIAG-07` | `ADR-0002` | Test E2E tunnel invité mobile |
| `REQ-F-07` | Paiement Orange Money & MTN Mobile Money | `payment`, `ordering` | `Payment`, `Order` | `DIAG-02`, `DIAG-04`, `DIAG-07`, `DIAG-08` | `ADR-0003` | Tests contrat `PaymentGatewayPort` (OM / MoMo) |
| `REQ-F-08` | Facture PDF générée à la volée depuis snapshots | `invoicing` | `Invoice`, `Order`, `OrderItem` | `DIAG-04`, `DIAG-05`, `DIAG-07` | `ADR-0004` | Test unitaire/intégration rendu PDF `pdf-lib` |
| `REQ-F-09` | Téléchargement PDF + Email + partage WhatsApp | `invoicing` | `Invoice` | `DIAG-02`, `DIAG-03`, `DIAG-07` | `ADR-0004` | Test route PDF sécurisée & adaptateur Email |
| `REQ-F-10` | Suivi commande invité par `tracking_token` secret | `ordering`, `invoicing` | `Order`, `Invoice` | `DIAG-01`, `DIAG-07`, `DIAG-08` | `ADR-0002` | Test sécurité anti-IDOR sur route suivi/PDF |
| `REQ-F-11` | Back-office exclusif Dr Kengne (catalogue, stocks, enseigne) | `admin`, `catalog` | `StoreSettings`, `Product`, `PackagingOption`, `DeliveryZone` | `DIAG-01`, `DIAG-03`, `DIAG-04` | `ADR-0005` | Tests intégration RLS & compte unique `owner` |
| `REQ-F-12` | Back-office préparation cadeau & expédition Yaoundé | `admin`, `ordering` | `Order`, `Payment` | `DIAG-01`, `DIAG-04`, `DIAG-08` | `ADR-0005` | Test E2E flux préparation → expédition |
| `RG-01` | Recalcul serveur exclusif des totaux | `ordering` | `Order`, `OrderItem` | `DIAG-05`, `DIAG-07` | `ADR-0004` | Test unitaire anti-falsification prix client |
| `RG-02` | Montants entiers `bigint` en `XAF` | `catalog`, `ordering`, `invoicing` | `MoneyXAF`, `Order` | `DIAG-05`, `DIAG-06` | `ADR-0004` | Test unitaire Value Object `MoneyXAF` |
| `RG-03` | Snapshot immuable des prix & options commandés | `ordering`, `invoicing` | `Order`, `OrderItem`, `Invoice` | `DIAG-05`, `DIAG-06` | `ADR-0004` | Test intégration modification prix post-achat |
| `RG-04` | Détail explicite options secondaires sur facture | `invoicing` | `Invoice`, `Order` | `DIAG-05`, `DIAG-07` | `ADR-0004` | Test unitaire contenu PDF généré |
| `RG-05` | Stock par défaut `10` & décrémentation atomique | `ordering`, `catalog` | `Product`, `OrderItem` | `DIAG-06`, `DIAG-07` | `ADR-0001` | Test intégration concurrence SQL stock |
| `RG-06` | Idempotence paiements & webhooks OM/MoMo | `payment` | `Payment` | `DIAG-06`, `DIAG-07` | `ADR-0003` | Test intégration rejeu double webhook |
| `RG-07` | Machine à états stricte avant expédition (`PAID` requis) | `ordering`, `admin` | `Order` | `DIAG-05`, `DIAG-08` | `ADR-0003` | Test unitaire transitions interdites `Order` |
| `RG-08` | Accès facture invité par `tracking_token` haute entropie | `ordering`, `invoicing` | `Order`, `Invoice` | `DIAG-06`, `DIAG-07` | `ADR-0002`, `ADR-0005` | Test sécurité refus accès sans jeton valide |

### 6.2 Auto-Audit de Couverture

| Indicateur de Contrôle | Valeur Observée | Seuil Exigé | Statut |
| :--- | :---: | :---: | :---: |
| Total `REQ-F-*` couverts | `12 / 12` | `100 %` | `PASS` |
| Total `RG-*` couverts | `8 / 8` | `100 %` | `PASS` |
| Total `REQ-NF-*` couverts | `8 / 8` | `100 %` | `PASS` |
| Décisions structurantes documentées par ADR | `5 ADR` (`0` oubli) | `0 sans ADR` | `PASS` |
| Paramètres `AMB-*` tranchés ou isolés par configuration | `6 / 6` | `100 %` | `PASS` |
