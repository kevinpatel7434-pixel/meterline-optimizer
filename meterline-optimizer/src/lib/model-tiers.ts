export const PROVIDERS = [
  'OpenAI',
  'Anthropic',
  'Google Gemini',
  'Mistral',
  'DeepSeek',
  'Groq (Llama)',
  'Together AI',
] as const

export type Provider = (typeof PROVIDERS)[number]

export type ModelTierOption = {
  tier: 'Flagship' | 'Mid-tier' | 'Small'
  model: string
  publicPrice?: boolean
}

export const MODEL_TIERS: Record<Provider, readonly ModelTierOption[]> = {
  OpenAI: [
    { tier: 'Flagship', model: 'GPT-6.3 Astra' },
    { tier: 'Mid-tier', model: 'GPT-6.2 Sol' },
    { tier: 'Small', model: 'GPT-6 Luna' },
  ],
  Anthropic: [
    { tier: 'Flagship', model: 'Claude Fable 5.2' },
    { tier: 'Mid-tier', model: 'Claude Sonnet 5.5' },
    { tier: 'Small', model: 'Claude Haiku 5.5' },
  ],
  'Google Gemini': [
    { tier: 'Flagship', model: 'Gemini 4 Carbon' },
    { tier: 'Mid-tier', model: 'Gemini 4 Neon' },
    { tier: 'Small', model: 'Gemini 4 Hydrogen' },
  ],
  Mistral: [
    { tier: 'Flagship', model: 'Mistral Large 4' },
    { tier: 'Mid-tier', model: 'Ministral 3 (14B)' },
    { tier: 'Small', model: 'Ministral 3 (3B)' },
  ],
  DeepSeek: [
    { tier: 'Flagship', model: 'DeepSeek-V4-Pro' },
    { tier: 'Mid-tier', model: 'DeepSeek-V4.1-Flash' },
    { tier: 'Small', model: 'DeepSeek-R1-Distill-Llama-8B', publicPrice: false },
  ],
  'Groq (Llama)': [
    { tier: 'Flagship', model: 'OpenAI GPT-OSS 120B' },
    { tier: 'Mid-tier', model: 'Llama 3.3 70B', publicPrice: false },
    { tier: 'Small', model: 'OpenAI GPT-OSS 20B' },
  ],
  'Together AI': [
    { tier: 'Flagship', model: 'Qwen4 Max' },
    { tier: 'Mid-tier', model: 'GLM-5.3' },
    { tier: 'Small', model: 'Qwen3.5 9B' },
  ],
}
