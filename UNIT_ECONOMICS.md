# Unit Economics

All values below are planning assumptions, not actual revenue, customer, or conversion data.
Meterline is an assignment prototype and has no verified paying customers.

## Value of a converted customer

Assume a converted customer is a Series A/B SaaS company buying a team plan at **$1,000/month**
($12,000 annual contract value). Assume **85% gross margin** after hosting, database, support, and
usage costs, or $850/month and $10,200/year of gross profit. This is a plausible starting price
for an engineering team that can validate meaningful API savings, but willingness to pay must be
tested; the app currently presents estimates and is not itself a billing or managed-routing
product.

## Acquisition cost by channel

The 30-day GTM plan uses no paid advertising. CAC still includes labor:

| Channel | Assumed 30-day cost | Assumed new customers | Estimated CAC |
|---|---:|---:|---:|
| Founder-led, personalized outreach to target engineering leaders | 20 hours × $75 = $1,500 | 2 | $750 |
| Helpful posts and responses in LLMOps/MLOps communities | 16 hours × $75 = $1,200 | 1 | $1,200 |
| Shareable, source-linked report loop (requires building the share feature) | 12 hours × $75 = $900 | 2 | $450 |

These are test assumptions; report sharing is not yet implemented. If it produces no attributable
customers, its CAC is undefined/infinite rather than the table's optimistic forecast.

At $850 monthly gross profit, estimated payback is about 0.9 months for outreach, 1.4 months for
community content, and 0.5 months for the report loop. This excludes founder opportunity cost
beyond the stated hourly rate, churn, sales engineering, and onboarding.

## Funnel math for profitability

Assume 100 completed, qualified reports in a month. If **20%** book a call, that produces 20
calls. If **25%** of booked calls become paid customers, that produces 5 customers, or a 5%
report-to-customer conversion rate. At $12,000 ACV, those five customers represent $60,000 ARR
and $51,000 annual gross profit at the assumed margin. The channel cost table totals $3,600 for
five customers, giving blended CAC of $720 and a rough CAC payback of 0.85 months. This is a
forecast, not observed performance; slow sales cycles and low-intent reports can invalidate it.

## Path to $1M ARR in 18 months

At $12,000 ACV, $1M ARR requires 83.34 customers, so round up to **84 active accounts**. Assuming
1% monthly logo churn, approximately **101 gross wins** are needed to retain 84 customers after
18 months (84 ÷ 0.99^18 ≈ 101). At a 5% completed-report-to-paid conversion rate, that requires
roughly **2,020 qualified completed
reports** over 18 months, or about 112/month on average. If ramping from zero, the final-quarter
run rate must be higher than the average.

The path also assumes the product expands from a transparent estimator into a trusted workflow
with team sharing, pricing freshness, evaluation support, and perhaps managed optimization. It
requires evidence that recommendations are accurate, that users can validate quality, and that
the implied savings exceed the annual fee. If the measured report-to-call rate stays below 10% or
call-to-paid below 10% after 100 qualified reports and 20 calls, revisit buyer, pricing, and
whether a calculator is sufficient to support a $1,000/month plan.
