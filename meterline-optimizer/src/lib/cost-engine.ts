import type { PublishedModelPricing, TokenRates } from './pricing-catalog.js'

export type CostEngineInput = {
  requestsPerMonth: number
  avgInputTokens: number
  avgOutputTokens: number
  cachedPrefixPercent: number
  batchEligiblePercent: number
}

export type CostBreakdown = {
  currentMonthlySpend: number
  recommendedModelMonthlySpend: number
  modelDowngradeSavings: number
  promptCachingSavings: number
  batchSavings: number
  smartRoutingSavings: number
  meterlineDiscountSavings: number
  optimizedMonthlySpend: number
  totalMonthlySavings: number
  routingSharePercent: number
}

const METERLINE_DISCOUNT_PCT = 20
const ROUTING_SHARE_PCT = 30
const ONE_MILLION = 1_000_000
const MINUTES_PER_MONTH = 30 * 24 * 60

type SpendOptions = {
  useCache: boolean
  batchEligiblePercent: number
}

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

function assertRates(name: string, rates: TokenRates) {
  assertNonNegative(`${name}.inputPerMillion`, rates.inputPerMillion)
  assertNonNegative(`${name}.outputPerMillion`, rates.outputPerMillion)
}

function expectedCacheWrites(requests: number, ttlMinutes: number) {
  const cacheWindows = MINUTES_PER_MONTH / ttlMinutes
  return cacheWindows * (1 - Math.exp(-requests / cacheWindows))
}

function calculateCacheablePrefixCost(
  requests: number,
  prefixTokensPerRequest: number,
  cache: NonNullable<PublishedModelPricing['cache']>,
  readInputPerMillion = cache.readInputPerMillion,
  writeInputPerMillion = cache.writeInputPerMillion,
) {
  if (prefixTokensPerRequest < cache.minimumPrefixTokens) return null

  const writes = expectedCacheWrites(requests, cache.ttlMinutes)
  const hits = Math.max(0, requests - writes)
  return (
    (writes * prefixTokensPerRequest * writeInputPerMillion +
      hits * prefixTokensPerRequest * readInputPerMillion) /
    ONE_MILLION
  )
}

function cohortSpend(
  input: CostEngineInput,
  model: PublishedModelPricing,
  requests: number,
  rates: TokenRates,
  useCache: boolean,
  batchCacheRates?: {
    readInputPerMillion: number
    writeInputPerMillion: number
  },
) {
  if (requests === 0) return 0

  const prefixTokensPerRequest =
    input.avgInputTokens * (input.cachedPrefixPercent / 100)
  const regularInputTokensPerRequest = input.avgInputTokens - prefixTokensPerRequest
  let prefixSpend =
    (requests * prefixTokensPerRequest * rates.inputPerMillion) / ONE_MILLION

  if (useCache && model.cache) {
    const cacheSpend = calculateCacheablePrefixCost(
      requests,
      prefixTokensPerRequest,
      model.cache,
      batchCacheRates?.readInputPerMillion,
      batchCacheRates?.writeInputPerMillion,
    )
    if (cacheSpend !== null) prefixSpend = cacheSpend
  }

  const remainingInputSpend =
    (requests * regularInputTokensPerRequest * rates.inputPerMillion) / ONE_MILLION
  const outputSpend =
    (requests * input.avgOutputTokens * rates.outputPerMillion) / ONE_MILLION

  return prefixSpend + remainingInputSpend + outputSpend
}

export function calculateMonthlyModelSpend(
  input: CostEngineInput,
  model: PublishedModelPricing,
  options: SpendOptions = { useCache: false, batchEligiblePercent: 0 },
) {
  assertNonNegative('requestsPerMonth', input.requestsPerMonth)
  assertNonNegative('avgInputTokens', input.avgInputTokens)
  assertNonNegative('avgOutputTokens', input.avgOutputTokens)
  assertPercentage('cachedPrefixPercent', input.cachedPrefixPercent)
  assertPercentage('batchEligiblePercent', options.batchEligiblePercent)
  assertRates('model.pricing', model.pricing)
  if (model.cache) {
    assertNonNegative('model.cache.readInputPerMillion', model.cache.readInputPerMillion)
    assertNonNegative('model.cache.writeInputPerMillion', model.cache.writeInputPerMillion)
    if (model.cache.ttlMinutes <= 0) throw new RangeError('model.cache.ttlMinutes must be positive.')
  }
  if (model.batch) assertRates('model.batch.pricing', model.batch.pricing)

  const batchShare = options.batchEligiblePercent / 100
  const batchRequests = input.requestsPerMonth * batchShare
  const standardRequests = input.requestsPerMonth - batchRequests
  const standardWithoutCache = cohortSpend(
    input,
    model,
    standardRequests,
    model.pricing,
    false,
  )
  const standardWithCache = cohortSpend(
    input,
    model,
    standardRequests,
    model.pricing,
    options.useCache,
  )
  const standardSpend = Math.min(standardWithoutCache, standardWithCache)

  if (!model.batch) {
    const regularSpend = cohortSpend(
      input,
      model,
      input.requestsPerMonth,
      model.pricing,
      false,
    )
    const cachedSpend = cohortSpend(
      input,
      model,
      input.requestsPerMonth,
      model.pricing,
      options.useCache,
    )
    return Math.min(regularSpend, cachedSpend)
  }
  if (batchRequests === 0) return standardSpend

  const batchOnlySpend = cohortSpend(input, model, batchRequests, model.batch.pricing, false)
  let batchSpend = batchOnlySpend

  if (options.useCache && model.cache && model.batch.stacksWithCaching) {
    const batchCacheRates =
      model.batch.cachedInputPerMillion === undefined
        ? undefined
        : {
            readInputPerMillion: model.batch.cachedInputPerMillion,
            writeInputPerMillion:
              model.batch.cacheWriteInputPerMillion ?? model.batch.pricing.inputPerMillion,
          }
    const stackedSpend = cohortSpend(
      input,
      model,
      batchRequests,
      model.batch.pricing,
      true,
      batchCacheRates,
    )
    batchSpend = Math.min(batchOnlySpend, stackedSpend)
  } else if (options.useCache && model.cache) {
    const cacheOnlySpend = cohortSpend(
      input,
      model,
      batchRequests,
      model.pricing,
      true,
    )
    batchSpend = Math.min(batchOnlySpend, cacheOnlySpend)
  }

  return standardSpend + batchSpend
}

export function calculateCostBreakdown(
  input: CostEngineInput,
  currentModel: PublishedModelPricing,
  recommendedModel: PublishedModelPricing,
  routingModel?: PublishedModelPricing,
): CostBreakdown {
  const currentMonthlySpend = calculateMonthlyModelSpend(input, currentModel)
  const recommendedModelMonthlySpend = calculateMonthlyModelSpend(input, recommendedModel)
  const cachedSpendCandidate = calculateMonthlyModelSpend(input, recommendedModel, {
    useCache: true,
    batchEligiblePercent: 0,
  })
  const cachedSpend = Math.min(recommendedModelMonthlySpend, cachedSpendCandidate)
  const afterBatchCandidate = calculateMonthlyModelSpend(input, recommendedModel, {
    useCache: true,
    batchEligiblePercent: input.batchEligiblePercent,
  })
  const afterBatchSpend = Math.min(cachedSpend, afterBatchCandidate)

  let smartRoutingSavings = 0
  let routingSharePercent = 0
  let spendBeforeDiscount = afterBatchSpend

  if (routingModel && routingModel.id !== recommendedModel.id) {
    const primaryRequests = input.requestsPerMonth * (1 - ROUTING_SHARE_PCT / 100)
    const routedRequests = input.requestsPerMonth * (ROUTING_SHARE_PCT / 100)
    const primaryShareInput = { ...input, requestsPerMonth: primaryRequests }
    const routedShareInput = { ...input, requestsPerMonth: routedRequests }
    const routedSpend =
      calculateMonthlyModelSpend(primaryShareInput, recommendedModel, {
        useCache: true,
        batchEligiblePercent: input.batchEligiblePercent,
      }) +
      calculateMonthlyModelSpend(routedShareInput, routingModel, {
        useCache: true,
        batchEligiblePercent: input.batchEligiblePercent,
      })

    if (routedSpend < afterBatchSpend) {
      smartRoutingSavings = afterBatchSpend - routedSpend
      spendBeforeDiscount = routedSpend
      routingSharePercent = ROUTING_SHARE_PCT
    }
  }

  const modelDowngradeSavings = currentMonthlySpend - recommendedModelMonthlySpend
  const promptCachingSavings = recommendedModelMonthlySpend - cachedSpend
  const batchSavings = cachedSpend - afterBatchSpend
  const meterlineDiscountSavings = spendBeforeDiscount * (METERLINE_DISCOUNT_PCT / 100)
  const optimizedMonthlySpend = spendBeforeDiscount - meterlineDiscountSavings
  const totalMonthlySavings = currentMonthlySpend - optimizedMonthlySpend

  return {
    currentMonthlySpend,
    recommendedModelMonthlySpend,
    modelDowngradeSavings,
    promptCachingSavings,
    batchSavings,
    smartRoutingSavings,
    meterlineDiscountSavings,
    optimizedMonthlySpend,
    totalMonthlySavings,
    routingSharePercent,
  }
}
