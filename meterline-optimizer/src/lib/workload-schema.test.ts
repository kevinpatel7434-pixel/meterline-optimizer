import { describe, expect, it } from 'vitest'
import { WorkloadSchema } from '../../api/workload-schema'

const validWorkload = {
  name: 'Support assistant',
  provider: 'openai',
  model: 'gpt-4.1-mini',
  requestsPerMonth: 10_000,
  avgInputTokens: 800,
  avgOutputTokens: 200,
  taskType: 'chat',
  qualityRequirement: 'good_enough',
  cachedPrefixPct: 25,
  batchEligiblePct: 10,
}

describe('workload JSON schema', () => {
  it('accepts a valid workload and supplies default inferred fields', () => {
    const result = WorkloadSchema.parse({ workloads: [validWorkload] })

    expect(result.workloads[0].inferredFields).toEqual([])
  })

  it('rejects invalid providers and percentages outside the schema bounds', () => {
    const invalidProvider = { ...validWorkload, provider: 'unknown' }
    const invalidPercentage = { ...validWorkload, cachedPrefixPct: 101 }

    expect(WorkloadSchema.safeParse({ workloads: [invalidProvider] }).success).toBe(false)
    expect(WorkloadSchema.safeParse({ workloads: [invalidPercentage] }).success).toBe(false)
  })

  it('rejects fractional request and token counts', () => {
    const invalidCounts = [
      { ...validWorkload, requestsPerMonth: 1.5 },
      { ...validWorkload, avgInputTokens: 0.5 },
      { ...validWorkload, avgOutputTokens: 0.5 },
    ]

    expect(
      invalidCounts.every((workload) => !WorkloadSchema.safeParse({ workloads: [workload] }).success),
    ).toBe(true)
  })

  it('accepts all required task and quality categories', () => {
    const taskTypes = [
      'chat',
      'classification_extraction',
      'summarization',
      'code_generation',
      'rag_qa',
      'agentic_multi_step',
    ]
    const qualityRequirements = [
      'must_stay_frontier',
      'good_enough',
      'cheapest_that_works',
    ]
    const results = taskTypes.flatMap((taskType) =>
      qualityRequirements.map((qualityRequirement) =>
        WorkloadSchema.safeParse({
          workloads: [{ ...validWorkload, taskType, qualityRequirement }],
        }),
      ),
    )

    expect(results.every((result) => result.success)).toBe(true)
  })

  it('accepts only known inferred-field markers', () => {
    const valid = WorkloadSchema.safeParse({
      workloads: [{ ...validWorkload, inferredFields: ['avgInputTokens', 'model'] }],
    })
    const invalid = WorkloadSchema.safeParse({
      workloads: [{ ...validWorkload, inferredFields: ['unknownField'] }],
    })

    expect(valid.success).toBe(true)
    expect(invalid.success).toBe(false)
  })
})
