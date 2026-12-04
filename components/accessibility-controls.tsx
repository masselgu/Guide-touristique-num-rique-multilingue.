"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { Monitor, Moon, Sun, Type } from "lucide-react"
import type { Locale } from "@/lib/api"
import { useTheme, type ThemeChoice } from "@/lib/preferences"
import { readStored, writeStored } from "@/lib/storage"
import { useDismiss } from "./ui/use-dismiss"

const preferenceKeys = ["contrast", "motion"] as const
type Preference = (typeof preferenceKeys)[number]
type Preferences = Record<Preference, boolean>

const themeOptions: Array<{ value: ThemeChoice; icon: typeof Sun; label: "themeSystem" | "themeLight" | "themeDark" }> = [
  { value: "system", icon: Monitor, label: "themeSystem" },
  { value: "light", icon: Sun, label: "themeLight" },
  { value: "dark", icon: Moon, label: "themeDark" },
]

/** Display settings: theme, text size, contrast and motion. All choices persist and apply before first paint. */
export function AccessibilityControls({ locale }: { locale: Locale }) {
  const t = useTranslations("a11y")
  const u = useTranslations("ui")
  const theme = useTheme()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)
  const [preferences, setPreferences] = useState<Preferences>({ contrast: false, motion: false })
  const [fontSize, setFontSize] = useState("100")

  useEffect(() => {
    const sync = () => {
      const next = Object.fromEntries(preferenceKeys.map((key) => [key, readStored(`maroc-a11y-${key}`, false)])) as Preferences
      const size = readStored("maroc-font-size", "100")
      setPreferences(next)
      setFontSize(size)
      preferenceKeys.forEach((key) => document.documentElement.classList.toggle(`a11y-${key}`, next[key]))
      document.documentElement.style.fontSize = size === "100" ? "" : `${size}%`
    }
    sync()
    window.addEventListener("maroc:a11y-change", sync)
    return () => window.removeEventListener("maroc:a11y-change", sync)
  }, [])

  const updatePreference = (key: Preference, checked: boolean) => {
    setPreferences((current) => ({ ...current, [key]: checked }))
    writeStored(`maroc-a11y-${key}`, checked)
    document.documentElement.classList.toggle(`a11y-${key}`, checked)
    window.dispatchEvent(new Event("maroc:a11y-change"))
  }

  const updateFontSize = (value: string) => {
    setFontSize(value)
    writeStored("maroc-font-size", value)
    document.documentElement.style.fontSize = value === "100" ? "" : `${value}%`
    window.dispatchEvent(new Event("maroc:a11y-change"))
  }

  return (
    <div className="menu-anchor" ref={ref} dir={locale === "ar" ? "rtl" : "ltr"}>
      <button type="button" className="icon-button" aria-expanded={open} aria-label={t("close")} onClick={() => setOpen((value) => !value)}>
        <Type size={18} aria-hidden="true" />
      </button>
      {open && (
        <div className="popover a11y-popover" role="group" aria-label={t("title")}>
          <h2>{t("title")}</h2>
          <div className="a11y-field">
            <span id="theme-label">{u("theme")}</span>
            <div className="segmented" role="radiogroup" aria-labelledby="theme-label">
              {themeOptions.map(({ value, icon: Icon, label }) => (
                <button key={value} type="button" role="radio" aria-checked={theme.choice === value} className={theme.choice === value ? "is-active" : ""} onClick={() => theme.set(value)}>
                  <Icon size={15} aria-hidden="true" />{u(label)}
                </button>
              ))}
            </div>
          </div>
          <label className="a11y-field">
            <span>{t("textSize")}</span>
            <select value={fontSize} onChange={(event) => updateFontSize(event.target.value)}>
              <option value="100">100%</option>
              <option value="112">112%</option>
              <option value="125">125%</option>
            </select>
          </label>
          {preferenceKeys.map((key) => (
            <label className="a11y-toggle" key={key}>
              <input type="checkbox" checked={preferences[key]} onChange={(event) => updatePreference(key, event.target.checked)} />
              <span>{t(key)}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
