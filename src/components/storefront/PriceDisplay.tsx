import { MoneyXAF } from '@/shared/domain/money-xaf';

interface PriceDisplayProps {
  amountXaf: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'night' | 'ink' | 'white';
  prefix?: string;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PriceDisplayProps['size']>, string> = {
  sm: 'text-sm font-bold',
  md: 'text-base sm:text-lg font-bold',
  lg: 'text-lg sm:text-xl font-bold',
  xl: 'text-2xl sm:text-3xl font-bold',
};

const TONE_CLASSES: Record<NonNullable<PriceDisplayProps['tone']>, string> = {
  night: 'text-night',
  ink: 'text-ink',
  white: 'text-white',
};

function formatDigitsOnly(amountXaf: number): string {
  const safe = MoneyXAF.of(amountXaf).toNumber();
  const digits = String(safe);
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}

export function PriceDisplay({
  amountXaf,
  size = 'md',
  tone = 'night',
  prefix,
  className = '',
}: PriceDisplayProps) {
  if (amountXaf === 0 && !prefix) {
    return (
      <span className={`price ${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} ${className}`}>
        0{'\u00A0'}
        <span className="text-[0.72em] font-semibold tracking-normal opacity-75">FCFA</span>
      </span>
    );
  }

  return (
    <span className={`price ${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} ${className}`}>
      {prefix ? `${prefix}\u00A0` : ''}
      {formatDigitsOnly(amountXaf)}
      {'\u00A0'}
      <span className="text-[0.72em] font-semibold tracking-normal opacity-75">FCFA</span>
    </span>
  );
}
