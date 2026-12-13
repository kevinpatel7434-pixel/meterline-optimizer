# Meterline Optimizer

Meterline is a fictional LLM cost-optimization assignment. It accepts multi-line workloads,
estimates costs deterministically from the public rate snapshot in [PRICING_SOURCES.md](./PRICING_SOURCES.md),
and compares quality-eligible model options using the task bands in [MODEL_TIERS.md](./MODEL_TIERS.md).

Run the app from `meterline-optimizer/`:

```sh
npm install
npm run dev
npm test
npm run build
```

The optional price-drop interest form stores an email address and model stack through
`api/price-alert.ts`; it requires `MONGO_URI`. It records interest only—automated price monitoring
and email notifications are not implemented.

Vite's local dev server mounts the workload-parsing and price-alert serverless handlers. Set
`GEMINI_API_KEY` in the local environment or `.env.local` to enable AI intake; without it, the
API returns a clear manual-entry fallback.
