import { describe, expect, it } from 'vitest';
import {
  addMoney,
  calculateMinSpendShortfall,
  formatTry,
  kurusToDecimalString,
  maxMoney,
  multiplyMoneyByInt,
  parseMoneyToKurus,
  subtractMoney,
} from '../money';

describe('money helpers (Decimal 12,2 / BigInt kuruş)', () => {
  it('avoids floating-point drift on 0.10 + 0.20', () => {
    expect(addMoney('0.10', '0.20')).toBe('0.30');
    expect(parseMoneyToKurus('1450.00')).toBe(145000n);
    expect(kurusToDecimalString(145000n)).toBe('1450.00');
  });

  it('formats TRY amounts using docs/DESIGN.md single format', () => {
    expect(formatTry('0')).toBe('0,00 TL');
    expect(formatTry('1450.00')).toBe('1.450,00 TL');
    expect(formatTry('1234567.89')).toBe('1.234.567,89 TL');
    expect(formatTry('-250.5')).toBe('-250,50 TL');
  });

  it('computes subtraction, integer multiplication, and max accurately', () => {
    expect(subtractMoney('1500.00', '499.95')).toBe('1000.05');
    expect(multiplyMoneyByInt('125.50', 3)).toBe('376.50');
    expect(maxMoney('500.00', '1200.00')).toBe('1200.00');
  });

  it('rejects invalid monetary strings', () => {
    expect(() => parseMoneyToKurus('12.345')).toThrow();
    expect(() => parseMoneyToKurus('abc')).toThrow();
  });

  it('calculates minimum spend shortfall for NONE, PER_TABLE, and PER_PERSON', () => {
    expect(
      calculateMinSpendShortfall({
        mode: 'NONE',
        minSpendAmount: '1000.00',
        billableGuestCount: 4,
        ordersTotal: '0.00',
      }),
    ).toBe('0.00');

    expect(
      calculateMinSpendShortfall({
        mode: 'PER_TABLE',
        minSpendAmount: '5000.00',
        billableGuestCount: 4,
        ordersTotal: '3250.00',
      }),
    ).toBe('1750.00');

    expect(
      calculateMinSpendShortfall({
        mode: 'PER_PERSON',
        minSpendAmount: '750.00',
        billableGuestCount: 3,
        ordersTotal: '1500.00',
      }),
    ).toBe('750.00');

    expect(
      calculateMinSpendShortfall({
        mode: 'PER_PERSON',
        minSpendAmount: '750.00',
        billableGuestCount: 2,
        ordersTotal: '2100.00',
      }),
    ).toBe('0.00');
  });
});
