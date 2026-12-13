import {
  API_PROVIDERS,
  INFERRED_FIELDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type ApiProvider,
  type InferredField,
  type QualityRequirement,
  type TaskType,
} from './workload-options'

export type IntakeWorkload = {
  name: string
  provider: ApiProvider
  model: string
  requestsPerMonth: number
  avgInputTokens: number
  avgOutputTokens: number
  taskType: TaskType
  qualityRequirement: QualityRequirement
  cachedPrefixPct: number
  batchEligiblePct: number
  inferredFields: InferredField[]
}

export type IntakeResponse = {
  workloads: IntakeWorkload[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isMember<T extends readonly string[]>(options: T, value: unknown): value is T[number] {
  return typeof value === 'string' && options.some((option) => option === value)
}

function isPercentage(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
}

function isWorkload(value: unknown): value is IntakeWorkload {
  if (!isRecord(value)) return false

  return (
    typeof value.name === 'string' &&
    isMember(API_PROVIDERS, value.provider) &&
    typeof value.model === 'string' &&
    typeof value.requestsPerMonth === 'number' &&
    Number.isInteger(value.requestsPerMonth) &&
    value.requestsPerMonth >= 1 &&
    typeof value.avgInputTokens === 'number' &&
    Number.isFinite(value.avgInputTokens) &&
    value.avgInputTokens >= 0 &&
    typeof value.avgOutputTokens === 'number' &&
    Number.isFinite(value.avgOutputTokens) &&
    value.avgOutputTokens >= 0 &&
    isMember(TASK_TYPES, value.taskType) &&
    isMember(QUALITY_REQUIREMENTS, value.qualityRequirement) &&
    isPercentage(value.cachedPrefixPct) &&
    isPercentage(value.batchEligiblePct) &&
    Array.isArray(value.inferredFields) &&
    value.inferredFields.every((field) => isMember(INFERRED_FIELDS, field))
  )
}

export function isIntakeResponse(value: unknown): value is IntakeResponse {
  return isRecord(value) && Array.isArray(value.workloads) &&
    value.workloads.length > 0 && value.workloads.every(isWorkload)
}
