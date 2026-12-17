# Official Model Pricing Sources

Last reviewed: 2026-12-13

All amounts are USD per million tokens (MTok). These are public standard API list rates used by
the deterministic calculator, not a quote. Check the linked live provider pages before making a
production decision; regions, service tiers, context length, account agreements, and provider
changes can affect the final bill.

## Prices used by the calculator

### OpenAI

| Model | Input | Cached read | 30-minute cache write | Output | Batch input / output | Batch cached read / write |
|---|---:|---:|---:|---:|---:|---:|
| GPT-6.3 Astra | $8.00 | $0.40 | $10.00 | $40.00 | $4.00 / $20.00 | $0.20 / $5.00 |
| GPT-6.2 Sol | $2.00 | $0.10 | $2.50 | $10.00 | $1.00 / $5.00 | $0.05 / $1.25 |
| GPT-6 Luna | $0.10 | $0.01 | $0.125 | $0.50 | $0.05 / $0.25 | $0.005 / $0.0625 |

Source: [OpenAI API pricing](https://developers.openai.com/api/docs/pricing). Rates are the
standard short-context list rates; the calculator blocks input averages above 272,000 tokens
instead of extrapolating long-context pricing. It applies the page's explicit batch and
cache-write rates.

### Anthropic

All amounts below are USD per 1M tokens. Checked 2026-12-17 against Anthropic's official
[model pricing](https://platform.claude.com/docs/en/about-claude/pricing) and
[prompt-caching pricing](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).
The engine models 5-minute cache entries.

- Claude Fable 5.2: input $8 / output $40 per 1M tokens —
  [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) — checked 2026-12-17.
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens —
  [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) — checked 2026-12-17.
- Claude Haiku 5.5 (prompts up to 100,000 tokens): input $0.10 / output $0.50 per 1M tokens —
  [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) — checked 2026-12-17.
- Prompt caching, Claude Fable 5.2 (5-minute TTL): write $10 / read $0.20 per 1M tokens —
  [Anthropic prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) —
  checked 2026-12-17.
- Prompt caching, Claude Sonnet 5.5 (5-minute TTL): write $2.50 / read $0.10 per 1M tokens —
  [Anthropic prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) —
  checked 2026-12-17.
- Prompt caching, Claude Haiku 5.5 (5-minute TTL): write $0.125 / read $0.01 per 1M tokens —
  [Anthropic prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) —
  checked 2026-12-17.

The calculator's Anthropic batch prices are:

| Model | Batch input / output | Batch cached read / write |
|---|---:|---:|
| Claude Fable 5.2 | $4 / $20 | $0.10 / $5 |
| Claude Sonnet 5.5 | $1 / $5 | $0.05 / $1.25 |
| Claude Haiku 5.5 | $0.05 / $0.25 | $0.005 / $0.0625 |

Batch rates are 50% of standard rates; cache modifiers stack with batch. Source:
[Anthropic batch processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing) —
checked 2026-12-17. Anthropic also offers 1-hour cache writes ($16, $4, and $0.20 per 1M tokens
for Fable, Sonnet, and Haiku respectively); that option is not modeled by this engine. Haiku's
listed rates apply up to 100,000 input tokens; higher long-context rates are not modeled.
Calculations are blocked above the listed-rate limits (200,000 tokens for Fable and Sonnet,
100,000 for Haiku).

### Google Gemini

| Model | Input | Cached read | Output | Batch input / output | Batch cached read |
|---|---:|---:|---:|---:|---:|
| Gemini 4 Carbon | $4.00 | $0.20 | $20.00 | $2.00 / $10.00 | $0.10 |
| Gemini 4 Neon | $3.00 | $0.15 | $15.00 | $1.50 / $7.50 | $0.075 |
| Gemini 4 Hydrogen | $1.50 | $0.075 | $7.50 | $0.75 / $3.75 | $0.0375 |

Sources: [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) and
[context caching](https://aistudio.google.com/docs/caching). The cache read discount applies to
Gemini 4's supported cache floor (4,096 tokens); cache writes have no surcharge as of this
review date. The calculator estimates a best-effort 24-hour cache window; Google does not
guarantee implicit cache retention or hits. Its documented January 12, 2027 cache-write change
is future-dated relative to this snapshot and is not included.

### Mistral

| Model | Input | Cached read | Output | Batch input / output |
|---|---:|---:|---:|---:|
| Mistral Large 4 | $0.70 | $0.07 | $2.10 | $0.35 / $1.05 |
| Ministral 3 (14B) | $0.20 | $0.02 | $0.20 | $0.10 / $0.10 |
| Ministral 3 (3B) | $0.10 | $0.01 | $0.10 | $0.05 / $0.05 |

Sources: [Mistral pricing](https://mistral.ai/pricing),
[prompt caching](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching), and
[batch processing](https://docs.mistral.ai/inference/batch-processing). Mistral documents a
50% batch discount and cached input at 10% of standard input unless the model pricing page
specifies otherwise. Because the documentation does not establish that the discounts stack, the
calculator compares cache-only and batch-only costs for batch-eligible requests and uses the
cheaper one.

### DeepSeek

| Model | Input (cache miss) | Input (cache hit) | Output | Batch discount |
|---|---:|---:|---:|---|
| DeepSeek-V4-Pro | $1.32 | $0.044 | $3.96 | Not published |
| DeepSeek-V4.1-Flash | $0.30 | $0.006 | $1.20 | Not published |

Sources: [DeepSeek API pricing](https://api-docs.deepseek.com/quick_start/pricing) and
[context caching](https://api-docs.deepseek.com/guides/kv_cache). The calculator uses peak
rates; DeepSeek also publishes lower off-peak rates, but those are not a batch API discount and
are not assumed for requests merely marked as deferrable. The R1 Distill Llama 8B weights do not
have a public DeepSeek API token rate and are therefore excluded from calculations.

### Groq (hosted open-weight models)

| Model | Input | Output | Cache / batch discount |
|---|---:|---:|---|
| OpenAI GPT-OSS 120B | $0.33 | $0.71 | No public modifier used |
| OpenAI GPT-OSS 20B | $0.17 | $0.36 | No public modifier used |

Source: [Groq pricing](https://groq.com/pricing) and
[supported models](https://console.groq.com/docs/models). Groq lists Llama 3.3 70B and
Llama 3.1 8B as contact-sales/enterprise models rather than publishing a token rate; they are
not priced by this calculator.

### Together AI

| Model | Input | Cached read | Output | Batch discount |
|---|---:|---:|---:|---|
| Qwen4 Max | $1.50 | $0.075 | $4.50 | Not published |
| GLM-5.3 | $1.26 | $0.234 | $3.96 | Not published |
| Qwen3.5 9B | $0.17 | Not published | $0.25 | Not published |

Sources: [Together AI pricing](https://www.together.ai/pricing) and
[serverless model catalog](https://docs.together.ai/docs/serverless/models). No unlisted cache
or batch price is assumed.

## Calculation boundaries

- The calculator supports only models with a public input and output token rate in this snapshot.
  Custom model names and the DeepSeek/Groq models without public rates remain enterable, but
  their cost estimate is blocked instead of fabricated.
- Cache savings require a repeated prefix that meets the provider's cache minimum. Cache hits
  are estimated using a uniform 30-day request distribution. The engine uses 30 minutes for
  OpenAI, 5 minutes for Anthropic, up to 24 hours for Gemini 4, and an explicit 60-minute
  assumption where public provider docs do not specify a TTL. Real hit rates are
  workload- and provider-dependent.
- For a batch/cache combination, the engine uses explicit stacked rates only where the provider
  documents stacking. Otherwise it chooses the cheaper of the two published methods for the
  batch-eligible share.
- DeepSeek off-peak rates, long-context surcharges, regional rates, volume discounts, and
  enterprise contracts are not included. Long-context prices are called out above where
  documented; estimates outside listed-rate ranges should not be treated as quotes.
- The Meterline committed-capacity lever is an assignment assumption of a flat 20% off the
  post-optimization list spend. It is not a provider rate or an existing commercial offer.
