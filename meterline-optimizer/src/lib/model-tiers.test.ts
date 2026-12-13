import { describe, expect, it } from 'vitest'
import { MODEL_TIERS, PROVIDERS } from './model-tiers'

describe('provider model tiers', () => {
  it('offers flagship, mid-tier, and small model suggestions for every provider', () => {
    expect(PROVIDERS.length).toBeGreaterThanOrEqual(6)

    for (const provider of PROVIDERS) {
      expect(MODEL_TIERS[provider].map(({ tier }) => tier)).toEqual([
        'Flagship',
        'Mid-tier',
        'Small',
      ])
      expect(MODEL_TIERS[provider].every(({ model }) => model.length > 0)).toBe(true)
    }
  })

  it('includes open-weight models hosted by Groq', () => {
    expect(MODEL_TIERS['Groq (Llama)'].map(({ model }) => model)).toContain('Llama 3.3 70B')
    expect(MODEL_TIERS['Groq (Llama)'].map(({ model }) => model)).toContain('OpenAI GPT-OSS 120B')
    expect(MODEL_TIERS['Groq (Llama)'].map(({ model }) => model)).toContain('OpenAI GPT-OSS 20B')
  })

  it('retains the Together AI provider as a separate model host', () => {
    expect(PROVIDERS).toContain('Together AI')
    expect(PROVIDERS).not.toContain('Together AI (Llama)')
  })
})
