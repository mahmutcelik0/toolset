// Ana sayfada bırakılan dosya/metin, seçilen araca sayfa yenilenmeden aktarılır.
// Yalnızca tarayıcı belleğinde durur; hiçbir yere yazılmaz ya da gönderilmez.
let files: File[] = []
let text = ""

export function setHandoff(next: { files?: File[]; text?: string }) {
  files = next.files ?? []
  text = next.text ?? ""
}

export function takeFiles(accept: string): File[] {
  const rules = accept.split(",").map((rule) => rule.trim().toLowerCase()).filter(Boolean)
  const matches = (file: File) =>
    rules.some((rule) =>
      rule.startsWith(".") ? file.name.toLowerCase().endsWith(rule) : rule.endsWith("/*") ? file.type.startsWith(rule.slice(0, -1)) : file.type === rule
    )
  const taken = files.filter(matches)
  if (taken.length) files = []
  return taken
}

export function takeText(): string {
  const taken = text
  text = ""
  return taken
}
