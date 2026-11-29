import { addDays, dayDiff, parseDate } from './dates'
import type { Feeding, Shedding } from './types'

export type FeedState =
  | 'no-data'      // no feedings recorded yet
  | 'soon'         // «Скоро кормление»
  | 'feed-now'     // «Можно кормить» (planned date reached, no shed)
  | 'shedding'     // «В линьке»
  | 'postponed'    // «Кормление отложено из-за линьки»
  | 'shed-ended'   // «Линька завершилась» — planned date passed during the shed, waiting for a real feeding

export interface FeedStatus {
  state: FeedState
  lastFeeding: Feeding | null
  /** Planned date (local midnight), computed from the last actual feeding only */
  nextDate: Date | null
  /** Calendar days until nextDate (negative = passed) */
  daysLeft: number | null
  activeShed: Shedding | null
  /** Completed shed that postponed the planned feeding (for 'shed-ended') */
  postponingShed: Shedding | null
}

export function latestFeeding(feedings: Feeding[]): Feeding | null {
  let best: Feeding | null = null
  for (const f of feedings) if (!best || parseDate(f.date) > parseDate(best.date)) best = f
  return best
}

export function activeShedOf(sheds: Shedding[]): Shedding | null {
  return sheds.find(s => s.status === 'active' && !s.endDate) ?? null
}

/** Next planned date = last actual feeding + interval. Never derived from an old planned date. */
export function nextFeedingDate(feedings: Feeding[], intervalDays: number): Date | null {
  const last = latestFeeding(feedings)
  return last ? addDays(last.date, intervalDays) : null
}

export function computeFeedStatus(
  feedings: Feeding[],
  sheds: Shedding[],
  intervalDays: number,
  now: Date = new Date()
): FeedStatus {
  const lastFeeding = latestFeeding(feedings)
  const activeShed = activeShedOf(sheds)
  const base = { lastFeeding, activeShed, postponingShed: null as Shedding | null }

  if (!lastFeeding) {
    return { ...base, state: activeShed ? 'shedding' : 'no-data', nextDate: null, daysLeft: null }
  }

  const nextDate = addDays(lastFeeding.date, intervalDays)
  const daysLeft = dayDiff(now, nextDate)

  if (activeShed) {
    return { ...base, state: daysLeft <= 0 ? 'postponed' : 'shedding', nextDate, daysLeft }
  }

  if (daysLeft <= 0) {
    // A shed that ended after the last feeding and covered (or followed) the planned date:
    // the feeding was postponed. Wait for the owner to record the real feeding.
    const lastFeedTime = parseDate(lastFeeding.date).getTime()
    const postponingShed = sheds
      .filter(s => s.endDate && parseDate(s.endDate).getTime() > lastFeedTime && dayDiff(nextDate, s.endDate) >= 0)
      .sort((a, b) => parseDate(b.endDate!).getTime() - parseDate(a.endDate!).getTime())[0] ?? null
    if (postponingShed) {
      return { ...base, state: 'shed-ended', nextDate, daysLeft, postponingShed }
    }
    return { ...base, state: 'feed-now', nextDate, daysLeft }
  }

  return { ...base, state: 'soon', nextDate, daysLeft }
}

/** Shed duration in calendar days (to now if still active). */
export function shedDurationDays(s: Shedding, now: Date = new Date()): number {
  return dayDiff(s.startDate, s.endDate ?? now)
}
