# Model Tiers

Use these tiers to translate a workload into a default model family. Final selection should be
revalidated against live quality, latency, context-window, tool-call, and pricing constraints.

| Provider | Flagship | Mid-tier | Small |
|---|---|---|---|
| OpenAI | GPT-4.1 | GPT-4.1 mini | GPT-4.1 nano |
| Anthropic | Claude Opus 4.1 | Claude Sonnet 4.5 | Claude Haiku 4.5 |
| Google Gemini | Gemini 2.5 Pro | Gemini 2.5 Flash | Gemini 2.5 Flash-Lite |
| Mistral | Mistral Large 2 | Mistral Medium 3.1 | Mistral Small 3.1 |
| DeepSeek | DeepSeek-V3.2 | DeepSeek-V3.1 | DeepSeek-R1-Distill-Llama-8B |
| Groq / Llama | Llama 4 Maverick | Llama 4 Scout | Llama 3.1 8B Instant |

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
