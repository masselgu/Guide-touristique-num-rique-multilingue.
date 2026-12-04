"use client"

import { useCallback, useEffect, useState } from "react"
import { readStored, writeStored } from "./storage"

export type ThemeChoice = "system" | "light" | "dark"
export const THEME_KEY = "maroc-theme"
const THEME_EVENT = "maroc:theme-change"

export function readTheme(): ThemeChoice {
  const stored = readStored<ThemeChoice | null>(THEME_KEY, null)
  if (stored === "light" || stored === "dark" || stored === "system") return stored
  // Migrate the former "dark mode" accessibility checkbox.
  return readStored("maroc-a11y-dark", false) ? "dark" : "system"
}

export function applyTheme(choice: ThemeChoice) {
  const root = document.documentElement
  if (choice === "system") root.removeAttribute("data-theme")
  else root.setAttribute("data-theme", choice)
}

export function resolveTheme(choice: ThemeChoice): "light" | "dark" {
  if (choice !== "system") return choice
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>("system")
  const [resolved, setResolved] = useState<"light" | "dark">("light")

  useEffect(() => {
    const sync = () => {
      const next = readTheme()
      applyTheme(next)
      setChoice(next)
      setResolved(resolveTheme(next))
    }
    sync()
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    window.addEventListener(THEME_EVENT, sync)
    media.addEventListener("change", sync)
    return () => {
      window.removeEventListener(THEME_EVENT, sync)
      media.removeEventListener("change", sync)
    }
  }, [])

  const set = useCallback((next: ThemeChoice) => {
    writeStored(THEME_KEY, next)
    window.dispatchEvent(new Event(THEME_EVENT))
  }, [])

  /** Cycles light → dark → system so one button covers every case. */
  const cycle = useCallback(() => set(choice === "light" ? "dark" : choice === "dark" ? "system" : "light"), [choice, set])

  return { choice, resolved, set, cycle }
}
