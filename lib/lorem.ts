const WORDS = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum".split(" ")
const OPENING = "Lorem ipsum dolor sit amet, consectetur adipiscing elit."

export type LoremUnit = "paragraphs" | "sentences" | "words"

const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))
const words = (count: number) => Array.from({ length: count }, () => WORDS[between(0, WORDS.length - 1)])

function sentence() {
  const text = words(between(6, 14)).join(" ")
  return text.charAt(0).toUpperCase() + text.slice(1) + "."
}

export function loremIpsum(unit: LoremUnit, count: number, startWithLorem: boolean): string {
  if (count < 1) return ""
  if (unit === "words") {
    const list = words(count)
    if (startWithLorem) list.splice(0, Math.min(count, 5), ...WORDS.slice(0, Math.min(count, 5)))
    return list.join(" ")
  }
  const sentences = (n: number) => Array.from({ length: n }, sentence)
  if (unit === "sentences") {
    const list = sentences(count)
    if (startWithLorem) list[0] = OPENING
    return list.join(" ")
  }
  return Array.from({ length: count }, (_, i) => {
    const list = sentences(between(4, 7))
    if (startWithLorem && i === 0) list[0] = OPENING
    return list.join(" ")
  }).join("\n\n")
}
