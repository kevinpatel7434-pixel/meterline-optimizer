import type { CostBreakdown, CostEngineInput } from './cost-engine.js'
import { calculateCostBreakdown, calculateMonthlyModelSpend } from './cost-engine.js'
import {
  findPublishedModel,
  getEligibleModels,
  getSmallModels,
  qualityTierLabel,
  type ModelQualityTier,
  type PublishedModelPricing,
} from './pricing-catalog.js'
import type { Provider } from './model-tiers.js'
import type { QualityRequirement, TaskType } from './workload-options.js'

export type WorkloadForAnalysis = {
  id: string
  name: string
  provider: Provider
  model: string
  requestsPerMonth: string
  inputTokens: string
  outputTokens: string
  taskType: TaskType
  qualityRequirement: QualityRequirement
  cachedPrefixPercent: string
  batchPercent: string
}

export type ComparedModel = {
  model: PublishedModelPricing
  monthlyListCost: number
  qualityTier: ModelQualityTier
}

export type WorkloadAnalysis = {
  workloadId: string
  workloadName: string
  currentModel: PublishedModelPricing
  recommendedModel: PublishedModelPricing
  options: ComparedModel[]
  cost: CostBreakdown
  reason: string
}

function parseNumber(value: string, field: string, allowZero: boolean) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 0 || (!allowZero && parsed === 0)) {
    throw new Error(`${field} must be ${allowZero ? 'a non-negative' : 'greater than zero'} number.`)
  }
  return parsed
}

function listCost(input: CostEngineInput, model: PublishedModelPricing) {
  return calculateMonthlyModelSpend(input, model)
}

export function analyzeWorkload(workload: WorkloadForAnalysis): WorkloadAnalysis {
  const requestsPerMonth = parseNumber(workload.requestsPerMonth, 'Requests per month', false)
  const avgInputTokens = parseNumber(workload.inputTokens, 'Average input tokens', true)
  const avgOutputTokens = parseNumber(workload.outputTokens, 'Average output tokens', true)
  const cachedPrefixPercent = parseNumber(
    workload.cachedPrefixPercent,
    'Repeated input prefix',
    true,
  )
  const batchEligiblePercent = parseNumber(workload.batchPercent, '24-hour eligible requests', true)

  if (cachedPrefixPercent > 100 || batchEligiblePercent > 100) {
    throw new Error('Repeated prefix and 24-hour eligible shares must be between 0 and 100%.')
  }

  const currentModel = findPublishedModel(workload.provider, workload.model)
  if (!currentModel) {
    throw new Error(
      `No public token price is listed for "${workload.model}" from ${workload.provider}. Choose a priced model; Meterline will not estimate an unpublished rate.`,
    )
  }
  if (
    currentModel.maxInputTokensAtPublishedRates !== undefined &&
    avgInputTokens > currentModel.maxInputTokensAtPublishedRates
  ) {
    throw new Error(
      `${currentModel.model} has different published rates above ${currentModel.maxInputTokensAtPublishedRates.toLocaleString()} input tokens. This estimate only covers its listed-rate context range.`,
    )
  }

  const costInput: CostEngineInput = {
    requestsPerMonth,
    avgInputTokens,
    avgOutputTokens,
    cachedPrefixPercent,
    batchEligiblePercent,
  }
  const eligible = getEligibleModels(workload.taskType, workload.qualityRequirement).filter(
    (model) =>
      model.maxInputTokensAtPublishedRates === undefined ||
      avgInputTokens <= model.maxInputTokensAtPublishedRates,
  )
  const options = eligible
    .map((model) => ({
      model,
      monthlyListCost: listCost(costInput, model),
      qualityTier: model.qualityByTask[workload.taskType],
    }))
    .sort((left, right) => left.monthlyListCost - right.monthlyListCost)
  const recommended = options[0]

  if (!recommended) {
    throw new Error('No publicly priced model matches this task and quality requirement.')
  }

  const routingModel = getSmallModels(workload.taskType)
    .filter(
      (model) =>
        model.maxInputTokensAtPublishedRates === undefined ||
        avgInputTokens <= model.maxInputTokensAtPublishedRates,
    )
    .map((model) => ({ model, monthlyListCost: listCost(costInput, model) }))
    .sort((left, right) => left.monthlyListCost - right.monthlyListCost)[0]?.model
  const cost = calculateCostBreakdown(
    costInput,
    currentModel,
    recommended.model,
    workload.qualityRequirement === 'must_stay_frontier' ? undefined : routingModel,
  )
  const reason =
    currentModel.id === recommended.model.id
      ? `Your current model is already the lowest-cost published option in the ${qualityTierLabel(recommended.qualityTier)} ${workload.taskType.replaceAll('_', ' ')} tier.`
      : `Lowest published list-price option in the ${qualityTierLabel(recommended.qualityTier)} ${workload.taskType.replaceAll('_', ' ')} tier; confirm quality with your own evaluation before switching.`

  return {
    workloadId: workload.id,
    workloadName: workload.name.trim() || workload.model,
    currentModel,
    recommendedModel: recommended.model,
    options: options.slice(0, 3),
    cost,
    reason,
  }
}
