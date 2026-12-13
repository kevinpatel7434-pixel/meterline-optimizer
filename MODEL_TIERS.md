# Model Tiers

Use these tiers to translate a workload into a default model family. Final selection should be
revalidated against live quality, latency, context-window, tool-call, and pricing constraints.

| Provider | Flagship | Mid-tier | Small |
|---|---|---|---|
| OpenAI | GPT-6.3 Astra | GPT-6.2 Sol | GPT-6 Luna |
| Anthropic | Claude Fable 5.2 | Claude Sonnet 5.5 | Claude Haiku 5.5 |
| Google Gemini | Gemini 4 Carbon | Gemini 4 Neon | Gemini 4 Hydrogen |
| Mistral | Mistral Large 4 | Ministral 3 (14B) | Ministral 3 (3B) |
| DeepSeek | DeepSeek-V4-Pro | DeepSeek-V4.1-Flash | DeepSeek-R1-Distill-Llama-8B |
| Groq / Llama | OpenAI GPT-OSS 120B | Llama 3.3 70B | Llama 3.1 8B Instant |
| Together AI | Qwen4 Max | GLM-5.3 | Qwen3.5 9B |

Model suggestions were reviewed against provider model catalogs on 2026-12-13. Availability and
model IDs can change; custom model names remain enterable in the workload form.

## Official Model Catalogs

- [OpenAI](https://developers.openai.com/api/docs/models)
- [Anthropic](https://platform.claude.com/docs/en/models/overview)
- [Google Gemini](https://ai.google.dev/gemini-api/docs/models)
- [Mistral](https://docs.mistral.ai/models)
- [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing)
- [Groq supported models](https://console.groq.com/docs/models)
- [Together AI serverless models](https://docs.together.ai/docs/serverless/models)

## Tier Selection

### Flagship

- Use for difficult reasoning, planning, complex code, and high-risk decisions.
- Prefer when answer quality matters more than latency or token cost.
- Examples: architecture review, difficult extraction, large-context synthesis.

**Recommended benchmark links**

- [OpenAI system cards](https://openai.com/index/?content=system-cards)
- [Anthropic evaluations](https://www.anthropic.com/evaluations)
- [Gemini model benchmarks](https://deepmind.google/models/gemini/)
- [Mistral model research](https://mistral.ai/news)
- [DeepSeek-V3 evaluation repository](https://github.com/deepseek-ai/DeepSeek-V3)
- [Meta Llama benchmarks](https://huggingface.co/meta-llama)

### Mid-tier

- Use as the default for production chat, normal code generation, and general retrieval work.
- Prefer when a strong cost/quality balance is needed.
- Examples: support agents, summaries, structured extraction, standard coding tasks.

**Recommended benchmark links**

- [Artificial Analysis model comparison](https://artificialanalysis.ai/)
- [LMSYS Chatbot Arena](https://lmarena.ai/)
- [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard)
- [LiveCodeBench](https://livecodebench.github.io/)
- [MMLU](https://github.com/hendrycks/test)

### Small

- Use for high-volume, low-complexity tasks and deterministic transformations.
- Prefer for classification, routing, rewriting, and simple data extraction.
- Examples: intent detection, moderation, tags, templated summaries.

**Recommended benchmark links**

- [IFEval](https://github.com/google-research/google-research/tree/master/ifeval)
- [Chatbot Arena](https://lmarena.ai/)
- [Open LLM Leaderboard](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard)
- [Groq model documentation](https://console.groq.com/docs/models)

## Routing Rule of Thumb

1. Start with the small tier for bounded tasks.
2. Escalate to mid-tier when validation or quality checks fail.
3. Use flagship only for work that requires the highest reasoning or context reliability.
4. Include provider-specific context-window and tool limits in the final comparison.
