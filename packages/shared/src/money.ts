import type { MinSpendMode } from './types';

/**
 * Exact monetary helpers backed by integer kuruş (BigInt) so IEEE-754 float drift never occurs.
 * Mirrors PostgreSQL NUMERIC(12, 2).
 */

const MONEY_STRING_PATTERN = /^(-)?(\d+)(?:\.(\d{1,2}))?$/;

export type MoneyInput = string | bigint | { toString(): string };

/**
 * Parses a decimal string (e.g. "1450.00", "99.5", "-12.34") into exact integer kuruş.
 * Never accepts raw JS `number` floats to enforce Decimal(12,2) discipline.
 */
export function parseMoneyToKurus(input: MoneyInput): bigint {
  if (typeof input === 'bigint') {
    return input;
  }

  const raw = typeof input === 'string' ? input.trim() : input.toString().trim();
  const match = MONEY_STRING_PATTERN.exec(raw);
  if (!match) {
    throw new Error(`Geçersiz para tutarı formatı: "${raw}"`);
  }

  const [, sign, wholePart = '0', fracPart = ''] = match;
  const paddedFrac = fracPart.padEnd(2, '0');
  const kurusAbs = BigInt(wholePart) * 100n + BigInt(paddedFrac);
  return sign === '-' ? -kurusAbs : kurusAbs;
}

/**
 * Converts exact integer kuruş to canonical SQL Decimal(12,2) string (e.g. "1450.00").
 */
export function kurusToDecimalString(kurus: bigint): string {
  const isNegative = kurus < 0n;
  const abs = isNegative ? -kurus : kurus;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  return `${isNegative ? '-' : ''}${whole.toString()}.${frac}`;
}

export function addMoney(a: MoneyInput, b: MoneyInput): string {
  return kurusToDecimalString(parseMoneyToKurus(a) + parseMoneyToKurus(b));
}

export function subtractMoney(a: MoneyInput, b: MoneyInput): string {
  return kurusToDecimalString(parseMoneyToKurus(a) - parseMoneyToKurus(b));
}

export function multiplyMoneyByInt(amount: MoneyInput, multiplier: number): string {
  if (!Number.isInteger(multiplier)) {
    throw new Error('Çarpan tam sayı olmalıdır');
  }
  return kurusToDecimalString(parseMoneyToKurus(amount) * BigInt(multiplier));
}

export function maxMoney(a: MoneyInput, b: MoneyInput): string {
  const ka = parseMoneyToKurus(a);
  const kb = parseMoneyToKurus(b);
  return kurusToDecimalString(ka >= kb ? ka : kb);
}

/**
 * Formats an exact monetary amount in Turkish display convention: `1.450,00 TL`.
 * Follows docs/DESIGN.md single format rule.
 */
export function formatTry(amount: MoneyInput): string {
  const kurus = parseMoneyToKurus(amount);
  const isNegative = kurus < 0n;
  const abs = isNegative ? -kurus : kurus;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  const groupedWhole = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNegative ? '-' : ''}${groupedWhole},${frac} TL`;
}

/**
 * Calculates required minimum spend difference (`max(0, required - ordersTotal)`).
 */
export function calculateMinSpendShortfall(params: {
  mode: MinSpendMode;
  minSpendAmount: MoneyInput;
  billableGuestCount: number;
  ordersTotal: MoneyInput;
}): string {
  const { mode, minSpendAmount, billableGuestCount, ordersTotal } = params;
  if (mode === 'NONE') {
    return '0.00';
  }
  const unitKurus = parseMoneyToKurus(minSpendAmount);
  const requiredKurus =
    mode === 'PER_PERSON'
      ? unitKurus * BigInt(Math.max(0, billableGuestCount))
      : unitKurus;
  const actualKurus = parseMoneyToKurus(ordersTotal);
  const diff = requiredKurus - actualKurus;
  return kurusToDecimalString(diff > 0n ? diff : 0n);
}
