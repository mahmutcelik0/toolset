/** "{count} tools" gibi metinlerdeki yer tutucuları doldurur */
export const format = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ""))
