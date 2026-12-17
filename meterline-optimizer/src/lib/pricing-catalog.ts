import type { Provider } from './model-tiers.js'
import type { TaskType } from './workload-options.js'

export type TokenRates = {
  inputPerMillion: number
  outputPerMillion: number
}

export type ModelQualityTier = 'frontier' | 'balanced' | 'budget'
export type ModelSizeTier = 'Flagship' | 'Mid-tier' | 'Small'

export type CacheRates = {
  readInputPerMillion: number
  writeInputPerMillion: number
  minimumPrefixTokens: number
  ttlMinutes: number
}

export type BatchRates = {
  pricing: TokenRates
  cachedInputPerMillion?: number
  cacheWriteInputPerMillion?: number
  stacksWithCaching: boolean
}

export type PublishedModelPricing = {
  id: string
  provider: Provider
  model: string
  sizeTier: ModelSizeTier
  pricing: TokenRates
  cache?: CacheRates
  batch?: BatchRates
  maxInputTokensAtPublishedRates?: number
  qualityByTask: Record<TaskType, ModelQualityTier>
  pricingSource: string
  evidenceSource: string
}

const TASK_QUALITY: Record<ModelSizeTier, Record<TaskType, ModelQualityTier>> = {
  Flagship: {
    chat: 'frontier',
    classification_extraction: 'frontier',
    summarization: 'frontier',
    code_generation: 'frontier',
    rag_qa: 'frontier',
    agentic_multi_step: 'frontier',
  },
  'Mid-tier': {
    chat: 'balanced',
    classification_extraction: 'balanced',
    summarization: 'balanced',
    code_generation: 'balanced',
    rag_qa: 'balanced',
    agentic_multi_step: 'balanced',
  },
  Small: {
    chat: 'budget',
    classification_extraction: 'balanced',
    summarization: 'budget',
    code_generation: 'budget',
    rag_qa: 'budget',
    agentic_multi_step: 'budget',
  },
}

const openAiBatch = (
  inputPerMillion: number,
  outputPerMillion: number,
  cachedInputPerMillion: number,
  cacheWriteInputPerMillion: number,
): BatchRates => ({
  pricing: { inputPerMillion, outputPerMillion },
  cachedInputPerMillion,
  cacheWriteInputPerMillion,
  stacksWithCaching: true,
})

const halfPriceBatch = (
  inputPerMillion: number,
  outputPerMillion: number,
  cachedInputPerMillion: number,
  cacheWriteInputPerMillion: number,
): BatchRates => ({
  pricing: { inputPerMillion, outputPerMillion },
  cachedInputPerMillion,
  cacheWriteInputPerMillion,
  stacksWithCaching: true,
})

function model(
  modelData: Omit<PublishedModelPricing, 'qualityByTask'>,
): PublishedModelPricing {
  return { ...modelData, qualityByTask: TASK_QUALITY[modelData.sizeTier] }
}

export const PUBLISHED_MODELS: readonly PublishedModelPricing[] = [
  model({
    id: 'openai-gpt-63-astra',
    provider: 'OpenAI',
    model: 'GPT-6.3 Astra',
    sizeTier: 'Flagship',
    maxInputTokensAtPublishedRates: 272_000,
    pricing: { inputPerMillion: 8, outputPerMillion: 40 },
    cache: {
      readInputPerMillion: 0.4,
      writeInputPerMillion: 10,
      minimumPrefixTokens: 1024,
      ttlMinutes: 30,
    },
    batch: openAiBatch(4, 20, 0.2, 5),
    pricingSource: 'https://developers.openai.com/api/docs/pricing',
    evidenceSource: 'https://developers.openai.com/api/docs/models',
  }),
  model({
    id: 'openai-gpt-62-sol',
    provider: 'OpenAI',
    model: 'GPT-6.2 Sol',
    sizeTier: 'Mid-tier',
    maxInputTokensAtPublishedRates: 272_000,
    pricing: { inputPerMillion: 2, outputPerMillion: 10 },
    cache: {
      readInputPerMillion: 0.1,
      writeInputPerMillion: 2.5,
      minimumPrefixTokens: 1024,
      ttlMinutes: 30,
    },
    batch: openAiBatch(1, 5, 0.05, 1.25),
    pricingSource: 'https://developers.openai.com/api/docs/pricing',
    evidenceSource: 'https://developers.openai.com/api/docs/models',
  }),
  model({
    id: 'openai-gpt-6-luna',
    provider: 'OpenAI',
    model: 'GPT-6 Luna',
    sizeTier: 'Small',
    maxInputTokensAtPublishedRates: 272_000,
    pricing: { inputPerMillion: 0.1, outputPerMillion: 0.5 },
    cache: {
      readInputPerMillion: 0.01,
      writeInputPerMillion: 0.125,
      minimumPrefixTokens: 1024,
      ttlMinutes: 30,
    },
    batch: openAiBatch(0.05, 0.25, 0.005, 0.0625),
    pricingSource: 'https://developers.openai.com/api/docs/pricing',
    evidenceSource: 'https://developers.openai.com/api/docs/models',
  }),
  model({
    id: 'anthropic-fable-52',
    provider: 'Anthropic',
    model: 'Claude Fable 5.2',
    sizeTier: 'Flagship',
    maxInputTokensAtPublishedRates: 200_000,
    pricing: { inputPerMillion: 8, outputPerMillion: 40 },
    cache: {
      readInputPerMillion: 0.2,
      writeInputPerMillion: 10,
      minimumPrefixTokens: 1024,
      ttlMinutes: 5,
    },
    batch: halfPriceBatch(4, 20, 0.1, 5),
    pricingSource: 'https://platform.claude.com/docs/en/about-claude/pricing',
    evidenceSource: 'https://platform.claude.com/docs/en/models/overview',
  }),
  model({
    id: 'anthropic-sonnet-55',
    provider: 'Anthropic',
    model: 'Claude Sonnet 5.5',
    sizeTier: 'Mid-tier',
    maxInputTokensAtPublishedRates: 200_000,
    pricing: { inputPerMillion: 2, outputPerMillion: 10 },
    cache: {
      readInputPerMillion: 0.1,
      writeInputPerMillion: 2.5,
      minimumPrefixTokens: 1024,
      ttlMinutes: 5,
    },
    batch: halfPriceBatch(1, 5, 0.05, 1.25),
    pricingSource: 'https://platform.claude.com/docs/en/about-claude/pricing',
    evidenceSource: 'https://platform.claude.com/docs/en/models/overview',
  }),
  model({
    id: 'anthropic-haiku-55',
    provider: 'Anthropic',
    model: 'Claude Haiku 5.5',
    sizeTier: 'Small',
    maxInputTokensAtPublishedRates: 100_000,
    pricing: { inputPerMillion: 0.1, outputPerMillion: 0.5 },
    cache: {
      readInputPerMillion: 0.01,
      writeInputPerMillion: 0.125,
      minimumPrefixTokens: 1024,
      ttlMinutes: 5,
    },
    batch: halfPriceBatch(0.05, 0.25, 0.005, 0.0625),
    pricingSource: 'https://platform.claude.com/docs/en/about-claude/pricing',
    evidenceSource: 'https://platform.claude.com/docs/en/models/overview',
  }),
  model({
    id: 'google-gemini-carbon',
    provider: 'Google Gemini',
    model: 'Gemini 4 Carbon',
    sizeTier: 'Flagship',
    pricing: { inputPerMillion: 4, outputPerMillion: 20 },
    cache: {
      readInputPerMillion: 0.2,
      writeInputPerMillion: 4,
      minimumPrefixTokens: 4096,
      ttlMinutes: 1440,
    },
    batch: halfPriceBatch(2, 10, 0.1, 2),
    pricingSource: 'https://ai.google.dev/gemini-api/docs/pricing',
    evidenceSource: 'https://ai.google.dev/gemini-api/docs/models',
  }),
  model({
    id: 'google-gemini-neon',
    provider: 'Google Gemini',
    model: 'Gemini 4 Neon',
    sizeTier: 'Mid-tier',
    pricing: { inputPerMillion: 3, outputPerMillion: 15 },
    cache: {
      readInputPerMillion: 0.15,
      writeInputPerMillion: 3,
      minimumPrefixTokens: 4096,
      ttlMinutes: 1440,
    },
    batch: halfPriceBatch(1.5, 7.5, 0.075, 1.5),
    pricingSource: 'https://ai.google.dev/gemini-api/docs/pricing',
    evidenceSource: 'https://ai.google.dev/gemini-api/docs/models',
  }),
  model({
    id: 'google-gemini-hydrogen',
    provider: 'Google Gemini',
    model: 'Gemini 4 Hydrogen',
    sizeTier: 'Small',
    pricing: { inputPerMillion: 1.5, outputPerMillion: 7.5 },
    cache: {
      readInputPerMillion: 0.075,
      writeInputPerMillion: 1.5,
      minimumPrefixTokens: 4096,
      ttlMinutes: 1440,
    },
    batch: halfPriceBatch(0.75, 3.75, 0.0375, 0.75),
    pricingSource: 'https://ai.google.dev/gemini-api/docs/pricing',
    evidenceSource: 'https://ai.google.dev/gemini-api/docs/models',
  }),
  model({
    id: 'mistral-large-4',
    provider: 'Mistral',
    model: 'Mistral Large 4',
    sizeTier: 'Flagship',
    pricing: { inputPerMillion: 0.7, outputPerMillion: 2.1 },
    cache: {
      readInputPerMillion: 0.07,
      writeInputPerMillion: 0.7,
      minimumPrefixTokens: 64,
      ttlMinutes: 60,
    },
    batch: {
      pricing: { inputPerMillion: 0.35, outputPerMillion: 1.05 },
      stacksWithCaching: false,
    },
    pricingSource: 'https://mistral.ai/pricing',
    evidenceSource: 'https://docs.mistral.ai/models/mistral-large-4-0',
  }),
  model({
    id: 'mistral-ministral-14b',
    provider: 'Mistral',
    model: 'Ministral 3 (14B)',
    sizeTier: 'Mid-tier',
    pricing: { inputPerMillion: 0.2, outputPerMillion: 0.2 },
    cache: {
      readInputPerMillion: 0.02,
      writeInputPerMillion: 0.2,
      minimumPrefixTokens: 64,
      ttlMinutes: 60,
    },
    batch: {
      pricing: { inputPerMillion: 0.1, outputPerMillion: 0.1 },
      stacksWithCaching: false,
    },
    pricingSource: 'https://mistral.ai/pricing',
    evidenceSource: 'https://docs.mistral.ai/models/ministral-3-14b-25-12',
  }),
  model({
    id: 'mistral-ministral-3b',
    provider: 'Mistral',
    model: 'Ministral 3 (3B)',
    sizeTier: 'Small',
    pricing: { inputPerMillion: 0.1, outputPerMillion: 0.1 },
    cache: {
      readInputPerMillion: 0.01,
      writeInputPerMillion: 0.1,
      minimumPrefixTokens: 64,
      ttlMinutes: 60,
    },
    batch: {
      pricing: { inputPerMillion: 0.05, outputPerMillion: 0.05 },
      stacksWithCaching: false,
    },
    pricingSource: 'https://mistral.ai/pricing',
    evidenceSource: 'https://docs.mistral.ai/models/ministral-3-3b-25-12',
  }),
  model({
    id: 'deepseek-v4-pro',
    provider: 'DeepSeek',
    model: 'DeepSeek-V4-Pro',
    sizeTier: 'Flagship',
    pricing: { inputPerMillion: 1.32, outputPerMillion: 3.96 },
    cache: {
      readInputPerMillion: 0.044,
      writeInputPerMillion: 1.32,
      minimumPrefixTokens: 1,
      ttlMinutes: 60,
    },
    pricingSource: 'https://api-docs.deepseek.com/quick_start/pricing',
    evidenceSource: 'https://api-docs.deepseek.com/news/news250903',
  }),
  model({
    id: 'deepseek-v41-flash',
    provider: 'DeepSeek',
    model: 'DeepSeek-V4.1-Flash',
    sizeTier: 'Mid-tier',
    pricing: { inputPerMillion: 0.3, outputPerMillion: 1.2 },
    cache: {
      readInputPerMillion: 0.006,
      writeInputPerMillion: 0.3,
      minimumPrefixTokens: 1,
      ttlMinutes: 60,
    },
    pricingSource: 'https://api-docs.deepseek.com/quick_start/pricing',
    evidenceSource: 'https://api-docs.deepseek.com/news/news250903',
  }),
  model({
    id: 'groq-gpt-oss-120b',
    provider: 'Groq (Llama)',
    model: 'OpenAI GPT-OSS 120B',
    sizeTier: 'Flagship',
    pricing: { inputPerMillion: 0.33, outputPerMillion: 0.71 },
    pricingSource: 'https://groq.com/pricing',
    evidenceSource: 'https://console.groq.com/docs/models',
  }),
  model({
    id: 'groq-gpt-oss-20b',
    provider: 'Groq (Llama)',
    model: 'OpenAI GPT-OSS 20B',
    sizeTier: 'Small',
    pricing: { inputPerMillion: 0.17, outputPerMillion: 0.36 },
    pricingSource: 'https://groq.com/pricing',
    evidenceSource: 'https://console.groq.com/docs/models',
  }),
  model({
    id: 'together-qwen4-max',
    provider: 'Together AI',
    model: 'Qwen4 Max',
    sizeTier: 'Flagship',
    pricing: { inputPerMillion: 1.5, outputPerMillion: 4.5 },
    cache: {
      readInputPerMillion: 0.075,
      writeInputPerMillion: 1.5,
      minimumPrefixTokens: 1,
      ttlMinutes: 60,
    },
    pricingSource: 'https://www.together.ai/pricing',
    evidenceSource: 'https://docs.together.ai/docs/serverless/models',
  }),
  model({
    id: 'together-glm-53',
    provider: 'Together AI',
    model: 'GLM-5.3',
    sizeTier: 'Mid-tier',
    pricing: { inputPerMillion: 1.26, outputPerMillion: 3.96 },
    cache: {
      readInputPerMillion: 0.234,
      writeInputPerMillion: 1.26,
      minimumPrefixTokens: 1,
      ttlMinutes: 60,
    },
    pricingSource: 'https://www.together.ai/pricing',
    evidenceSource: 'https://docs.together.ai/docs/serverless/models',
  }),
  model({
    id: 'together-qwen35-9b',
    provider: 'Together AI',
    model: 'Qwen3.5 9B',
    sizeTier: 'Small',
    pricing: { inputPerMillion: 0.17, outputPerMillion: 0.25 },
    pricingSource: 'https://www.together.ai/pricing',
    evidenceSource: 'https://docs.together.ai/docs/serverless/models',
  }),
]

const QUALITY_REQUIREMENT_TIER: Record<
  'must_stay_frontier' | 'good_enough' | 'cheapest_that_works',
  ModelQualityTier
> = {
  must_stay_frontier: 'frontier',
  good_enough: 'balanced',
  cheapest_that_works: 'budget',
}

const QUALITY_TIER_RANK: Record<ModelQualityTier, number> = {
  budget: 0,
  balanced: 1,
  frontier: 2,
}

function normalizeModelName(name: string) {
  return name.toLocaleLowerCase().replace(/[^a-z0-9]/g, '')
}

export function findPublishedModel(provider: Provider, name: string) {
  const normalizedName = normalizeModelName(name)
  return PUBLISHED_MODELS.find(
    (candidate) =>
      candidate.provider === provider &&
      normalizeModelName(candidate.model) === normalizedName,
  )
}

export function getQualityRequirementTier(
  requirement: keyof typeof QUALITY_REQUIREMENT_TIER,
) {
  return QUALITY_REQUIREMENT_TIER[requirement]
}

export function meetsQualityRequirement(
  modelPricing: PublishedModelPricing,
  taskType: TaskType,
  requirement: keyof typeof QUALITY_REQUIREMENT_TIER,
) {
  return (
    QUALITY_TIER_RANK[modelPricing.qualityByTask[taskType]] >=
    QUALITY_TIER_RANK[QUALITY_REQUIREMENT_TIER[requirement]]
  )
}

export function getEligibleModels(
  taskType: TaskType,
  requirement: keyof typeof QUALITY_REQUIREMENT_TIER,
) {
  return PUBLISHED_MODELS.filter((candidate) =>
    meetsQualityRequirement(candidate, taskType, requirement),
  )
}

export function getBudgetModels(taskType: TaskType) {
  return PUBLISHED_MODELS.filter(
    (candidate) => candidate.qualityByTask[taskType] === 'budget',
  )
}

export function getSmallModels(taskType: TaskType) {
  return PUBLISHED_MODELS.filter(
    (candidate) => candidate.sizeTier === 'Small' && candidate.qualityByTask[taskType] !== 'frontier',
  )
}

export function qualityTierLabel(tier: ModelQualityTier) {
  return tier === 'frontier' ? 'Frontier' : tier === 'balanced' ? 'Balanced' : 'Budget'
}
