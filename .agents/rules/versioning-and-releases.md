# Règles de Versionnement, Branches & Releases (GitHub Flow + SemVer)

## 1. Stratégie de Branches (GitHub Flow)

1. **`master` = branche de production unique** : toujours déployable et alignée sur Vercel Production. Ne jamais accumuler de travail non testé directement sur `master`.
2. **Branches de travail courtes** : toute nouvelle tâche part de `master` à jour sur une branche dédiée nommée selon son type :
   - `feat/<sujet>` (nouvelle fonctionnalité)
   - `fix/<sujet>` (correctif de bug)
   - `chore/<sujet>` (maintenance, dépendances, CI)
   - `docs/<sujet>` (documentation, ADR, règles)
3. **Intégration propre** : merger vers `master` après passage de la CI (`.github/workflows/ci.yml` : `typecheck`, `test`, `build`), puis supprimer la branche fusionnée en local et sur `origin`.

## 2. Convention de Commits (Conventional Commits)

Tout commit doit respecter le format strict :

`<type>(<scope>): <description courte à l'impératif>`

- **Types autorisés** : `feat`, `fix`, `refactor`, `style`, `docs`, `test`, `chore`, `ci`
- **Scopes recommandés** : `storefront`, `admin`, `cart`, `checkout`, `invoice`, `catalog`, `db`, `auth`, `ui`, `ci`, `design`, `release`, `rules`
- Privilégier des commits atomiques regroupés par domaine métier plutôt qu'un commit monolithique.

## 3. Versionnement Sémantique (SemVer) & Releases

Les versions suivent `MAJOR.MINOR.PATCH` (`vX.Y.Z`) et sont alignées entre `package.json`, `CHANGELOG.md` et les tags Git annotés sur `master` :

- **`PATCH` (`X.Y.Z+1`)** : correctifs de bugs, ajustements UI mineurs, patchs sécurité sans rupture.
- **`MINOR` (`X.Y+1.0`)** : nouvelles fonctionnalités rétrocompatibles (ex. refonte UI, nouveaux écrans, nouvelles options admin).
- **`MAJOR` (`X+1.0.0`)** : refonte majeure d'architecture, changement de passerelle de paiement ou migration SQL destructive.

### Checklist obligatoire avant chaque release sur `master`
1. Exécuter `npm run typecheck && npm test && npm run build` et vérifier 0 erreur.
2. Mettre à jour `"version"` dans `package.json`.
3. Ajouter une entrée datée dans `CHANGELOG.md` (format *Keep a Changelog*), en listant les éventuelles migrations SQL associées.
4. Commiter avec `chore(release): prepare vX.Y.Z` et poser un tag Git annoté : `git tag -a vX.Y.Z -m "Release vX.Y.Z — <résumé>"`.
5. Pousser avec `git push origin master --follow-tags`.

## 4. Couplage Code ↔ Migrations Supabase

1. Toute évolution de schéma passe exclusivement par un fichier horodaté dans `supabase/migrations/` (`YYYYMMDDNNNNNN_<nom>.sql`).
2. Les migrations doivent rester **rétrocompatibles** avec la version `N-1` pendant le déploiement Vercel et être mentionnées dans la section dédiée du `CHANGELOG.md`.
