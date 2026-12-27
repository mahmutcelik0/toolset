/** Tek bir cron alanını değer listesine çevirir: *, n, a-b, adımlar ve virgüllü listeler. Geçersizse null */
export function parseCronValues(field: string, min: number, max: number): number[] | null {
  const values = new Set<number>()
  for (const part of field.split(",")) {
    const match = /^(\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(part)
    if (!match) return null
    const [, base, first, last, stepText] = match
    const step = stepText === undefined ? 1 : Number(stepText)
    const start = base === "*" ? min : Number(first)
    const end = base === "*" ? max : last !== undefined ? Number(last) : stepText !== undefined ? max : start
    if (step < 1 || start < min || end > max || start > end) return null
    for (let i = start; i <= end; i += step) values.add(i)
  }
  return [...values].sort((a, b) => a - b)
}

/** Cron kuralı: gün ve haftanın günü ikisi de kısıtlıysa biri yeterli (VEYA) */
export function cronDayMatches(date: Date, daysOfMonth: number[], daysOfWeek: number[]): boolean {
  const domRestricted = daysOfMonth.length < 31
  const dowRestricted = daysOfWeek.length < 7
  const dom = daysOfMonth.includes(date.getDate())
  const dow = daysOfWeek.includes(date.getDay())
  return domRestricted && dowRestricted ? dom || dow : dom && dow
}
