# Automated Tests

Run all tests from `meterline-optimizer/` with `npm test`. The current Vitest suite has **50 tests
across 12 files**.

| File | Test | Coverage |
|---|---|---|
| `src/lib/cost-engine.test.ts` | Calculates current input and output spend from per-million-token prices | Baseline arithmetic. |
| `src/lib/cost-engine.test.ts` | Chooses eligible models using task-specific quality tiers | Quality filtering. |
| `src/lib/cost-engine.test.ts` | Applies cache read and write rates only to the repeated prefix | Cache math scope. |
| `src/lib/cost-engine.test.ts` | Does not apply caching below the model minimum-prefix length | Cache minimum. |
| `src/lib/cost-engine.test.ts` | Does not enable caching when cache writes cost more than they save | Uneconomic cache guard. |
| `src/lib/cost-engine.test.ts` | Uses the published batch rate when caching is unavailable | Batch pricing. |
| `src/lib/cost-engine.test.ts` | Does not stack cache and batch discounts where the provider does not document stacking | Provider stacking rule. |
| `src/lib/cost-engine.test.ts` | Does not report negative batch savings when cache windows are split | Cache-window edge case. |
| `src/lib/cost-engine.test.ts` | Applies cache and batch pricing to the recommended model, not the replaced model | Correct model for levers. |
| `src/lib/cost-engine.test.ts` | Applies the Meterline discount once after all other levers | Final discount order. |
| `src/lib/cost-engine.test.ts` | Proves sequential lever savings do not double-count | Cross-check of additive deltas against total baseline-to-optimized savings. |
| `src/lib/cost-engine.test.ts` | Routes an assumed 30% share only when it reduces post-cache and post-batch cost | Routing guard and savings. |
| `src/lib/cost-engine.test.ts` | Rejects invalid percentages and negative usage | Input validation. |
| `src/lib/workload-analysis.test.ts` | Recommends the cheapest published model meeting the selected task-quality floor | Recommendation selection. |
| `src/lib/workload-analysis.test.ts` | Keeps task-specific small-model quality bands in the comparison options | Task-specific tier handling. |
| `src/lib/workload-analysis.test.ts` | Does not route traffic when the requirement must stay frontier | Frontier routing guard. |
| `src/lib/workload-analysis.test.ts` | Blocks unsupported models instead of inventing a current token price | Missing-price safety. |
| `src/lib/workload-analysis.test.ts` | Blocks input sizes above a model's listed-rate context range | Price-range boundary. |
| `src/lib/workload-analysis.test.ts` | Rejects invalid workload percentages before estimating spend | Workload validation. |
| `src/lib/workload-schema.test.ts` | Accepts a valid workload and supplies default inferred fields | Schema success/default. |
| `src/lib/workload-schema.test.ts` | Rejects invalid providers and percentages outside the schema bounds | Enum/range validation. |
| `src/lib/workload-schema.test.ts` | Rejects fractional request and token counts | Integer count contract. |
| `src/lib/workload-schema.test.ts` | Accepts all required task and quality categories | Supported enum values. |
| `src/lib/workload-schema.test.ts` | Accepts only known inferred-field markers | Inferred-field enum. |
| `src/lib/intake-response.test.ts` | Accepts a well-formed workload response | Browser API-response validation. |
| `src/lib/intake-response.test.ts` | Rejects invalid values and unknown inferred-field names | Browser rejection of malformed model output. |
| `api/parse-workload.test.ts` | Returns a manual-entry fallback when Gemini is not configured | Missing-key behavior. |
| `api/parse-workload.test.ts` | Returns schema-validated JSON workloads when extraction succeeds | Mocked model success and server validation. |
| `api/parse-workload.test.ts` | Falls back if the generated JSON cannot be parsed or validated | LLM output validation failure. |
| `api/parse-workload.test.ts` | Returns a clear manual-entry fallback when Gemini times out | Timeout handling. |
| `src/lib/model-tiers.test.ts` | Offers flagship, mid-tier, and small model suggestions for every provider | Catalog coverage. |
| `src/lib/model-tiers.test.ts` | Includes open-weight models hosted by Groq | Hosted model suggestions. |
| `src/lib/model-tiers.test.ts` | Retains the Together AI provider as a separate model host | Provider mapping. |
| `api/price-alert.test.ts` | Rejects invalid signup data before connecting to the database | Validation before I/O. |
| `api/price-alert.test.ts` | Stores the normalized email and selected model stack | Signup payload persistence. |
| `api/price-alert.test.ts` | Rejects methods other than POST | HTTP method handling. |
| `api/_public-report.test.ts` | Rejects contact details and workload labels from share payloads | PII exclusion at input validation. |
| `api/_public-report.test.ts` | Recalculates a PII-free summary from model and volume inputs | Server-derived public report totals. |
| `api/_public-report.test.ts` | Renders Open Graph and Twitter metadata and escapes model text | Social previews and HTML safety. |
| `api/_public-report.test.ts` | Builds canonical origin from configured/validated host | Share URL host handling. |
| `api/save-report.test.ts` | Persists only the computed public summary and returns a unique URL | Share creation and persisted-data privacy. |
| `api/save-report.test.ts` | Rejects PII and invalid workloads before MongoDB access | Validation before I/O. |
| `api/save-report.test.ts` | Rejects methods other than POST | HTTP method handling. |
| `api/share-report.test.ts` | Serves report details with dynamic social metadata and a public OG image URL | Public page rendering. |
| `api/share-report.test.ts` | Rejects malformed report IDs without querying MongoDB | Report ID validation. |
| `api/og.test.tsx` | Builds a PNG response using validated savings values and card dimensions | Dynamic OG handler contract. |
| `api/og.test.tsx` | Rejects invalid preview values | OG query validation. |
| `src/lib/currency.test.ts` | Parses supported rates with USD as the base currency | Rate response parsing. |
| `src/lib/currency.test.ts` | Rejects invalid or incomplete exchange-rate responses | Bad/missing rate handling. |
| `src/lib/currency.test.ts` | Formats converted amounts using the selected currency | Currency formatting. |
| **Total** | **50** | |

The most important cost-engine invariant is covered by
`src/lib/cost-engine.test.ts` — “proves sequential lever savings do not double-count.” It checks
that reported lever deltas sum consistently with the baseline-to-optimized spend difference.

LLM output validation is covered at two boundaries: `api/parse-workload.test.ts` mocks the model
and verifies the API rejects invalid JSON/schema output, while `src/lib/intake-response.test.ts`
ensures the browser independently rejects malformed API payloads.

Useful local checks:

```sh
npm test
npm run lint
npm run build
```

`npm run build` runs `tsc -b` before the production Vite build. GitHub Actions runs lint, tests,
and this type-check/build command.
