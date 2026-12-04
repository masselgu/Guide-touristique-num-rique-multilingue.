"use client"

import { useEffect, useState } from "react"
import { featureCopy } from "@/lib/feature-copy"
import type { Locale } from "@/lib/api"

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [locale, setLocale] = useState<Locale>("fr")
  useEffect(() => {
    console.error("Maroc Guide route error")
    const stored = localStorage.getItem("maroc-locale")
    if (stored === "fr" || stored === "en" || stored === "ar") setLocale(stored)
  }, [])
  const text = featureCopy[locale]
  return <main className="not-found" dir={locale === "ar" ? "rtl" : "ltr"} role="alert"><p className="eyebrow">MAROC GUIDE</p><h1>{text.error}</h1><button className="primary-button" onClick={() => reset()}>{text.retry}</button></main>
}
