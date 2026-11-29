import { dayDiff, parseDate } from './dates'
import type { Measurement } from './types'

export function sortMeasurements(list: Measurement[]): Measurement[] {
  return [...list].sort((a, b) => parseDate(a.date).getTime() - parseDate(b.date).getTime() || a.id.localeCompare(b.id))
}

export const round1 = (n: number) => Math.round(n * 10) / 10

export interface GrowthStats {
  count: number
  current: Measurement | null
  previous: Measurement | null
  first: Measurement | null
  /** Change between the two latest measurements */
  lastDelta: number | null
  /** current - first */
  totalGain: number | null
  /** Average gain per month; only when the data spans at least ~1 month */
  avgPerMonth: number | null
  spanDays: number | null
}

const MIN_SPAN_FOR_MONTHLY = 28

export function growthStats(list: Measurement[]): GrowthStats {
  const s = sortMeasurements(list)
  const current = s.at(-1) ?? null
  const previous = s.length >= 2 ? s.at(-2)! : null
  const first = s[0] ?? null
  const spanDays = s.length >= 2 ? dayDiff(first!.date, current!.date) : null
  const totalGain = s.length >= 2 ? round1(current!.lengthCm - first!.lengthCm) : null
  return {
    count: s.length,
    current,
    previous,
    first,
    lastDelta: previous ? round1(current!.lengthCm - previous.lengthCm) : null,
    totalGain,
    avgPerMonth: spanDays !== null && spanDays >= MIN_SPAN_FOR_MONTHLY ? round1((totalGain! / spanDays) * 30.44) : null,
    spanDays
  }
}

/** Map measurement id -> delta vs the previous (chronological) measurement. */
export function deltas(list: Measurement[]): Map<string, number | null> {
  const s = sortMeasurements(list)
  const m = new Map<string, number | null>()
  s.forEach((x, i) => m.set(x.id, i === 0 ? null : round1(x.lengthCm - s[i - 1]!.lengthCm)))
  return m
}
