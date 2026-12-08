import type { Metadata } from "next"
import { hasLocale } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { routing } from "@/i18n/routing"
import type { Locale } from "@/lib/api"
import GuideApp from "@/components/guide-app"

export const metadata: Metadata = {
  title: "Administration | Maroc Guide",
  description: "Demo administration workspace for Maroc Guide.",
  robots: { index: false, follow: false },
}

export default async function LocaleAdminPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const resolved: Locale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale
  setRequestLocale(resolved)
  return <GuideApp initialLocale={resolved} initialView="admin" />
}
