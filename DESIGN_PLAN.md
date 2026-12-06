# Design System — Event Gift (Yaoundé, Cameroun)

## Positionnement & Direction Artistique
**Event Gift — Ton cadeau sur mesure** est conçu comme une **maison contemporaine de cadeaux et d'équipement à Yaoundé** : chaleureuse, éditoriale, limpide sur mobile et exempte des tics visuels des interfaces générées par IA.

### Principes Fondateurs
1. **Zéro marqueur « IA générique »** : aucune icône d'étincelles (`Sparkles`), pas d'*eyebrows* en majuscules répétitifs au-dessus de chaque titre, pas de flèches décoratives systématiques, pas de halos flous gratuits ni de rangées de 3 boîtes à icône identique.
2. **Hiérarchie chromatique à 3 couleurs (`ui-brand-palette`) + repère WhatsApp** :
   - **Base chaude (65 %)** : Ivoire `#FAF8F5` (`--color-surface`), Pierre Chaude `#F2EDE4` (`--color-surface-warm`), Blanc Papier `#FFFFFF` (`--color-paper`).
   - **Structure & Autorité (25 %)** : Bleu Nuit Royal `#01255F` (`--color-night`) et Nuit Profonde `#00183D` (`--color-night-deep`).
   - **Accent Prestige (10 %)** : Or Prestige `#D2932D` (`--color-gold`) et Or Bronze `#85550D` (`--color-gold-ink`, contraste WCAG AA `> 5.5:1`).
   - **Canal WhatsApp dédié** : Vert WhatsApp `#118347` (`--color-whatsapp`, contraste WCAG AA `4.82:1` avec texte blanc) réservé exclusivement aux actions ouvrant WhatsApp.
3. **Typographie duale cohérente** :
   - **Voix éditoriale (Storefront)** : `Cormorant Garamond` (`--font-display` / `--font-serif`).
   - **Interface, Admin & Prix FCFA** : `Plus Jakarta Sans` (`--font-ui` / `--font-sans`, `tabular-nums`, montants FCFA toujours sur 1 ligne insécable via `PriceDisplay`).
4. **Parcours Mobile-First & 1-Pouce** :
   - **Storefront** : produits deux par deux (`grid-cols-2`) visibles dès l'ouverture sur mobile, filtres défilables sur 1 ligne, recherche instantanée `< 16 ms`, barre d'achat sticky sur les fiches produits et **Tiroir Panier (`CartDrawer`)** permettant de commander sur WhatsApp sans quitter sa page.
   - **Admin** : barre de navigation basse fixe à 4 entrées sur smartphone, édition produit/catégorie en tiroir modal isolé et validation directe des commandes WhatsApp comme Mobile Money.
