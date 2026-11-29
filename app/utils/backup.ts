import type { AppEvent, Feeding, Measurement, Pet, Settings, Shedding } from './types'
import { DEFAULT_SETTINGS } from './types'

export interface BackupData {
  pet: Pet
  settings: Settings
  feedings: Feeding[]
  sheds: Shedding[]
  measurements: Measurement[]
  events: AppEvent[]
}

export interface BackupFile {
  app: 'snake-tracker'
  version: 1
  exportedAt: string
  data: BackupData
}

const isObj = (x: unknown): x is Record<string, any> => typeof x === 'object' && x !== null && !Array.isArray(x)
const isStr = (x: unknown): x is string => typeof x === 'string'
const isDate = (x: unknown) => isStr(x) && !Number.isNaN(new Date(x).getTime())

/** Validates a parsed backup file. Throws with a readable message on problems. */
export function validateBackup(raw: unknown): BackupData {
  if (!isObj(raw) || raw.app !== 'snake-tracker' || !isObj(raw.data)) {
    throw new Error('Это не резервная копия Snake Tracker')
  }
  if (raw.version !== 1) throw new Error(`Неподдерживаемая версия копии: ${raw.version}`)
  const d = raw.data
  for (const k of ['feedings', 'sheds', 'measurements', 'events'] as const) {
    if (!Array.isArray(d[k])) throw new Error(`Повреждён раздел «${k}»`)
  }
  if (!isObj(d.pet) || !isStr(d.pet.name)) throw new Error('Повреждены данные питомца')

  const feedings: Feeding[] = d.feedings.map((f: any, i: number) => {
    if (!isStr(f?.id) || !isDate(f?.date)) throw new Error(`Кормление #${i + 1}: неверные данные`)
    return { id: f.id, date: f.date, notes: isStr(f.notes) ? f.notes : '' }
  })
  const sheds: Shedding[] = d.sheds.map((s: any, i: number) => {
    if (!isStr(s?.id) || !isDate(s?.startDate) || (s.endDate != null && !isDate(s.endDate))) {
      throw new Error(`Линька #${i + 1}: неверные данные`)
    }
    return {
      id: s.id,
      startDate: s.startDate,
      endDate: s.endDate ?? null,
      status: s.endDate ? 'completed' : 'active',
      notes: isStr(s.notes) ? s.notes : '',
      plannedFeedingAtStart: isDate(s.plannedFeedingAtStart) ? s.plannedFeedingAtStart : null
    }
  })
  if (sheds.filter(s => s.status === 'active').length > 1) throw new Error('В копии несколько активных линек')
  const measurements: Measurement[] = d.measurements.map((m: any, i: number) => {
    if (!isStr(m?.id) || !isDate(m?.date) || typeof m.lengthCm !== 'number' || !(m.lengthCm > 0)) {
      throw new Error(`Измерение #${i + 1}: неверные данные`)
    }
    return { id: m.id, date: m.date, lengthCm: m.lengthCm, sheddingId: isStr(m.sheddingId) ? m.sheddingId : null, notes: isStr(m.notes) ? m.notes : '' }
  })
  const events: AppEvent[] = d.events.filter((e: any) => isStr(e?.id) && isDate(e?.date)).map((e: any) => ({
    id: e.id, type: e.type === 'pet' ? 'pet' : 'settings', date: e.date, description: isStr(e.description) ? e.description : ''
  }))
  const s = isObj(d.settings) ? d.settings : {}
  const settings: Settings = {
    feedingIntervalDays: Number.isInteger(s.feedingIntervalDays) && s.feedingIntervalDays > 0 ? s.feedingIntervalDays : DEFAULT_SETTINGS.feedingIntervalDays,
    reminderPreferences: { ...DEFAULT_SETTINGS.reminderPreferences, ...(isObj(s.reminderPreferences) ? s.reminderPreferences : {}) },
    theme: ['system', 'light', 'dark'].includes(s.theme) ? s.theme : 'system'
  }
  const pet: Pet = {
    id: isStr(d.pet.id) ? d.pet.id : 'pet',
    name: d.pet.name,
    species: isStr(d.pet.species) ? d.pet.species : 'Маисовый полоз',
    createdAt: isDate(d.pet.createdAt) ? d.pet.createdAt : new Date().toISOString()
  }
  return { pet, settings, feedings, sheds, measurements, events }
}

export function makeBackup(data: BackupData, now = new Date()): BackupFile {
  return { app: 'snake-tracker', version: 1, exportedAt: now.toISOString(), data }
}
