import { z } from 'zod'
import {
  API_PROVIDERS,
  INFERRED_FIELDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
} from '../src/lib/workload-options.js'

export const WorkloadSchema = z.object({
  workloads: z.array(
    z.object({
      name: z.string(),
      provider: z.enum(API_PROVIDERS),
      model: z.string(),
      requestsPerMonth: z.number().int().min(1),
      avgInputTokens: z.number().int().min(0),
      avgOutputTokens: z.number().int().min(0),
      taskType: z.enum(TASK_TYPES),
      qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
      cachedPrefixPct: z.number().min(0).max(100),
      batchEligiblePct: z.number().min(0).max(100),
      inferredFields: z.array(z.enum(INFERRED_FIELDS)).default([]),
    }),
  ).min(1),
})
