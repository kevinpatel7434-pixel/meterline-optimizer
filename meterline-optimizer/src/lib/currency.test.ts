import { describe, expect, it } from 'vitest'
import {
  formatCurrencyAmount,
  parseUsdExchangeRates,
} from './currency'

describe('currency conversion', () => {
  it('parses supported rates with USD as the base currency', () => {
    const snapshot = parseUsdExchangeRates({
      base: 'USD',
      date: '2026-12-16',
      rates: { INR: 92.1, EUR: 0.93, GBP: 0.78, CAD: 1.44, AUD: 1.56 },
    })

    expect(snapshot.rates).toEqual({
      USD: 1,
      INR: 92.1,
      EUR: 0.93,
      GBP: 0.78,
      CAD: 1.44,
      AUD: 1.56,
    })
  })

  it('rejects invalid or incomplete exchange-rate responses', () => {
    expect(() => parseUsdExchangeRates(null)).toThrow('Invalid exchange-rate response.')
    expect(() =>
      parseUsdExchangeRates({
        base: 'EUR',
        date: '2026-12-16',
        rates: { INR: 92.1, EUR: 0.93, GBP: 0.78, CAD: 1.44, AUD: 1.56 },
      }),
    ).toThrow('Invalid exchange-rate response.')
    expect(() =>
      parseUsdExchangeRates({
        base: 'USD',
        date: '2026-12-16',
        rates: { INR: 92.1, EUR: 0.93, GBP: 0.78, CAD: 1.44 },
      }),
    ).toThrow('Missing or invalid AUD exchange rate.')
  })

  it('formats converted amounts using the selected currency', () => {
    expect(formatCurrencyAmount(10, 'INR', 92)).toContain('₹')
    expect(formatCurrencyAmount(10, 'EUR', 0.9)).toContain('€')
  })
})
