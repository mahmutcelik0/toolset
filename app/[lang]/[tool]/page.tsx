import GeneratorTool from "@/components/common/GeneratorTool"
import { FileHash, ZipCreate, ZipExtract } from "@/components/common/FileTools"
import TextTool from "@/components/common/TextTool"
import ImageConverter from "@/components/image/ImageConverter"
import { ColorPicker, CombineImages, CompressToSize, CropImage, Favicon, ImageBase64, RotateImage, WatermarkImage } from "@/components/image/ImageEdit"
import { CsvToExcel, ExcelToCsv } from "@/components/convert/Excel"
import UnitConverter from "@/components/convert/UnitConverter"
import { GifMaker, HeicToJpg } from "@/components/image/Media"
import Ocr from "@/components/image/Ocr"
import { PdfCompare, PdfImages, PdfPassword } from "@/components/pdf/PdfExtras"
import PdfEditor from "@/components/pdf/PdfEditor"
import PdfPages from "@/components/pdf/PdfPages"
import ToolPage from "@/components/ToolPage"
import { extraTools, type ExtraSlug, type ExtraTool } from "@/lib/extra"
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata } from "@/lib/i18n/metadata"

type Props = { params: Promise<{ lang: string; tool: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return Object.keys(extraTools).map((tool) => ({ tool }))
}

export async function generateMetadata({ params }: Props) {
  const { tool } = await params
  return toolMetadata(tool as ExtraSlug)({ params })
}

function render(config: ExtraTool, components: Dictionary["components"]) {
  const t = components.extra
  switch (config.type) {
    case "text": return <TextTool kind={config.kind} t={t} />
    case "generator": return <GeneratorTool kind={config.kind} t={t} />
    case "pdf": return <PdfPages mode={config.mode} t={t} />
    case "convert": return <ImageConverter t={components.image} initialType={config.to} />
    case "size": return <CompressToSize kb={config.kb} t={t} />
    case "fileHash": return <FileHash t={t} />
    case "zipCreate": return <ZipCreate t={t} />
    case "zipExtract": return <ZipExtract t={t} />
    case "cropImage": return <CropImage t={t} />
    case "rotateImage": return <RotateImage t={t} />
    case "watermarkImage": return <WatermarkImage t={t} />
    case "combineImages": return <CombineImages t={t} />
    case "imageBase64": return <ImageBase64 t={t} />
    case "colorPicker": return <ColorPicker t={t} />
    case "favicon": return <Favicon t={t} />
    case "signPdf": return <PdfEditor t={components.pdfEditor} />
    case "units": return <UnitConverter t={components.more} />
    case "heic": return <HeicToJpg t={components.more} />
    case "excelToCsv": return <ExcelToCsv t={components.more} />
    case "csvToExcel": return <CsvToExcel t={components.more} />
    case "gif": return <GifMaker t={components.more} />
    case "pdfImages": return <PdfImages t={components.more} />
    case "pdfCompare": return <PdfCompare t={components.more} />
    case "pdfProtect": return <PdfPassword mode="protect" t={components.more} />
    case "pdfUnlock": return <PdfPassword mode="unlock" t={components.more} />
    case "ocr": return <Ocr t={components.more} />
  }
}

export default async function Page({ params }: Props) {
  const { lang, tool } = await params
  const { components } = await getDictionary(await getLocale(Promise.resolve({ lang })))
  const slug = tool as ExtraSlug

  return (
    <ToolPage params={params} slug={slug}>
      {render(extraTools[slug], components)}
    </ToolPage>
  )
}
