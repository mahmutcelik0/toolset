import { useEffect } from "react"
import { Card, CardHeader } from "@/components/ui/card"
import { toast } from "@/components/ui/toast"
import { takeFiles } from "@/lib/handoff"

export function copyText(text: string, t: { copied: string; nothingToCopy: string }) {
  if (!text) return void toast.add({ title: t.nothingToCopy })
  navigator.clipboard.writeText(text).then(() => toast.add({ title: t.copied }))
}

export function Panel({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-0 py-0">
      <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{title}</span>
        <div className="flex gap-1">{actions}</div>
      </CardHeader>
      {children}
    </Card>
  )
}

export function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Math.min(max, Math.max(min, Math.trunc(Number(e.target.value)) || min)))}
        className="h-8 w-24 rounded-lg border border-input bg-transparent px-2.5 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
    </label>
  )
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-primary" />
      {label}
    </label>
  )
}

export const toolbar = "flex flex-wrap items-center gap-3"
export const outputArea = "min-h-72 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"

/** Ana sayfadan seçilen dosyayla açıldıysa onu araca verir */
export function useHandoffFiles(accept: string, onFiles: (files: File[]) => void) {
  useEffect(() => {
    const files = takeFiles(accept)
    if (files.length) onFiles(files)
    // Yalnızca ilk açılışta
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
}

export function FileDrop({ label, accept, multiple, onFiles }: { label: string; accept: string; multiple?: boolean; onFiles: (files: File[]) => void }) {
  useHandoffFiles(accept, onFiles)
  return (
    <label
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); onFiles([...e.dataTransfer.files]) }}
      className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border p-6 text-center text-sm text-muted-foreground hover:border-primary focus-within:border-primary"
    >
      {label}
      <input type="file" accept={accept} multiple={multiple} className="sr-only" onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = "" }} />
    </label>
  )
}

export const formatBytes = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`

export const inputClass = "h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
