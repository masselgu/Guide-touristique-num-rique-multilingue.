"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { ArrowDownUp, Grid2X2, List, LocateFixed, MapPin, Search, X } from "lucide-react"
import { categories, cities, cityById, getPlaces, places, type Locale, type Place } from "@/lib/api"
import { categoryNames, featureCopy } from "@/lib/feature-copy"
import { formatDistance } from "@/lib/geo.mjs"
import { haversineKm } from "@/lib/itinerary.mjs"
import { readStored, writeStored } from "@/lib/storage"
import { useLocation } from "./location-provider"
import { FilterChip } from "./ui/primitives"
import { Listbox } from "./ui/listbox"
import { PlaceCard } from "./ui/travel-cards"

type SortKey = "popular" | "distance" | "price" | "duration"
const sortKeys: SortKey[] = ["popular", "distance", "price", "duration"]
const radiusOptions = [10, 25, 50, 100, 250]
const PAGE_SIZE = 9

type Props = {
  t: Record<string, string>
  locale: Locale
  city: string
  query: string
  category: string
  initialSort?: string
  syncKey?: number
  setCategory: (category: string) => void
  setCity: (city: string) => void
  setQuery: (query: string) => void
  open: (id: string) => void
  toggleSave: (id: string) => void
  saved: string[]
  setView: (view: string) => void
}

export function SearchPanel({ t, locale, city, query, category, initialSort, syncKey = 0, setCategory, setCity, setQuery, open, toggleSave, saved, setView }: Props) {
  const text = featureCopy[locale]
  const u = useTranslations("ui")
  const g = useTranslations("geo")
  const { position, request, status } = useLocation()
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale])

  const [budget, setBudget] = useState(1500)
  const [duration, setDuration] = useState(720)
  const [sort, setSort] = useState<SortKey>("popular")
  const [radius, setRadius] = useState(0)
  const [freeOnly, setFreeOnly] = useState(false)
  const [layout, setLayout] = useState<"grid" | "list">("grid")
  const [page, setPage] = useState(1)
  const [hydrated, setHydrated] = useState(false)
  const [results, setResults] = useState<Place[]>(places)
  const [loading, setLoading] = useState(false)
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const appliedSyncRef = useRef(-1)

  useEffect(() => setRecentSearches(readStored("maroc-recent-searches", [])), [])

  // Read the shareable URL on mount and whenever Back/Forward or openSearch updates it.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setQuery(params.get("q") || "")
    setCity(params.get("city") || "")
    setCategory(params.get("category") || "")
    setBudget(params.has("budget") ? Number(params.get("budget")) : 1500)
    setDuration(Number(params.get("duration")) || 720)
    const requested = params.get("sort") || (syncKey === 0 ? initialSort : "") || "popular"
    setSort(sortKeys.includes(requested as SortKey) ? (requested as SortKey) : requested === "nearby" ? "distance" : "popular")
    setRadius(Number(params.get("radius")) || 0)
    setFreeOnly(params.get("free") === "1")
    appliedSyncRef.current = syncKey
    setHydrated(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncKey])

  // Keep the URL in sync so any search can be bookmarked or shared.
  useEffect(() => {
    if (!hydrated || appliedSyncRef.current !== syncKey) return
    const params = new URLSearchParams({ view: "search" })
    if (query) params.set("q", query)
    if (city) params.set("city", city)
    if (category) params.set("category", category)
    if (budget < 1500) params.set("budget", String(budget))
    if (duration < 720) params.set("duration", String(duration))
    if (sort !== "popular") params.set("sort", sort)
    if (radius) params.set("radius", String(radius))
    if (freeOnly) params.set("free", "1")
    const nextSearch = `?${params.toString()}`
    if (window.location.search !== nextSearch) {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${nextSearch}`)
    }
  }, [hydrated, syncKey, query, city, category, budget, duration, sort, radius, freeOnly])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getPlaces({ city: city || undefined, category: category || undefined, query: query || undefined, budget })
      .then((items) => { if (!cancelled) setResults(items) })
      .finally(() => { if (!cancelled) setLoading(false) })
    setPage(1)
    return () => { cancelled = true }
  }, [city, category, query, budget])

  const selectedCity = cityById(city)
  // Distance is measured from the visitor when known, otherwise from the chosen city's centre.
  const origin = position ?? selectedCity ?? null
  const originLabel = position
    ? (position.source === "city" ? g("usingCity", { city: locale === "ar" ? cityById(position.cityId ?? "")?.arabic ?? "" : cityById(position.cityId ?? "")?.name ?? "" }) : g("fromYou"))
    : selectedCity ? g("fromCity", { city: locale === "ar" ? selectedCity.arabic : selectedCity.name }) : ""

  const decorated = useMemo(() => {
    const withKm = results
      .filter((place) => place.duration <= duration && (!freeOnly || place.price === 0))
      .map((place) => ({ place, km: origin ? haversineKm(origin, place) : null }))
    const inRadius = radius && position ? withKm.filter((item) => (item.km ?? Infinity) <= radius) : withKm
    return [...inRadius].sort((a, b) => {
      if (sort === "distance" && a.km !== null && b.km !== null) return a.km - b.km
      if (sort === "price") return a.place.price - b.place.price || b.place.popularity - a.place.popularity
      if (sort === "duration") return a.place.duration - b.place.duration || b.place.popularity - a.place.popularity
      return b.place.popularity - a.place.popularity
    })
  }, [results, duration, freeOnly, origin, radius, position, sort])

  const needsLocation = sort === "distance" && !origin
  const activeFilters = Boolean(query || city || category || freeOnly || radius || budget < 1500 || duration < 720 || sort !== "popular")
  const clear = () => { setQuery(""); setCity(""); setCategory(""); setBudget(1500); setDuration(720); setSort("popular"); setRadius(0); setFreeOnly(false); setPage(1) }
  const commitSearch = () => {
    const value = query.trim()
    if (!value) return
    const next = [value, ...recentSearches.filter((item) => item.toLocaleLowerCase() !== value.toLocaleLowerCase())].slice(0, 5)
    setRecentSearches(next)
    writeStored("maroc-recent-searches", next)
  }
  const chooseSort = (value: string) => {
    setSort(value as SortKey)
    if (value === "distance" && !position) void request()
  }
  const sortLabels: Record<SortKey, string> = { popular: u("sortPopular"), distance: u("sortDistance"), price: u("sortPriceAsc"), duration: u("sortDurationAsc") }
  const count = decorated.length
  const countLabel = count === 1 ? u("oneResult") : u("results", { count: number.format(count) })

  return (
    <div className="page-shell">
      <div className="page-heading">
        <div>
          <p className="eyebrow">{t.guideEyebrow}</p>
          <h1>{t.allPlaces}</h1>
          <p className="muted" aria-live="polite">{countLabel}{origin && sort === "distance" ? ` · ${originLabel}` : ""}</p>
        </div>
        <button className="outline-button" onClick={() => setView("map")}><MapPin size={17} />{t.map}</button>
      </div>

      <div className="search-query-row">
        <label className="filter-select grow">
          <Search aria-hidden="true" />
          <span className="sr-only">{text.searchPlaceholder}</span>
          <input
            aria-label={text.searchPlaceholder}
            list="maroc-place-suggestions"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229) commitSearch() }}
            onBlur={commitSearch}
            placeholder={text.searchPlaceholder}
          />
          {query && <button type="button" className="input-clear" aria-label={text.clearFilters} onClick={() => setQuery("")}><X size={15} /></button>}
          <datalist id="maroc-place-suggestions">
            {places.filter((place) => !query || `${place.name.fr} ${place.name.en} ${place.name.ar}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())).slice(0, 8).map((place) => <option key={place.id} value={place.name[locale]} />)}
          </datalist>
        </label>
        {activeFilters && <button className="outline-button" onClick={clear}><X size={15} />{u("clearFilters")}</button>}
      </div>

      {recentSearches.length > 0 && (
        <div className="recent-searches" aria-label={text.recentSearches}>
          <span>{text.recentSearches}:</span>
          {recentSearches.map((item) => <button className="outline-button small-button" key={item} onClick={() => { setQuery(item); setPage(1) }}>{item}</button>)}
          <button className="text-link" onClick={() => { setRecentSearches([]); writeStored("maroc-recent-searches", []) }}>{text.clearRecent}</button>
        </div>
      )}

      <div className="chip-row" role="group" aria-label={t.category}>
        <FilterChip selected={!category} onClick={() => setCategory("")}>{t.allPlaces}</FilterChip>
        {categories.map((item) => (
          <FilterChip key={item} selected={category === item} className={`cat-${item.toLowerCase()}`} onClick={() => setCategory(category === item ? "" : item)}>{categoryNames[item][locale]}</FilterChip>
        ))}
      </div>

      <div className="search-tools">
        <div className="filter-select"><MapPin aria-hidden="true" /><Listbox ariaLabel={t.city} value={city} onChange={setCity} options={[{ value: "", label: t.city }, ...cities.map((item) => ({ value: item.id, label: locale === "ar" ? item.arabic : item.name }))]} /></div>
        <label className="filter-select range-field"><span>{t.budget} · {number.format(budget)} MAD</span><input aria-label={t.budget} type="range" min="0" max="1500" step="50" value={budget} onChange={(event) => setBudget(Number(event.target.value))} /></label>
        <label className="filter-select range-field"><span>{t.duration} · {number.format(duration)} {t.minutes}</span><input aria-label={t.duration} type="range" min="30" max="720" step="30" value={duration} onChange={(event) => setDuration(Number(event.target.value))} /></label>
        <label className="filter-select check-field"><input type="checkbox" checked={freeOnly} onChange={(event) => setFreeOnly(event.target.checked)} /><span>{u("freeOnly")}</span></label>
        <div className="filter-select sort-select"><ArrowDownUp aria-hidden="true" /><Listbox ariaLabel={u("sortLabel")} value={sort} onChange={chooseSort} options={sortKeys.map((key) => ({ value: key, label: sortLabels[key] }))} /></div>
        <div className="toggle-view">
          <button aria-label={t.grid} aria-pressed={layout === "grid"} className={layout === "grid" ? "active" : ""} onClick={() => setLayout("grid")}><Grid2X2 /></button>
          <button aria-label={t.list} aria-pressed={layout === "list"} className={layout === "list" ? "active" : ""} onClick={() => setLayout("list")}><List /></button>
        </div>
      </div>

      {position ? (
        <div className="chip-row radius-row" role="group" aria-label={g("radius")}>
          <span className="chip-label"><LocateFixed size={15} aria-hidden="true" />{g("radius")}</span>
          <FilterChip selected={radius === 0} onClick={() => setRadius(0)}>{g("anyRadius")}</FilterChip>
          {radiusOptions.map((km) => <FilterChip key={km} selected={radius === km} onClick={() => setRadius(km)}>{formatDistance(km, locale)}</FilterChip>)}
        </div>
      ) : (
        <button type="button" className="locate-hint" disabled={status === "locating"} onClick={() => void request()}>
          <LocateFixed size={16} aria-hidden="true" />{needsLocation ? g("needLocation") : g("nearMe")}
        </button>
      )}

      {loading ? <div className="feature-status" role="status">{text.loading}</div> : count ? (
        <div className={layout === "grid" ? "places-grid" : "places-grid places-list-view"}>
          {decorated.slice(0, page * PAGE_SIZE).map(({ place, km }) => (
            <PlaceCard
              key={place.id}
              place={place}
              locale={locale}
              onOpen={() => open(place.id)}
              saved={saved.includes(place.id)}
              toggleSave={toggleSave}
              t={t}
              distanceKm={position ? km : null}
              distanceLabel={(distance) => g("away", { distance })}
            />
          ))}
        </div>
      ) : (
        <div className="feature-status" role="status">
          <p>{text.noResults}</p>
          {activeFilters && <button className="outline-button" onClick={clear}>{u("clearFilters")}</button>}
        </div>
      )}
      {!loading && page * PAGE_SIZE < count && <div className="feature-actions center"><button className="outline-button" onClick={() => setPage((current) => current + 1)}>{text.loadMore}</button></div>}
    </div>
  )
}
