// Her birimin temel birime oranı (sıcaklık ayrı hesaplanır)
export const UNITS = {
  length: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344, nmi: 1852 },
  weight: { mg: 0.000001, g: 0.001, kg: 1, t: 1000, oz: 0.028349523125, lb: 0.45359237 },
  temperature: { "°C": 1, "°F": 1, K: 1 },
  area: { "cm²": 0.0001, "m²": 1, "km²": 1e6, ha: 10000, acre: 4046.8564224, "ft²": 0.09290304 },
  volume: { ml: 0.001, l: 1, "m³": 1000, "tsp (US)": 0.00492892159375, "cup (US)": 0.2365882365, "gal (US)": 3.785411784, "gal (UK)": 4.54609 },
  speed: { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, knot: 1852 / 3600 },
  data: { bit: 0.125, B: 1, KB: 1000, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1048576, GiB: 1073741824 },
  time: { ms: 0.001, s: 1, min: 60, h: 3600, day: 86400, week: 604800 },
} as const

export type Quantity = keyof typeof UNITS

export function convertUnit(quantity: Quantity, value: number, from: string, to: string): number {
  if (quantity === "temperature") {
    const celsius = from === "°F" ? ((value - 32) * 5) / 9 : from === "K" ? value - 273.15 : value
    return to === "°F" ? (celsius * 9) / 5 + 32 : to === "K" ? celsius + 273.15 : celsius
  }
  const factors = UNITS[quantity] as Record<string, number>
  return (value * factors[from]) / factors[to]
}

/** Kayan nokta artıklarını gösterme (0.30000000000000004) */
export const tidy = (value: number) => String(Number(value.toPrecision(12)))
