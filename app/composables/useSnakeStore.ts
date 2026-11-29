import { computed, ref, shallowRef } from 'vue'
import { dbApi } from './db'
import {
  DEFAULT_SETTINGS, uid,
  type AppEvent, type BackupState, type Feeding, type Measurement, type Pet, type Settings, type Shedding
} from '~/utils/types'
import { computeFeedStatus, activeShedOf, nextFeedingDate } from '~/utils/feedingStatus'
import { makeBackup, validateBackup, type BackupData } from '~/utils/backup'
import { addDays, parseDate, toDateInput } from '~/utils/dates'
import { isBackupDue } from '~/utils/backupReminder'
import { shareFile, type ShareResult } from '~/utils/share'

const DEFAULT_PET = (): Pet => ({ id: 'pet', name: 'Полоз', species: 'Маисовый полоз', createdAt: new Date().toISOString() })

// Module-level singleton state (client-only app)
const ready = ref(false)
const error = ref<string | null>(null)
const pet = ref<Pet>(DEFAULT_PET())
const settings = ref<Settings>(structuredClone(DEFAULT_SETTINGS))
const feedings = ref<Feeding[]>([])
const sheds = ref<Shedding[]>([])
const measurements = ref<Measurement[]>([])
const events = ref<AppEvent[]>([])
const backupState = ref<BackupState>({ lastExportAt: null, snoozedUntil: null })
/** Ticks every minute so day-based statuses roll over while the app stays open. */
const now = shallowRef(new Date())
let initPromise: Promise<void> | null = null

const byDateDesc = <T>(get: (x: T) => string) => (a: T, b: T) => parseDate(get(b)).getTime() - parseDate(get(a)).getTime()

function describeError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e)
  if (/quota/i.test(msg)) return 'Недостаточно места для хранения данных на устройстве.'
  return msg
}

async function guard<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e) {
    const toast = useToast()
    toast.add({ title: 'Не удалось сохранить', description: describeError(e), color: 'error', icon: 'i-lucide-triangle-alert' })
    throw e
  }
}

async function load() {
  const [p, s, f, sh, m, ev, bk] = await Promise.all([
    dbApi.getMeta<Pet>('pet'), dbApi.getMeta<Settings>('settings'),
    dbApi.all('feedings'), dbApi.all('sheds'), dbApi.all('measurements'), dbApi.all('events'),
    dbApi.getMeta<BackupState>('backup')
  ])
  backupState.value = { lastExportAt: bk?.lastExportAt ?? null, snoozedUntil: bk?.snoozedUntil ?? null }
  if (!p) await dbApi.setMeta('pet', pet.value)
  else pet.value = p
  if (!s) await dbApi.setMeta('settings', settings.value)
  else settings.value = { ...structuredClone(DEFAULT_SETTINGS), ...s, reminderPreferences: { ...DEFAULT_SETTINGS.reminderPreferences, ...s.reminderPreferences } }
  feedings.value = f
  sheds.value = sh
  measurements.value = m
  events.value = ev
}

function upsert<T extends { id: string }>(list: { value: T[] }, item: T) {
  const i = list.value.findIndex(x => x.id === item.id)
  if (i >= 0) list.value.splice(i, 1, item)
  else list.value.push(item)
}

async function logEvent(type: AppEvent['type'], description: string) {
  const e: AppEvent = { id: uid(), type, date: new Date().toISOString(), description }
  await dbApi.put('events', e)
  events.value.push(e)
}

export function useSnakeStore() {
  const status = computed(() => computeFeedStatus(feedings.value, sheds.value, settings.value.feedingIntervalDays, now.value))
  const activeShed = computed(() => activeShedOf(sheds.value))
  const feedingsSorted = computed(() => [...feedings.value].sort(byDateDesc(f => f.date)))
  const shedsSorted = computed(() => [...sheds.value].sort(byDateDesc(s => s.startDate)))
  const measurementsSorted = computed(() => [...measurements.value].sort(byDateDesc(m => m.date)))
  const hasData = computed(() => feedings.value.length + sheds.value.length + measurements.value.length > 0)
  const backupDue = computed(() => isBackupDue(backupState.value, hasData.value, now.value))

  function exportData(): string {
    const data: BackupData = {
      pet: pet.value, settings: settings.value,
      feedings: feedings.value, sheds: sheds.value, measurements: measurements.value, events: events.value
    }
    return JSON.stringify(makeBackup(JSON.parse(JSON.stringify(data))), null, 2)
  }

  return {
    ready, error, pet, settings, feedings, sheds, measurements, events, now,
    status, activeShed, feedingsSorted, shedsSorted, measurementsSorted,
    backupState, backupDue, hasData,

    init() {
      if (!initPromise) {
        initPromise = (async () => {
          try {
            await load()
            navigator.storage?.persist?.().catch(() => {})
            setInterval(() => { now.value = new Date() }, 60_000)
            document.addEventListener('visibilitychange', () => { if (!document.hidden) now.value = new Date() })
            ready.value = true
          } catch (e) {
            error.value = `Не удалось открыть локальную базу данных: ${describeError(e)}. Если включён режим «Частный доступ», откройте приложение в обычном режиме.`
            initPromise = null
          }
        })()
      }
      return initPromise
    },

    // ----- pet & settings
    async renamePet(name: string) {
      const old = pet.value.name
      const next = { ...pet.value, name: name.trim() || old }
      if (next.name === old) return
      await guard(async () => {
        await dbApi.setMeta('pet', next)
        pet.value = next
        await logEvent('pet', `Имя изменено: «${old}» → «${next.name}»`)
      })
    },
    async updateSettings(patch: Partial<Settings>) {
      const prev = settings.value
      const next: Settings = { ...prev, ...patch, reminderPreferences: { ...prev.reminderPreferences, ...patch.reminderPreferences } }
      await guard(async () => {
        await dbApi.setMeta('settings', next)
        settings.value = next
        if (patch.feedingIntervalDays !== undefined && patch.feedingIntervalDays !== prev.feedingIntervalDays) {
          await logEvent('settings', `Интервал кормления: ${prev.feedingIntervalDays} → ${next.feedingIntervalDays} дн.`)
        }
      })
    },

    // ----- feedings
    async saveFeeding(f: Feeding) {
      await guard(async () => { await dbApi.put('feedings', f); upsert(feedings, f) })
    },
    async removeFeeding(id: string) {
      await guard(async () => { await dbApi.remove('feedings', id); feedings.value = feedings.value.filter(x => x.id !== id) })
    },

    // ----- sheds
    async startShed(startDate: string, notes = '') {
      if (activeShedOf(sheds.value)) throw new Error('Линька уже идёт')
      const planned = nextFeedingDate(feedings.value, settings.value.feedingIntervalDays)
      const s: Shedding = {
        id: uid(), startDate, endDate: null, status: 'active', notes,
        plannedFeedingAtStart: planned ? toDateInput(planned) : null
      }
      await guard(async () => { await dbApi.put('sheds', s); sheds.value.push(s) })
      return s
    },
    async endShed(endDate: string) {
      const a = activeShedOf(sheds.value)
      if (!a) return null
      if (parseDate(endDate) < parseDate(a.startDate)) throw new Error('Окончание раньше начала')
      const s: Shedding = { ...a, endDate, status: 'completed' }
      await guard(async () => { await dbApi.put('sheds', s); upsert(sheds, s) })
      return s
    },
    async saveShed(s: Shedding) {
      if (!s.endDate && sheds.value.some(x => x.id !== s.id && !x.endDate)) throw new Error('Может быть только одна активная линька')
      if (s.endDate && parseDate(s.endDate) < parseDate(s.startDate)) throw new Error('Окончание раньше начала')
      const v: Shedding = { ...s, status: s.endDate ? 'completed' : 'active' }
      await guard(async () => { await dbApi.put('sheds', v); upsert(sheds, v) })
    },
    async removeShed(id: string) {
      await guard(async () => {
        await dbApi.remove('sheds', id)
        sheds.value = sheds.value.filter(x => x.id !== id)
        // unlink measurements that referenced it
        for (const m of measurements.value.filter(x => x.sheddingId === id)) {
          const v = { ...m, sheddingId: null }
          await dbApi.put('measurements', v)
          upsert(measurements, v)
        }
      })
    },

    // ----- measurements
    async saveMeasurement(m: Measurement) {
      await guard(async () => { await dbApi.put('measurements', m); upsert(measurements, m) })
    },
    async removeMeasurement(id: string) {
      await guard(async () => { await dbApi.remove('measurements', id); measurements.value = measurements.value.filter(x => x.id !== id) })
    },

    // ----- events
    async removeEvent(id: string) {
      await guard(async () => { await dbApi.remove('events', id); events.value = events.value.filter(x => x.id !== id) })
    },

    // ----- backup
    exportData,
    /**
     * Shares the backup via the system share sheet (Telegram, Files…) or downloads it.
     * The export counts as done only if the file actually left the app.
     */
    async exportBackup(): Promise<ShareResult> {
      const result = await shareFile(`snake-tracker-${toDateInput(new Date())}.json`, 'application/json', exportData())
      if (result !== 'cancelled') {
        const v: BackupState = { lastExportAt: new Date().toISOString(), snoozedUntil: null }
        await guard(() => dbApi.setMeta('backup', v))
        backupState.value = v
      }
      return result
    },
    /** Postpone the monthly export reminder until tomorrow. */
    async snoozeBackup() {
      const v: BackupState = { ...backupState.value, snoozedUntil: addDays(new Date(), 1).toISOString() }
      await guard(() => dbApi.setMeta('backup', v))
      backupState.value = v
    },
    /** Parses and validates; returns the data without writing it. */
    parseBackup(text: string): BackupData {
      let raw: unknown
      try { raw = JSON.parse(text) } catch { throw new Error('Файл не является корректным JSON') }
      return validateBackup(raw)
    },
    async importData(data: BackupData) {
      await guard(async () => {
        await dbApi.replaceAll(data)
        await load()
      })
    },
    async wipe() {
      await guard(async () => {
        await dbApi.replaceAll({ pet: DEFAULT_PET(), settings: structuredClone(DEFAULT_SETTINGS), feedings: [], sheds: [], measurements: [], events: [] })
        await load()
      })
    }
  }
}
