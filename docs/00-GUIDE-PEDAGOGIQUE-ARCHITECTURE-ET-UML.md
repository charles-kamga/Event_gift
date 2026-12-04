# Guide Pédagogique Complet : Comprendre l'Architecture Logicielle, l'UML et le Paiement Mobile Money (Zéro Prérequis)

Bienvenue dans ton guide d'accompagnement ! Ce document a été écrit spécialement pour toi : **aucune connaissance préalable en architecture logicielle, en modélisation UML ni en intégration de paiement marchand n'est supposée**.

En lisant ce guide (10–15 minutes), tu comprendras :
1. Ce qu'est vraiment une **architecture logicielle** (et pourquoi elle t'évite de tout recommencer dans 3 mois) ;
2. Pourquoi nous utilisons un **Monolithe Modulaire** pour la boutique de Dr Kengne ;
3. **Comment fonctionne concrètement un paiement marchand Orange Money / MTN Mobile Money** quand on ne l'a jamais codé ;
4. Comment lire **sans blocage** tous les schémas **C4** et **UML** (notamment le diagramme de classes et le modèle de base de données) ;
5. Le **plan d'action en 6 étapes** pour développer l'application avec les paramètres V1 déjà tranchés.

---

## 1. C'est quoi une « Architecture Logicielle » ? (L'analogie de la boutique)

Coder une boutique en ligne avec de l'argent réel, des stocks limités (`10 articles` par défaut), des livraisons à Yaoundé et des factures sans plan préalable provoque vite trois bugs graves :
- Un visiteur malveillant modifie le prix d'un mixeur dans son navigateur et tente de payer `100 FCFA` au lieu de `45 000 FCFA` ;
- Dr Kengne modifie le prix d'un produit le mois prochain, et toutes les anciennes factures changent de montant par erreur ;
- Deux clients achètent en même temps le dernier article en stock.

**Faire l'architecture logicielle**, c'est dessiner le **plan d'architecte d'un magasin physique** avant de poser les briques :

| Pièce du magasin physique | Équivalent dans notre application | Son rôle exact |
| :--- | :--- | :--- |
| **La Vitrine & les Rayons** | **Frontend (Pages Next.js sur mobile/PC)** | Afficher les appareils électroménagers, l'électronique et les cadeaux de mariage avec leur prix en `FCFA` sous chaque produit. |
| **Le Comptoir & la Caisse sécurisée** | **Backend (Serveur Next.js)** | **Lui seul fait foi** : il vérifie le stock restant, recalcule le vrai total (`articles + emballage cadeau + livraison Yaoundé`), lance le paiement et génère la facture PDF à la volée. |
| **Le Registre & les Archives** | **Base de données (PostgreSQL via Supabase)** | Enregistre dans des tables structurées les produits, les tarifs d'emballage, les zones de Yaoundé, les commandes et les paiements. |
| **L'Armoire aux photos** | **Stockage de fichiers (Supabase Storage)** | Héberge les photos compressées (`WebP`) des produits du catalogue. |
| **Le Bureau de la Gérante** | **Espace Admin protégé** | Écran privé réservé **uniquement à Dr Kengne** pour gérer ses produits/stocks, préparer l'emballage cadeau et marquer les colis comme expédiés. |
| **Les Partenaires extérieurs** | **Agrégateur Mobile Money & Service E-mail** | L'intermédiaire qui déclenche le paiement Orange Money / MTN MoMo sur le téléphone du client et le service qui envoie la facture par e-mail. |

---

## 2. Les deux secrets de ton architecture pro

### Secret n°1 : Le « Monolithe Modulaire » (Une seule application, 5 tiroirs étanches)

Plutôt que de créer plusieurs serveurs compliqués (*microservices*) ou de tout mélanger en vrac, on construit **une seule application `Next.js` (TypeScript)** rangée à l'intérieur en **5 dossiers métiers indépendants** (`src/modules/`) :
1. `catalog` : catégories, produits, stocks (10 par défaut), tarifs d'emballage et zones de Yaoundé ;
2. `ordering` : panier, commande invité, calcul serveur en `FCFA` et copie figée des prix (*snapshot*) ;
3. `payment` : déclenchement et confirmation des paiements **Orange Money & MTN Mobile Money** ;
4. `invoicing` : génération directe du fichier PDF de la facture à partir de la commande validée + envoi e-mail / lien WhatsApp ;
5. `admin` : tableau de bord exclusif de Dr Kengne (catalogue, stocks, préparation cadeau, expédition).

### Secret n°2 : La « Prise Universelle » (*Ports & Adapters*)

Ton module de commande ne parle jamais directement à une marque d'API externe : il parle à une **prise standard** (une interface TypeScript appelée `Port`, ex. `PaymentGatewayPort`). Dessus, on branche l'**Adaptateur** du prestataire choisi. Si demain tu changes de prestataire Mobile Money, **tu ne changes qu'un seul fichier** sans toucher au reste du site.

---

## 3. Comment marche un Paiement Marchand Mobile Money ? (Expliqué de A à Z)

Tu as mentionné n'avoir jamais intégré de paiement marchand auparavant : rassure-toi, c'est beaucoup plus simple qu'il n'y paraît une fois qu'on connaît le mécanisme !

### 3.1 Pourquoi passe-t-on par un « Agrégateur » ?
Au Cameroun, se connecter directement chez MTN et chez Orange séparément demande deux contrats techniques lourds. Les développeurs passent donc par une passerelle appelée **Agrégateur de paiement** (ex. **NotchPay**, **CamPay** ou **CinetPay**) qui te donne **une seule API** capable d'encaisser à la fois **Orange Money** et **MTN Mobile Money**.

### 3.2 Les deux modes : Mode Test (*Sandbox*) vs Mode Réel (*Live / KYC*)
1. **Pendant que tu codes (Mode *Sandbox* / Test)** : tu crées un compte développeur en 5 minutes et tu reçois des **clés de test (`Sandbox Keys`)**. Elles te permettent de simuler sur ton ordinateur un paiement Orange Money réussi ou refusé sans dépenser `1 FCFA` !
2. **Pour encaisser de vrais clients (Mode *Live* et validation *KYC*)** : avant d'autoriser le virement de l'argent réel vers le compte de Dr Kengne, l'agrégateur vérifie l'identité du marchand (*KYC = Know Your Customer*, pièces justificatives de Mme Kengne). C'est uniquement ce délai administratif de vérification par l'agrégateur qu'on appelait `RISK-01` dans le dossier !

### 3.3 Que se passe-t-il techniquement quand un client paie ? (Les 4 étapes)
1. **Demande serveur (`Initiate`)** : Le client choisit *Orange Money* ou *MTN MoMo* et tape son numéro (`69...` ou `67...`). **Notre serveur** calcule le vrai montant (ex. `39 500 FCFA`) et envoie une requête secrète à l'agrégateur : *« Demande `39 500 FCFA` au numéro `69X XX XX XX` pour la commande `CMD-0042` »*.
2. **Validation sur le téléphone du client (*Push USSD*)** : L'agrégateur déclenche la fenêtre officielle Orange Money (`#150#`) ou MTN MoMo (`*126#`) sur le téléphone du client. Le client tape son code PIN secret directement chez son opérateur (**notre site ne voit jamais son code PIN !**).
3. **Notification automatique (*Webhook*)** : Dès que le client valide son code PIN, le serveur de l'agrégateur envoie automatiquement un message HTTP vers notre adresse `/api/webhooks/payment` pour dire : *« La commande `CMD-0042` est bien payée ! »*.
4. **Vérification de la signature (`HMAC`) & Facture** : Pour être sûr à 100 % que ce message vient bien de l'agrégateur (et pas d'un pirate), notre serveur vérifie le cachet cryptographique (`HMAC`) attaché au message, passe la commande à `PAID` (*Payée*), décrémente définitivement le stock et débloque la **facture PDF acquittée**.

---

## 4. Traducteur Complet des Termes des Diagrammes (Langage Technique → Français Courant)

Tu n'as pas besoin d'apprendre le jargon par cœur : voici la **traduction en français de tous les jours** de chaque mot technique présent dans les diagrammes de `02-DOSSIER-ARCHITECTURE-ARC42-ET-UML.md`, classé par type de schéma !

### 4.1 Termes de la Base de Données (`DIAG-06` — Modèle `erDiagram`)

| Mot écrit dans le diagramme | Traduction en français simple | Exemple concret dans notre boutique |
| :--- | :--- | :--- |
| **`PK`** (*Primary Key*) | **Numéro de carte d'identité unique** de la ligne | Chaque produit ou commande a un identifiant unique pour ne jamais le confondre avec un autre. |
| **`FK`** (*Foreign Key*) | **Flèche de renvoi vers une autre table** | Dans `PRODUCTS`, `category_id FK` pointe vers la catégorie *« Cadeaux de mariage »*. |
| **`uuid`** | **Code d'identité très long généré au hasard** | Ex. `9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d` (plus sûr que `1, 2, 3` qu'on peut deviner). |
| **`bigint`** | **Grand nombre entier sans virgule** | Ex. `35000` pour `35 000 FCFA` (évite tout bug d'arrondi de centimes). |
| **`int`** | **Petit nombre entier** | Ex. `10` pour le stock de 10 articles ou `2` pour une quantité achetée. |
| **`text`** | **Texte libre** | Nom du client (`"Mme Ngo"`), quartier (`"Yaoundé - Bastos"`), message sur la carte cadeau. |
| **`boolean`** | **Case à cocher Oui / Non (`vrai` ou `faux`)** | `is_active = true` (le produit est visible en boutique) ou `false` (caché). |
| **`timestamptz`** | **Date et heure exactes avec fuseau horaire** | `2026-11-25 14:30:00+01` (heure exacte de Yaoundé où la facture a été émise). |
| **`slug`** | **Version propre du nom utilisée dans l'adresse web** | `"Mixeur Moulinex 500W"` devient `/produit/mixeur-moulinex-500w` (joli lien à envoyer sur WhatsApp). |
| **`snapshot`** | **Photocopie figée au moment de l'achat** | `product_name_snapshot` copie le nom et le prix du jour pour que la facture reste figée même si Dr Kengne change ses prix demain. |
| **`tracking_token_hash`** | **Empreinte secrète (illisible) du lien privé de suivi** | Sert à vérifier que le lien secret du client est authentique sans stocker le secret en clair dans la base. |

### 4.2 Termes du Code Métier (`DIAG-05` — Diagramme de Classes `classDiagram`)

| Mot écrit dans le diagramme | Traduction en français simple | Exemple concret dans notre boutique |
| :--- | :--- | :--- |
| **`class`** (une boîte) | **Un moule d'objet dans le code TypeScript** | Le moule `Order` décrit ce qu'est une commande et les calculs qu'elle a le droit d'exécuter. |
| **Mot suivi de `()`** (ex. `markPaid()`) | **Une action / commande exécutable par cet objet** | `hasEnoughStock(2)` pose la question : *« Est-ce qu'il reste au moins 2 exemplaires ? »*. |
| **`<<Interface>>` (`Port`)** | **Une prise murale / un contrat de service standard** | `PaymentGatewayPort` décrit *ce qu'on attend* d'un outil Mobile Money sans citer encore sa marque. |
| **`Adapter`** | **L'adaptateur concret branché sur la prise** | `CameroonMobileMoneyAdapter` traduit nos ordres vers l'API réelle d'Orange Money / MTN MoMo. |
| **`Uint8Array`** | **Les données brutes d'un fichier en mémoire** | Le fichier PDF tout juste fabriqué dans la mémoire du serveur avant d'être envoyé au téléphone du client. |
| **`void`** | **Action qui modifie l'objet sans renvoyer de valeur** | `markShipped()` change simplement l'état de la commande à *Expédiée*. |

### 4.3 Termes de l'Architecture Web & Serveur (`DIAG-02`, `DIAG-03`, `DIAG-04`, `DIAG-09`)

| Mot écrit dans les diagrammes | Traduction en français simple | À quoi ça sert concrètement ? |
| :--- | :--- | :--- |
| **`Next.js` / `React`** | **La boîte à outils qui fabrique les pages web et le serveur** | Permet de construire à la fois ce que voit le client (vitrine) et le cerveau sécurisé (serveur) dans un seul projet. |
| **`Server Actions` & `Route Handlers`** | **Les guichets sécurisés du serveur** | Quand le client clique sur « Commander », la demande arrive à ce guichet qui vérifie les stocks et les vrais prix. |
| **`server-only`** | **Étiquette « Interdit au navigateur du client »** | Empêche par erreur d'envoyer un fichier secret (clé API, requête base de données) sur le téléphone du visiteur. |
| **`ISR` / `Edge CDN` (Cache)** | **Photocopies rapides placées près des utilisateurs** | Quand 50 personnes ouvrent un lien produit WhatsApp, le site répond instantanément sans fatiguer la base de données. |
| **`OpenGraph`** | **La carte d'aperçu automatique sur WhatsApp** | Quand Dr Kengne colle un lien produit dans WhatsApp, la photo, le titre et le prix apparaissent joliment dans la bulle. |
| **`wa.me`** | **Lien officiel qui ouvre directement WhatsApp** | Permet un bouton *« Partager ma facture / Contacter la boutique sur WhatsApp »* en 1 clic. |
| **`WebP`** | **Format d'image moderne très léger** | Une photo nette pèse 5 fois moins lourd qu'un gros JPEG : la boutique s'ouvre vite même en 3G à Yaoundé. |
| **`Pooler`** | **Guichetier qui organise la file d'attente vers PostgreSQL** | Évite que la base de données sature si beaucoup de clients ouvrent le site en même temps. |
| **`RLS` (*Row-Level Security*)** | **Vigile intégré dans la base de données (ligne par ligne)** | Même si quelqu'un essaie de lire la table `orders`, le vigile PostgreSQL lui répond *« Accès interdit »*. |
| **`JWT`** | **Badge d'accès électronique infalsifiable** | Le badge prouvant au serveur que c'est bien Dr Kengne (et personne d'autre) qui est connectée sur `/admin`. |
| **`SQL ACID`** | **Transaction « Tout ou Rien »** | Si la connexion coupe en plein milieu d'une commande, la base annule tout proprement : le stock ne disparaît jamais sans commande. |
| **`pdf-lib`** | **Petit outil logiciel qui dessine un fichier PDF** | Fabrique la facture PDF proprement en mémoire en moins d'un dixième de seconde. |
| **`HTTPS` / `TLS 1.3`** | **Tunnel chiffré (le cadenas dans le navigateur)** | Empêche quiconque sur un Wi-Fi public de lire les coordonnées ou les paiements échangés. |

### 4.4 Termes du Scénario de Paiement (`DIAG-07` — Séquence)

| Mot écrit dans le diagramme | Traduction en français simple | Ce qui se passe en vrai |
| :--- | :--- | :--- |
| **`POST` / `GET`** | **« Envoyer une demande » (`POST`) / « Lire une ressource » (`GET`)** | `POST` crée la commande ; `GET` télécharge la facture PDF. |
| **`HTTP 200 OK` / `Erreur 409`** | **Codes de réponse standard du serveur** | `200` = *« Tout s'est bien passé ! »* ; `409` = *« Conflit : l'article vient de passer en rupture de stock ! »*. |
| **`Webhook`** | **Rappel téléphonique automatique d'un serveur à un autre** | Dès que le client tape son PIN Orange Money / MTN MoMo, l'agrégateur appelle automatiquement notre serveur pour confirmer le paiement. |
| **`HMAC`** | **Signature secrète anti-faux messages** | Prouve que le Webhook vient bien de l'agrégateur officiel et non d'un pirate qui essaie de se faire livrer sans payer. |
| **`Idempotence`** | **Protection anti-doublon** | Si le réseau mobile envoie 2 fois la même confirmation, le serveur reconnaît le numéro déjà traité et ne valide la commande qu'1 seule fois. |
| **`Push USSD` (`#150#` / `*126#`)** | **Fenêtre de confirmation Mobile Money sur le téléphone** | L'écran noir/gris qui apparaît automatiquement sur le téléphone du client pour taper son code PIN secret. |

### 4.5 Différence rapide entre `DIAG-05` (Classes) et `DIAG-06` (Base de Données)
- **`DIAG-06` (`erDiagram`)** = **les tableaux Excel rangés sur le disque dur** (uniquement les colonnes enregistrées).
- **`DIAG-05` (`classDiagram`)** = **les objets intelligents dans le code** qui utilisent ces tableaux pour calculer les prix et faire respecter les règles métier.
- *(Rappel sur les symboles aux extrémités des traits dans `DIAG-06` : `||` = exactement 1, `o|` = 0 ou 1, `|{` = au moins 1, `o{` = 0 ou plusieurs.)*

---

## 5. Décisions Métier V1 Retenues (Prêtes à Coder)

Voici les paramètres retenus suite à ton arbitrage pour avancer immédiatement sans attendre :

| Paramètre Métier | Valeur Retenue pour la V1 | Évolutivité prévue |
| :--- | :--- | :--- |
| **Nom & Identité de la boutique** | À déterminer par Dr Kengne (nom temporaire configurable) | Stocké dans une ligne de configuration `store_settings` modifiable en 1 clic dans l'admin (nom, logo, téléphone, en-tête facture). |
| **Emballage cadeau (Packaging)** | **3 choix estimés** :<br/>1. *Sans emballage* (`0 FCFA`)<br/>2. *Emballage Cadeau Standard* (`1 500 FCFA` — petits appareils)<br/>3. *Emballage Mariage Prestige + Carte message* (`3 000 FCFA`) | Table `packaging_options` modifiable à tout moment par Dr Kengne depuis son espace admin. |
| **Livraison** | **Yaoundé uniquement en V1** :<br/>1. *Retrait sur place (Yaoundé)* (`0 FCFA`)<br/>2. *Yaoundé — Zone Centrale* (Bastos, Centre, Essos, Melen, Biyem-Assi, Omnisports...) : `2 000 FCFA`<br/>3. *Yaoundé — Périphérie* (Odza, Nkolbisson, Ekounou, Olembe, Messassi, Soa...) : `3 500 FCFA` | Table `delivery_zones` : Dr Kengne pourra ajuster les tarifs ou activer Douala/autres villes plus tard sans toucher au code. |
| **Modes de paiement** | **Orange Money** et **MTN Mobile Money** (`XAF`) | Isolés derrière `PaymentGatewayPort` (mode Sandbox immédiat pour le dev, activation Live dès clé marchande). |
| **Gestion des stocks** | Stock suivi sur chaque produit, **initialisé à `10` unités par défaut**, blocage automatique à `0`. | Modifiable produit par produit dans l'espace admin. |
| **Administration** | **Compte unique réservé à Dr Kengne** (inscriptions publiques désactivées). | Authentification sécurisée Supabase Auth (`owner`). |
| **Facture PDF** | Générée **à la volée** en mémoire depuis les données figées (*snapshots*) de la commande : téléchargement direct + e-mail + lien WhatsApp. | Aucun fichier lourd redondant à stocker, facture toujours identique au franc près. |

---

## 6. Plan d'Action en 6 Étapes pour Passer au Code

Dès que tu me dis « Go pour l'étape 1 », nous suivrons cet ordre précis :
1. **Étape 1 — Initialisation & Base SQL Supabase** : création du projet `Next.js (TypeScript)`, migrations SQL (`store_settings`, `categories`, `products` avec stock `10`, `packaging_options` 1 500 / 3 000 FCFA, `delivery_zones` Yaoundé, `orders`, `order_items`, `payments`, `invoices`) + sécurité `RLS`.
2. **Étape 2 — Vitrine Catalogue Mobile-First** : pages publiques rapides, prix en `FCFA` sous chaque produit, badge « Stock épuisé » à 0, aperçu WhatsApp OpenGraph et partage de lien / QR code.
3. **Étape 3 — Panier & Commande Invité Yaoundé** : sélection d'articles + choix Emballage cadeau (et petit mot mariage) + choix Zone de livraison Yaoundé + recalcul 100 % serveur.
4. **Étape 4 — Paiement Orange Money & MTN Mobile Money** : implémentation du `PaymentGatewayPort` avec mode simulation/Sandbox testable immédiatement + route Webhook sécurisée `HMAC`.
5. **Étape 5 — Facture PDF Instantanée & Partage** : génération PDF propre avec `pdf-lib` (détail articles + emballage + livraison Yaoundé + statut paiement), téléchargement direct, envoi e-mail et bouton WhatsApp.
6. **Étape 6 — Back-Office exclusif de Dr Kengne & Mise en ligne** : connexion sécurisée, gestion produits/stocks/tarifs, suivi de préparation (*Emballage cadeau à faire* → *Expédiée*), sonde `/api/health` et déploiement production.

---

## 7. Glossaire Rapide « Zéro Jargon »

- **Agrégateur Mobile Money** : Service intermédiaire (ex. NotchPay, CamPay, CinetPay) permettant à un site web d'encaisser Orange Money et MTN MoMo via une seule API.
- **HMAC (Signature Webhook)** : Sceau cryptographique secret prouvant qu'une confirmation de paiement vient réellement de l'agrégateur et non d'un fraudeur.
- **Idempotence** : Sécurité garantissant que si le réseau mobile renvoie deux fois la même requête ou confirmation de paiement, le client n'est débité ou facturé qu'une seule fois.
- **KYC (*Know Your Customer*)** : Vérification d'identité demandée par l'agrégateur de paiement à Dr Kengne avant d'activer les encaissements réels.
- **Monolithe Modulaire** : Une seule application déployée simplement, mais découpée en dossiers métiers strictement séparés.
- **Port & Adapter** : « Prise standard » (`Port`) dans ton code sur laquelle on branche le connecteur (`Adapter`) d'un service externe (Mobile Money, Email, PDF).
- **RLS (*Row-Level Security*)** : Règles de sécurité directement dans PostgreSQL interdisant à tout visiteur de lire les commandes des autres ou de modifier les prix.
- **Sandbox** : Environnement d'essai fourni par l'agrégateur de paiement pour tester Orange Money et MTN MoMo avec de la fausse monnaie pendant le développement.
- **Snapshot (Instantané)** : Copie figée du nom et du prix d'un article (et des frais d'emballage/livraison) dans la commande au moment de l'achat pour que la facture ne change jamais plus tard.
