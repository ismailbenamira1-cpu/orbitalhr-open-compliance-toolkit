const DAY_MS = 86_400_000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MIN = Date.parse('0001-01-01') / DAY_MS;
const MAX = Date.parse('9999-12-31') / DAY_MS;
const LIMIT = 10_000;

/** Strict ISO calendar dates; never accepts local time or timestamp input. */
export function dateToDay(value) {
  if (typeof value !== 'string' || !DATE.test(value) || value.startsWith('0000')) {
    throw new TypeError('Expected a YYYY-MM-DD date in years 0001–9999');
  }
  const ms = Date.parse(value);
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== value) {
    throw new RangeError('Invalid calendar date');
  }
  return ms / DAY_MS;
}

export function dayToDate(day) {
  if (!Number.isSafeInteger(day) || day < MIN || day > MAX) {
    throw new RangeError('Day is outside the supported calendar');
  }
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** Both endpoints count; a same-day visit is one calendar day. */
export function daysInclusive(start, end) {
  const a = dateToDay(start), b = dateToDay(end);
  if (b < a) throw new RangeError('End precedes start');
  return b - a + 1;
}

export function rollingWindow(asOf, windowDays) {
  if (!Number.isSafeInteger(windowDays) || windowDays < 1 || windowDays > MAX - MIN + 1) {
    throw new RangeError('windowDays must be a positive supported integer');
  }
  const end = dateToDay(asOf);
  return { start: dayToDate(end - windowDays + 1), end: asOf };
}

function interval(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('Expected an interval object');
  }
  const start = dateToDay(value.start), end = dateToDay(value.end);
  if (end < start) throw new RangeError('Interval end precedes start');
  return [start, end];
}

/** Merge overlapping/adjacent periods without double counting. Input is not mutated. */
export function countStayDays(stays, window) {
  if (!Array.isArray(stays)) throw new TypeError('stays must be an array');
  if (stays.length > LIMIT) throw new RangeError('Maximum 10000 intervals');
  const [lo, hi] = interval(window);
  const ranges = [];
  for (const stay of stays) {
    const [a, b] = interval(stay);
    if (b >= lo && a <= hi) ranges.push([Math.max(a, lo), Math.min(b, hi)]);
  }
  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [];
  for (const [start, end] of ranges) {
    const previous = merged.at(-1);
    if (previous && start <= previous[1] + 1) previous[1] = Math.max(previous[1], end);
    else merged.push([start, end]);
  }
  return {
    days: merged.reduce((sum, [a, b]) => sum + b - a + 1, 0),
    intervals: merged.map(([a, b]) => ({ start: dayToDate(a), end: dayToDate(b) })),
    window: { start: window.start, end: window.end }
  };
}
