# Task-Specific Model Tiers

Last reviewed: 2026-12-13

These are screening bands for cost comparison, not claims that one vendor's model is universally
better. Each workload comparison filters to the selected task's minimum band, then sorts those
models by estimated monthly list cost. Run a representative evaluation before switching.

## Placement rule

| Provider model family | Default band | Task-specific adjustment |
|---|---|---|
| Provider flagship models | Frontier | Remains Frontier for all six task types |
| Provider mid-tier models | Balanced | Remains Balanced for all six task types |
| Provider small models | Budget | For classification/extraction, promoted to Balanced as a task-screening assumption; validate on labeled examples |

The app's quality requirement maps to a minimum band: **must stay frontier** → Frontier;
**good enough is fine** → Balanced or Frontier; **cheapest that works** → any band. A "small" model
used for 30% assumed easy traffic by smart routing is a separate, explicit quality trade-off, not
a claim that it meets a Frontier requirement. Routing is disabled for "must stay frontier".

## Task placements and evidence

Each cell lists the provider models placed in that task band. Provider model documentation is
linked per placement; the benchmark link at each task heading is the public task-relevant
evaluation context used when defining the band. These broad bands are deliberately not numerical
leaderboard cutoffs: benchmarks differ in prompt, language, tool configuration, and model version.

### Chat

Evidence: [LMSYS Chatbot Arena](https://lmarena.ai/) and
[Artificial Analysis model comparison](https://artificialanalysis.ai/).

| Frontier | Balanced | Budget |
|---|---|---|
| [GPT-6.3 Astra][openai]; [Claude Fable 5.2][anthropic]; [Gemini 4 Carbon][gemini]; [Mistral Large 4][mistral]; [DeepSeek V4-Pro][deepseek]; [GPT-OSS 120B on Groq][groq]; [Qwen4 Max on Together][together] | [GPT-6.2 Sol][openai]; [Claude Sonnet 5.5][anthropic]; [Gemini 4 Neon][gemini]; [Ministral 3 14B][mistral]; [DeepSeek V4.1 Flash][deepseek]; [GLM-5.3][together] | [GPT-6 Luna][openai]; [Claude Haiku 5.5][anthropic]; [Gemini 4 Hydrogen][gemini]; [Ministral 3 3B][mistral]; [GPT-OSS 20B on Groq][groq]; [Qwen3.5 9B][together] |

### Classification and extraction

Evidence: [IFEval](https://github.com/google-research/google-research/tree/master/ifeval) and
[HELM](https://crfm.stanford.edu/helm/). Small-model placements are Balanced for this bounded
task category; use a labeled sample to check schema validity and class-level quality.

| Frontier | Balanced | Budget |
|---|---|---|
| [GPT-6.3 Astra][openai]; [Claude Fable 5.2][anthropic]; [Gemini 4 Carbon][gemini]; [Mistral Large 4][mistral]; [DeepSeek V4-Pro][deepseek]; [GPT-OSS 120B on Groq][groq]; [Qwen4 Max on Together][together] | [GPT-6.2 Sol][openai]; [Claude Sonnet 5.5][anthropic]; [Gemini 4 Neon][gemini]; [Ministral 3 14B][mistral]; [DeepSeek V4.1 Flash][deepseek]; [GPT-6 Luna][openai]; [Claude Haiku 5.5][anthropic]; [Gemini 4 Hydrogen][gemini]; [Ministral 3 3B][mistral]; [GPT-OSS 20B on Groq][groq]; [Qwen3.5 9B][together] | No separate Budget band in the app's classification screen; small models are screened as Balanced. |

### Summarization

Evidence: [LongBench](https://github.com/THUDM/LongBench) and
[SummEval](https://github.com/Yale-LILY/SummEval). Long-context rates and context-window limits
must be checked separately from these quality bands.

| Frontier | Balanced | Budget |
|---|---|---|
| [GPT-6.3 Astra][openai]; [Claude Fable 5.2][anthropic]; [Gemini 4 Carbon][gemini]; [Mistral Large 4][mistral]; [DeepSeek V4-Pro][deepseek]; [GPT-OSS 120B on Groq][groq]; [Qwen4 Max on Together][together] | [GPT-6.2 Sol][openai]; [Claude Sonnet 5.5][anthropic]; [Gemini 4 Neon][gemini]; [Ministral 3 14B][mistral]; [DeepSeek V4.1 Flash][deepseek]; [GLM-5.3][together] | [GPT-6 Luna][openai]; [Claude Haiku 5.5][anthropic]; [Gemini 4 Hydrogen][gemini]; [Ministral 3 3B][mistral]; [GPT-OSS 20B on Groq][groq]; [Qwen3.5 9B][together] |

### Code generation

Evidence: [SWE-bench Verified](https://www.swebench.com/) and
[LiveCodeBench](https://livecodebench.github.io/). These benchmarks test different coding
capabilities; the app's bands do not predict success on a particular repository or toolchain.

| Frontier | Balanced | Budget |
|---|---|---|
| [GPT-6.3 Astra][openai]; [Claude Fable 5.2][anthropic]; [Gemini 4 Carbon][gemini]; [Mistral Large 4][mistral]; [DeepSeek V4-Pro][deepseek]; [GPT-OSS 120B on Groq][groq]; [Qwen4 Max on Together][together] | [GPT-6.2 Sol][openai]; [Claude Sonnet 5.5][anthropic]; [Gemini 4 Neon][gemini]; [Ministral 3 14B][mistral]; [DeepSeek V4.1 Flash][deepseek]; [GLM-5.3][together] | [GPT-6 Luna][openai]; [Claude Haiku 5.5][anthropic]; [Gemini 4 Hydrogen][gemini]; [Ministral 3 3B][mistral]; [GPT-OSS 20B on Groq][groq]; [Qwen3.5 9B][together] |

### RAG / question answering

Evidence: [RAGBench](https://github.com/angelotc/ragbench) and
[RGB](https://github.com/chen700564/RGB). Retrieval quality also depends on the retriever,
chunking, context construction, and citation checks; those are outside this model-only estimate.

| Frontier | Balanced | Budget |
|---|---|---|
| [GPT-6.3 Astra][openai]; [Claude Fable 5.2][anthropic]; [Gemini 4 Carbon][gemini]; [Mistral Large 4][mistral]; [DeepSeek V4-Pro][deepseek]; [GPT-OSS 120B on Groq][groq]; [Qwen4 Max on Together][together] | [GPT-6.2 Sol][openai]; [Claude Sonnet 5.5][anthropic]; [Gemini 4 Neon][gemini]; [Ministral 3 14B][mistral]; [DeepSeek V4.1 Flash][deepseek]; [GLM-5.3][together] | [GPT-6 Luna][openai]; [Claude Haiku 5.5][anthropic]; [Gemini 4 Hydrogen][gemini]; [Ministral 3 3B][mistral]; [GPT-OSS 20B on Groq][groq]; [Qwen3.5 9B][together] |

### Agentic / multi-step

Evidence: [GAIA](https://huggingface.co/gaia-benchmark) and
[Berkeley Function-Calling Leaderboard](https://gorilla.cs.berkeley.edu/leaderboard.html).
Tool-use support and API semantics are provider-specific; verify required tools and retry behavior.

| Frontier | Balanced | Budget |
|---|---|---|
| [GPT-6.3 Astra][openai]; [Claude Fable 5.2][anthropic]; [Gemini 4 Carbon][gemini]; [Mistral Large 4][mistral]; [DeepSeek V4-Pro][deepseek]; [GPT-OSS 120B on Groq][groq]; [Qwen4 Max on Together][together] | [GPT-6.2 Sol][openai]; [Claude Sonnet 5.5][anthropic]; [Gemini 4 Neon][gemini]; [Ministral 3 14B][mistral]; [DeepSeek V4.1 Flash][deepseek]; [GLM-5.3][together] | [GPT-6 Luna][openai]; [Claude Haiku 5.5][anthropic]; [Gemini 4 Hydrogen][gemini]; [Ministral 3 3B][mistral]; [GPT-OSS 20B on Groq][groq]; [Qwen3.5 9B][together] |

## Public pricing coverage

The calculator only recommends priced models from the [official pricing snapshot](./PRICING_SOURCES.md).
DeepSeek R1 Distill Llama 8B has no public DeepSeek API token rate. Groq Llama 3.3 70B and
Llama 3.1 8B are listed as contact-sales/enterprise, not public-priced rates. These models remain
available as form suggestions, but calculation is blocked until a publicly priced model is
selected. DeepSeek currently has two public priced API model entries in the snapshot; no third
price is invented to fill a tier.

## Official model documentation

[OpenAI][openai] · [Anthropic][anthropic] · [Google Gemini][gemini] · [Mistral][mistral] ·
[DeepSeek][deepseek] · [Groq][groq] · [Together AI][together]

[openai]: https://developers.openai.com/api/docs/models
[anthropic]: https://platform.claude.com/docs/en/models/overview
[gemini]: https://ai.google.dev/gemini-api/docs/models
[mistral]: https://docs.mistral.ai/models
[deepseek]: https://api-docs.deepseek.com/quick_start/pricing
[groq]: https://console.groq.com/docs/models
[together]: https://docs.together.ai/docs/serverless/models
