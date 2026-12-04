/**
 * Value Object immuable representant un montant entier en Francs CFA (XAF).
 * Respecte RG-02 et ADR-0004 : aucun calcul en virgule flottante n'est autorise.
 */
export class MoneyXAF {
  public readonly amount: number;

  private constructor(amount: number) {
    this.amount = amount;
  }

  public static of(amount: number): MoneyXAF {
    if (
      typeof amount !== 'number' ||
      !Number.isFinite(amount) ||
      !Number.isSafeInteger(amount) ||
      amount < 0
    ) {
      throw new Error(
        `Montant XAF invalide : ${String(amount)} (entier positif ou nul requis).`
      );
    }
    return new MoneyXAF(amount);
  }

  public static fromBigInt(amount: bigint): MoneyXAF {
    if (amount < 0n || amount > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error(`Montant XAF hors limites : ${amount.toString()}.`);
    }
    return new MoneyXAF(Number(amount));
  }

  public static zero(): MoneyXAF {
    return new MoneyXAF(0);
  }

  public add(other: MoneyXAF): MoneyXAF {
    return MoneyXAF.of(this.amount + other.amount);
  }

  public multiply(quantity: number): MoneyXAF {
    if (
      typeof quantity !== 'number' ||
      !Number.isSafeInteger(quantity) ||
      quantity < 0
    ) {
      throw new Error(`Quantite invalide pour MoneyXAF.multiply : ${String(quantity)}.`);
    }
    return MoneyXAF.of(this.amount * quantity);
  }

  public equals(other: MoneyXAF): boolean {
    return this.amount === other.amount;
  }

  public toNumber(): number {
    return this.amount;
  }

  /**
   * Formate un montant XAF avec separateurs de milliers en espaces ASCII simples,
   * compatible a la fois avec l'UI web et les polices standard WinAnsi de pdf-lib.
   */
  public format(): string {
    return formatXAF(this.amount);
  }
}

export function formatXAF(amount: number): string {
  const safe = Number.isSafeInteger(amount) ? amount : Math.round(amount);
  const sign = safe < 0 ? '-' : '';
  const digits = Math.abs(safe).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${grouped} FCFA`;
}
