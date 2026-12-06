import type { ProductSizeTier } from '@/shared/domain/packaging-matrix';

export const PACKAGING_MOTIF_CODES = [
  'OR_ROYAL',
  'FLEURS_ELEGANCE',
  'CONFETTIS_FETE',
  'PASTEL_DOUCEUR',
  'GEOMETRIQUE_NUIT',
  'CLASSIQUE_RUBAN',
] as const;

export type PackagingMotifCode = (typeof PACKAGING_MOTIF_CODES)[number];
export type ItemPackagingSizeChoice = 'NONE' | ProductSizeTier;

export const ITEM_PACKAGING_SIZE_LABELS: Record<ItemPackagingSizeChoice, string> = {
  NONE: 'Sans emballage',
  SMALL: 'Petit format',
  MEDIUM: 'Format moyen',
  LARGE: 'Grand format',
};

export interface PackagingMotifDefinition {
  code: PackagingMotifCode;
  label: string;
  occasionHint: string;
  imagePath: string;
}

export const PACKAGING_MOTIFS: readonly PackagingMotifDefinition[] = [
  {
    code: 'OR_ROYAL',
    label: 'Or Royal & Prestige',
    occasionHint: 'Mariages & grandes réceptions',
    imagePath: '/packaging/or-royal.webp',
  },
  {
    code: 'FLEURS_ELEGANCE',
    label: 'Fleurs & Élégance',
    occasionHint: 'Fêtes des mères & anniversaires',
    imagePath: '/packaging/fleurs-elegance.webp',
  },
  {
    code: 'CONFETTIS_FETE',
    label: 'Confettis & Fête',
    occasionHint: 'Anniversaires & diplômes',
    imagePath: '/packaging/confettis-fete.webp',
  },
  {
    code: 'PASTEL_DOUCEUR',
    label: 'Pastel & Douceur',
    occasionHint: 'Naissances & baby showers',
    imagePath: '/packaging/pastel-douceur.webp',
  },
  {
    code: 'GEOMETRIQUE_NUIT',
    label: 'Géométrique Bleu Nuit',
    occasionHint: 'Cadeaux corporate & crémaillères',
    imagePath: '/packaging/geometrique-nuit.webp',
  },
  {
    code: 'CLASSIQUE_RUBAN',
    label: 'Classique Ruban Satiné',
    occasionHint: 'Toutes occasions sur mesure',
    imagePath: '/packaging/classique-ruban.webp',
  },
] as const;

const MOTIF_BY_CODE = new Map<PackagingMotifCode, PackagingMotifDefinition>(
  PACKAGING_MOTIFS.map((motif) => [motif.code, motif])
);

export function getPackagingMotifByCode(
  code: string | null | undefined
): PackagingMotifDefinition | null {
  if (!code) return null;
  return MOTIF_BY_CODE.get(code as PackagingMotifCode) ?? null;
}

export function findPackagingMotifByLabel(
  label: string | null | undefined
): PackagingMotifDefinition | null {
  if (!label) return null;
  const trimmed = label.trim().toLowerCase();
  return PACKAGING_MOTIFS.find((m) => m.label.toLowerCase() === trimmed) ?? null;
}
