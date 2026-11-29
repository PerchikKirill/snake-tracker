import { addDays } from './dates'

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`

/** All-day calendar event with alarms (day before 10:00 and same day 10:00). */
export function feedingIcs(petName: string, date: Date, dayBefore: boolean, dayOf: boolean): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const alarms: string[] = []
  if (dayBefore) alarms.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:Завтра кормление: ${petName}`, 'TRIGGER:-PT14H', 'END:VALARM')
  if (dayOf) alarms.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:Сегодня кормление: ${petName}`, 'TRIGGER:PT10H', 'END:VALARM')
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Snake Tracker//RU', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:feeding-${ymd(date)}@snake-tracker`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(date)}`,
    `DTEND;VALUE=DATE:${ymd(addDays(date, 1))}`,
    `SUMMARY:Кормление: ${petName}`,
    'DESCRIPTION:Плановое кормление (Snake Tracker). Если змея в линьке — перенесите.',
    ...alarms,
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n')
}
