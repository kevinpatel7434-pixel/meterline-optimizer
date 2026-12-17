export const CURRENCY_OPTIONS = [
  { code: 'USD', label: 'USD - US Dollar' },
  { code: 'INR', label: 'INR - Indian Rupee' },
  { code: 'EUR', label: 'EUR - Euro' },
  { code: 'GBP', label: 'GBP - British Pound' },
  { code: 'CAD', label: 'CAD - Canadian Dollar' },
  { code: 'AUD', label: 'AUD - Australian Dollar' },
] as const

export type CurrencyCode = (typeof CURRENCY_OPTIONS)[number]['code']

export type ExchangeRateSnapshot = {
  date: string
  rates: Record<CurrencyCode, number>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isCurrencyCode(value: string): value is CurrencyCode {
  return CURRENCY_OPTIONS.some(({ code }) => code === value)
}

export function parseUsdExchangeRates(value: unknown): ExchangeRateSnapshot {
  if (
    !isRecord(value) ||
    value.base !== 'USD' ||
    typeof value.date !== 'string' ||
    Number.isNaN(Date.parse(value.date)) ||
    !isRecord(value.rates)
  ) {
    throw new Error('Invalid exchange-rate response.')
  }

  const sourceRates = value.rates

  function getRate(code: Exclude<CurrencyCode, 'USD'>) {
    const rate = sourceRates[code]
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
      throw new Error(`Missing or invalid ${code} exchange rate.`)
    }
    return rate
  }

  return {
    date: value.date,
    rates: {
      USD: 1,
      INR: getRate('INR'),
      EUR: getRate('EUR'),
      GBP: getRate('GBP'),
      CAD: getRate('CAD'),
      AUD: getRate('AUD'),
    },
  }
}

export function formatCurrencyAmount(
  amountInUsd: number,
  currency: CurrencyCode,
  exchangeRate: number,
) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amountInUsd * exchangeRate)
}
