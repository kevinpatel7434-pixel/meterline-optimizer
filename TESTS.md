# Cost Engine and Schema Tests

Run the unit suite from `meterline-optimizer/`:

```sh
npm test
```

The Vitest suite has 22 focused tests:

- Cost engine: baseline monthly spend, downgrade, prompt caching, 24-hour batch pricing,
  smart routing, the flat 20% Meterline discount, disjoint-allocation/no-double-counting,
  overlapping-allocation rejection, and invalid-price rejection.
- Workload JSON schema: valid input/default values, invalid provider/percentage rejection, and
  acceptance of every supported task, quality category, and inferred-field marker.
- Model catalog: all providers have three tier suggestions and Groq includes hosted open-weight
  Llama options, with Together AI represented as a separate provider.
- Browser intake response validation: valid extraction output and invalid ranges/markers.
- Plain-English API flow: missing-key fallback, validated JSON success, malformed output, and timeout.

## Cost model assumptions

- Token prices are USD per million input/output tokens.
- Workload treatments have request-share percentages. Downgrade, caching, batch, and smart
  routing shares are mutually exclusive and must total no more than 100%; the remainder stays
  on the original model. This keeps the individual savings additive rather than counting the
  same requests twice.
- Caching applies only to the selected share's specified percentage of input tokens. Supply the
  provider's cached-input rate as an explicit price.
- Batch pricing is supplied explicitly for the 24-hour eligible share; the engine does not assume
  all providers or models use the same batch discount.
- Smart routing keeps the non-fallback fraction on the current model and sends the selected
  fallback fraction to the supplied cheaper model pricing.
- The Meterline discount is applied once to the remaining spend, after the above savings.
