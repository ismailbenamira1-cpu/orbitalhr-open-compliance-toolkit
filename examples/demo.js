import { screenStay } from '../src/index.js';

// Entirely fictional policy and travel records. Not a real country's rule.
const rule = {
  id: 'demo-30-in-90', version: '1', jurisdiction: 'DEMO',
  kind: 'synthetic', sourceReference: 'Fictional example for software testing',
  effectiveFrom: '2026-01-01', windowDays: 90, thresholdDays: 30
};
const input = {
  jurisdiction: 'DEMO', asOf: '2026-03-31', historyComplete: true,
  stays: [{ start: '2026-02-01', end: '2026-02-20' }, { start: '2026-02-15', end: '2026-03-05' }]
};
console.log(JSON.stringify(screenStay(input, rule), null, 2));
