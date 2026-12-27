/** qpdf (WebAssembly) ile parola koyma ve kaldırma */
async function load(input: Uint8Array) {
  const { default: createModule } = await import("@neslinesli93/qpdf-wasm")
  const options = { locateFile: () => "/vendor/qpdf.wasm", noInitialRun: true }
  const qpdf = await createModule(options)
  // Paketin tipleri writeFile'ı saymıyor
  const fs = qpdf.FS as typeof qpdf.FS & { writeFile(path: string, data: Uint8Array): void }
  fs.writeFile("/in.pdf", input)
  return qpdf
}

async function run(input: Uint8Array, args: string[]): Promise<Uint8Array<ArrayBuffer>> {
  const qpdf = await load(input)
  const code = qpdf.callMain([...args, "/out.pdf"])
  // 3: uyarıyla tamamlandı
  if (code !== 0 && code !== 3) throw new Error("invalid")
  return new Uint8Array(qpdf.FS.readFile("/out.pdf"))
}

export const protectPdf = (input: Uint8Array, password: string) => {
  const owner = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("")
  return run(input, ["--encrypt", `--user-password=${password}`, `--owner-password=${owner}`, "--bits=256", "--", "/in.pdf"])
}

export async function unlockPdf(input: Uint8Array, password: string) {
  try {
    return await run(input, [`--password=${password}`, "--decrypt", "/in.pdf"])
  } catch (error) {
    // Motor yanlış parolayla bozuk dosyayı aynı kodla bildiriyor; şifreli dosyada sorun paroladadır
    if (new TextDecoder("latin1").decode(input).includes("/Encrypt")) throw new Error("password")
    throw error
  }
}
