# 02 — Dossier d'Architecture Logicielle Complet (arc42, Modèle C4 & UML 2.5.1)

Ce dossier constitue la référence d'architecture de production de la plateforme e-commerce de **Dr KENGNE F. Ange** (vente d'électroménager, d'appareils électroniques et de cadeaux de mariage à **Yaoundé**, avec services d'**emballage cadeau**, de **livraison** et paiement **Orange Money / MTN Mobile Money**). Il suit le standard **arc42 (§1 à §12)** combiné au **modèle C4** et aux diagrammes **OMG UML 2.5.1**, tous compatibles avec l'aperçu graphique direct de ton éditeur.

> [!TIP]
> **Nouveau en architecture, UML ou paiement Mobile Money ?** Lis en complément le [Guide Pédagogique Complet (`00-GUIDE-PEDAGOGIQUE-ARCHITECTURE-ET-UML.md`)](../00-GUIDE-PEDAGOGIQUE-ARCHITECTURE-ET-UML.md). Chaque diagramme ci-dessous est précédé d'un encadré d'explication rapide et d'exemples concrets.

---

## §1. Introduction et Objectifs (arc42 §1)

### 1.1 Objectif Métier
Mettre à disposition de **Dr Kengne F. Ange** une boutique en ligne mobile-first, rapide et partageable par lien ou QR code sur WhatsApp, permettant :
1. Aux clients de découvrir le catalogue d'électroménager, d'électronique et de cadeaux de mariage avec **prix en `FCFA (XAF)` sous chaque article** et gestion automatique du stock (`10` unités par défaut) ;
2. De sélectionner leurs services secondaires : **emballage cadeau** (*Standard 1 500 FCFA* ou *Mariage Prestige 3 000 FCFA avec message*) et **livraison à Yaoundé** (*Zone Centrale 2 000 FCFA*, *Périphérie 3 500 FCFA* ou *Retrait 0 FCFA*) ;
3. De régler simplement par **Orange Money** ou **MTN Mobile Money** et d'obtenir immédiatement leur **facture PDF récapitulative** (téléchargement direct, e-mail et lien WhatsApp) ;
4. À **Dr Kengne** (administratrice unique) de gérer ses produits, ses stocks, le nom/logo de sa boutique et la préparation/expédition des commandes.

### 1.2 Attributs de Qualité Prioritaires
1. **Intégrité financière & exactitude des factures** (`RG-01` à `RG-04`) : recalcul exclusif côté serveur, montants entiers `XAF`, snapshots historiques immuables.
2. **Performance mobile & sobriété des ressources** (`REQ-NF-01`, `REQ-NF-02`) : mise en cache intelligente du catalogue (`ISR`), photos compressées en `WebP` et génération PDF en mémoire à la volée sans duplication de fichiers.
3. **Sécurité de production** (`REQ-NF-03`, OWASP ASVS 5.0 Niveau 2) : protection des commandes invités par jeton cryptographique, `Row-Level Security (RLS)` intégral et back-office mono-administrateur verrouillé.
4. **Simplicité et maintenabilité** (`REQ-NF-06`) : une seule application modulaire TypeScript facile à faire évoluer.

---

## §2. Contraintes d'Architecture (arc42 §2)

| Type | Contrainte | Conséquence Architecturale |
| :--- | :--- | :--- |
| **Zone & Réseau** | Lancement ciblé sur **Yaoundé** (`+237`), navigation majoritairement sur smartphone depuis WhatsApp. | Pages légères mises en cache, sélecteur structuré des zones de Yaoundé, idempotence réseau sur les paiements. |
| **Paiements** | **Orange Money** et **MTN Mobile Money** en `FCFA (XAF)`. | Intégration via `PaymentGatewayPort` avec environnement Sandbox de test et vérification cryptographique des webhooks. |
| **Stocks & Admin** | Stock limité (`10` unités par défaut par article) et administration assurée uniquement par Dr Kengne. | Contrôle transactionnel atomique des stocks en SQL et fermeture des inscriptions publiques sur le service d'authentification. |
| **Identité évolutive** | Nom commercial et visuel définitifs encore à préciser par la cliente. | Table de configuration `store_settings` alimentant dynamiquement le site et l'en-tête des factures PDF. |

---

## §3. Contexte et Périmètre du Système — C4 Niveau 1 (arc42 §3)

### Diagramme `DIAG-02` — Vue Contexte Système (Zoom Niveau 1)

> [!NOTE]
> **Comment lire ce diagramme (30 secondes)**
> - **Analogie (Vue Satellite Google Maps)** : notre application est la boîte centrale mise en évidence ; autour d'elle, tu vois les **2 personnes** qui l'utilisent (à gauche) et les **3 services externes** avec lesquels elle échange (à droite).
> - **Sens de lecture** : chaque flèche indique *qui envoie quoi à qui* et par quel canal sécurisé (`HTTPS`).

```mermaid
flowchart LR
    subgraph Humains["Utilisateurs Humains"]
        direction TB
        Customer["Client Acheteur — (Smartphone / PC a Yaounde)"]
        Admin["Dr Kengne — (Administratrice unique)"]
    end

    subgraph SystemeCentral["Perimetre de Notre Application (C4 Niveau 1)"]
        Ecommerce["Plateforme Vitrine et E-Commerce — (Next.js + Supabase) — Catalogue, Options Cadeau/Livraison, — Paiement Mobile Money et Facture PDF"]
    end

    subgraph Externes["Services Externes"]
        direction TB
        WhatsApp["WhatsApp — (Partage de liens et apercus produits)"]
        MoMoGW["Agregateur Mobile Money Cameroun — (Orange Money et MTN MoMo)"]
        EmailSvc["Service E-mail Transactionnel — (Envoi de la facture PDF)"]
    end

    WhatsApp -->|"1. Client clique sur le lien recu"| Customer
    Customer -->|"2. Parcourt prix, choisit options, paie et telecharge PDF (HTTPS)"| Ecommerce
    Admin -->|"3. Gere produits/stocks (10) et expedie les colis (HTTPS Auth)"| Ecommerce
    Ecommerce -->|"4. Lance paiement XAF et recoit webhook signe (HTTPS / HMAC)"| MoMoGW
    Ecommerce -->|"5. Envoie la facture PDF si e-mail fourni (HTTPS)"| EmailSvc
    Ecommerce -.->|"6. Fournit apercu OpenGraph et lien wa.me"| WhatsApp
```

---

## §4. Stratégie de Solution (arc42 §4)

| Décision Structurante | Choix Retenu | Bénéfice Concret & Référence ADR |
| :--- | :--- | :--- |
| **Style architectural** | **Monolithe Modulaire Full-Stack** (`Next.js App Router` TypeScript) | Une seule application simple à déployer, rapide sur mobile (cache `ISR`), découpée en 5 modules internes propres ([ADR-0001](./adr/ADR-0001-monolithe-modulaire-nextjs-supabase.md)). |
| **Persistance & Médias** | **Supabase** (`PostgreSQL 15+` avec `RLS`, `Auth`, `Storage`) | Transactions SQL fiables pour décrémenter le stock de `10`, sécurité ligne par ligne et stockage optimisé des photos produits en `WebP` ([ADR-0001](./adr/ADR-0001-monolithe-modulaire-nextjs-supabase.md), [ADR-0005](./adr/ADR-0005-securite-supabase-rls-et-rbac-admin.md)). |
| **Expérience Client** | **Commande Invité sans compte** + `tracking_token` secret 256 bits | Achat rapide en 1 minute depuis WhatsApp et accès strictement privé à la facture ([ADR-0002](./adr/ADR-0002-commande-invite-sans-compte-et-jeton-suivi.md)). |
| **Paiement Cameroun** | **Orange Money & MTN MoMo** derrière `PaymentGatewayPort` | Sépare la logique de commande de l'agrégateur externe ; permet de coder/tester en Sandbox immédiatement puis de passer en Live par simple clé d'environnement ([ADR-0003](./adr/ADR-0003-paiement-hybride-cameroun-ports-adapters.md)). |
| **Facturation PDF sobre** | Montants entiers `bigint` (`XAF`) + **Snapshots SQL** + **Rendu PDF à la volée (`pdf-lib`)** | Facture PDF générée instantanément en mémoire depuis les données figées de la commande : zéro fichier PDF dupliqué sur disque et fidélité comptable éternelle ([ADR-0004](./adr/ADR-0004-modelisation-prix-xaf-snapshots-et-facturation-pdf.md)). |

---

## §5. Vue des Briques Techniques et Modules — C4 Niveaux 2 & 3 (arc42 §5)

### 5.1 Diagramme `DIAG-03` — Vue Conteneurs Techniques (Zoom Niveau 2)

> [!NOTE]
> **Comment lire ce diagramme (30 secondes)**
> - **Analogie (Les Pièces Techniques du Bâtiment)** : nous avons ouvert la boîte centrale de `DIAG-02` pour voir les **5 briques logicielles** qui travaillent ensemble.
> - **Point clé à observer** : le téléphone du client ne modifie **jamais** la base de données directement ; toute commande passe obligatoirement par le **Serveur Next.js** qui vérifie les stocks et recalcule les prix !

```mermaid
flowchart TB
    Customer["Client Acheteur (Mobile / PC)"]
    Admin["Dr Kengne (Administratrice unique)"]

    subgraph Plateforme["Plateforme E-Commerce Dr Kengne (C4 Niveau 2 - Conteneurs)"]
        direction TB
        WebUI["1. Interface Web Mobile-First et Espace Admin — (Next.js React / Tailwind CSS) — Catalogue, Panier Options, Suivi et Back-Office"]
        AppServer["2. Serveur Applicatif Monolithe Modulaire — (Next.js Server Actions et Route Handlers - server-only) — Recalcul prix XAF, Controle stock, Paiement, Generation PDF en memoire"]
        Postgres[("3. Base de Donnees Relationnelle — (Supabase PostgreSQL 15+ avec RLS) — Produits, Stocks, Zones Yaounde, Commandes, Snapshots, Paiements")]
        SupaAuth["4. Authentification Admin — (Supabase Auth - Compte unique Owner) — Inscriptions publiques desactivees"]
        SupaStorage[("5. Stockage Photos Catalogue — (Supabase Storage - Bucket public WebP) — Photos compressees des produits")]
    end

    MoMoGW["Agregateur Mobile Money — (Orange Money / MTN MoMo)"]
    EmailSvc["Service E-mail — (Envoi Facture PDF)"]

    Customer -->|"Navigue et commande (HTTPS)"| WebUI
    Admin -->|"Administre offre et expeditions (HTTPS)"| WebUI
    Admin -->|"Connexion securisee"| SupaAuth
    WebUI -->|"Appels serveur valides"| AppServer
    WebUI -->|"Affiche photos produits (Cache CDN)"| SupaStorage
    AppServer -->|"Verifie jeton admin (getClaims)"| SupaAuth
    AppServer -->|"Transactions SQL ACID"| Postgres
    AppServer -->|"Televerse photos WebP compressees"| SupaStorage
    AppServer -->|"Initie paiement OM/MoMo"| MoMoGW
    MoMoGW -->|"Webhook confirmation signe HMAC"| AppServer
    AppServer -->|"Envoie PDF genere en memoire"| EmailSvc
```

### 5.2 Diagramme `DIAG-04` — Vue Composants Internes du Serveur (Zoom Niveau 3)

> [!NOTE]
> **Comment lire ce diagramme (30 secondes)**
> - **Analogie (Les 5 Tiroirs Métier + Les 3 Prises Universelles)** : voici comment nous rangeons l'intérieur du **Serveur Next.js (`src/modules/`)**.
> - En haut, les **5 modules métier** (`catalog`, `ordering`, `payment`, `invoicing`, `admin`) ; en bas, les **3 Ports & Adaptateurs** qui isolent Mobile Money, le générateur PDF `pdf-lib` et l'envoi d'e-mail.

```mermaid
flowchart TB
    WebUI["Interface Web et Back-Office (src/app/)"]
    WebhookIn["Webhook Entrant Mobile Money (/api/webhooks/payment)"]

    subgraph ServeurNext["Interieur du Serveur Next.js : Les 5 Modules Metier (src/modules/)"]
        direction TB
        subgraph CoeurMetier["Modules Metier"]
            CatalogMod["Module 1 : catalog — Produits, prix XAF, stock (defaut 10), — tarifs emballage et zones Yaounde"]
            OrderingMod["Module 2 : ordering — Panier, recalcul serveur XAF, — snapshots figes et statuts commande"]
            PaymentMod["Module 3 : payment — Demande Orange Money / MTN MoMo, — idempotence et validation webhook"]
            InvoicingMod["Module 4 : invoicing — Numerotation facture et assemblage — articles + besoins secondaires"]
            AdminMod["Module 5 : admin — Parametres boutique, gestion stocks, — preparation cadeau et expedition"]
        end

        subgraph PortsAdapters["Prises Universelles (Ports et Adapters)"]
            PayPort["PaymentGatewayPort — (Adaptateur Sandbox + Adaptateur Live OM/MoMo)"]
            PdfPort["InvoiceGeneratorPort — (Adaptateur pdf-lib en memoire)"]
            NotifPort["NotificationPort — (Adaptateur E-mail + Lien WhatsApp wa.me)"]
        end
    end

    DB[("PostgreSQL Supabase")]

    WebUI --> CatalogMod
    WebUI --> OrderingMod
    WebUI --> AdminMod
    WebhookIn --> PaymentMod

    OrderingMod -->|"Lit vrais prix et verifie stock"| CatalogMod
    OrderingMod -->|"Lance le paiement choisi"| PaymentMod
    PaymentMod -->|"Confirme commande payee"| OrderingMod
    PaymentMod -->|"Declenche emission facture"| InvoicingMod
    AdminMod -->|"Met a jour catalogue et tarifs"| CatalogMod
    AdminMod -->|"Avance preparation et expedition"| OrderingMod

    PaymentMod --> PayPort
    InvoicingMod --> PdfPort
    InvoicingMod --> NotifPort

    CatalogMod --> DB
    OrderingMod --> DB
    PaymentMod --> DB
    InvoicingMod --> DB
```

---

### 5.3 Diagramme `DIAG-05` — Les Objets Métier Intelligents dans le Code (`classDiagram` UML)

> [!NOTE]
> **Comment lire ce diagramme facilement (sans blocage !)**
> - **Que représente-t-il ?** Contrairement à la base de données qui ne fait que stocker du texte et des chiffres, ce schéma montre les **objets intelligents dans ton code TypeScript** qui vérifient les règles métier.
> - **Dans chaque boîte** : la moitié du haut liste les **informations** de l'objet ; la moitié du bas (avec les parenthèses `()`) liste les **actions sécurisées** qu'il sait faire.
> - **Sens des 3 flèches utilisées ici** :
>   - `Order "1" *-- "1..*" OrderItem` (**losange noir** = *contient*) : une Commande contient obligatoirement `1 ou plusieurs` lignes d'articles.
>   - `A --> B` (**flèche simple** = *utilise / référence*) : par ex. une Facture s'appuie sur une Commande.
>   - `Adapter ..|> Port` (**flèche pointillée triangulaire** = *se branche sur la prise*) : l'adaptateur Mobile Money implémente la prise `PaymentGatewayPort`.

```mermaid
classDiagram
    class MoneyXAF {
        +bigint amount
        +add(MoneyXAF other) MoneyXAF
        +multiply(int qty) MoneyXAF
        +formatFCFA() string
    }

    class Product {
        +UUID id
        +string name
        +MoneyXAF unitPriceXaf
        +int stockQuantity
        +boolean isActive
        +hasEnoughStock(int qty) boolean
    }

    class Order {
        +UUID id
        +string orderNumber
        +boolean hasGiftPackaging
        +MoneyXAF packagingFeeXaf
        +string giftMessage
        +boolean hasDelivery
        +string yaoundeZoneName
        +MoneyXAF deliveryFeeXaf
        +MoneyXAF totalXaf
        +OrderStatus status
        +recomputeTotalServerSide() void
        +markPaid() void
        +markGiftWrapped() void
        +markShipped() void
    }

    class OrderItem {
        +string productNameSnapshot
        +MoneyXAF unitPriceSnapshot
        +int quantity
        +MoneyXAF lineTotalXaf
    }

    class Invoice {
        +string invoiceNumber
        +DateTime issuedAt
        +renderPdfBytes(Order order) Uint8Array
    }

    class PaymentGatewayPort {
        <<Interface>>
        +initiateMobileMoney(Order order, string operator, string phone) PaymentResult
        +verifyWebhook(string rawBody, string signature) WebhookOutcome
    }

    class CameroonMobileMoneyAdapter {
        +initiateMobileMoney(Order order, string operator, string phone) PaymentResult
        +verifyWebhook(string rawBody, string signature) WebhookOutcome
    }

    Order "1" *-- "1..*" OrderItem : contient au moins 1 article
    OrderItem "*" --> "1" Product : verifie prix et stock initial
    Invoice "1" --> "1" Order : genere le PDF depuis la commande
    Order ..> MoneyXAF : calcule sans erreur d'arrondi
    CameroonMobileMoneyAdapter ..|> PaymentGatewayPort : se branche sur la prise
```

---

### 5.4 Diagramme `DIAG-06` — Les Tables de la Base de Données PostgreSQL (`erDiagram`)

> [!NOTE]
> **Comment lire ce diagramme facilement (analogie des feuilles Excel reliées)**
> - **Chaque boîte = 1 table SQL** dans Supabase PostgreSQL. J'ai volontairement gardé uniquement les colonnes essentielles sur le dessin pour qu'il soit limpide !
> - **Comment lire les symboles aux extrémités des traits ?**
>   - `||` = **exactement 1** | `o|` = **0 ou 1 (optionnel)** | `|{` = **1 ou plusieurs (au moins 1)** | `o{` = **0 ou plusieurs**.
>   - *Exemple de lecture en français* : `CATEGORIES ||--o{ PRODUCTS` se lit : **« 1 catégorie contient 0 ou plusieurs produits »**.
>   - *Autre exemple* : `ORDERS ||--|{ ORDER_ITEMS` se lit : **« 1 commande contient obligatoirement 1 ou plusieurs lignes d'articles »**.

```mermaid
erDiagram
    CATEGORIES ||--o{ PRODUCTS : "regroupe"
    PRODUCTS ||--o{ ORDER_ITEMS : "est_achete_dans"
    PACKAGING_OPTIONS ||--o{ ORDERS : "tarife_emballage_matriciel"
    DELIVERY_ZONES ||--o{ ORDERS : "tarife_zone_livraison"
    ORDERS ||--|{ ORDER_ITEMS : "contient_articles"
    ORDERS ||--o{ PAYMENTS : "enregistre_preuves_et_momo"
    ORDERS ||--o| INVOICES : "numerote_facture"

    STORE_SETTINGS {
        int id PK
        text store_name
        text whatsapp_phone
        text logo_path
        text om_deposit_number
        text momo_deposit_number
    }

    CATEGORIES {
        uuid id PK
        text name
        text slug
    }

    PRODUCTS {
        uuid id PK
        uuid category_id FK
        text name
        bigint unit_price_xaf
        int stock_quantity
        text size_tier
        boolean is_fragile
        boolean is_active
    }

    PACKAGING_OPTIONS {
        uuid id PK
        text code
        text name
        bigint price_small_xaf
        bigint price_medium_xaf
        bigint price_large_xaf
    }

    DELIVERY_ZONES {
        uuid id PK
        text city
        text zone_name
        bigint fee_xaf
        boolean is_intercity
    }

    ORDERS {
        uuid id PK
        text order_number
        text tracking_token_hash
        text customer_name
        text customer_phone
        uuid packaging_option_id FK
        bigint packaging_fee_xaf
        text gift_message
        uuid delivery_zone_id FK
        text delivery_address
        bigint delivery_fee_xaf
        bigint total_xaf
        text status
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        text product_name_snapshot
        bigint unit_price_xaf
        text size_tier_snapshot
        boolean is_fragile_snapshot
        bigint packaging_fee_xaf
        int quantity
    }

    PAYMENTS {
        uuid id PK
        uuid order_id FK
        text operator
        text provider_reference
        text sms_reference
        text receipt_image_path
        bigint amount_xaf
        text status
    }

    INVOICES {
        uuid id PK
        uuid order_id FK
        text invoice_number
        timestamptz issued_at
    }
```

#### Exemple concret pour tout visualiser d'un coup (Une vraie commande à Yaoundé)
Imaginons que **Mme Ngo** ouvre le lien WhatsApp envoyé par Dr Kengne pour offrir un cadeau de mariage :
1. Dans `PRODUCTS`, le **Mixeur Moulinex** coûte `35 000 FCFA` et son `stock_quantity` vaut `10`.
2. Mme Ngo choisit 1 Mixeur + **Emballage Mariage Prestige** (`3 000 FCFA` dans `PACKAGING_OPTIONS`, avec le mot *« Heureux ménage ! »*) + **Livraison Yaoundé — Zone Centrale (Bastos)** (`2 000 FCFA` dans `DELIVERY_ZONES`) et paie par **Orange Money**.
3. Voici exactement ce que la base de données enregistre :
   - **1 ligne dans `ORDERS`** : `order_number = "CMD-2026-0001"`, `packaging_fee_xaf = 3000`, `delivery_fee_xaf = 2000`, `total_xaf = 40000`, `status = "PAID"`.
   - **1 ligne dans `ORDER_ITEMS`** : `product_name_snapshot = "Mixeur Moulinex"`, `unit_price_xaf = 35000`, `quantity = 1`. *(Si Dr Kengne change le prix du mixeur demain à `38 000`, cette ligne reste figée à `35 000` !)*
   - **Mise à jour dans `PRODUCTS`** : `stock_quantity` passe de `10` à `9`.
   - **1 ligne dans `PAYMENTS`** : `operator = "ORANGE_MONEY"`, `amount_xaf = 40000`, `status = "CONFIRMED"`.
   - **1 ligne dans `INVOICES`** : `invoice_number = "FAC-2026-0001"`, qui permet de générer à tout moment le PDF officiel de `40 000 FCFA` !

---

## §6. Vue Dynamique — Scénarios d'Exécution & Cycle de Vie (arc42 §6)

### 6.1 Diagramme `DIAG-07` — Séquence d'Achat, Paiement OM/MoMo & Facture PDF (`sequenceDiagram`)

> [!NOTE]
> **Comment lire ce diagramme (30 secondes)**
> - **Sens de lecture** : de haut en bas (étape `1` jusqu'à la fin), exactement comme un échange de messages.
> - **Les cadres `alt` (« Si / Sinon »)** montrent comment le système réagit proprement si le stock est épuisé ou si le paiement Mobile Money échoue sur le téléphone du client.

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client Acheteur (Yaounde)
    participant UI as Interface Next.js Mobile
    participant Srv as Serveur (Ordering + Payment + Invoicing)
    participant DB as PostgreSQL Supabase
    participant MoMo as Agregateur (Orange Money / MTN MoMo)
    participant Mail as Service E-mail

    Client->>UI: Choisit article(s) + Emballage cadeau + Zone Yaounde + Operateur (OM ou MoMo)
    UI->>Srv: POST commande invite (IDs produits, quantites, ID emballage, ID zone, telephone +237, cle idempotence)
    Srv->>DB: Verifie stock disponible (>= quantite) et lit vrais tarifs XAF

    alt Stock insuffisant (stock = 0 ou inferieur a la demande)
        DB-->>Srv: Stock insuffisant
        Srv-->>UI: Erreur 409 (Quantite indisponible en stock)
        UI-->>Client: Invite a ajuster la quantite
    else Stock disponible
        Srv->>DB: Reserve stock, recalcule total_xaf, cree Order (PENDING_PAYMENT) + OrderItems (snapshots) + tracking_token_hash
        Srv->>MoMo: Initie collecte Mobile Money (montant serveur XAF, operateur OM/MoMo, reference unique)
        MoMo-->>Srv: Collecte initiee (Push USSD envoye au telephone)
        Srv-->>UI: Redirige vers page d'attente / suivi securisee
        UI-->>Client: Invite a valider sur son telephone (#150# ou *126#)

        alt Client valide son code PIN Mobile Money (Succes)
            MoMo->>Srv: POST /api/webhooks/payment (corps brut + signature HMAC)
            Srv->>Srv: Verifie signature HMAC et idempotence
            Srv->>DB: Confirme Payment, passe Order a PAID et emet numero Invoice
            opt Adresse e-mail renseignee par le client
                Srv->>Mail: Genere le PDF en memoire (pdf-lib) et l'envoie en piece jointe
            end
            Srv-->>MoMo: HTTP 200 OK
            UI-->>Client: Affiche bouton 'Telecharger ma Facture PDF' + bouton 'Partager sur WhatsApp'
            Client->>Srv: GET /api/invoices/[trackingToken]/pdf
            Srv->>DB: Lit snapshots immuables Order + OrderItems + Invoice
            Srv-->>Client: Renvoie le fichier Facture PDF officiel genere a la volee
        else Paiement refuse, annule ou expire
            MoMo->>Srv: POST /api/webhooks/payment (statut FAILED / EXPIRED)
            Srv->>DB: Marque Payment FAILED, passe Order a PAYMENT_FAILED et restitue le stock (+quantite)
            Srv-->>MoMo: HTTP 200 OK
            UI-->>Client: Propose de relancer le paiement Orange Money ou MTN MoMo en 1 clic
        end
    end
```

### 6.2 Diagramme `DIAG-08` — Cycle de Vie d'une Commande et de son Expédition (`stateDiagram-v2`)

> [!NOTE]
> **Comment lire ce diagramme (30 secondes)**
> - **Analogie (Suivi d'un colis étape par étape)** : chaque boîte est un statut de commande ; les flèches montrent les seuls passages autorisés.
> - **Détail métier clé** : remarque l'étape `GIFT_WRAPPED` (*Emballage cadeau réalisé*) qui rappelle à Dr Kengne de préparer le papier cadeau et la carte mariage avant la remise au livreur dans Yaoundé !

```mermaid
stateDiagram-v2
    [*] --> AWAITING_PAYMENT_VERIFICATION : Commande creee (depot prive OM / MoMo + ref SMS / recu WebP)
    [*] --> PENDING_PAYMENT : Commande creee (mode Notch Pay Sandbox/Live)

    AWAITING_PAYMENT_VERIFICATION --> PAID : Validation 1-clic Dr Kengne dans /admin (Facture PDF acquittee disponible)
    AWAITING_PAYMENT_VERIFICATION --> PAYMENT_FAILED : Rejet ou recu invalide par Dr Kengne (stock remis a disposition)

    PENDING_PAYMENT --> PAID : Webhook OM / MoMo valide (Facture PDF acquittee disponible)
    PENDING_PAYMENT --> PAYMENT_FAILED : Echec ou expiration Mobile Money (stock remis a disposition)
    PAYMENT_FAILED --> AWAITING_PAYMENT_VERIFICATION : Nouvelle preuve de depot OM / MoMo
    PAYMENT_FAILED --> PENDING_PAYMENT : Nouvelle tentative Notch Pay
    PAYMENT_FAILED --> CANCELLED : Abandon definitif

    PAID --> IN_PREPARATION : Dr Kengne demarre la preparation du colis
    IN_PREPARATION --> GIFT_WRAPPED : Emballage cadeau et carte message realises (si option choisie)
    IN_PREPARATION --> READY_TO_SHIP : Pret sans emballage cadeau
    GIFT_WRAPPED --> READY_TO_SHIP : Cadeau emballe pret pour expedition

    READY_TO_SHIP --> SHIPPED : En cours de livraison Yaounde ou hors-ville (ou pret au retrait)
    SHIPPED --> DELIVERED : Remis au destinataire

    DELIVERED --> [*]
    CANCELLED --> [*]
```

---

## §7. Vue de Déploiement en Production — C4 Déploiement (arc42 §7)

### Diagramme `DIAG-09` — Topologie d'Hébergement Production (Rendu Graphique Direct)

> [!NOTE]
> **Comment lire ce diagramme (30 secondes)**
> - **Analogie (Où tournent physiquement les logiciels sur Internet)** : à gauche le téléphone du client ou de Dr Kengne à Yaoundé, au centre la plateforme d'exécution web **Vercel** (avec son cache mondial et son serveur Node.js), et à droite **Supabase Cloud** (base PostgreSQL + Auth + Photos) et les APIs externes.

```mermaid
flowchart LR
    subgraph Terminal["1. Appareil Utilisateur (Yaounde)"]
        Browser["Navigateur Mobile ou PC — (Chrome / Safari / Webview WhatsApp)"]
    end

    subgraph CloudWeb["2. Plateforme Web Vercel (HTTPS TLS 1.3)"]
        direction TB
        EdgeCDN["Cache Edge Global (ISR) — Pages Catalogue, Apercus WhatsApp et Assets"]
        NextRuntime["Serveur Next.js (Node.js LTS) — Server Actions, Webhooks, Rendu PDF pdf-lib, — Sonde quotidienne /api/health"]
    end

    subgraph CloudData["3. Plateforme Supabase Cloud"]
        direction TB
        SupaPG[("PostgreSQL 15+ + Pooler — Tables + Politiques RLS")]
        SupaAuth["Supabase Auth — Compte unique Dr Kengne"]
        SupaBucket[("Supabase Storage — Bucket public 'product-images' (WebP)")]
    end

    subgraph Tiers["4. Services Tiers"]
        direction TB
        Aggregator["API Agregateur Cameroun — (Orange Money / MTN MoMo)"]
        Mailer["Service E-mail — (SMTP / API REST)"]
    end

    Browser -->|"Navigation rapide (HTTPS)"| EdgeCDN
    EdgeCDN -->|"Requetes dynamiques (commandes, PDF, admin)"| NextRuntime
    Browser -->|"Chargement photos WebP mises en cache"| SupaBucket
    NextRuntime -->|"SQL transactionnel (TLS)"| SupaPG
    NextRuntime -->|"Verification JWT Admin"| SupaAuth
    NextRuntime -->|"Upload photos produits"| SupaBucket
    NextRuntime <-->|"Collecte XAF et Webhooks HMAC"| Aggregator
    NextRuntime -->|"Envoi facture PDF"| Mailer
```

---

## §8. Concepts Transverses (arc42 §8)

1. **Arithmétique entière `XAF`** : stockage exclusif en `bigint` PostgreSQL et calculs entiers via `MoneyXAF`.
2. **Rendu PDF déterministe à la volée (`pdf-lib`)** : plutôt que de stocker et dupliquer des fichiers PDF lourds pour chaque commande, le serveur génère le PDF à la demande en quelques millisecondes à partir des snapshots immuables SQL (`orders`, `order_items`, `invoices`, `store_settings`), avec mise en cache navigateur privée.
3. **Optimisation des médias dès l'upload** : conversion et compression systématiques des photos produits en `WebP` (`<= 200 Ko`) pour garantir un chargement quasi instantané sur réseau mobile à Yaoundé et une empreinte de stockage minimale.
4. **Mise en cache intelligente du catalogue (`ISR` + `revalidateTag`)** : les pages publiques sont servies depuis le cache Edge et invalidées uniquement lorsque Dr Kengne modifie un produit ou qu'un stock tombe à `0`.
5. **Sonde de santé synthétique (`/api/health`)** : tâche planifiée quotidienne vérifiant la réactivité de la base PostgreSQL et la disponibilité de bout en bout.

---

## §9. Décisions d'Architecture — Journal ADR (arc42 §9)

1. **[ADR-0001](./adr/ADR-0001-monolithe-modulaire-nextjs-supabase.md)** : Monolithe Modulaire Full-Stack (`Next.js` + `Supabase` + `Vercel`).
2. **[ADR-0002](./adr/ADR-0002-commande-invite-sans-compte-et-jeton-suivi.md)** : Commande invité sans compte et suivi sécurisé par jeton haute entropie.
3. **[ADR-0003](./adr/ADR-0003-paiement-hybride-cameroun-ports-adapters.md)** : Intégration Paiement Mobile Money Cameroun (Orange Money & MTN MoMo) via `PaymentGatewayPort`.
4. **[ADR-0004](./adr/ADR-0004-modelisation-prix-xaf-snapshots-et-facturation-pdf.md)** : Montants entiers `XAF`, snapshots historiques immuables et rendu PDF déterministe à la volée.
5. **[ADR-0005](./adr/ADR-0005-securite-supabase-rls-et-rbac-admin.md)** : Sécurité Supabase `RLS` systématique et administration mono-compte verrouillée (`Dr Kengne`).

---

## §10. Scénarios de Qualité & Vérification (arc42 §10)

| Scénario | Stimulus | Réponse Garantie par l'Architecture |
| :--- | :--- | :--- |
| **Falsification du prix côté navigateur** | Modification client d'une requête envoyant `100 FCFA` au lieu de `35 000 FCFA`. | Ignorée : le serveur relit `unit_price_xaf` dans `products` et initie le paiement Mobile Money pour `35 000 FCFA`. |
| **Achat simultané du dernier article en stock** | Il reste `1` exemplaire sur les `10` initiaux et 2 clients cliquent en même temps. | Transaction SQL atomique (`UPDATE products SET stock_quantity = stock_quantity - 1 WHERE id = $1 AND stock_quantity >= 1`) : le premier passe, le second reçoit proprement `Stock épuisé`. |
| **Changement de tarif ou du nom de boutique** | Dr Kengne modifie le tarif d'emballage cadeau de `1 500` à `2 000 FCFA`. | Les factures PDF des commandes déjà passées affichent toujours `1 500 FCFA` grâce à `packaging_fee_xaf` figé dans `orders`. |
| **Double envoi du webhook Mobile Money** | L'agrégateur renvoie deux fois la confirmation suite à une latence réseau. | La contrainte d'unicité sur `provider_reference` ignore le doublon et renvoie `200 OK` sans doublon comptable. |

---

## §11. Risques Identifiés et Mesures de Mitigation (arc42 §11)

| ID | Risque Expliqué Simplement | Probabilité | Impact | Comment Notre Architecture le Résout |
| :--- | :--- | :---: | :---: | :--- |
| `RISK-01` | **Délai de validation du compte marchand Mobile Money (*KYC*)** : chez les agrégateurs camerounais (NotchPay, CamPay, CinetPay), tester en mode *Sandbox* (faux argent) est immédiat, mais encaisser du vrai argent demande que l'agrégateur valide les pièces d'identité de Dr Kengne (1 à quelques jours). | Moyenne | Moyen | Tu développes et testes 100 % du site immédiatement avec les clés **Sandbox** de l'agrégateur, et si le site doit ouvrir avant la fin de la validation du dossier de Dr Kengne, un adaptateur de secours permet d'afficher son numéro Orange Money / MTN MoMo avec validation manuelle de la référence SMS dans l'admin. |
| `RISK-02` | **Tentative d'accès aux factures d'autrui** : quelqu'un essaie de deviner l'adresse web d'une facture (`/suivi/1`, `/suivi/2`...). | Moyenne | Élevé | L'adresse utilise un `tracking_token` aléatoire secret de 64 caractères hexadécimaux impossible à deviner, stocké sous forme de hash `SHA-256`. |
| `RISK-03` | **Oubli d'une règle `RLS` sur une table Supabase** exposant des données privées via l'API publique. | Faible | Critique | `RLS` activé dans chaque fichier de migration SQL + blocage total des tables `orders`, `payments` et `invoices` pour le rôle public `anon`. |

---

## §12. Glossaire Métier Unifié — *Ubiquitous Language* (arc42 §12)

| Terme | Signification Unique dans le Projet |
| :--- | :--- |
| **Article (`Product`)** | Produit électroménager, électronique ou cadeau de mariage vendu en `FCFA`, doté d'un stock initial par défaut de `10` unités. |
| **Besoins secondaires** | Les deux services optionnels choisis par le client : **Emballage cadeau** (`PackagingOption`) et **Livraison à Yaoundé** (`DeliveryZone`). |
| **Paramètres Boutique (`StoreSettings`)** | Configuration unique modifiable par Dr Kengne contenant le nom commercial, le logo, le numéro WhatsApp et les mentions de pied de facture. |
| **Agrégateur Mobile Money** | Passerelle technique camerounaise connectée à `PaymentGatewayPort` déclenchant les paiements Orange Money et MTN MoMo. |
| **Snapshot de Commande** | Copie figée des prix et libellés dans `orders` et `order_items` au moment de l'achat, servant de source unique pour générer la facture PDF à la volée. |
