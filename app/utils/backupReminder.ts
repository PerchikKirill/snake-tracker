import { dayDiff } from './dates'
import type { BackupState } from './types'

export const BACKUP_INTERVAL_DAYS = 30

/**
 * Monthly export is required: due when there is data and no export was made
 * in the last 30 days (unless snoozed until a later moment).
 */
export function isBackupDue(state: BackupState, hasData: boolean, now: Date = new Date()): boolean {
  if (!hasData) return false
  if (state.snoozedUntil && new Date(state.snoozedUntil) > now) return false
  if (!state.lastExportAt) return true
  return dayDiff(state.lastExportAt, now) >= BACKUP_INTERVAL_DAYS
}

/** Days since the last export, or null if never. */
export function daysSinceExport(state: BackupState, now: Date = new Date()): number | null {
  return state.lastExportAt ? dayDiff(state.lastExportAt, now) : null
}
