"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { Compass, Heart, Languages, LocateFixed, Map as MapIcon, MapPin, Monitor, Moon, Route, Search, Sun, Wrench, type LucideIcon } from "lucide-react"
import { cities, normalizeSearchText, places, type Locale } from "@/lib/api"
import { categoryNames } from "@/lib/feature-copy"
import { regionNames } from "@/lib/home-copy"
import type { ThemeChoice } from "@/lib/preferences"

type Entry = { id: string; group: "pages" | "cities" | "places" | "actions"; label: string; hint?: string; icon: LucideIcon; keywords: string; run: () => void }

type Props = {
  open: boolean
  onClose: () => void
  locale: Locale
  t: Record<string, string>
  toolsLabel: string
  onNavigate: (view: string) => void
  onOpenPlace: (id: string) => void
  onOpenCity: (id: string) => void
  onNearMe: () => void
  onLocale: (locale: Locale) => void
  onTheme: (theme: ThemeChoice) => void
}

const groupOrder = ["pages", "actions", "cities", "places"] as const

export function CommandPalette({ open, onClose, locale, t, toolsLabel, onNavigate, onOpenPlace, onOpenCity, onNearMe, onLocale, onTheme }: Props) {
  const u = useTranslations("ui")
  const g = useTranslations("geo")
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const id = useId()

  const entries = useMemo<Entry[]>(() => {
    const done = (fn: () => void) => () => { onClose(); fn() }
    const page = (view: string, label: string, icon: LucideIcon): Entry => ({ id: `page-${view}`, group: "pages", label, icon, keywords: label, run: done(() => onNavigate(view)) })
    const action = (key: string, label: string, icon: LucideIcon, fn: () => void): Entry => ({ id: `action-${key}`, group: "actions", label, icon, keywords: label, run: done(fn) })
    return [
      page("home", t.home, Compass),
      page("search", t.browse, Search),
      page("map", t.map, MapIcon),
      page("favorites", t.favorites, Heart),
      page("itinerary", t.itinerary, Route),
      page("toolkit", toolsLabel, Wrench),
      action("near", g("nearMe"), LocateFixed, onNearMe),
      action("light", `${u("theme")}: ${u("themeLight")}`, Sun, () => onTheme("light")),
      action("dark", `${u("theme")}: ${u("themeDark")}`, Moon, () => onTheme("dark")),
      action("system", `${u("theme")}: ${u("themeSystem")}`, Monitor, () => onTheme("system")),
      action("fr", "Français", Languages, () => onLocale("fr")),
      action("en", "English", Languages, () => onLocale("en")),
      action("ar", "العربية", Languages, () => onLocale("ar")),
      ...cities.map<Entry>((city) => ({
        id: `city-${city.id}`, group: "cities", label: locale === "ar" ? city.arabic : city.name, hint: regionNames[city.region]?.[locale] || city.region, icon: MapPin,
        keywords: `${city.name} ${city.arabic} ${city.region}`, run: done(() => onOpenCity(city.id)),
      })),
      ...places.map<Entry>((place) => {
        const city = cities.find((item) => item.id === place.city)
        return {
          id: `place-${place.id}`, group: "places", label: place.name[locale], hint: `${categoryNames[place.category][locale]} · ${locale === "ar" ? city?.arabic : city?.name}`, icon: MapPin,
          keywords: `${Object.values(place.name).join(" ")} ${place.category} ${city?.name} ${city?.arabic}`, run: done(() => onOpenPlace(place.id)),
        }
      }),
    ]
  }, [locale, t, toolsLabel, u, g, onClose, onNavigate, onNearMe, onTheme, onLocale, onOpenCity, onOpenPlace])

  const results = useMemo(() => {
    const tokens = normalizeSearchText(query).split(/\s+/).filter(Boolean)
    const matched = tokens.length ? entries.filter((entry) => { const hay = normalizeSearchText(entry.keywords); return tokens.every((token) => hay.includes(token)) }) : entries.filter((entry) => entry.group === "pages" || entry.group === "actions")
    // With no query, keep the list short and useful.
    const limited = tokens.length ? matched.slice(0, 30) : matched.filter((entry) => !entry.id.startsWith("action-fr") && !entry.id.startsWith("action-en") && !entry.id.startsWith("action-ar")).slice(0, 8)
    return groupOrder.flatMap((group) => limited.filter((entry) => entry.group === group))
  }, [entries, query])

  useEffect(() => {
    if (!open) return
    setQuery("")
    setActive(0)
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus())
    const lock = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.cancelAnimationFrame(frame)
      document.body.style.overflow = lock
      previous?.focus?.()
    }
  }, [open])

  useEffect(() => { setActive(0) }, [query])
  useEffect(() => { listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" }) }, [active])

  if (!open) return null

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") { event.preventDefault(); onClose() }
    else if (event.key === "ArrowDown") { event.preventDefault(); setActive((value) => Math.min(value + 1, results.length - 1)) }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((value) => Math.max(value - 1, 0)) }
    else if (event.key === "Home") { event.preventDefault(); setActive(0) }
    else if (event.key === "End") { event.preventDefault(); setActive(results.length - 1) }
    else if (event.key === "Enter" && !event.nativeEvent.isComposing) { event.preventDefault(); results[active]?.run() }
    else if (event.key === "Tab") event.preventDefault()
  }

  const groupLabel = (group: Entry["group"]) => ({ pages: u("groupPages"), cities: u("groupCities"), places: u("groupPlaces"), actions: u("groupActions") })[group]
  let lastGroup = ""

  return (
    <div className="palette-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={u("commandTitle")} onKeyDown={onKeyDown}>
        <div className="palette-input">
          <Search size={18} aria-hidden="true" />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={results[active] ? `${id}-${results[active].id}` : undefined}
            aria-autocomplete="list"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={u("commandPlaceholder")}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>Esc</kbd>
        </div>
        <ul className="palette-list" id={`${id}-list`} role="listbox" aria-label={u("commandTitle")} ref={listRef}>
          {results.map((entry, index) => {
            const header = entry.group !== lastGroup
            lastGroup = entry.group
            const Icon = entry.icon
            return (
              <li key={entry.id} role="presentation">
                {header && <p className="palette-group" aria-hidden="true">{groupLabel(entry.group)}</p>}
                <div
                  id={`${id}-${entry.id}`}
                  data-index={index}
                  role="option"
                  aria-selected={index === active}
                  className={`palette-item${index === active ? " is-active" : ""}`}
                  onMouseMove={() => setActive(index)}
                  onClick={entry.run}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{entry.label}</span>
                  {entry.hint && <small>{entry.hint}</small>}
                </div>
              </li>
            )
          })}
          {!results.length && <li className="palette-empty" role="presentation">{u("noMatches", { query })}</li>}
        </ul>
        <p className="palette-hint">{u("commandHint")}</p>
      </div>
    </div>
  )
}
