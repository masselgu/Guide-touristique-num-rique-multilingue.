import { hasLocale } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { routing } from "@/i18n/routing"
import type { Locale } from "@/lib/api"
import GuideApp from "@/components/guide-app"

export default async function LocaleHomePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const resolved: Locale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale
  setRequestLocale(resolved)
  return <GuideApp initialLocale={resolved} />
}
