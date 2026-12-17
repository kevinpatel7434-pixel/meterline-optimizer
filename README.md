# Meterline Optimizer

Meterline is a fictional company; this assignment prototype turns LLM usage assumptions into source-linked monthly spend and quality-eligible model recommendations. It is for engineering and product leaders at API-using software companies who need to review model costs before changing production workloads.

## Product

**Live application:** [meterline-optimizer.vercel.app](https://meterline-optimizer.vercel.app/)

After calculating, create a public report link to share the recommended models, usage volumes,
and estimated savings. Contact details and workload labels are not included in the public report.
Each report also has a generated Open Graph/Twitter preview image.

Screenshots below were captured from the deployed application using a synthetic support-chat
workload; they contain no customer data.

![Workload input form](./docs/screenshots/01-workload-input.png)

![Monthly cost and savings breakdown](./docs/screenshots/02-cost-results.png)

![Quality-eligible model recommendations](./docs/screenshots/03-model-recommendations.png)

**Demo video:** A 15-second local WebM recording is attached as a session artifact, but no stable
public video URL was provided. Host the recording and replace this note with the public link
before external submission. The live app above is interactive but is not a video link.

## Quick start

Run commands from the application directory:

```sh
cd meterline-optimizer
npm ci
npm run dev
```

Use Node 26 for the same runtime/npm combination as CI. Then open the local Vite URL. To verify
before deployment:

```sh
npm test
npm run lint
npm run build
```

### Environment variables

Create `meterline-optimizer/.env.local` for local development; never commit this file or paste
secrets into source control.

| Variable | Required for | Notes |
|---|---|---|
| `GEMINI_API_KEY` | Optional AI workload extraction | Without it, manual workload entry still works. |
| `MONGO_URI` | Public report links and price-drop-interest signup | MongoDB connection string; the local Vite config loads it for the API routes. |
| `NEXT_PUBLIC_SITE_URL` | Optional canonical share links | Set to the deployed site origin when you use a custom domain. Vercel's deployment URL is used otherwise. |

For production, set these in the hosting provider's environment settings. AI intake is optional.
`MONGO_URI` is required for public report creation and price-drop signup.

### Deploy to Vercel

1. Import this repository into Vercel and set the project **Root Directory** to `meterline-optimizer`.
2. Set `MONGO_URI` for shareable reports and price-drop signup; set `GEMINI_API_KEY` only if AI intake is enabled. Set `NEXT_PUBLIC_SITE_URL` if using a custom domain.
3. Use the default Vite build (`npm run build`) and deploy.
4. Verify the deployed workload calculation and price-alert behavior; CI checks are not a substitute for provider credentials or a database smoke test.

## Decisions

1. **Deterministic cost engine instead of LLM cost estimates.** Token prices and usage math remain inspectable and repeatable; the model is used only to draft structured workload inputs.
2. **Curated public-price catalog instead of estimating custom models.** Unknown or out-of-range model prices block a calculation rather than producing a fabricated rate.
3. **Sequential, non-overlapping optimization levers.** Model choice, caching, batch, routing, and the assumed discount are applied in a defined order so savings are not added against the same baseline twice.
4. **Optional AI with manual fallback.** Gemini makes intake faster, but missing credentials, timeouts, or invalid output do not prevent manual analysis.
5. **Browser-local drafts and privacy-filtered sharing.** Draft workloads stay in localStorage. Creating a public report sends only model and volume inputs; MongoDB stores a recalculated summary without email, company name, or workload labels. Price-drop interest is stored separately; automated monitoring and email alerts are not live.

## Engineering and product notes

- [Architecture](./ARCHITECTURE.md)
- [Automated tests](./TESTS.md)
- [Build log](./BUILD_LOG.md) — daily hours were not provided and are not inferred.
- [Pricing sources](./PRICING_SOURCES.md)
- [Model quality tiers](./MODEL_TIERS.md)
- [LLM prompts and output schema](./PROMPTS.md)
- [GTM plan](./GTM.md)
- [Unit economics](./UNIT_ECONOMICS.md)
- [Customer conversations](./CUSTOMER_CONVERSATIONS.md) — no real interview notes were supplied.
- [Landing copy](./LANDING_COPY.md)
- [Metrics plan](./METRICS.md)
- [Retrospective](./RETRO.md) — owner-only facts and ratings are marked for completion.
