import { getLocale } from "next-intl/server"
import { GuideNotFound } from "@/components/advanced-flows"
import type { Locale } from "@/lib/api"

export default async function LocaleNotFound() {
  const locale = (await getLocale()) as Locale
  return <GuideNotFound locale={locale} />
}
