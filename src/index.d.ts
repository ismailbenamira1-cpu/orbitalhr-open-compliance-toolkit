export type CalendarDate = string;
export interface Interval { start: CalendarDate; end: CalendarDate }
export interface StayCount { days: number; intervals: Interval[]; window: Interval }
export interface Rule {
  id: string; version: string; jurisdiction: string;
  kind: 'synthetic' | 'caller-supplied';
  sourceReference: string; effectiveFrom: CalendarDate; effectiveTo?: CalendarDate | null;
  windowDays: number; thresholdDays: number;
}
export interface ScreeningInput { jurisdiction: string; asOf: CalendarDate; historyComplete: boolean; stays: Interval[] }
export interface Issue {code: string; field: string}
export type ScreeningResult = {
  status: 'threshold_reached' | 'below_threshold'; reason: 'calendar_day_comparison';
  issues: Issue[]; rule: Rule; days: number; window: Interval; intervals: Interval[]; disclaimer: string;
} | {
  status: 'review_required'; reason: string; issues: Issue[]; rule: Rule | null;
  days: null; window: null; intervals: Interval[]; disclaimer: string;
};
export function dateToDay(value: CalendarDate): number;
export function dayToDate(day: number): CalendarDate;
export function daysInclusive(start: CalendarDate, end: CalendarDate): number;
export function rollingWindow(asOf: CalendarDate, windowDays: number): Interval;
export function countStayDays(stays: Interval[], window: Interval): StayCount;
export function validateRule(rule: unknown): Issue[];
export function screenStay(input: unknown, rule: unknown): ScreeningResult;
