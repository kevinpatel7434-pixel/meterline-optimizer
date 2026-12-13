import { describe, expect, it } from 'vitest'
import { analyzeWorkload, type WorkloadForAnalysis } from './workload-analysis'

const workload: WorkloadForAnalysis = {
  id: 'support',
  name: 'Support bot',
  provider: 'OpenAI',
  model: 'GPT-6.3 Astra',
  requestsPerMonth: '40000',
  inputTokens: '2000',
  outputTokens: '500',
  taskType: 'chat',
  qualityRequirement: 'good_enough',
  cachedPrefixPercent: '60',
  batchPercent: '30',
}

describe('workload analysis', () => {
  it('recommends the cheapest published model meeting the selected task-quality floor', () => {
    const result = analyzeWorkload(workload)

    expect(result.options).toHaveLength(3)
    expect(result.options.every((option) => option.qualityTier !== 'budget')).toBe(true)
    expect(result.recommendedModel.id).toBe(result.options[0].model.id)
  })

  it('keeps task-specific small-model quality bands in the comparison options', () => {
    const result = analyzeWorkload({
      ...workload,
      taskType: 'classification_extraction',
    })

    expect(result.options.some((option) => option.model.sizeTier === 'Small')).toBe(true)
    expect(
      result.options
        .filter((option) => option.model.sizeTier === 'Small')
        .every((option) => option.qualityTier === 'balanced'),
    ).toBe(true)
  })

  it('does not route traffic when the requirement must stay frontier', () => {
    const result = analyzeWorkload({
      ...workload,
      qualityRequirement: 'must_stay_frontier',
    })

    expect(result.cost.routingSharePercent).toBe(0)
    expect(result.cost.smartRoutingSavings).toBe(0)
  })

  it('blocks unsupported models instead of inventing a current token price', () => {
    expect(() =>
      analyzeWorkload({
        ...workload,
        provider: 'DeepSeek',
        model: 'DeepSeek-R1-Distill-Llama-8B',
      }),
    ).toThrow(/No public token price is listed/)
  })

  it("blocks input sizes above a model's listed-rate context range", () => {
    expect(() =>
      analyzeWorkload({
        ...workload,
        inputTokens: '300000',
      }),
    ).toThrow(/different published rates above/)
  })

  it('rejects invalid workload percentages before estimating spend', () => {
    expect(() =>
      analyzeWorkload({
        ...workload,
        batchPercent: '101',
      }),
    ).toThrow(/must be between 0 and 100/)
  })
})
