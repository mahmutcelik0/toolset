import { getDictionary } from "@/lib/i18n/dictionary"
import { alternates } from "@/lib/i18n/config"
import { getLocale, social, type LangProps } from "@/lib/i18n/metadata"
import { CONTACT_EMAIL, type INFO_PAGES } from "@/lib/site"

type Slug = (typeof INFO_PAGES)[number]

export const infoMetadata = (slug: Slug) => async ({ params }: LangProps) => {
  const lang = await getLocale(params)
  const page = (await getDictionary(lang)).legal[slug]
  const title = `${page.title} | toolsetapp`
  return { title: page.title, description: page.description, alternates: alternates(lang, `/${slug}`), ...social(lang, `/${slug}`, title, page.description) }
}

// Metindeki adresler tıklanabilir olsun
const linked = (text: string) =>
  text.split(/(https:\/\/[^\s,;]*[^\s,;.])/).map((part, i) => (i % 2 ? <a key={i} href={part} className="text-primary underline" rel="noreferrer" target="_blank">{part}</a> : part))

export default async function InfoPage({ params, slug }: LangProps & { slug: Slug }) {
  const { legal } = await getDictionary(await getLocale(params))
  const page = legal[slug]

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <h1 className="font-heading text-3xl font-bold">{page.title}</h1>
      {page.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-2">
          <h2 className="font-heading text-lg font-semibold">{section.heading}</h2>
          {section.body.map((text) => <p key={text} className="text-muted-foreground">{linked(text)}</p>)}
        </section>
      ))}
      {(slug === "contact" || slug === "privacy") && (
        <p>{legal.email}: <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary underline">{CONTACT_EMAIL}</a></p>
      )}
      {(slug === "privacy" || slug === "terms") && <p className="text-xs text-muted-foreground">{legal.updated}</p>}
    </main>
  )
}
