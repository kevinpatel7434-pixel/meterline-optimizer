# Build Log

## Day 1 - 2026-12-11

### Completed

- Initialized the repository documentation for an LLM cost and model-routing optimizer.
- Added `PRICING_SOURCES.md` with flagship, mid-tier, and small model references for:
  OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq/Llama.
- Added `MODEL_TIERS.md` with tier definitions, selection guidance, and benchmark links.
- Added a GitHub Actions CI workflow that installs dependencies, runs lint, and builds the React application.
- Added a conventional Git commit for the project initialization and pricing documentation.

### Verification

- CI validates the nested Vite application at `meterline-optimizer/`.
- Next step: implement live price refresh automation and compare benchmark-quality scores with measured cost.

## Day 2 - 2026-12-12

### Completed

- Added a deterministic TypeScript cost engine for monthly baseline spend, downgrade savings,
  prompt caching, 24-hour batch pricing, smart-routing splits, and a Meterline 20% discount.
- Made the four model-level optimization shares mutually exclusive to prevent savings from being
  counted more than once.
- Added Vitest coverage for the cost engine and extracted the API workload JSON schema for direct
  validation tests.
- Documented test execution and calculation assumptions in `TESTS.md`; included tests in CI.

### Outreach

- Outreach is not automated. Draft personalized messages and contact only opted-in/relevant
  developers or founders through their chosen channel.

### Verification

- `npm test`: 11 tests passed.
- `npm run lint`: passed with no warnings.
- `npm run build`: passed.

## Day 3 - 2026-12-13

### Completed

- Added the multi-line workload form with provider/model suggestions, token counts, task and
  quality selections, repeated-prefix and 24-hour batch percentages, and localStorage persistence.
- Added optional plain-English workload extraction through `/api/parse-workload`, with Gemini
  JSON output, server-side Zod validation, browser response validation, editable results, and
  per-field inferred-value markers.
- Kept manual entry available when AI is unconfigured, times out, fails, or returns invalid data.
- Applied the API route's IP rate limit and daily estimated $5 spend cap; documented the full
  system and user prompts in `PROMPTS.md`.

### Verification

- `npm test`: 22 tests passed.
- `npm run lint`: passed.
- `npm run build`: passed.
- Serverless AI API TypeScript check: passed.

## Pricing & Results - 2026-12-13

### Completed

- Reconciled the model catalog with official public token rates, cache rates, and batch rates;
  models without public rates are excluded from calculations instead of receiving estimates.
- Reworked cost calculations into an ordered, additive pipeline: quality-eligible model choice,
  caching, eligible batch treatment, assumed 30% easy-traffic routing, then one flat Meterline
  20% discount.
- Added task-specific quality bands and a results view with monthly/annual totals, line
  recommendations, three priced quality-eligible alternatives, sourced prices, and a per-lever
  contribution chart.
- Added a price-drop-interest signup that stores only an email and model stack. The UI states
  that automated monitoring and email alerts are not live yet.
- Added Vite development middleware for the serverless workload and price-alert routes, so local
  AI intake returns its configured/manual-fallback message instead of a connection failure.

### Verification

- `npm test`: 35 tests passed.
- `npm run lint`: passed.
- `npm run build`: passed.
- Serverless price-alert API type-check: passed.
- Local Vite API smoke test: workload route returned the expected no-key fallback; price-alert
  route correctly rejected GET.
