import { describe, expect, it } from 'vitest'
import { calculateCostBreakdown, calculateMonthlyModelSpend } from './cost-engine'
import { PUBLISHED_MODELS, getEligibleModels } from './pricing-catalog'

const current = PUBLISHED_MODELS.find((model) => model.id === 'anthropic-fable-52')!
const recommended = PUBLISHED_MODELS.find((model) => model.id === 'anthropic-haiku-55')!
const openAiRecommended = PUBLISHED_MODELS.find((model) => model.id === 'openai-gpt-62-sol')!
const batchModel = PUBLISHED_MODELS.find((model) => model.id === 'mistral-large-4')!
const baseline = {
  requestsPerMonth: 1_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 500,
  cachedPrefixPercent: 0,
  batchEligiblePercent: 0,
}

describe('deterministic cost engine', () => {
  it('calculates current input and output spend from per-million-token prices', () => {
    expect(calculateMonthlyModelSpend(baseline, batchModel)).toBeCloseTo(1.75)
  })

  it('chooses eligible models using task-specific quality tiers', () => {
    const frontierChat = getEligibleModels('chat', 'must_stay_frontier')
    const classificationBalanced = getEligibleModels(
      'classification_extraction',
      'good_enough',
    )

    expect(frontierChat.every((model) => model.qualityByTask.chat === 'frontier')).toBe(true)
    expect(
      classificationBalanced.some(
        (model) =>
          model.sizeTier === 'Small' &&
          model.qualityByTask.classification_extraction === 'balanced',
      ),
    ).toBe(true)
  })

  it('applies cache read and write rates only to the repeated prefix', () => {
    const cached = calculateMonthlyModelSpend(
      {
        ...baseline,
        requestsPerMonth: 40_000,
        avgInputTokens: 2_000,
        cachedPrefixPercent: 60,
      },
      recommended,
      { useCache: true, batchEligiblePercent: 0 },
    )
    const uncached = calculateMonthlyModelSpend(
      { ...baseline, requestsPerMonth: 40_000, avgInputTokens: 2_000 },
      recommended,
    )

    expect(cached).toBeLessThan(uncached)
    expect(cached).toBeGreaterThan(0)
  })

  it('does not apply caching below the model minimum-prefix length', () => {
    const gemini = PUBLISHED_MODELS.find((model) => model.id === 'google-gemini-neon')!
    const input = {
      ...baseline,
      avgInputTokens: 4_000,
      cachedPrefixPercent: 100,
    }

    expect(
      calculateMonthlyModelSpend(input, gemini, {
        useCache: true,
        batchEligiblePercent: 0,
      }),
    ).toBe(calculateMonthlyModelSpend(input, gemini))
  })

  it('does not enable caching when cache writes cost more than they save', () => {
    const lowVolumeInput = {
      ...baseline,
      requestsPerMonth: 1,
      avgInputTokens: 2_000,
      cachedPrefixPercent: 100,
    }
    const result = calculateCostBreakdown(lowVolumeInput, recommended, recommended)

    expect(result.promptCachingSavings).toBe(0)
  })

  it('uses the published batch rate when caching is unavailable', () => {
    const input = { ...baseline, batchEligiblePercent: 100 }

    expect(
      calculateMonthlyModelSpend(input, batchModel, {
        useCache: false,
        batchEligiblePercent: 100,
      }),
    ).toBeCloseTo(calculateMonthlyModelSpend(input, batchModel) / 2)
  })

  it('does not stack cache and batch discounts where the provider does not document stacking', () => {
    const input = {
      ...baseline,
      avgInputTokens: 10_000,
      cachedPrefixPercent: 80,
      batchEligiblePercent: 100,
    }
    const cachedOnly = calculateMonthlyModelSpend(input, batchModel, {
      useCache: true,
      batchEligiblePercent: 0,
    })
    const optimized = calculateMonthlyModelSpend(input, batchModel, {
      useCache: true,
      batchEligiblePercent: 100,
    })

    expect(optimized).toBeLessThanOrEqual(cachedOnly)
    expect(optimized).toBeLessThanOrEqual(
      calculateMonthlyModelSpend(input, batchModel, {
        useCache: false,
        batchEligiblePercent: 100,
      }),
    )
  })

  it('does not report negative batch savings when cache windows are split', () => {
    const result = calculateCostBreakdown(
      {
        ...baseline,
        avgInputTokens: 2_000,
        cachedPrefixPercent: 70,
        batchEligiblePercent: 40,
      },
      batchModel,
      batchModel,
    )

    expect(result.batchSavings).toBeGreaterThanOrEqual(0)
  })

  it('applies cache and batch pricing to the recommended model, not the replaced model', () => {
    const input = {
      ...baseline,
      cachedPrefixPercent: 50,
      batchEligiblePercent: 50,
    }
    const result = calculateCostBreakdown(input, current, openAiRecommended)
    const recommendedListSpend = calculateMonthlyModelSpend(input, openAiRecommended)
    const cachedRecommendedSpend = calculateMonthlyModelSpend(input, openAiRecommended, {
      useCache: true,
      batchEligiblePercent: 0,
    })

    expect(result.recommendedModelMonthlySpend).toBeCloseTo(recommendedListSpend)
    expect(result.promptCachingSavings).toBeCloseTo(
      recommendedListSpend - cachedRecommendedSpend,
    )
    expect(result.modelDowngradeSavings).toBeGreaterThan(0)
  })

  it('applies the Meterline discount once after all other levers', () => {
    const result = calculateCostBreakdown(baseline, current, current)

    expect(result.meterlineDiscountSavings).toBeCloseTo(
      result.recommendedModelMonthlySpend * 0.2,
    )
    expect(result.optimizedMonthlySpend).toBeCloseTo(
      result.recommendedModelMonthlySpend * 0.8,
    )
    expect(result.totalMonthlySavings).toBeCloseTo(
      result.currentMonthlySpend - result.optimizedMonthlySpend,
    )
  })

  it('proves sequential lever savings do not double-count', () => {
    const input = {
      requestsPerMonth: 40_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      cachedPrefixPercent: 70,
      batchEligiblePercent: 40,
    }
    const result = calculateCostBreakdown(input, current, openAiRecommended)
    const sumOfLeverImpacts =
      result.modelDowngradeSavings +
      result.promptCachingSavings +
      result.batchSavings +
      result.smartRoutingSavings +
      result.meterlineDiscountSavings

    expect(sumOfLeverImpacts).toBeCloseTo(result.totalMonthlySavings)
    expect(result.totalMonthlySavings).toBeCloseTo(
      result.currentMonthlySpend - result.optimizedMonthlySpend,
    )
  })

  it('routes an assumed 30% share only when it reduces post-cache and post-batch cost', () => {
    const cheapest = PUBLISHED_MODELS.find((model) => model.id === 'together-qwen35-9b')!
    const result = calculateCostBreakdown(
      { ...baseline, cachedPrefixPercent: 0, batchEligiblePercent: 0 },
      current,
      openAiRecommended,
      cheapest,
    )

    expect(result.routingSharePercent).toBe(30)
    expect(result.smartRoutingSavings).toBeGreaterThan(0)
  })

  it('rejects invalid percentages and negative usage', () => {
    expect(() =>
      calculateMonthlyModelSpend(
        { ...baseline, cachedPrefixPercent: 101 },
        current,
      ),
    ).toThrow(/percentage from 0 to 100/)
    expect(() =>
      calculateMonthlyModelSpend(
        { ...baseline, requestsPerMonth: -1 },
        current,
      ),
    ).toThrow(/non-negative/)
  })
})
