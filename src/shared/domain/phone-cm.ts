/**
 * Value Object representant un numero de telephone camerounais valide (+237).
 * Accepte les formats mobiles (6XXXXXXXX) et fixes (2XXXXXXXX) avec ou sans indicatif.
 */
export class PhoneNumberCM {
  public readonly e164: string;
  public readonly local9: string;

  private constructor(local9: string) {
    this.local9 = local9;
    this.e164 = `+237${local9}`;
  }

  public static parse(raw: string): PhoneNumberCM {
    const cleaned = raw.replace(/[\s().-]/g, '');
    let digits = cleaned;

    if (digits.startsWith('+237')) {
      digits = digits.slice(4);
    } else if (digits.startsWith('00237')) {
      digits = digits.slice(5);
    } else if (digits.startsWith('237') && digits.length === 12) {
      digits = digits.slice(3);
    }

    if (!/^[26]\d{8}$/.test(digits)) {
      throw new Error(
        'Numéro camerounais invalide. Format attendu : +237 6XX XX XX XX (9 chiffres).'
      );
    }

    return new PhoneNumberCM(digits);
  }

  public static isValid(raw: string): boolean {
    try {
      PhoneNumberCM.parse(raw);
      return true;
    } catch {
      return false;
    }
  }

  /** Chiffres sans '+' pour les liens WhatsApp https://wa.me/237... */
  public toWhatsAppDigits(): string {
    return `237${this.local9}`;
  }

  /** Format lisible +237 699 00 00 00 */
  public formatDisplay(): string {
    const d = this.local9;
    return `+237 ${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)}`;
  }
}

/**
 * Retourne le numéro WhatsApp du service client depuis la variable d'environnement
 * `WHATSAPP_PHONE` (normalisé en E.164 si numéro camerounais valide), sinon `fallback`.
 */
export function resolveWhatsAppPhoneFromEnv(fallback: string): string {
  const raw = process.env.WHATSAPP_PHONE?.trim();
  if (!raw) {
    return fallback;
  }
  try {
    return PhoneNumberCM.parse(raw).e164;
  } catch {
    return raw;
  }
}
