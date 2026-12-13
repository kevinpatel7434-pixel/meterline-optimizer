import { describe, expect, it } from 'vitest'
import { calculateCostBreakdown, calculateCurrentMonthlySpend } from './cost-engine'

const baseline = {
  requestsPerMonth: 1_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 500,
  currentPricing: { inputPerMillion: 10, outputPerMillion: 20 },
}

describe('cost engine', () => {
  it('calculates current input and output spend per million tokens', () => {
    expect(calculateCurrentMonthlySpend(baseline)).toBe(20)
  })

  it('calculates savings from downgrading an allocated request share', () => {
    const result = calculateCostBreakdown({
      ...baseline,
      downgrade: { requestSharePct: 50, pricing: { inputPerMillion: 5, outputPerMillion: 10 } },
    })

    expect(result.modelDowngradeSavings).toBe(5)
    expect(result.optimizedMonthlySpend).toBe(12)
  })

  it('calculates prompt caching savings only on cached input tokens', () => {
    const result = calculateCostBreakdown({
      ...baseline,
      caching: {
        requestSharePct: 50,
        cachedInputPct: 50,
        cachedInputPricePerMillion: 2,
      },
    })

    expect(result.promptCachingSavings).toBe(2)
    expect(result.optimizedMonthlySpend).toBe(14.4)
  })

  it('calculates 24-hour batch savings using the supplied batch rates', () => {
    const result = calculateCostBreakdown({
      ...baseline,
      batch: { requestSharePct: 50, pricing: { inputPerMillion: 5, outputPerMillion: 10 } },
    })

    expect(result.batchSavings).toBe(5)
    expect(result.optimizedMonthlySpend).toBe(12)
  })

  it('calculates savings from routing a share to a cheaper fallback model', () => {
    const result = calculateCostBreakdown({
      ...baseline,
      smartRouting: {
        requestSharePct: 50,
        fallbackSharePct: 80,
        fallbackPricing: { inputPerMillion: 5, outputPerMillion: 10 },
      },
    })

    expect(result.smartRoutingSavings).toBe(4)
    expect(result.optimizedMonthlySpend).toBe(12.8)
  })

  it('applies Meterline 20% discount after other savings', () => {
    const result = calculateCostBreakdown(baseline)

    expect(result.meterlineDiscountSavings).toBe(4)
    expect(result.optimizedMonthlySpend).toBe(16)
    expect(result.totalMonthlySavings).toBe(4)
  })

  it('keeps strategy savings disjoint and proves no double-counting', () => {
    const result = calculateCostBreakdown({
      ...baseline,
      downgrade: { requestSharePct: 25, pricing: { inputPerMillion: 5, outputPerMillion: 10 } },
      caching: {
        requestSharePct: 25,
        cachedInputPct: 50,
        cachedInputPricePerMillion: 2,
      },
      batch: { requestSharePct: 25, pricing: { inputPerMillion: 5, outputPerMillion: 10 } },
      smartRouting: {
        requestSharePct: 25,
        fallbackSharePct: 80,
        fallbackPricing: { inputPerMillion: 5, outputPerMillion: 10 },
      },
    })
    const sumOfSavings =
      result.modelDowngradeSavings +
      result.promptCachingSavings +
      result.batchSavings +
      result.smartRoutingSavings +
      result.meterlineDiscountSavings

    expect(result.currentMonthlySpend).toBe(20)
    expect(sumOfSavings).toBeCloseTo(result.totalMonthlySavings)
    expect(result.totalMonthlySavings).toBeCloseTo(20 - result.optimizedMonthlySpend)
  })

  it('rejects overlapping strategy allocations above 100%', () => {
    expect(() =>
      calculateCostBreakdown({
        ...baseline,
        downgrade: { requestSharePct: 60, pricing: { inputPerMillion: 5, outputPerMillion: 10 } },
        batch: { requestSharePct: 50, pricing: { inputPerMillion: 5, outputPerMillion: 10 } },
      }),
    ).toThrow(/must not exceed 100%/)
  })

  it('rejects invalid token pricing', () => {
    expect(() =>
      calculateCurrentMonthlySpend({
        ...baseline,
        currentPricing: { inputPerMillion: -1, outputPerMillion: 20 },
      }),
    ).toThrow(/finite non-negative/)
  })
})
