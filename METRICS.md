# Metrics Plan

## North Star

The North Star is **monthly qualified workload reports that result in an explicitly user-requested
next step** (for example, submitting price-drop interest or asking for a review). This fits a
lead-generation calculator used occasionally: the value is a credible estimate that moves a
technical buyer toward a decision, not daily active use. Count a report once per user/session, and
do not treat a page view or an automatically inferred email as intent.

## Three input metrics

1. **Qualified report completion rate:** completed estimates ÷ qualified sessions that started a
   workload. Indicates whether inputs and errors are understandable.
2. **Recommendation engagement:** completed reports where a user inspects an alternative or
   edits assumptions ÷ completed reports. Indicates that the comparison is useful, not just a
   calculator result.
3. **Intent conversion:** explicit follow-up requests ÷ completed reports. The current price-drop
   signup is the only implemented opt-in; a booked-call CTA is a proposed future addition.

## First instrumentation

The app currently has no analytics implementation. First add privacy-conscious, consent-aware
events for `workload_started`, `estimate_completed`, `estimate_error`, `alternative_viewed`,
`assumption_edited`, and `price_alert_submitted`. Store event IDs, coarse workload-size bands,
currency, and funnel outcome—not raw prompts, exact workload values, email addresses, or model
input text. Keep signup contact data in the application database, separate from analytics. Add
source/version identifiers so an estimate can be traced to its pricing snapshot. Define retention,
access controls, and an opt-out before enabling production analytics.

## Direction-change threshold

After at least 100 qualified workload starts, change direction if fewer than 20% produce a
completed estimate, or if fewer than 10% of completed reports produce an explicit follow-up
request after at least 30 reports have been reviewed. These are pilot thresholds, not existing
measurements. Before changing the model catalog or quality bands, also investigate user-reported
price errors and recommendation mismatch; a high conversion rate is not a success if estimates
are wrong.

The first qualitative check is whether users can supply meaningful request/token/cache assumptions
and understand the caveats. A “report” that relies mostly on inferred defaults should be separated
from a user-validated report in the metrics.
