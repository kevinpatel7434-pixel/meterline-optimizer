# Architecture

## System diagram

```mermaid
flowchart TD
  U[User] --> UI[React + TypeScript SPA]
  UI --> LS[(Browser localStorage\nworkload drafts)]
  UI -->|Manual workload| A[Workload analysis]
  UI -->|Plain-English description| API1[POST /api/parse-workload]
  API1 -->|bounded structured extraction| G[Gemini API]
  G --> API1
  API1 -->|Zod validation| UI
  A --> CAT[Curated pricing catalog\nand task quality tiers]
  CAT --> CE[Deterministic cost engine]
  CE --> R[Results dashboard\nmonthly/annual estimate + alternatives]
  UI -->|Model and volume inputs only| API3[POST /api/save-report]
  API3 --> CE
  API3 -->|PII-free summary| DB2[(MongoDB\npublic report)]
  DB2 -->|/report/:id HTML| RP[Public report page\nOpen Graph + Twitter metadata]
  RP -->|Dynamic savings card| OG[/api/og]
  UI -->|USD exchange-rate request| FX[Frankfurter API]
  FX --> UI
  UI -->|Opt-in email + model stack| API2[POST /api/price-alert]
  API2 --> DB3[(MongoDB\nprice-alert interest)]
```

## Data flow: description to results

1. A user can enter one or more workloads manually, or type a description of at most 4,000
   characters and request an AI draft.
2. The browser sends the description to `/api/parse-workload`. The API serializes it as JSON in
   the prompt, asks Gemini for schema-constrained JSON, and validates the returned object with Zod.
   The browser validates the response again, marks inferred fields, and lets the user edit them.
3. The user reviews the workload and explicitly calculates. The analysis layer resolves each
   current model against the checked-in pricing catalog, filters alternatives by task/quality
   band and supported context pricing, and rejects models without published rates.
4. The cost engine calculates current and recommended spend from token counts and model rates.
   It applies model selection, prompt caching, eligible batch processing, a possible 30% easy
   traffic route, then a flat assumed 20% Meterline discount. Each contribution is sequential;
   the interface describes assumptions and cautions that these are estimates, not quotes.
5. The results dashboard remains in the browser. Workload drafts persist in localStorage.
   Currency conversion changes displayed amounts only; the engine's unit of account remains
   USD.
6. To share a result, the browser sends only provider/model identifiers and numeric workload
   volumes to `/api/save-report`; it omits email, company name, and workload labels. The API
   validates those inputs and recomputes the public summary with the deterministic engine before
   storing it in MongoDB.
7. `/report/:id` serves a server-rendered, privacy-filtered page so link unfurlers can read
   Open Graph and Twitter card metadata without running JavaScript. Its `og:image` points to
   `/api/og`, which dynamically renders the estimated monthly savings. The page shows models,
   volumes, current and optimized costs, and the annualized estimate.
8. Separately, a user can submit price-drop interest. `/api/price-alert` validates the request
   and stores the normalized email and model stack in MongoDB. This records interest only; no
   automated price monitoring or alerts are delivered.

## Why this stack

- **React + TypeScript + Vite:** quick client iteration with typed workload and analysis data.
- **Deterministic TypeScript pricing engine:** transparent calculations can be tested independently
  of an LLM and do not require a live model call to produce a report.
- **Gemini structured output + Zod:** AI is constrained to known workload categories, then
  server-validated; browser-side validation provides a second boundary.
- **MongoDB/Mongoose:** stores privacy-filtered public report summaries and separate price-drop
  signup payloads. Workload drafts do not need an account or database round trip.
- **Vitest, Oxlint, and GitHub Actions:** fast regression suite, lint, type-check/build. Current CI
  configuration uses Node 26 after the observed Node 20 engine mismatch.

## Bounding LLM cost and latency

- The API accepts no more than 4,000 description characters and uses a 20-second Gemini request
  timeout.
- It allows at most 15 requests per IP per hour and applies an estimated $5/day budget guard.
- It requests structured JSON and validates output rather than asking a model to perform cost
  arithmetic.
- AI is optional; the manual form remains available on missing credentials, timeout, or invalid
  output.
- Cost calculations use local catalog data and do not call an LLM.

The current hourly limiter and daily budget counter are in-memory. They reset on process restart
and are not shared across serverless instances, so they are not production-grade global quotas.

## What changes at 10,000 reports/day

The present product is not yet designed or measured for 10,000 generated reports/day. Before
claiming that capacity, I would:

1. Load-test burst concurrency and measure p50/p95/p99 latency, Mongo pool wait, provider errors,
   and per-report token use.
2. Move per-IP and daily budget accounting to a shared atomic store, and enforce a true global
   quota before any Gemini request.
3. Put extraction on a durable queue with concurrency limits, retry policy, idempotency keys,
   and a clear pending/failed state; keep deterministic calculations synchronous and cheap.
4. Cache versioned pricing and exchange-rate snapshots with explicit freshness and stale-rate
   behavior, and avoid re-fetching rates for every browser render.
5. Reuse Mongo clients per warm function, size pools from measured peak concurrency and Atlas
   connection limits, and add indexes/retention rules for signup data.
6. Add consent-aware telemetry, redact workload text and email from logs, alert on budget/rate
   anomalies, and run a production database/provider smoke test.

At 10,000/day, the arithmetic average is only about 0.12 reports/second, but that average hides
bursts; the queue and global controls address peaks rather than assuming a steady arrival rate.
