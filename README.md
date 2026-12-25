# ELECTROLUX — Ton cadeau sur mesure

Dépôt d'architecture logicielle et de l'application e-commerce **ELECTROLUX** pour la vente en ligne d'**électroménager**, d'**appareils électroniques** et de **cadeaux d'événements sur mesure** à **Yaoundé & au Cameroun** (avec services d'**emballage cadeau**, de **livraison** et finalisation **WhatsApp / Orange Money / MTN Mobile Money**).

---

## Navigation dans la Documentation

### 1. Accompagnement Débutant (Point d'entrée recommandé)
- **[Guide Pédagogique Complet : Architecture, UML & Paiement Mobile Money](./docs/00-GUIDE-PEDAGOGIQUE-ARCHITECTURE-ET-UML.md)**
  - Explication sans jargon du *Monolithe Modulaire* et des *Ports & Adapters* ;
  - Explication complète du fonctionnement d'un paiement marchand **Orange Money / MTN MoMo** (Agrégateur, Sandbox, Webhook HMAC, KYC) ;
  - Clés de lecture simples pour tous les diagrammes UML/C4 ;
  - Récapitulatif des paramètres V1 retenus et plan d'action en 6 étapes.

### 2. Dossier d'Architecture de Production (`arc42`, `C4` & `UML 2.5.1`)
- **[01 — Cahier des Charges & Matrice de Traçabilité](./docs/architecture/01-CAHIER-DES-CHARGES-ET-TRACABILITE.md)** : besoins extraits de WhatsApp et cadrage V1 (Yaoundé, OM/MoMo, stock `10`, admin unique Dr Kengne), cas d'utilisation (`DIAG-01`), règles métier (`RG-01..08`) et matrice de traçabilité.
- **[02 — Dossier d'Architecture Complet (arc42 & Diagrammes Graphiques)](./docs/architecture/02-DOSSIER-ARCHITECTURE-ARC42-ET-UML.md)** : Contexte (`DIAG-02`), Conteneurs (`DIAG-03`), Composants (`DIAG-04`), Classes métier (`DIAG-05`), Tables SQL avec exemple concret (`DIAG-06`), Séquence commande/Mobile Money/facture (`DIAG-07`), États d'expédition (`DIAG-08`) et Déploiement (`DIAG-09`).
- **[03 — Génie Logiciel, Sécurité OWASP ASVS L2 & Mise en Production SRE](./docs/architecture/03-SECURITE-QUALITE-ET-MISE-EN-PRODUCTION.md)** : structure cible `src/modules/`, pyramide des tests, sécurité Supabase `RLS`, sonde `/api/health`, `12-Factor` et checklist Go-Live.

### 3. Décisions Architecturales (`MADR 4.0.0`)
- **[ADR-0001](./docs/architecture/adr/ADR-0001-monolithe-modulaire-nextjs-supabase.md)** : Monolithe Modulaire Full-Stack (`Next.js` + `Supabase` + `Vercel`)
- **[ADR-0002](./docs/architecture/adr/ADR-0002-commande-invite-sans-compte-et-jeton-suivi.md)** : Commande invité sans compte et suivi sécurisé par jeton haute entropie
- **[ADR-0003](./docs/architecture/adr/ADR-0003-paiement-hybride-cameroun-ports-adapters.md)** : Paiement Orange Money & MTN Mobile Money via `PaymentGatewayPort`
- **[ADR-0004](./docs/architecture/adr/ADR-0004-modelisation-prix-xaf-snapshots-et-facturation-pdf.md)** : Montants entiers `XAF`, snapshots immuables et facturation PDF à la volée
- **[ADR-0005](./docs/architecture/adr/ADR-0005-securite-supabase-rls-et-rbac-admin.md)** : Sécurité Supabase `RLS` systématique et administration unique verrouillée (`Dr Kengne`)

### 4. Configuration Agentique du Répertoire (`project-bootstrap`)
- **[AGENTS.md](./AGENTS.md)** & dossier **[.agents/](./.agents/)** : règles d'architecture et d'invariants financiers/sécurité, compétence métier `order-checkout-and-invoicing` et agent d'audit `commerce-security-auditor`.
