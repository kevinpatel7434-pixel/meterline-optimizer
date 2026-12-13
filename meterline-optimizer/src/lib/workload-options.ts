export const TASK_TYPES = [
  'chat',
  'classification_extraction',
  'summarization',
  'code_generation',
  'rag_qa',
  'agentic_multi_step',
] as const

export type TaskType = (typeof TASK_TYPES)[number]

export const QUALITY_REQUIREMENTS = [
  'must_stay_frontier',
  'good_enough',
  'cheapest_that_works',
] as const

export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number]

export const API_PROVIDERS = [
  'openai',
  'anthropic',
  'google',
  'mistral',
  'deepseek',
  'groq',
  'together',
] as const

export type ApiProvider = (typeof API_PROVIDERS)[number]

export const INFERRED_FIELDS = [
  'name',
  'provider',
  'model',
  'requestsPerMonth',
  'avgInputTokens',
  'avgOutputTokens',
  'taskType',
  'qualityRequirement',
  'cachedPrefixPct',
  'batchEligiblePct',
] as const

export type InferredField = (typeof INFERRED_FIELDS)[number]
