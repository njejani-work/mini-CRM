import { describe, expect, it } from 'vitest';
import {
  formatPaise,
  isoToIstInput,
  istInputToIso,
  paiseToRupeesInput,
  rupeesToPaise,
} from './format';

describe('money', () => {
  it('reads rupees typed in Indian style into exact paise', () => {
    expect(rupeesToPaise('2,50,000')).toBe(25_000_000);
    expect(rupeesToPaise('₹ 2,50,000.5')).toBe(25_000_050);
    expect(rupeesToPaise('0.07')).toBe(7);
    expect(rupeesToPaise('12.345')).toBeNull(); // paise have two digits
    expect(rupeesToPaise('abc')).toBeNull();
    expect(rupeesToPaise('')).toBeNull();
  });

  it('shows paise as rupees with lakh grouping', () => {
    expect(formatPaise(25_000_000)).toBe('₹2,50,000');
    expect(formatPaise(25_000_050)).toBe('₹2,50,000.50');
    expect(formatPaise(0)).toBe('₹0');
  });

  it('round-trips the edit box value', () => {
    for (const paise of [0, 7, 100, 25_000_050]) {
      expect(rupeesToPaise(paiseToRupeesInput(paise))).toBe(paise);
    }
  });
});

describe('India time', () => {
  it('shows a UTC instant as India time in the date-time box', () => {
    expect(isoToIstInput('2026-12-21T12:30:00.000Z')).toBe('2026-12-21T18:00');
  });

  it('sends what was typed as India time', () => {
    expect(istInputToIso('2026-12-21T18:00')).toBe('2026-12-21T18:00:00+05:30');
  });
});
