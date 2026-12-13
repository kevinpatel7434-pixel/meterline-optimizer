# Official Model Pricing Sources

Last reviewed: 2026-12-13

> Prices below are a conservative public API reference snapshot and are in USD per million tokens unless
> marked otherwise. Regional pricing, volume agreements, cached tokens, batch/flex modes, and provider
> changes can alter the billed amount. Always confirm live rates with the official source before deployment.

## OpenAI

| Tier | Model | Input | Cached input | Output | Official source |
|---|---|---:|---:|---:|---|
| Flagship | GPT-4.1 | $2.00 | $0.50 | $8.00 | [OpenAI API pricing](https://platform.openai.com/docs/pricing) |
| Mid-tier | GPT-4.1 mini | $0.40 | $0.10 | $1.60 | [OpenAI API pricing](https://platform.openai.com/docs/pricing) |
| Small | GPT-4.1 nano | $0.10 | $0.025 | $0.40 | [OpenAI API pricing](https://platform.openai.com/docs/pricing) |

**Benchmark links:** [OpenAI evaluations](https://github.com/openai/evals), [OpenAI Evals and leaderboard](https://evals.openai.com/), [OpenAI model system cards](https://openai.com/index/?content=system-cards)

## Anthropic

| Tier | Model | Input | Cache write | Cache hit | Output | Official source |
|---|---|---:|---:|---:|---:|---|
| Flagship | Claude Opus 4.1 | $15.00 | $18.75 | $1.50 | $75.00 | [Anthropic model pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Mid-tier | Claude Sonnet 4.5 | $3.00 | $3.75 | $0.30 | $15.00 | [Anthropic model pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Small | Claude Haiku 4.5 | $1.00 | $1.25 | $0.10 | $5.00 | [Anthropic model pricing](https://platform.claude.com/docs/en/about-claude/pricing) |

**Benchmark links:** [Anthropic evaluations](https://www.anthropic.com/evaluations), [Claude model and system cards](https://www.anthropic.com/research), [Anthropic model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations)

## Google Gemini

| Tier | Model | Input | Cached input | Output | Official source |
|---|---|---:|---:|---:|---|
| Flagship | Gemini 2.5 Pro | $1.25 (<=200K); $2.50 (>200K) | $0.31 / $0.625 | $10.00 (<=200K); $15.00 (>200K) | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Mid-tier | Gemini 2.5 Flash | $0.30 | $0.03 | $2.50 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Small | Gemini 2.5 Flash-Lite | $0.10 | $0.01 | $0.40 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |

**Benchmark links:** [Gemini model page](https://deepmind.google/models/gemini/), [Gemini API model documentation](https://ai.google.dev/gemini-api/docs/models), [Google model evaluations](https://deepmind.google/discover/official-evaluations/)

## Mistral

| Tier | Model | Input | Output | Official source |
|---|---|---:|---:|---|
| Flagship | Mistral Large 2 | $2.00 | $6.00 | [Mistral pricing](https://mistral.ai/pricing) |
| Mid-tier | Mistral Medium 3.1 | $0.40 | $2.00 | [Mistral pricing](https://mistral.ai/pricing) |
| Small | Mistral Small 3.1 | $0.10 | $0.30 | [Mistral pricing](https://mistral.ai/pricing) |

**Benchmark links:** [Mistral research](https://mistral.ai/news), [Mistral model documentation](https://docs.mistral.ai/getting-started/models/models_overview), [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard)

## DeepSeek

| Tier | Model | Input (cache miss) | Input (cache hit) | Output | Official source |
|---|---|---:|---:|---:|---|
| Flagship | DeepSeek-V3.2 | $0.56 | $0.07 | $1.68 | [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing) |
| Mid-tier | DeepSeek-V3.1 | $0.56 | $0.07 | $1.68 | [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing) |
| Small | DeepSeek-R1-Distill-Llama-8B | $0.14 | $0.014 | $0.28 | [DeepSeek model repository](https://github.com/deepseek-ai/DeepSeek-R1) |

**Benchmark links:** [DeepSeek-R1 evaluation report](https://github.com/deepseek-ai/DeepSeek-R1), [DeepSeek-V3 model and evaluation repository](https://github.com/deepseek-ai/DeepSeek-V3), [DeepSeek official news](https://www.deepseek.com/)

## Groq / Llama

| Tier | Model | Input | Output | Official source |
|---|---|---:|---:|---|
| Flagship | Llama 4 Maverick (Groq) | $0.20 | $0.60 | [Groq pricing](https://groq.com/pricing) |
| Mid-tier | Llama 4 Scout (Groq) | $0.11 | $0.34 | [Groq pricing](https://groq.com/pricing) |
| Small | Llama 3.1 8B Instant (Groq) | $0.05 | $0.08 | [Groq pricing](https://groq.com/pricing) |

**Benchmark links:** [Groq model documentation](https://console.groq.com/docs/models), [Meta Llama model cards](https://www.llama.com/models/), [Llama public benchmarks](https://huggingface.co/meta-llama)
