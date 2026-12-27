export type CSSResult =
  | { ok: true; output: string; originalSize: number; newSize: number; saving: number }
  | { ok: false; error: string }

/** Yorumları ve gereksiz boşlukları atar; string içeriğine, calc() ve " :hover" boşluğuna dokunmaz */
function compact(input: string): string {
  const strings: string[] = []
  const restore = (s: string) => s.replace(/\u0000(\d+)\u0000/g, (_, i) => strings[Number(i)])
  return restore(
    input
      .replace(/("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\/\*[\s\S]*?\*\//g, (_, str) =>
        str ? `\u0000${strings.push(str) - 1}\u0000` : ""
      )
      .replace(/\s+/g, " ")
      .replace(/ ?([{};,]) ?/g, "$1")
      // Seçicilerde birleştiriciler (parantez içi hariç)
      .replace(/[^{};]+(?=\{)/g, (selector) => selector.replace(/ ?([>~+]) ?(?![^()]*\))/g, "$1"))
      // Bildirimlerde "özellik : değer"
      .replace(/([{;][-\w]+) ?: ?(?=[^{}]*[;}])/g, "$1:")
      .replace(/;}/g, "}")
      .trim()
  )
}

const bytes = (s: string) => new TextEncoder().encode(s).length

export function minifyCSS(input: string): CSSResult {
  const output = compact(input)
  const originalSize = bytes(input)
  const newSize = bytes(output)
  return { ok: true, output, originalSize, newSize, saving: originalSize ? Math.round((1 - newSize / originalSize) * 100) : 0 }
}

export function beautifyCSS(input: string): CSSResult {
  let depth = 0
  let output = ""
  // String'ler tek parça işlenir
  for (const token of compact(input).match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[{};]|[^"'{};]+|["']/g) ?? []) {
    if (token === "{") output += " {\n" + "  ".repeat(++depth)
    else if (token === "}") {
      depth = Math.max(0, depth - 1)
      output = output.trimEnd() + "\n" + "  ".repeat(depth) + "}\n" + (depth === 0 ? "\n" : "  ".repeat(depth))
    } else if (token === ";") output += ";\n" + "  ".repeat(depth)
    else output += token
  }
  output = output.trim()
  return { ok: true, output, originalSize: bytes(input), newSize: bytes(output), saving: 0 }
}
