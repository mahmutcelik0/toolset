const pad = (n: number) => String(n).padStart(2, "0")

/** <input type="datetime-local"> için yerel saat (toISOString UTC verdiği için kullanılmaz) */
export function toLocalInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date)
  result.setDate(1)
  result.setMonth(result.getMonth() + months)
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate()
  result.setDate(Math.min(date.getDate(), lastDay))
  return result
}

/** İki tarih arasındaki takvim farkı; sıralama fark etmez */
export function calendarDiff(a: Date, b: Date) {
  const [from, to] = a <= b ? [a, b] : [b, a]
  let total = (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth()
  if (addMonths(from, total) > to) total--
  const anchor = addMonths(from, total)
  // Gün sayısı takvimden, saat farkı saatten: yaz saati geçişi günü eksiltmesin
  const dayNumber = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000
  const clock = (d: Date) => d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()
  let days = dayNumber(to) - dayNumber(anchor)
  let rest = clock(to) - clock(anchor)
  if (rest < 0) {
    rest += 86_400
    days--
  }
  return {
    years: Math.floor(total / 12),
    months: total % 12,
    days,
    hours: Math.floor(rest / 3600),
    minutes: Math.floor((rest % 3600) / 60),
    seconds: rest % 60,
  }
}

/** Bir saat diliminin verilen andaki UTC farkı (dakika) */
export function offsetMinutes(timeZone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const wall = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"))
  return Math.round((wall - Math.floor(at.getTime() / 1000) * 1000) / 60_000)
}

/** "2026-01-15T12:00" değerini verilen saat diliminin yerel saati sayıp gerçek ana çevirir */
export function zonedTimeToDate(value: string, timeZone: string): Date {
  const asUtc = new Date(`${value}Z`).getTime()
  if (isNaN(asUtc)) return new Date(NaN)
  const first = asUtc - offsetMinutes(timeZone, new Date(asUtc)) * 60_000
  return new Date(asUtc - offsetMinutes(timeZone, new Date(first)) * 60_000)
}

// Ay/gün adları ve süre birimleri Intl'den gelir; yeni dil için çeviri gerekmez
type NameStyle = "long" | "short"

/** month: 1-12 */
export function monthName(locale: string, month: number, style: NameStyle = "long") {
  return new Intl.DateTimeFormat(locale, { month: style, timeZone: "UTC" }).format(Date.UTC(2023, month - 1, 1))
}

/** day: 0 = Pazar */
export function weekdayName(locale: string, day: number, style: NameStyle = "long") {
  // 1 Ocak 2023 pazar günüdür
  return new Intl.DateTimeFormat(locale, { weekday: style, timeZone: "UTC" }).format(Date.UTC(2023, 0, 1 + day))
}

export function formatUnit(locale: string, value: number, unit: "year" | "month" | "day" | "hour" | "minute" | "second") {
  return new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" }).format(value)
}
