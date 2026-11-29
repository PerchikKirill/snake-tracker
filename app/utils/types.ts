export interface Pet {
  id: string
  name: string
  species: string
  createdAt: string
}

export interface ReminderPreferences {
  dayBefore: boolean
  dayOf: boolean
  shedEnded: boolean
}

export interface Settings {
  feedingIntervalDays: number
  reminderPreferences: ReminderPreferences
  theme: 'system' | 'light' | 'dark'
}

export interface Feeding {
  id: string
  /** ISO datetime */
  date: string
  notes: string
}

export interface Shedding {
  id: string
  /** ISO datetime */
  startDate: string
  /** ISO datetime, null while active */
  endDate: string | null
  status: 'active' | 'completed'
  notes: string
  /** Planned feeding date (ISO) at the moment the shed started, kept for history */
  plannedFeedingAtStart: string | null
}

export interface Measurement {
  id: string
  /** YYYY-MM-DD */
  date: string
  lengthCm: number
  sheddingId: string | null
  notes: string
}

export type EventType = 'settings' | 'pet'

/** Stored journal events that have no record of their own (settings changes, rename). */
export interface AppEvent {
  id: string
  type: EventType
  date: string
  description: string
}

/** Device-local export reminder state (not part of the backup file). */
export interface BackupState {
  /** ISO datetime of the last successful export */
  lastExportAt: string | null
  /** ISO datetime until which the monthly reminder is snoozed */
  snoozedUntil: string | null
}

export const DEFAULT_SETTINGS: Settings = {
  feedingIntervalDays: 14,
  reminderPreferences: { dayBefore: true, dayOf: true, shedEnded: true },
  theme: 'system'
}

export function uid(): string {
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
