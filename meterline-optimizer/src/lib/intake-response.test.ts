import { describe, expect, it } from 'vitest'
import { isIntakeResponse } from './intake-response'

const response = {
  workloads: [
    {
      name: 'Support chat',
      provider: 'openai',
      model: 'GPT-6.2 Sol',
      requestsPerMonth: 20_000,
      avgInputTokens: 900,
      avgOutputTokens: 250,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      cachedPrefixPct: 60,
      batchEligiblePct: 10,
      inferredFields: ['avgInputTokens', 'batchEligiblePct'],
    },
  ],
}

describe('plain-English intake response validation', () => {
  it('accepts a well-formed workload response', () => {
    expect(isIntakeResponse(response)).toBe(true)
  })

  it('rejects invalid values and unknown inferred-field names', () => {
    expect(
      isIntakeResponse({
        workloads: [{ ...response.workloads[0], cachedPrefixPct: 101 }],
      }),
    ).toBe(false)
    expect(
      isIntakeResponse({
        workloads: [{ ...response.workloads[0], inferredFields: ['unexpected'] }],
      }),
    ).toBe(false)
  })
})
