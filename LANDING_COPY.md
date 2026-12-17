# Landing Page Copy

## Hero

**Headline:** Cut LLM spend without guessing.

**Subheadline:** Model your workload, compare quality-eligible models, and see sourced cost levers before changing production.

**Primary CTA:** Estimate my LLM costs

## Social proof

> **Mocked example — not a customer testimonial:** “A sample support workload shows how model choice, caching, batch eligibility, and routing affect the estimate.”

No customer logos, quotes, or measured savings are claimed.

## FAQ

### Is my data stored?

Workload drafts are saved in your browser's localStorage. If you use AI intake, the description
is sent to Gemini to draft workload fields. The active results flow does not save workload
descriptions to MongoDB. If you submit price-drop interest, the app stores your email address and
selected model stack in MongoDB.

### How accurate is this?

It is a planning estimate based on a dated public-price snapshot and the usage values you enter.
It does not guarantee model quality, cache hits, provider availability, regional price, or actual
invoice totals. Validate recommendations on your prompts and verify current provider pricing.

### Does Meterline switch my production model?

No. Meterline produces a recommendation and estimated savings; it does not route or change
production traffic.

### Are price-drop alerts live?

No. The form records interest only. Automated price monitoring and email alerts are not
implemented.

### Which models can be compared?

The curated catalog includes supported public-priced models from OpenAI, Anthropic, Google,
Mistral, DeepSeek, Groq, and Together AI. Models without a published rate or outside a supported
listed-rate context range can be entered but are not given fabricated cost estimates.
