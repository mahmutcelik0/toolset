import type { ReactNode } from "react"

// Emoji bayraklar Windows'ta harf olarak göründüğü için küçük SVG çizimleri
const bands = (colors: string[], vertical = false) =>
  colors.map((color, i) => (
    <rect key={i} fill={color} {...(vertical ? { x: i * 10, width: 10, height: 20 } : { y: (i * 20) / colors.length, width: 30, height: 20 / colors.length })} />
  ))

const star = (cx: number, cy: number, r: number, fill: string) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI / 5) * i - Math.PI / 2
    const radius = i % 2 ? r * 0.4 : r
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`
  })
  return <polygon points={points.join(" ")} fill={fill} />
}

const flags = {
  gb: (
    <>
      <rect width="30" height="20" fill="#012169" />
      <path d="M0 0 30 20M30 0 0 20" stroke="#fff" strokeWidth="4" />
      <path d="M0 0 30 20M30 0 0 20" stroke="#c8102e" strokeWidth="1.6" />
      <path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="6.6" />
      <path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="4" />
    </>
  ),
  tr: (
    <>
      <rect width="30" height="20" fill="#e30a17" />
      <circle cx="11" cy="10" r="5" fill="#fff" />
      <circle cx="12.3" cy="10" r="4" fill="#e30a17" />
      {star(18, 10, 2.6, "#fff")}
    </>
  ),
  es: (
    <>
      <rect width="30" height="20" fill="#aa151b" />
      <rect y="5" width="30" height="10" fill="#f1bf00" />
    </>
  ),
  it: bands(["#009246", "#fff", "#ce2b37"], true),
  fr: bands(["#002395", "#fff", "#ed2939"], true),
  de: bands(["#000", "#dd0000", "#ffce00"]),
  ru: bands(["#fff", "#0039a6", "#d52b1e"]),
  nl: bands(["#ae1c28", "#fff", "#21468b"]),
  cn: (
    <>
      <rect width="30" height="20" fill="#de2910" />
      {star(6, 6, 3.6, "#ffde00")}
      {[[11, 2.5], [13, 4.8], [13, 7.8], [11, 10]].map(([x, y]) => <g key={y}>{star(x, y, 1.2, "#ffde00")}</g>)}
    </>
  ),
  hk: (
    <>
      <rect width="30" height="20" fill="#de2910" />
      {[0, 72, 144, 216, 288].map((turn) => (
        <ellipse key={turn} cx="15" cy="6.8" rx="2" ry="3.4" fill="#fff" transform={`rotate(${turn} 15 10)`} />
      ))}
    </>
  ),
  jp: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <circle cx="15" cy="10" r="6" fill="#bc002d" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type FlagCode = keyof typeof flags

export default function Flag({ code }: { code: FlagCode }) {
  return (
    <svg viewBox="0 0 30 20" className="h-3.5 w-[21px] shrink-0 rounded-[2px]" aria-hidden="true">
      {flags[code]}
    </svg>
  )
}
