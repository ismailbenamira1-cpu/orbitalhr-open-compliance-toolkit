# OrbitalHR Open Compliance Toolkit

**v0.1.0 — MIT-licensed open-source toolkit.**

A lightweight, independently implemented JavaScript toolkit for building transparent workforce mobility screening workflows. It provides strict calendar-date arithmetic, interval deduplication and configurable threshold evaluation without a database, API key or network access. It does not contain legal rules or determine whether someone is compliant.

## Quick start

Requires Node.js 22+; there are no npm dependencies.

```bash
npm run check
npm test
npm run demo
npm run coverage
```

No installation is necessary. The demo uses fictional data and outputs a screening result.

```js
import { countStayDays, rollingWindow } from './src/index.js';

const window = rollingWindow('2026-03-31', 90);
const result = countStayDays([
  { start: '2026-02-01', end: '2026-02-20' },
  { start: '2026-02-15', end: '2026-03-05' }
], window);
console.log(result.days); // 33: overlaps count only once
```

## API

| Function | Behavior |
|---|---|
| dateToDay(date) | Strict YYYY-MM-DD to integer UTC day since 1970-01-01 |
| dayToDate(day) | Reverse integer conversion, years 0001–9999 |
| daysInclusive(start, end) | Calendar-day count including both endpoints |
| rollingWindow(asOf, windowDays) | Inclusive window ending at asOf |
| countStayDays(stays, window) | Clips and merges up to 10,000 closed intervals; returns days, merged intervals and window |
| validateRule(rule) | Returns structured field issues; does not verify policy correctness |
| screenStay(input, rule) | Evaluates the supplied threshold or returns review_required with a reason |

Inputs are plain JSON-like objects. Dates must be explicit dates in years 0001–9999, not timestamps. Both endpoints count; overlapping and adjacent intervals merge. A day is a calendar day, not an elapsed 24-hour period. The library has no timezone-to-local-date conversion. Provide jurisdiction-local calendar dates yourself if needed. Ongoing stays must be explicitly represented with a known end date (e.g. the observed as-of date); never infer absent dates. Dates outside the window are clipped; invalid records even outside the window are rejected.

## Configurable screening example

```js
import { screenStay } from './src/index.js';
const result = screenStay({
  jurisdiction: 'DEMO', asOf: '2026-03-31',
  historyComplete: true,
  stays: [{ start: '2026-03-01', end: '2026-03-30' }]
}, {
  id: 'demo', version: '1', jurisdiction: 'DEMO',
  kind: 'synthetic', sourceReference: 'Fictional example',
  effectiveFrom: '2026-01-01', windowDays: 90, thresholdDays: 30
});
console.log(result.status); // threshold_reached
```

Rule metadata must contain id, version, jurisdiction, kind, sourceReference, effectiveFrom, windowDays (1–3660), thresholdDays (1 through windowDays), and optional inclusive effectiveTo. The rule is selected based on its effective date as of the screening date; the toolkit does not model historical law changes inside a window. The reference is supplied by the caller and is not independently verified.

Results:
- **threshold_reached:** recorded days are at or above the configured threshold.
- **below_threshold:** days are below that one configured threshold, not a clearance or guarantee.
- **review_required:** missing or invalid information, explicitly incomplete travel history, jurisdiction mismatch, rule not effective, or invalid date intervals. Days are null, not zero, in this state.

historyComplete must explicitly be true for the entire window of that jurisdiction; it is a caller assertion, not independently validated. No real jurisdiction-specific rules are included. No automatic AI, advice or determination of payroll, tax, immigration, residency or employment obligations.

## Isolation and release status

The standalone library was independently written for this project. It does not import OrbitalHR commercial code, use its infrastructure, share customer records, or modify the live application. It has no runtime or development dependencies. Type declarations and proposed GitHub CI are included. The GitHub Actions workflow runs the syntax checks, tests and demo on Node.js 22 and 24. See the Actions tab for actual run results.

See CONTRIBUTING.md, SECURITY.md, ROADMAP.md and CHANGELOG.md. Licensed under [MIT](LICENSE). The manifest intentionally keeps private:true to prevent npm registry publication. This repository is the distribution source.
