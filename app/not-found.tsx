import Script from "next/script"
import { GuideNotFound } from "@/components/advanced-flows"
import { themeInitScript } from "@/lib/theme-script"
import "./globals.css"
import "./site.css"
import "./admin.css"

export default function RootNotFound() {
  return (
    <html lang="fr" dir="ltr" suppressHydrationWarning>
      <body className="antialiased">
        <Script id="theme-init-404" strategy="beforeInteractive">{themeInitScript}</Script>
        <GuideNotFound locale="fr" />
      </body>
    </html>
  )
}
