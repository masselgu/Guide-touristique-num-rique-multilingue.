import type { Metadata, Viewport } from "next"
import Script from "next/script"
import { Analytics } from "@vercel/analytics/next"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getMessages, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"
import { routing } from "@/i18n/routing"
import { themeInitScript } from "@/lib/theme-script"
import "../globals.css"
import "../site.css"
import "../admin.css"

const metaByLocale = {
  fr: {
    title: "Maroc Guide — Le Maroc, à votre façon",
    description: "Explorez les villes, les lieux et les expériences du Maroc avec Maroc Guide, votre carnet de voyage multilingue.",
    ogLocale: "fr_MA",
  },
  en: {
    title: "Maroc Guide — Morocco, your way",
    description: "Explore Moroccan cities, places, and practical travel tips with Maroc Guide, your multilingual travel journal.",
    ogLocale: "en_US",
  },
  ar: {
    title: "دليل المغرب — المغرب، على طريقتك",
    description: "اكتشف مدن المغرب وأماكنه وتجاربه السياحية مع دليل المغرب متعدد اللغات.",
    ogLocale: "ar_MA",
  },
} as const

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale
  const copy = metaByLocale[resolved]
  return {
    metadataBase: new URL(process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"),
    title: copy.title,
    manifest: "/manifest.webmanifest",
    description: copy.description,
    alternates: {
      canonical: `/${resolved}`,
      languages: {
        fr: "/fr",
        en: "/en",
        ar: "/ar",
      },
    },
    openGraph: {
      title: copy.title,
      description: copy.description,
      type: "website",
      locale: copy.ogLocale,
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: copy.title }],
    },
    robots: { index: true, follow: true },
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/icon-light-32x32.png", media: "(prefers-color-scheme: light)" },
        { url: "/icon-dark-32x32.png", media: "(prefers-color-scheme: dark)" },
      ],
      apple: "/apple-icon.png",
    },
  }
}

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf7f0" },
    { media: "(prefers-color-scheme: dark)", color: "#0e131b" },
  ],
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }

  setRequestLocale(locale)
  const messages = await getMessages()
  const dir = locale === "ar" ? "rtl" : "ltr"

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500;1,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <Script id="theme-init" strategy="beforeInteractive">{themeInitScript}</Script>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
