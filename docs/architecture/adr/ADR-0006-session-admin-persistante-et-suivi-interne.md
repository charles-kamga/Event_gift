---
status: "accepted"
date: "2026-12-07"
decision-makers: ["Charles Kamga"]
consulted: ["Architecte logiciel Antigravity"]
informed: ["Dr KENGNE F. Ange"]
---

# ADR-0006 : Session Back-Office Persistante Révocable, Espace `/suivi/[token]` Interne et Alertes Brevo

## Contexte et Énoncé du Problème

L'évolution fonctionnelle et sécuritaire du flux de commande invité a mis en évidence quatre écarts structurels dans l'implémentation initiale :

1. **Exposition involontaire d'un écran interne** : le lien `/suivi/[token]` était inclus dans le message WhatsApp et dans la confirmation client alors qu'il héberge une interface destinée uniquement au gestionnaire (validation de règlement, saisie des frais d'emballage/livraison, génération du reçu PDF).
2. **Authentification fragmentée** : le back-office `/admin` acceptait une authentification statique sans révocation individuelle d'appareils, tandis que `/suivi/[token]` et `/api/invoices/[token]/pdf` reposaient sur un mot de passe renvoyé dans le navigateur (`RecapGate.tsx` + `adminPassword` en corps JSON).
3. **Endpoints orphelins** : `GET /api/orders/[token]` et `POST /api/orders/[token]/retry` restaient exposés sans session gestionnaire.
4. **Absence d'alerte interne fiable** : le gestionnaire n'était pas prévenu par e-mail de l'arrivée d'une nouvelle commande contenant son lien de traitement interne.

## Décision

1. **Checkout client 100 % sans compte ni lien interne** :
   - Le parcours d'achat invité reste strictement sans compte ni connexion.
   - `POST /api/checkout` retourne uniquement `CheckoutOrderSummaryDTO` (`orderNumber`, `subtotalXaf`, `totalXaf`, `status`, `createdAt`, `items`) ainsi que `whatsappUrl` et `whatsappMessage`. Le `trackingToken` et l'URL `/suivi/[token]` ne sont plus renvoyés au client ni inclus dans le message WhatsApp.

2. **Authentification back-office unifiée à session persistante révocable (90 jours glissants)** :
   - Le back-office mono-gestionnaire s'authentifie sur `/admin/login` avec `ADMIN_PASSWORD`.
   - Chaque connexion génère un secret aléatoire 256 bits et un jeton signé HMAC-SHA256 (`v2.<sessionId>.<expiresAtMs>.<secret>.<hmac>`) stocké en cookie `HttpOnly; SameSite=Lax; Path=/` pour 90 jours, couplé à un enregistrement dans `public.admin_sessions` (hash SHA-256 du secret).
   - Chaque visite active après 15 minutes prolonge la session de 90 jours glissants (`touchAdminSession`).
   - La déconnexion révoque la session en base (`revoked_at`). Un panneau dans `/admin/parametres` permet de lister les appareils actifs et de déconnecter toutes les autres sessions à distance.
   - Le rate-limiting anti brute-force est persisté dans `public.admin_login_attempts` (5 échecs -> 5 min, 10 échecs -> 15 min).

3. **Déplacement et protection stricte de `/suivi/[token]` + double accès `/admin/commandes/[orderId]`** :
   - `src/app/(storefront)/suivi/[token]` et `RecapGate.tsx` sont supprimés.
   - `/suivi/[token]` devient une route interne protégée par le middleware (`electrolux_admin_session`) et `requireOwnerAdmin('/suivi/' + token)` avec redirection vers `/admin/login?next=...`.
   - Le même composant `InternalOrderWorkspace` est accessible depuis `/admin/commandes/[orderId]` via un clic direct depuis la liste des commandes, sans dépendre de l'e-mail.
   - `POST /api/invoices/[token]/pdf` exige désormais une session `getAdminSession()` valide (suppression totale de `adminPassword` du schéma), accepte un `trackingToken` 64 hex ou un UUID `orderId`, et propage toute erreur de persistance en base.

4. **Verrouillage des APIs commandes** :
   - `GET /api/orders/[token]` exige une session gestionnaire (`401` sinon).
   - `POST /api/orders/[token]/retry` (inutilisé) est supprimé.

5. **Notifications e-mail internes non bloquantes via Brevo** :
   - `ConsoleOrBrevoNotificationAdapter` envoie l'alerte interne vers `process.env.ADMIN_NOTIFICATION_EMAIL` via `https://api.brevo.com/v3/smtp/email` (`BREVO_API_KEY`), planifié via Next.js `after()` après enregistrement de la commande en base (tolérance totale aux pannes : un échec Brevo n'échoue jamais le checkout client).

## Conséquences

* **Séparation stricte client / back-office** : un client invité ne connaît plus le `trackingToken` et ne peut plus accéder aux écrans ou endpoints de gestion.
* **Confort mobile durable pour Dr Kengne** : connexion conservée pendant 90 jours glissants sur le téléphone de gestion, avec révocation immédiate en cas de perte d'appareil.
* **Évolutivité préservée** : la table `admin_sessions` et le guard `requireOwnerAdmin` restent prêts pour un éventuel rattachement multi-gestionnaires (`user_id` / rôle) ultérieur.
