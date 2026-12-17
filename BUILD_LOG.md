# Build Log

This log has six daily entries for December 11–16, plus a separate December 17 follow-up. The
provided date range covers seven calendar dates; the entries follow the explicit six-day request.
Hours were not provided by the project owner and are deliberately marked unrecorded rather than
inferred from commit timestamps. Git history currently contains commits on December 12, 13, and
16 only; no commits have been backdated to satisfy the assignment's five-day history check.

## Day 1 — 2026-12-11
**Hours worked:** Not recorded; owner confirmation required.
**Shipped today:** The prior log records repository setup, model pricing references, task tiers, and a CI workflow. The first visible repository commit is dated December 12, so this date's work is not independently verified by Git.
**Learned:** Commit timestamps alone do not prove hours or uncommitted work.
**Stuck on:** No dated commit is available to corroborate this entry.
**Tomorrow:** Add a time entry and retain a daily commit if work continues.

## Day 2 — 2026-12-12
**Hours worked:** Not recorded; owner confirmation required.
**Shipped today:** Git history records the initial LLM cost optimizer workload-intake project commit.
**Learned:** The initial checked-in prototype established the project baseline; inspect the commit for exact scope.
**Stuck on:** The commit message alone does not capture work duration or decisions.
**Tomorrow:** Add pricing-backed model analysis and verify calculations.

## Day 3 — 2026-12-13
**Hours worked:** Not recorded; owner confirmation required.
**Shipped today:** Git history records workload form persistence and structured AI intake, followed by priced workload analysis and savings results. Existing notes describe task-specific quality bands, source-linked rates, sequential levers, and price-drop-interest signup.
**Learned:** Savings levers need a defined order so each is measured against the previous stage rather than counted on the same baseline.
**Stuck on:** Provider rates and cache/batch stacking assumptions need explicit source and context limits.
**Tomorrow:** Validate the full flow and document known limitations.

## Day 4 — 2026-12-14
**Hours worked:** Not recorded; whether this was a day off is unknown.
**Shipped today:** No commit is present for this date in the inspected repository history; no work is claimed here.
**Learned:** Missing history is not proof that no work occurred.
**Stuck on:** The project owner did not provide a daily time log.
**Tomorrow:** Record actual hours and work performed, or mark the day off with its reason.

## Day 5 — 2026-12-15
**Hours worked:** Not recorded; whether this was a day off is unknown.
**Shipped today:** No commit is present for this date in the inspected repository history; no work is claimed here.
**Learned:** A trustworthy build log should be contemporaneous rather than reconstructed as padded hours.
**Stuck on:** The project owner did not provide a daily time log.
**Tomorrow:** Record actual hours and work performed, or mark the day off with its reason.

## Day 6 — 2026-12-16
**Hours worked:** Not recorded; owner confirmation required.
**Shipped today:** Commit `20cd796` changed workload usage counts to require integers and added a regression test for fractional request and token counts.
**Learned:** The AI response JSON schema and the server-side Zod schema should enforce the same numeric constraints.
**Stuck on:** The commit's automated GitHub Actions run did not pass; see the current CI follow-up below.
**Tomorrow:** Match CI's package-manager runtime to the lockfile and push a fix so the remote workflow can run again.

## Follow-up — 2026-12-17 (outside the six daily entries)
**Hours worked:** Not recorded; owner confirmation required.
**Shipped today:** Added USD-based display conversion for USD, INR, EUR, GBP, CAD, and AUD; fixed local Vite loading for `MONGO_URI`; documented the application; captured three screenshots from the deployed site. Local tests, lint, and build pass.
**Learned:** Vite's `loadEnv` prefix matters: loading only `GEMINI_` variables leaves `MONGO_URI` unavailable to the local API route.
**Stuck on:** The deployed site has no stable hosted video URL, and no real interview notes or time log were provided.
**Tomorrow:** Push the lockfile/CI fix and verify GitHub Actions; add actual hours, customer conversations, and a hosted demo-video link before submission.

## CI follow-up

The latest remote run inspected on December 17 failed during `npm ci` because `gcp-metadata@7.0.1`
was missing from the lockfile. It also used Node 20 although the installed Vitest and `@vercel/og`
packages require Node 22 or newer. The working tree uses Node 26 in CI, which satisfies the
packages' engine requirements and uses the same npm major as the successful local clean-install
dry run. A full local `npm ci` was blocked by Windows because an existing native module file was
in use; the project dependencies were restored with `npm install`, after which tests, lint, and
build passed. These changes still need to be committed and pushed before a new green GitHub check
can exist.
