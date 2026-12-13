# Cost Engine and Schema Tests

Run the unit suite from `meterline-optimizer/`:

```sh
npm test
```

The Vitest suite currently contains 35 focused tests:

- Cost engine: published input/output pricing, task quality filtering, cache minimums and rates,
  batch pricing, cache/batch stacking rules, sequential savings without double-counting, routing,
  the flat 20% discount, and invalid input handling.
- Workload analysis: cheapest eligible model selection, task-specific small-model bands,
  frontier routing guard, unpublished-price rejection, and invalid share rejection.
- Workload JSON schema: valid input/default values, invalid provider/percentage rejection, and
  acceptance of every supported task, quality category, and inferred-field marker.
- Model catalog: all providers have flagship/mid/small suggestions and hosted open-weight
  suggestions remain available.
- Browser intake response validation and mocked plain-English API fallback/success/error paths.
- Price-drop interest API validation, normalized email persistence, and method handling.

## Cost model assumptions

- Prices are USD per million tokens from the official links in `PRICING_SOURCES.md`.
- The recommended model is the least expensive publicly priced model in the task-specific
  quality floor. Model selection is the first cost stage; caching is calculated against that
  selected model, never the model being replaced.
- Cacheable prefix tokens must meet the provider minimum. Expected cache writes use an
  approximate 30-day uniform request distribution and published cache rates/TTL assumptions.
- Batch pricing is applied only where a public rate exists. Cache and batch are combined only
  when provider documentation specifies that they stack; otherwise the calculator picks the
  cheaper supported treatment for that eligible share.
- Smart routing assumes 30% of requests are easy enough for a small model, and is omitted when
  the quality requirement is "must stay frontier". This assumption needs workload-specific
  evaluation before deployment.
- The Meterline offer is modeled as a flat 20% discount on the remaining list spend, applied
  once. It is an assignment assumption, not a live contract quote.
- Models without public token rates, and input sizes outside a model's listed-rate range, are
  not estimated.
