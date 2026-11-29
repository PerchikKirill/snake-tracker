const DAY = 86_400_000

/** Local midnight of the given date. */
export function startOfDay(d: Date | string): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

/** Parses an ISO datetime or a YYYY-MM-DD date (as local date, not UTC). */
export function parseDate(s: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number)
    return new Date(y!, m! - 1, d!)
  }
  return new Date(s)
}

export function addDays(d: Date | string, n: number): Date {
  const x = startOfDay(typeof d === 'string' ? parseDate(d) : d)
  x.setDate(x.getDate() + n)
  return x
}

/** Calendar days from a to b (b - a), DST-safe. */
export function dayDiff(a: Date | string, b: Date | string): number {
  const x = startOfDay(typeof a === 'string' ? parseDate(a) : a)
  const y = startOfDay(typeof b === 'string' ? parseDate(b) : b)
  return Math.round((y.getTime() - x.getTime()) / DAY)
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Date -> value for <input type="datetime-local"> */
export function toLocalInput(d: Date | string): string {
  const x = typeof d === 'string' ? parseDate(d) : d
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}`
}

/** Date -> YYYY-MM-DD (local) */
export function toDateInput(d: Date | string): string {
  const x = typeof d === 'string' ? parseDate(d) : d
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
}

export function fromLocalInput(v: string): string {
  return new Date(v).toISOString()
}

export function fmtDate(d: Date | string, withYear?: boolean): string {
  const x = typeof d === 'string' ? parseDate(d) : d
  const showYear = withYear ?? x.getFullYear() !== new Date().getFullYear()
  return x.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', ...(showYear ? { year: 'numeric' } : {}) })
}

export function fmtTime(d: Date | string): string {
  const x = typeof d === 'string' ? parseDate(d) : d
  return x.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

export function fmtDateTime(d: Date | string): string {
  return `${fmtDate(d)}, ${fmtTime(d)}`
}

export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return many
  if (b > 1 && b < 5) return few
  if (b === 1) return one
  return many
}

export function daysWord(n: number): string {
  return `${n} ${plural(n, 'день', 'дня', 'дней')}`
}

export function fmtCm(n: number): string {
  return `${n.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} см`
}

export function fmtDelta(n: number): string {
  const s = Math.abs(n).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  return `${n > 0 ? '+' : n < 0 ? '−' : '±'}${s} см`
}
