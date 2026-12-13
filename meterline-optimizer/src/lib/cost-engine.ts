export type TokenPricing = {
  inputPerMillion: number
  outputPerMillion: number
}

type PricingOption = {
  requestSharePct: number
  pricing: TokenPricing
}

export type CostEngineInput = {
  requestsPerMonth: number
  avgInputTokens: number
  avgOutputTokens: number
  currentPricing: TokenPricing
  downgrade?: PricingOption
  caching?: {
    requestSharePct: number
    cachedInputPct: number
    cachedInputPricePerMillion: number
  }
  batch?: PricingOption
  smartRouting?: {
    requestSharePct: number
    fallbackSharePct: number
    fallbackPricing: TokenPricing
  }
}

export type CostBreakdown = {
  currentMonthlySpend: number
  modelDowngradeSavings: number
  promptCachingSavings: number
  batchSavings: number
  smartRoutingSavings: number
  meterlineDiscountSavings: number
  optimizedMonthlySpend: number
  totalMonthlySavings: number
}

const METERLINE_DISCOUNT_PCT = 20
const ONE_MILLION = 1_000_000

function assertPercentage(name: string, value: number) {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError(`${name} must be a finite percentage from 0 to 100.`)
  }
}

function assertNonNegative(name: string, value: number) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite non-negative number.`)
  }
}

function assertPricing(name: string, pricing: TokenPricing) {
  assertNonNegative(`${name}.inputPerMillion`, pricing.inputPerMillion)
  assertNonNegative(`${name}.outputPerMillion`, pricing.outputPerMillion)
}

function monthlyCost(
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  pricing: TokenPricing,
) {
  return (
    (requestsPerMonth * avgInputTokens * pricing.inputPerMillion) / ONE_MILLION +
    (requestsPerMonth * avgOutputTokens * pricing.outputPerMillion) / ONE_MILLION
  )
}

export function calculateCurrentMonthlySpend(input: CostEngineInput): number {
  assertNonNegative('requestsPerMonth', input.requestsPerMonth)
  assertNonNegative('avgInputTokens', input.avgInputTokens)
  assertNonNegative('avgOutputTokens', input.avgOutputTokens)
  assertPricing('currentPricing', input.currentPricing)

  return monthlyCost(
    input.requestsPerMonth,
    input.avgInputTokens,
    input.avgOutputTokens,
    input.currentPricing,
  )
}

export function calculateCostBreakdown(input: CostEngineInput): CostBreakdown {
  const currentMonthlySpend = calculateCurrentMonthlySpend(input)
  const downgradeShare = input.downgrade?.requestSharePct ?? 0
  const cachingShare = input.caching?.requestSharePct ?? 0
  const batchShare = input.batch?.requestSharePct ?? 0
  const routingShare = input.smartRouting?.requestSharePct ?? 0

  assertPercentage('downgrade.requestSharePct', downgradeShare)
  assertPercentage('caching.requestSharePct', cachingShare)
  assertPercentage('caching.cachedInputPct', input.caching?.cachedInputPct ?? 0)
  assertPercentage('batch.requestSharePct', batchShare)
  assertPercentage('smartRouting.requestSharePct', routingShare)
  assertPercentage('smartRouting.fallbackSharePct', input.smartRouting?.fallbackSharePct ?? 0)

  const allocatedShare = downgradeShare + cachingShare + batchShare + routingShare
  if (allocatedShare > 100) {
    throw new RangeError('Optimization request shares must not exceed 100% in total.')
  }

  if (input.downgrade) assertPricing('downgrade.pricing', input.downgrade.pricing)
  if (input.batch) assertPricing('batch.pricing', input.batch.pricing)
  if (input.caching) {
    assertNonNegative('caching.cachedInputPricePerMillion', input.caching.cachedInputPricePerMillion)
  }
  if (input.smartRouting) assertPricing('smartRouting.fallbackPricing', input.smartRouting.fallbackPricing)

  const downgradeSavings = input.downgrade
    ? (currentMonthlySpend * downgradeShare) / 100 -
      monthlyCost(
        (input.requestsPerMonth * downgradeShare) / 100,
        input.avgInputTokens,
        input.avgOutputTokens,
        input.downgrade.pricing,
      )
    : 0

  const promptCachingSavings = input.caching
    ? ((input.requestsPerMonth * cachingShare) / 100 *
        input.avgInputTokens *
        (input.currentPricing.inputPerMillion - input.caching.cachedInputPricePerMillion) *
        (input.caching.cachedInputPct / 100)) /
      ONE_MILLION
    : 0

  const batchSavings = input.batch
    ? (currentMonthlySpend * batchShare) / 100 -
      monthlyCost(
        (input.requestsPerMonth * batchShare) / 100,
        input.avgInputTokens,
        input.avgOutputTokens,
        input.batch.pricing,
      )
    : 0

  const smartRoutingSavings = input.smartRouting
    ? (currentMonthlySpend *
        routingShare *
        input.smartRouting.fallbackSharePct) /
        10_000 -
      monthlyCost(
        (input.requestsPerMonth * routingShare * input.smartRouting.fallbackSharePct) / 10_000,
        input.avgInputTokens,
        input.avgOutputTokens,
        input.smartRouting.fallbackPricing,
      )
    : 0

  const totalPreDiscountSavings =
    downgradeSavings + promptCachingSavings + batchSavings + smartRoutingSavings
  const preDiscountSpend = currentMonthlySpend - totalPreDiscountSavings
  const meterlineDiscountSavings = preDiscountSpend * (METERLINE_DISCOUNT_PCT / 100)
  const optimizedMonthlySpend = preDiscountSpend - meterlineDiscountSavings
  const totalMonthlySavings = currentMonthlySpend - optimizedMonthlySpend

  return {
    currentMonthlySpend,
    modelDowngradeSavings: downgradeSavings,
    promptCachingSavings,
    batchSavings,
    smartRoutingSavings,
    meterlineDiscountSavings,
    optimizedMonthlySpend,
    totalMonthlySavings,
  }
}
