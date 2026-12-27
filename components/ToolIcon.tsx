import { ArrowLeftRight, Binary, Braces, Clock, CodeXml, Database, FileText, Fingerprint, Globe, Hash, ImageIcon, KeyRound, Network, Regex, Shield, Sparkles, TrendingUp, Type, Zap } from "lucide-react"
import type { Tool, ToolCategoryId, ToolGroupId } from "@/lib/tools"

export const groupIcons: Record<ToolGroupId, typeof Braces> = {
  json: Braces, regex: Regex, encoding: Binary, jwt: KeyRound, hash: Hash, uuid: Fingerprint, text: Type,
  datetime: Clock, api: Globe, network: Network, sql: Database, web: CodeXml, productivity: Zap, yaml: Braces,
}

export const categoryIcons: Record<ToolCategoryId, typeof Braces> = {
  developer: CodeXml, pdf: FileText, image: ImageIcon, convert: ArrowLeftRight, seo: TrendingUp, security: Shield, text: Type, ai: Sparkles,
}

export function ToolIcon({ tool, className }: { tool: Tool; className?: string }) {
  const Icon = tool.group ? groupIcons[tool.group] : categoryIcons[tool.category]
  return <Icon className={className} aria-hidden="true" />
}
