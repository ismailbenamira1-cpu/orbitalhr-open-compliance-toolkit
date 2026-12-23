import { countStayDays, dateToDay, rollingWindow } from './dates.js';

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 2048;
const validDate = (value) => { try { dateToDay(value); return true; } catch { return false; } };
const has = (record, field) => Object.hasOwn(record, field);

function add(issues, code, field) { issues.push({ code, field }); }

/**
 * Rule metadata is supplied by callers. The toolkit has no built-in legal rules.
 * A reference is provenance supplied by the caller, not independently verified.
 */
export function validateRule(rule) {
  const issues = [];
  if (!isRecord(rule)) return [{ code: 'INVALID', field: 'rule' }];
  for (const field of ['id', 'version', 'jurisdiction', 'sourceReference']) {
    if (!has(rule, field) || rule[field] == null || rule[field] === '') add(issues, 'REQUIRED', field);
    else if (!isText(rule[field])) add(issues, 'INVALID', field);
  }
  if (!['synthetic', 'caller-supplied'].includes(rule.kind)) add(issues, 'INVALID', 'kind');
  for (const field of ['effectiveFrom']) {
    if (!validDate(rule[field])) add(issues, 'INVALID_DATE', field);
  }
  if (rule.effectiveTo != null && !validDate(rule.effectiveTo)) add(issues, 'INVALID_DATE', 'effectiveTo');
  if (validDate(rule.effectiveFrom) && validDate(rule.effectiveTo) && rule.effectiveTo < rule.effectiveFrom) {
    add(issues, 'REVERSED_RANGE', 'effectiveTo');
  }
  if (!Number.isSafeInteger(rule.windowDays) || rule.windowDays < 1 || rule.windowDays > 3660) {
    add(issues, 'INVALID_WINDOW', 'windowDays');
  }
  if (!Number.isSafeInteger(rule.thresholdDays) || rule.thresholdDays < 1 || rule.thresholdDays > rule.windowDays) {
    add(issues, 'INVALID_THRESHOLD', 'thresholdDays');
  }
  return issues;
}

/**
 * Screen one explicitly scoped, caller-supplied threshold as of a calendar date.
 * No status establishes compliance, immigration permission, tax liability or safety.
 */
export function screenStay(input, rule) {
  const ruleErrors = validateRule(rule);
  const invalid = (reason, issues = [], metadata = null) => ({
    status: 'review_required', reason, issues, rule: metadata,
    days: null, window: null, intervals: [],
    disclaimer: 'Screening only; not a legal or compliance determination.'
  });
  if (ruleErrors.length) return invalid('invalid_rule', ruleErrors);
  const metadata = {
    id: rule.id, version: rule.version, jurisdiction: rule.jurisdiction,
    sourceReference: rule.sourceReference, kind: rule.kind,
    effectiveFrom: rule.effectiveFrom, effectiveTo: rule.effectiveTo ?? null,
    windowDays: rule.windowDays, thresholdDays: rule.thresholdDays
  };
  if (!isRecord(input)) return invalid('invalid_input', [{ code: 'INVALID', field: 'input' }], metadata);
  const issues = [];
  if (!isText(input.jurisdiction)) add(issues, 'REQUIRED_OR_INVALID', 'jurisdiction');
  if (!validDate(input.asOf)) add(issues, 'REQUIRED_OR_INVALID_DATE', 'asOf');
  if (input.historyComplete !== true) add(issues, 'INCOMPLETE_HISTORY', 'historyComplete');
  if (!Array.isArray(input.stays)) add(issues, 'REQUIRED_OR_INVALID', 'stays');
  if (issues.length) return invalid('incomplete_or_invalid_input', issues, metadata);
  if (input.jurisdiction !== rule.jurisdiction) return invalid('jurisdiction_mismatch', [], metadata);
  if (input.asOf < rule.effectiveFrom || (rule.effectiveTo != null && input.asOf > rule.effectiveTo)) {
    return invalid('rule_not_effective', [], metadata);
  }
  let result;
  try {
    const window = rollingWindow(input.asOf, rule.windowDays);
    result = countStayDays(input.stays, window);
  } catch {
    return invalid('invalid_stay_intervals_or_window', [{ code: 'INVALID', field: 'stays_or_window' }], metadata);
  }
  return {
    status: result.days >= rule.thresholdDays ? 'threshold_reached' : 'below_threshold',
    reason: 'calendar_day_comparison', issues: [], rule: metadata,
    ...result,
    disclaimer: 'Screening only; not a legal or compliance determination.'
  };
}
