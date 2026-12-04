# 03 — Génie Logiciel, Sécurité Applicative & Préparation à la Production

Ce document traduit l'architecture de la boutique de **Dr Kengne** en règles concrètes d'organisation du futur code, de tests automatisés, de sécurité (**OWASP ASVS 5.0.0 Niveau 2** + règles spécifiques **Supabase**) et d'exploitation (**The Twelve-Factor App** & **Google SRE**).

---

## 1. Structure Cible du Code & Règle de Dépendance (Monolithe Modulaire Sobre)

Lorsque nous initialiserons le code `Next.js (TypeScript)`, l'arborescence sera rangée par **domaine métier** :

```text
src/
├── app/                          # Couche Présentation & Routes Next.js (App Router)
│   ├── (storefront)/             # Pages publiques (catalogue ISR, produit, panier Yaoundé, suivi)
│   ├── admin/                    # Espace privé exclusif de Dr Kengne (Auth Owner)
│   └── api/
│       ├── webhooks/payment/     # Route Handler recevant les webhooks Orange Money / MTN MoMo
│       ├── invoices/[token]/pdf/ # Rendu PDF à la volée depuis les snapshots immuables SQL
│       └── health/               # Sonde de disponibilité quotidienne (/api/health)
├── modules/                      # Les 5 Tiroirs Métier étanches (protégés par 'server-only')
│   ├── catalog/                  # StoreSettings, produits (stock défaut 10), options emballage, zones Yaoundé
│   ├── ordering/                 # Calcul serveur XAF, snapshots, création & machine à états commande
│   ├── payment/                  # Port PaymentGatewayPort + adaptateurs Sandbox & Live OM/MoMo
│   ├── invoicing/                # Port InvoiceGeneratorPort (pdf-lib en mémoire) + NotificationPort
│   └── admin/                    # Cas d'usage d'administration et préparation/expédition
└── shared/                       # Briques transverses pures (MoneyXAF, PhoneNumberCM, client Supabase SSR)
supabase/
└── migrations/                   # Migrations SQL versionnées (tables + index + politiques RLS)
```

### Règles d'Or de Qualité Logicielle (`SOLID` & `Dependency Rule`)
1. **Frontière serveur stricte (`import 'server-only'`)** : tous les fichiers d'accès aux données et de logique de paiement/facturation commencent par `import 'server-only'` afin d'interdire à la compilation toute fuite vers le navigateur.
2. **Domaine pur testable en millisecondes** : `MoneyXAF`, le calcul `articles + emballage cadeau + livraison Yaoundé` et les transitions de statut `Order` sont écrits en TypeScript pur sans dépendance externe.
3. **Ports & Adapters aux frontières externes** :
   - `PaymentGatewayPort` abstrait l'agrégateur Mobile Money camerounais (Orange Money & MTN MoMo) ;
   - `InvoiceGeneratorPort` abstrait la génération d'octets PDF en mémoire (`pdf-lib`) ;
   - `NotificationPort` abstrait l'envoi d'e-mail transactionnel.

---

## 2. Stratégie de Tests & Portes Qualité CI/CD (*Practical Test Pyramid*)

| Niveau de la Pyramide | Outil | Ce que l'on teste obligatoirement | Fréquence CI |
| :--- | :--- | :--- | :--- |
| **1. Tests Unitaires (70 %)** | `Vitest` | `MoneyXAF` (entiers `>= 0`), recalcul serveur `articles + matrice packaging (size_tier × quality) + zone Yaoundé/hors-ville (blocage is_fragile)` (`RG-01`), refus des transitions illégales (`RG-07`), génération d'octets PDF valides (`%PDF-`). | À chaque commit (< 5 s) |
| **2. Tests d'Intégration & Contrat (20 %)** | `Vitest` + Supabase Local | Politiques `RLS` PostgreSQL (`anon` bloqué sur `orders`/`payments`/`invoices`), décrémentation atomique du stock initialisé à `10` (`RG-05`), immutabilité des snapshots après modification de prix (`RG-03`), signature HMAC sur corps brut et idempotence du webhook paiement (`RG-06`). | À chaque Pull Request |
| **3. Tests End-to-End Critiques (10 %)** | `Playwright` (mobile) | **Parcours 1** : Client mobile à Yaoundé ouvre lien produit → ajoute emballage cadeau + zone Yaoundé → paie en Sandbox OM/MoMo → télécharge sa facture PDF.<br/>**Parcours 2** : Dr Kengne se connecte → voit la commande payée → passe à `Emballée` puis `Expédiée`. | Avant mise en production |

---

## 3. Sécurité de Production — OWASP ASVS 5.0.0 (Niveau 2) & Supabase

### 3.1 Contrôles Critiques Applicatifs (ASVS 5.0.0 L2)

| Domaine ASVS | Menace Concrète sur la Boutique | Mesure de Protection Architecturale |
| :--- | :--- | :--- |
| **V1 & V2 — Validation & Logique Métier** | Client modifiant le prix d'un article ou le tarif d'une zone de Yaoundé dans la requête POST d'une Server Action. | Toute Server Action est traitée comme un endpoint public non fiable : validation Zod stricte + relecture intégrale des tarifs en base (`RG-01`). |
| **V4 & V15 — API & Webhooks Mobile Money** | Faux webhook prétendant qu'une commande Orange Money / MTN MoMo est réglée. | Lecture du corps brut (`request.text()`), vérification `HMAC-SHA256` en temps constant (`crypto.timingSafeEqual`), recoupement du statut transactionnel auprès de l'API agrégateur et clé d'idempotence unique. |
| **V6 & V7 — Auth Mono-Administrateur** | Tentative d'inscription non autorisée ou usurpation de session sur `/admin`. | Inscriptions publiques désactivées dans Supabase Auth (`enable_signup = false`), compte unique attribué à **Dr Kengne**, cookies `HttpOnly`/`Secure` et vérification serveur via `supabase.auth.getClaims()` / `getUser()`. |
| **V8 — Contrôle d'Accès (Anti-BOLA / IDOR)** | Visiteur tentant d'énumérer `/api/invoices/1/pdf`, `/api/invoices/2/pdf`... | Accès conditionné à un `tracking_token` aléatoire 256 bits dont seul le hash `SHA-256` est stocké dans `orders.tracking_token_hash`. |
| **V13 & V16 — Secrets & Logs** | Fuite de clés secrètes dans le bundle client ou les journaux d'exécution. | Aucun secret préfixé par `NEXT_PUBLIC_` ; masquage systématique des jetons et numéros complets dans les logs JSON. |

### 3.2 Garde-fous Spécifiques Supabase & PostgreSQL

1. **`RLS` activé sur 100 % des tables de `public`** dès leur création (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`).
2. **Politiques `RLS` strictes** :
   - `store_settings`, `categories`, `products`, `packaging_options`, `delivery_zones` : lecture publique (`TO anon, authenticated`) limitée aux éléments actifs ; écriture réservée à `authenticated` portant `(auth.jwt() -> 'app_metadata' ->> 'role') = 'owner'`.
   - `orders`, `order_items`, `payments`, `invoices` : **aucun accès direct `anon`** ; seules les opérations serveur contrôlées et le compte `owner` de Dr Kengne peuvent y accéder.
3. **Stockage média sobre et maîtrisé** : le bucket public `product-images` héberge les photos catalogue pré-compressées en `WebP` (`<= 200 Ko`), et le bucket privé `payment-receipts` (lecture `owner` uniquement) héberge les preuves de dépôt Mobile Money (`WebP <= 150 Ko`), tandis que les factures PDF sont synthétisées à la demande en mémoire sans occuper d'espace disque permanent.
4. **Indexation PostgreSQL complète** : index sur toutes les clés étrangères, contrainte `CHECK (stock_quantity >= 0)` sur `products` (`DEFAULT 10`), et index uniques sur `tracking_token_hash`, `order_number`, `invoice_number` et `provider_reference`.

---

## 4. Conformité Cloud-Native (*The Twelve-Factor App*)

| Facteur | Statut | Application Concrète au Projet |
| :--- | :---: | :--- |
| **I. Codebase** | Conforme | Dépôt Git unique déployé vers Preview et Production. |
| **II. Dépendances** | Conforme | Versions figées dans `package.json` + lockfile versionné. |
| **III. Configuration** | Conforme | Clés Mobile Money, Supabase et SMTP/Email injectées exclusivement par variables d'environnement (`.env.example` documenté). |
| **IV. Services d'appui** | Conforme | PostgreSQL, Storage, Agrégateur Mobile Money et Email branchés comme ressources remplaçables via `Ports`. |
| **V. Build, Release, Run** | Conforme | Séparation stricte entre compilation `next build` et exécution. |
| **VI. Processus Stateless** | Conforme | Zéro état local sur disque serveur : rendu PDF effectué en mémoire vive (`Uint8Array`) et retourné directement en flux HTTP. |
| **VII. Liaison de ports** | Conforme | Géré nativement par le runtime HTTP Next.js. |
| **VIII. Concurrence** | Conforme | Fonctions sans état couplées au pooler transactionnel `Supavisor`. |
| **IX. Jetabilité** | Conforme | Démarrage instantané et transactions SQL atomiques courtes. |
| **X. Parité Dev/Prod** | Conforme | Mêmes migrations SQL PostgreSQL 15+ en local et en production, couplées au mode Sandbox Mobile Money. |
| **XI. Logs** | Conforme | Logs structurés JSON émis sur `stdout`. |
| **XII. Processus d'admin** | Conforme | Migrations SQL et initialisation des zones de Yaoundé / options d'emballage exécutées par scripts versionnés (`seed.sql`). |

---

## 5. Observabilité Google SRE, Continuité & Revue PRR

### 5.1 Les 4 Signaux d'Or (*Four Golden Signals*)

| Signal d'Or SRE | Métriques Suivies en Production | Objectif (`SLO`) / Seuil d'Alerte |
| :--- | :--- | :--- |
| **1. Latence** | Temps de réponse catalogue (`ISR`), création commande (`POST`), et génération PDF à la volée (`GET /api/invoices/[token]/pdf`). | Catalogue `p95 < 400 ms`, Commande `p95 < 800 ms`, PDF `p95 < 500 ms`. |
| **2. Trafic** | Volume de consultations par lien partagé, commandes créées à Yaoundé et confirmations Mobile Money. | Suivi régulier de l'entonnoir de conversion. |
| **3. Erreurs** | Réponses HTTP `5xx`, échecs de signature webhook, rejets de stock épuisé et statut de la sonde `/api/health`. | Taux d'erreur serveur `< 0,5 %` ; alerte immédiate sur échec de `/api/health` ou erreur de traitement d'un paiement confirmé. |
| **4. Saturation** | Connexions PostgreSQL actives, volume de la base relationnelle et volume du bucket `product-images`. | Seuil de vigilance préventif à `75 %` de capacité. |

### 5.2 Continuité d'Activité, Sauvegardes & Rollback
- **Sonde de disponibilité active (`/api/health`)** : exécutée automatiquement une fois par jour par tâche planifiée pour valider de bout en bout la réactivité du serveur et de la base PostgreSQL.
- **Sauvegardes & résilience documentaire** : export régulier des données PostgreSQL ; grâce aux snapshots SQL immuables et au générateur déterministe `pdf-lib`, 100 % des factures clients sont reconstructibles à l'identique sans dépendre d'aucun fichier externe.
- **Rollback instantané** : bascule immédiate vers la révision précédente en cas d'anomalie post-déploiement, appuyée par des migrations SQL additives rétro-compatibles.

### 5.3 Grille Pré-Go-Live (*Production Readiness Review — PRR*)
- [ ] `RLS` activé sur 100 % des tables `public` et inscriptions publiques désactivées (accès admin exclusif pour Dr Kengne) ;
- [ ] Stock par défaut `10` vérifié avec blocage automatique à `0` lors de commandes concurrentes ;
- [ ] Zones de livraison **Yaoundé** et formules d'**emballage cadeau** initialisées et modifiables depuis l'admin ;
- [ ] Paiements **Orange Money** et **MTN Mobile Money** validés de bout en bout (signature HMAC + idempotence) ;
- [ ] Facture PDF téléchargeable sur mobile Android/iOS depuis WhatsApp avec détail exact (articles + emballage + livraison Yaoundé) ;
- [ ] Sonde quotidienne `/api/health` active et test de restauration validé.
