import { describe, expect, it } from 'vitest'
import { computeFeedStatus, nextFeedingDate, shedDurationDays } from '../app/utils/feedingStatus'
import { growthStats, deltas } from '../app/utils/growth'
import { toDateInput } from '../app/utils/dates'
import { validateBackup, makeBackup } from '../app/utils/backup'
import { DEFAULT_SETTINGS, type Feeding, type Shedding, type Measurement } from '../app/utils/types'

const d = (s: string) => new Date(`${s}T12:00:00`)
const iso = (s: string, t = '12:00') => new Date(`${s}T${t}:00`).toISOString()
const feed = (date: string, t?: string): Feeding => ({ id: date, date: iso(date, t), notes: '' })
const shed = (start: string, end: string | null): Shedding => ({
  id: `s-${start}`, startDate: iso(start), endDate: end ? iso(end) : null,
  status: end ? 'completed' : 'active', notes: '', plannedFeedingAtStart: null
})

describe('Тест 1: обычное кормление', () => {
  it('1 ноября + 14 дней = 15 ноября', () => {
    expect(toDateInput(nextFeedingDate([feed('2026-11-01')], 14)!)).toBe('2026-11-15')
  })
  it('статусы до и в день кормления', () => {
    expect(computeFeedStatus([feed('2026-11-01')], [], 14, d('2026-11-10'))).toMatchObject({ state: 'soon', daysLeft: 5 })
    expect(computeFeedStatus([feed('2026-11-01')], [], 14, d('2026-11-15')).state).toBe('feed-now')
    expect(computeFeedStatus([feed('2026-11-01')], [], 14, d('2026-11-17'))).toMatchObject({ state: 'feed-now', daysLeft: -2 })
  })
  it('время кормления не сдвигает дату', () => {
    expect(toDateInput(nextFeedingDate([feed('2026-11-01', '23:50')], 14)!)).toBe('2026-11-15')
  })
  it('нет кормлений', () => {
    expect(computeFeedStatus([], [], 14).state).toBe('no-data')
  })
})

describe('Тест 2: линька до планового кормления', () => {
  const feedings = [feed('2026-11-01')]
  const sheds = [shed('2026-11-13', null)]
  it('13–14 ноября: «В линьке»', () => {
    expect(computeFeedStatus(feedings, sheds, 14, d('2026-11-14')).state).toBe('shedding')
  })
  it('15 ноября: «Кормление отложено из-за линьки»', () => {
    expect(computeFeedStatus(feedings, sheds, 14, d('2026-11-15')).state).toBe('postponed')
    expect(computeFeedStatus(feedings, sheds, 14, d('2026-11-17')).state).toBe('postponed')
  })
})

describe('Тест 3: линька завершилась после плановой даты', () => {
  const sheds = [shed('2026-11-13', '2026-11-18')]
  it('18 ноября: кормление отложено, ждём фактического, не считаем выполненным', () => {
    const st = computeFeedStatus([feed('2026-11-01')], sheds, 14, d('2026-11-18'))
    expect(st.state).toBe('shed-ended')
    expect(st.lastFeeding!.id).toBe('2026-11-01')
    // and stays so on following days until the owner records a feeding
    expect(computeFeedStatus([feed('2026-11-01')], sheds, 14, d('2026-11-25')).state).toBe('shed-ended')
  })
  it('кормление 18 ноября: следующее 2 декабря', () => {
    const feedings = [feed('2026-11-01'), { ...feed('2026-11-18'), date: iso('2026-11-18', '19:00') }]
    const st = computeFeedStatus(feedings, sheds, 14, d('2026-11-19'))
    expect(st.state).toBe('soon')
    expect(toDateInput(st.nextDate!)).toBe('2026-12-02')
  })
})

describe('Тест 4: линька завершилась до планового кормления', () => {
  it('план 15 ноября сохраняется', () => {
    const sheds = [shed('2026-11-10', '2026-11-12')]
    const s13 = computeFeedStatus([feed('2026-11-01')], sheds, 14, d('2026-11-13'))
    expect(s13.state).toBe('soon')
    expect(toDateInput(s13.nextDate!)).toBe('2026-11-15')
    expect(computeFeedStatus([feed('2026-11-01')], sheds, 14, d('2026-11-15')).state).toBe('feed-now')
  })
  it('старая линька до последнего кормления не влияет', () => {
    const sheds = [shed('2026-10-20', '2026-10-25')]
    expect(computeFeedStatus([feed('2026-11-01')], sheds, 14, d('2026-11-16')).state).toBe('feed-now')
  })
})

describe('Тест 5–6: рост', () => {
  const m = (id: string, date: string, lengthCm: number, sheddingId: string | null = null): Measurement => ({ id, date, lengthCm, sheddingId, notes: '' })
  it('65 → 68 = +3', () => {
    const st = growthStats([m('a', '2026-01-01', 65), m('b', '2026-01-26', 68, 's1')])
    expect(st.lastDelta).toBe(3)
    expect(st.totalGain).toBe(3)
    expect(st.current!.sheddingId).toBe('s1')
    expect(st.avgPerMonth).toBeNull() // span < 28 days: not enough data
  })
  it('средний прирост в месяц при достаточных данных, без ошибок float', () => {
    const st = growthStats([m('a', '2026-01-01', 65.1), m('b', '2026-03-02', 68.3), m('c', '2026-02-01', 66.2)])
    expect(st.current!.id).toBe('b')
    expect(st.lastDelta).toBe(2.1)
    expect(st.totalGain).toBe(3.2)
    expect(st.avgPerMonth).toBe(1.6)
    expect(deltas([m('a', '2026-01-01', 65.1), m('c', '2026-02-01', 66.2)]).get('c')).toBe(1.1)
  })
  it('одно измерение — без прироста', () => {
    const st = growthStats([m('a', '2026-01-01', 65)])
    expect(st.lastDelta).toBeNull()
    expect(st.totalGain).toBeNull()
  })
})

describe('Длительность линьки', () => {
  it('10 → 12 ноября = 2 дня', () => {
    expect(shedDurationDays(shed('2026-11-10', '2026-11-12'))).toBe(2)
  })
})

describe('Тест 9: экспорт/импорт', () => {
  it('round-trip', () => {
    const data = {
      pet: { id: 'pet', name: 'Кукуруза', species: 'Маисовый полоз', createdAt: iso('2026-01-01') },
      settings: DEFAULT_SETTINGS,
      feedings: [feed('2026-11-01')],
      sheds: [shed('2026-11-13', '2026-11-18')],
      measurements: [{ id: 'm', date: '2026-11-20', lengthCm: 68.4, sheddingId: 's-2026-11-13', notes: 'после линьки' }],
      events: []
    }
    const restored = validateBackup(JSON.parse(JSON.stringify(makeBackup(data))))
    expect(restored).toEqual(data)
  })
  it('отклоняет чужой файл и две активные линьки', () => {
    expect(() => validateBackup({ foo: 1 })).toThrow()
    const bad = makeBackup({
      pet: { id: 'p', name: 'x', species: 'y', createdAt: iso('2026-01-01') }, settings: DEFAULT_SETTINGS,
      feedings: [], sheds: [shed('2026-11-01', null), shed('2026-11-05', null)], measurements: [], events: []
    })
    expect(() => validateBackup(JSON.parse(JSON.stringify(bad)))).toThrow(/активных/)
  })
})

import { isBackupDue, daysSinceExport } from '../app/utils/backupReminder'

describe('Ежемесячный экспорт', () => {
  const now = d('2026-12-01')
  it('нет данных — не требуется', () => {
    expect(isBackupDue({ lastExportAt: null, snoozedUntil: null }, false, now)).toBe(false)
  })
  it('есть данные, экспорта не было — требуется', () => {
    expect(isBackupDue({ lastExportAt: null, snoozedUntil: null }, true, now)).toBe(true)
  })
  it('29 дней назад — ещё нет, 30 — пора', () => {
    expect(isBackupDue({ lastExportAt: iso('2026-11-02'), snoozedUntil: null }, true, now)).toBe(false)
    expect(isBackupDue({ lastExportAt: iso('2026-11-01'), snoozedUntil: null }, true, now)).toBe(true)
    expect(daysSinceExport({ lastExportAt: iso('2026-11-01'), snoozedUntil: null }, now)).toBe(30)
  })
  it('«Напомнить завтра» откладывает до указанного момента', () => {
    const st = { lastExportAt: null, snoozedUntil: new Date('2026-12-02T00:00:00').toISOString() }
    expect(isBackupDue(st, true, now)).toBe(false)
    expect(isBackupDue(st, true, d('2026-12-02'))).toBe(true)
  })
})
