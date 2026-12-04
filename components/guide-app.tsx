"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { z } from "zod"
import { ArrowLeft, ArrowRight, Bookmark, Compass, Heart, Map as MapIcon, MapPin, Navigation, Search, Sparkles } from "lucide-react"
import { categories, cities, cityById, places, type Locale } from "@/lib/api"
import { cityBlur } from "@/lib/image-data"
import { formatDistance, withDistance } from "@/lib/geo.mjs"
import { readStored, writeStored } from "@/lib/storage"
import { hasPermission } from "@/lib/permissions"
import { useTheme } from "@/lib/preferences"
import { usePathname, useRouter } from "@/i18n/navigation"
import TravelToolkit from "./travel-toolkit"
import { toolkitCopy } from "@/lib/toolkit-copy"
import { homeCopy, regionNames } from "@/lib/home-copy"
import { categoryNames } from "@/lib/feature-copy"
import { ContributorWorkspace, EnhancedPlaceDetail, ItineraryPlanner, MyContributions, PracticalTips } from "./advanced-flows"
import { SearchPanel } from "./search-panel"
import { AdminAccessDenied, AdministratorConsole } from "./admin-console"
import { Header } from "./header"
import { CommandPalette } from "./command-palette"
import { LocationProvider, useLocation } from "./location-provider"
import { NearbySection, NearMeButton } from "./location-control"
import { Button, Dialog, EmptyState, FilterChip, SectionHeader, Skeleton, Toast } from "./ui/primitives"
import { Listbox } from "./ui/listbox"
import { CityCard, PlaceCard } from "./ui/travel-cards"
import frMessages from "@/messages/fr.json"
import enMessages from "@/messages/en.json"
import arMessages from "@/messages/ar.json"

const PlaceMap = dynamic(() => import("./place-map"), { ssr: false, loading: () => <Skeleton className="map-skeleton" /> })

const commonBundles: Record<Locale, Record<string, string>> = {
  fr: frMessages.common,
  en: enMessages.common,
  ar: arMessages.common,
}

type Role = "visitor" | "contributor" | "administrator"
const loginSchema = z.object({ email: z.email(), password: z.string().min(6).max(128) })
const searchFormSchema = z.object({ query: z.string().max(120), city: z.string().max(80) })
const footerFeedbackSchema = z.object({ email: z.email(), message: z.string().trim().min(4).max(500) })

/** Views that live at /{locale}?view=… (home, detail and admin have their own URL shapes). */
const QUERY_VIEWS = new Set(["search", "city", "map", "favorites", "itinerary", "toolkit", "login", "contribute", "contributions"])
const FILTER_KEYS = ["q", "city", "category", "budget", "duration", "sort", "radius", "free"]

function urlFor(locale: Locale, view: string, opts: { detail?: string; city?: string } = {}) {
  if (view === "admin") return `/${locale}/admin`
  if (view === "home") return `/${locale}`
  if (view === "detail" && opts.detail) return `/${locale}?${new URLSearchParams({ place: opts.detail })}`
  const params = new URLSearchParams({ view })
  if (view === "city" && opts.city) params.set("city", opts.city)
  return `/${locale}?${params}`
}

function Footer({ t, locale, setView, onNotify }: { t: Record<string, string>; locale: Locale; setView: (view: string) => void; onNotify: (message: string) => void }) {
  const ft = useTranslations("footer")
  const [creditsOpen, setCreditsOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const [contactError, setContactError] = useState("")

  const submitContact = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const parsed = footerFeedbackSchema.safeParse({
      email: String(form.get("email") || ""),
      message: String(form.get("message") || ""),
    })
    if (!parsed.success) {
      setContactError(ft("invalidFeedback"))
      return
    }
    const existing = readStored<Array<{ email: string; message: string; at: string }>>("maroc-footer-feedback", [])
    writeStored("maroc-footer-feedback", [{ ...parsed.data, at: new Date().toISOString() }, ...existing])
    setContactError("")
    setContactOpen(false)
    onNotify(ft("contactSaved"))
  }

  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="footer-branding">
          <a className="brand" href={`/${locale}`} onClick={(event) => { event.preventDefault(); setView("home") }}>
            <span className="brand-mark" aria-hidden="true">م</span><span>MAROC <i>GUIDE</i></span>
          </a>
          <small>{homeCopy[locale].footerTagline}</small>
        </div>
        <div className="footer-columns">
          <nav className="footer-col" aria-label={ft("discover")}>
            <p className="footer-col-title">{ft("discover")}</p>
            <Button variant="ghost" size="sm" onClick={() => setView("search")}>{t.browse}</Button>
            <Button variant="ghost" size="sm" onClick={() => setView("map")}>{t.map}</Button>
            <Button variant="ghost" size="sm" onClick={() => setView("itinerary")}>{t.itinerary}</Button>
            <Button variant="ghost" size="sm" onClick={() => setView("toolkit")}>{toolkitCopy[locale].tools}</Button>
          </nav>
          <div className="footer-col">
            <p className="footer-col-title">{ft("contributeSection")}</p>
            <Button variant="ghost" size="sm" onClick={() => setView("login")}>{t.login}</Button>
            <Button variant="ghost" size="sm" onClick={() => setView("favorites")}>{t.favorites}</Button>
          </div>
          <div className="footer-col">
            <p className="footer-col-title">{ft("about")}</p>
            <Button variant="ghost" size="sm" onClick={() => setCreditsOpen(true)}>{ft("credits")}</Button>
            <Button variant="ghost" size="sm" onClick={() => { setContactError(""); setContactOpen(true) }}>{ft("contact")}</Button>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span className="footer-tagline">{homeCopy[locale].footerDiscovery}</span>
      </div>

      <Dialog open={creditsOpen} title={ft("creditsTitle")} closeLabel={ft("close")} onOpenChange={setCreditsOpen}>
        <p className="muted">{ft("creditsBody")}</p>
        <ul className="credits-list">
          <li>{ft("creditsOsm")}</li>
          <li>{ft("creditsWeather")}</li>
          <li>{ft("creditsUnsplash")}</li>
          <li>Wikimedia Commons (CC BY / CC BY-SA / CC0 / PD): Schorle (Marrakech), Yair Haklai (Fès), Mark Fischer (Chefchaouen), Nabil Elminaoui (Casablanca), Alllexxxis (Rabat), Dahbi fatima zahrae (Essaouira), Travel4Brews (Tangier), Jerzy Strzelecki (Meknès), C messier (Ouarzazate), Csörföly D (Agadir).</li>
        </ul>
      </Dialog>

      <Dialog open={contactOpen} title={ft("contactTitle")} closeLabel={ft("close")} onOpenChange={setContactOpen}>
        <form className="proposal-form" onSubmit={submitContact}>
          <label>{ft("emailLabel")}<input name="email" type="email" required placeholder="vous@exemple.com" /></label>
          <label>{ft("messageLabel")}<textarea name="message" required minLength={4} rows={3} /></label>
          {contactError && <p className="form-error" role="alert">{contactError}</p>}
          <Button className="primary-button" type="submit">{ft("sendFeedback")}</Button>
        </form>
      </Dialog>
    </footer>
  )
}

function Home({ t, locale, setView, openCity, openSearch, openNearby, openPlace, saved, toggleSave, onNotify }: {
  t: Record<string, string>
  locale: Locale
  setView: (view: string) => void
  openCity: (id: string) => void
  openSearch: (filters?: { q?: string; city?: string; category?: string; sort?: string }) => void
  openNearby: () => void
  openPlace: (id: string) => void
  saved: string[]
  toggleSave: (id: string) => void
  onNotify: (message: string) => void
}) {
  const u = useTranslations("ui")
  const g = useTranslations("geo")
  const { position, nearestCity } = useLocation()
  const [term, setTerm] = useState("")
  const [selected, setSelected] = useState("")
  const copy = homeCopy[locale]
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = searchFormSchema.safeParse({ query: term, city: selected })
    if (!result.success) return
    openSearch({ q: result.data.query, city: result.data.city })
  }
  const cityDistances = useMemo(() => new Map(position ? withDistance(position, cities).map(({ item, km }) => [item.id, km]) : []), [position])
  const mustSee = useMemo(() => [...places].sort((a, b) => b.popularity - a.popularity).slice(0, 6), [])
  return (
    <>
      <section className="hero">
        <div className="hero-pattern" aria-hidden="true" />
        <div className="hero-copy">
          <div className="eyebrow light"><span className="eyebrow-line" />{copy.heroEyebrow}</div>
          <h1>{t.discover.split(",")[0]}<br /><em>{t.discover.includes(",") ? t.discover.split(",")[1] : ""}</em></h1>
          <p>{t.sub}</p>
          <form className="search-box" onSubmit={submit}>
            <label className="search-input"><Search aria-hidden="true" /><input value={term} onChange={(event) => setTerm(event.target.value)} placeholder={t.search} aria-label={t.search} /></label>
            <div className="city-input">
              <MapPin aria-hidden="true" />
              <Listbox
                value={selected}
                onChange={setSelected}
                ariaLabel={t.city}
                options={[{ value: "", label: t.city }, ...cities.map((city) => ({ value: city.id, label: locale === "ar" ? city.arabic : city.name }))]}
              />
            </div>
            <button className="search-submit" type="submit" aria-label={t.browse}><ArrowRight aria-hidden="true" className="flip-rtl" /></button>
          </form>
          <div className="hero-chips">
            <NearMeButton onReady={openNearby} className="on-dark" />
            {categories.slice(0, 4).map((category) => (
              <button key={category} type="button" className="hero-chip" onClick={() => openSearch({ category })}>{categoryNames[category][locale]}</button>
            ))}
          </div>
          <div className="hero-note"><span className="note-line" /> {copy.destinationsNote}</div>
        </div>
        <div className="hero-photo">
          <div className="arch">
            <Image src="/images/cities/marrakech.webp" alt={cityById("marrakech")?.imageAlt[locale] || copy.heroAlt} width={1200} height={800} priority sizes="(max-width: 900px) 90vw, 44vw" placeholder="blur" blurDataURL={cityBlur.marrakech} />
          </div>
          <div className="photo-caption"><span>01 / 10</span><strong>{copy.heroCaption}</strong></div>
        </div>
        <div className="hero-stamp" aria-hidden="true"><Compass /><span>{t.stamp}</span></div>
      </section>

      <section className="stats-strip" aria-label="Maroc Guide">
        <div><strong>{new Intl.NumberFormat(locale).format(cities.length)}</strong><span>{u("statCities")}</span></div>
        <div><strong>{new Intl.NumberFormat(locale).format(places.length)}</strong><span>{u("statPlaces")}</span></div>
        <div><strong>{new Intl.NumberFormat(locale).format(3)}</strong><span>{u("statLanguages")}</span></div>
      </section>

      <NearbySection t={t} locale={locale} saved={saved} toggleSave={toggleSave} openPlace={openPlace} openCity={openCity} onSeeAll={openNearby} />

      <section className="section city-section">
        <SectionHeader
          eyebrow={copy.cityEyebrow}
          title={t.explore}
          action={<button className="text-link" onClick={() => setView("search")}>{t.allPlaces}<ArrowRight size={17} className="flip-rtl" /></button>}
        />
        <div className="city-grid">
          {cities.map((city, index) => (
            <CityCard
              key={city.id}
              city={city}
              locale={locale}
              index={index}
              regionLabel={regionNames[city.region]?.[locale] || city.region}
              onOpen={() => openCity(city.id)}
              distanceKm={cityDistances.get(city.id)}
              isNearest={nearestCity?.city.id === city.id}
              nearestLabel={g("nearestCity")}
            />
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeader
          eyebrow={u("popularEyebrow")}
          title={u("popularTitle")}
          action={<button className="text-link" onClick={() => setView("search")}>{t.allPlaces}<ArrowRight size={17} className="flip-rtl" /></button>}
        />
        <div className="places-grid">
          {mustSee.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              locale={locale}
              onOpen={() => openPlace(place.id)}
              saved={saved.includes(place.id)}
              toggleSave={toggleSave}
              t={t}
              distanceKm={position ? withDistance(position, [place])[0].km : null}
              distanceLabel={(distance) => g("away", { distance })}
            />
          ))}
        </div>
      </section>

      <section className="section category-section">
        <SectionHeader eyebrow={copy.categoryEyebrow} title={t.category} />
        <div className="category-row">
          {categories.map((category, index) => (
            <FilterChip key={category} className={`category-chip cat-${category.toLowerCase()}`} onClick={() => openSearch({ category })}>
              <span className="category-number">0{index + 1}</span>
              <span>{categoryNames[category][locale]}</span>
              <ArrowRight size={16} className="flip-rtl" />
            </FilterChip>
          ))}
        </div>
      </section>

      <section className="plan-banner">
        <div className="plan-pattern" aria-hidden="true" />
        <div className="plan-icon"><Sparkles aria-hidden="true" /></div>
        <div><p className="eyebrow">{copy.planEyebrow}</p><h2>{t.plan}</h2><p>{t.planDesc}</p></div>
        <Button className="button-light" onClick={() => setView("itinerary")}>{t.plan}<ArrowRight size={16} className="flip-rtl" /></Button>
      </section>
      <PracticalTips locale={locale} />
      <Footer t={t} locale={locale} setView={setView} onNotify={onNotify} />
    </>
  )
}

function CityScreen({ city, locale, t, open, setView, openSearch, toggleSave, saved }: {
  city: string
  locale: Locale
  t: Record<string, string>
  open: (id: string) => void
  setView: (view: string) => void
  openSearch: (filters?: { q?: string; city?: string; category?: string; sort?: string }) => void
  toggleSave: (id: string) => void
  saved: string[]
}) {
  const g = useTranslations("geo")
  const { position } = useLocation()
  const data = cityById(city) || cities[0]
  const list = useMemo(() => {
    const inCity = places.filter((p) => p.city === data.id)
    return position ? withDistance(position, inCity) : inCity.map((item) => ({ item, km: null as number | null }))
  }, [data.id, position])
  const cityKm = position ? withDistance(position, [data])[0].km : null
  return (
    <>
      <section className="city-hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(10,14,34,.82),rgba(10,14,34,.15)),url(${data.image})` }}>
        <button className="back-link" onClick={() => setView("home")}><ArrowLeft size={16} className="flip-rtl" />{t.home}</button>
        <p className="eyebrow light">{regionNames[data.region]?.[locale] || data.region} · {t.countryUpper}</p>
        <h1>{locale === "ar" ? data.arabic : data.name}</h1>
        <p>{data.descriptions[locale]}</p>
        <div className="city-hero-actions">
          <button className="button-light" onClick={() => openSearch({ city: data.id })}>{t.allPlaces}<ArrowRight size={16} className="flip-rtl" /></button>
          {cityKm !== null && <span className="distance-chip on-dark"><Navigation size={13} aria-hidden="true" />{g("away", { distance: formatDistance(cityKm, locale) })}</span>}
        </div>
      </section>
      <section className="section">
        <div className="section-heading">
          <div><p className="eyebrow">{t.cityIntro}</p><h2>{t.popular}</h2></div>
          <span className="muted">{list.length} {t.places}</span>
        </div>
        <div className="places-grid">
          {list.map(({ item, km }) => <PlaceCard key={item.id} place={item} locale={locale} onOpen={() => open(item.id)} saved={saved.includes(item.id)} toggleSave={toggleSave} t={t} distanceKm={km} distanceLabel={(distance) => g("away", { distance })} />)}
        </div>
      </section>
      <section className="section map-section">
        <div className="section-heading"><div><p className="eyebrow">{t.cityMapEyebrow}</p><h2>{t.map}</h2></div></div>
        <PlaceMap items={list.map(({ item }) => item)} locale={locale} />
      </section>
      <section className="tip-card tip-banner">
        <p className="eyebrow">{t.tip}</p>
        <h2>{t.cityTipQuote}</h2>
        <p>{t.cityTipSub}</p>
      </section>
    </>
  )
}

function MapScreen({ t, locale, open }: { t: Record<string, string>; locale: Locale; open: (id: string) => void }) {
  const u = useTranslations("ui")
  const g = useTranslations("geo")
  const { position } = useLocation()
  const [category, setCategory] = useState("")
  const [focusId, setFocusId] = useState<string | undefined>()
  const filtered = useMemo(() => places.filter((p) => !category || p.category === category), [category])
  const closest = useMemo(() => (position ? withDistance(position, filtered).slice(0, 5) : []), [position, filtered])
  return (
    <div className="page-shell map-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">{t.mapEyebrow}</p>
          <h1>{t.map}</h1>
          <p className="muted">{filtered.length} {t.places}</p>
        </div>
      </div>
      <div className="chip-row" role="group" aria-label={`${t.category} — ${u("legend")}`}>
        <FilterChip selected={!category} onClick={() => setCategory("")}>{t.allPlaces}</FilterChip>
        {categories.map((c) => (
          <FilterChip key={c} className={`cat-${c.toLowerCase()} with-dot`} selected={category === c} onClick={() => setCategory(category === c ? "" : c)}>
            <span className="legend-dot" aria-hidden="true" />{categoryNames[c][locale]}
          </FilterChip>
        ))}
      </div>
      <div className={closest.length ? "map-layout has-list" : "map-layout"}>
        <PlaceMap items={filtered} locale={locale} focusId={focusId} />
        {closest.length > 0 && (
          <aside className="map-nearby" aria-label={g("closest")}>
            <h2>{g("closest")}</h2>
            <p className="muted small-print">{g("straightLine")}</p>
            <ol>
              {closest.map(({ item, km }) => (
                <li key={item.id}>
                  <button type="button" onClick={() => setFocusId(item.id)}>
                    <span className={`legend-dot cat-${item.category.toLowerCase()}`} aria-hidden="true" />
                    <span className="map-nearby-name">{item.name[locale]}<small>{locale === "ar" ? cityById(item.city)?.arabic : cityById(item.city)?.name}</small></span>
                    {km !== null && <span className="distance-chip">{formatDistance(km, locale)}</span>}
                  </button>
                  <button type="button" className="text-link" onClick={() => open(item.id)}>{t.viewPlace}<ArrowRight size={14} className="flip-rtl" /></button>
                </li>
              ))}
            </ol>
          </aside>
        )}
      </div>
      <p className="map-caption"><MapPin size={14} /> {filtered.length} · {t.mapCaption}</p>
    </div>
  )
}

function Favorites({ t, locale, saved, toggleSave, open, setView }: {
  t: Record<string, string>
  locale: Locale
  saved: string[]
  toggleSave: (id: string) => void
  open: (id: string) => void
  setView: (view: string) => void
}) {
  const g = useTranslations("geo")
  const { position } = useLocation()
  const list = useMemo(() => {
    const picked = places.filter((p) => saved.includes(p.id))
    return position ? withDistance(position, picked) : picked.map((item) => ({ item, km: null as number | null }))
  }, [saved, position])
  return (
    <div className="page-shell">
      <div className="page-heading">
        <div>
          <p className="eyebrow">{t.favorites}</p>
          <h1>{t.favorites}</h1>
          <p className="muted">{list.length} {t.places}</p>
        </div>
      </div>
      {list.length ? (
        <div className="places-grid">
          {list.map(({ item, km }) => <PlaceCard key={item.id} place={item} locale={locale} onOpen={() => open(item.id)} saved={true} toggleSave={toggleSave} t={t} distanceKm={km} distanceLabel={(distance) => g("away", { distance })} />)}
        </div>
      ) : (
        <Empty t={t} setView={setView} />
      )}
    </div>
  )
}

function Login({ t, setView }: { t: Record<string, string>; setView: (view: string) => void }) {
  const [register, setRegister] = useState(false)
  const [error, setError] = useState("")
  return (
    <div className="login-wrap">
      <form
        className="login-card"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          if (!loginSchema.safeParse({ email: String(f.get("email") || ""), password: String(f.get("password") || "") }).success) {
            setError(t.invalid)
            return
          }
          setError("")
          setView("home")
        }}
      >
        <span className="brand-mark large-mark">م</span>
        <p className="eyebrow">MAROC GUIDE</p>
        <h1>{t.loginTitle}</h1>
        <p className="muted">{register ? t.registerSub : t.loginSub}</p>
        <label>{t.email}<input name="email" type="email" required placeholder="vous@exemple.com" /></label>
        <label>{t.password}<input name="password" type="password" required minLength={6} placeholder="••••••••" /></label>
        {error && <p className="form-error">{error}</p>}
        <button className="primary-button" type="submit">{register ? t.register : t.login}</button>
        <button type="button" className="text-link center-link" onClick={() => setRegister(!register)}>{register ? t.login : t.register}</button>
        <p className="demo-note">{t.demoLoginNote}</p>
      </form>
    </div>
  )
}

function Empty({ t, setView }: { t: Record<string, string>; setView?: (view: string) => void }) {
  return (
    <EmptyState
      className="empty-state"
      title={t.empty}
      description={t.emptyHint}
      action={setView ? <Button className="primary-button" onClick={() => setView("search")}>{t.browse}<ArrowRight size={16} /></Button> : undefined}
    />
  )
}

type SearchFilters = { q?: string; city?: string; category?: string; sort?: string }

function GuideShell({ initialLocale = "fr", initialView }: { initialLocale?: Locale; initialView?: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const theme = useTheme()
  const { position, request } = useLocation()
  const locale = initialLocale
  const t = commonBundles[locale]
  const u = useTranslations("ui")
  const [view, setView] = useState(initialView || "home")
  const [previousView, setPreviousView] = useState("home")
  const [selectedCity, setSelectedCity] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("")
  const [query, setQuery] = useState("")
  const [searchSort, setSearchSort] = useState("")
  const [detail, setDetail] = useState("")
  const [role, setRole] = useState<Role>("visitor")
  const [saved, setSaved] = useState<string[]>([])
  const [initialPlaceId, setInitialPlaceId] = useState("")
  const [toastMessage, setToastMessage] = useState("")
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [searchSync, setSearchSync] = useState(0)
  const mainRef = useRef<HTMLElement>(null)
  const defaultTitle = useRef("")

  const updateRole = (next: Role) => {
    setRole(next)
    writeStored("maroc-demo-role", next)
  }

  /** Changes view, records a history entry, and resets scroll and focus like a real page load. */
  const commit = useCallback((nextView: string, url: string) => {
    setView(nextView)
    if (`${window.location.pathname}${window.location.search}` !== url) window.history.pushState({ mg: 1 }, "", url)
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
    window.requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }))
  }, [])

  const navigateView = useCallback((nextView: string) => {
    if (nextView === "detail" && view !== "detail") setPreviousView(view)
    commit(nextView, urlFor(locale, nextView, { city: selectedCity, detail }))
  }, [commit, locale, selectedCity, detail, view])

  const openPlace = useCallback((id: string) => {
    if (view !== "detail") setPreviousView(view)
    setDetail(id)
    commit("detail", urlFor(locale, "detail", { detail: id }))
  }, [commit, locale, view])

  const openCity = useCallback((id: string) => {
    setSelectedCity(id)
    commit("city", urlFor(locale, "city", { city: id }))
  }, [commit, locale])

  const openSearch = useCallback((filters: SearchFilters = {}) => {
    setQuery(filters.q ?? "")
    setSelectedCity(filters.city ?? "")
    setSelectedCategory(filters.category ?? "")
    setSearchSort(filters.sort ?? "")
    const params = new URLSearchParams({ view: "search" })
    if (filters.q) params.set("q", filters.q)
    if (filters.city) params.set("city", filters.city)
    if (filters.category) params.set("category", filters.category)
    if (filters.sort) params.set("sort", filters.sort)
    commit("search", `/${locale}?${params}`)
    setSearchSync((count) => count + 1)
  }, [commit, locale])

  const openNearby = useCallback(async () => {
    const found = position ?? (await request())
    if (found) openSearch({ sort: "distance" })
  }, [position, request, openSearch])

  /** Mirrors the address bar into app state (first load and browser Back/Forward). */
  const applyUrl = useCallback(() => {
    const params = new URLSearchParams(window.location.search)
    if (window.location.pathname.endsWith("/admin")) { setView("admin"); return }
    const place = params.get("place")
    if (place) { setDetail(place); setView("detail"); return }
    const requested = params.get("view")
    const hasFilters = FILTER_KEYS.some((key) => params.has(key))
    if ((requested && QUERY_VIEWS.has(requested)) || hasFilters) {
      const target = requested && QUERY_VIEWS.has(requested) ? requested : "search"
      if (target === "city") setSelectedCity(params.get("city") || "")
      if (target === "search") {
        setQuery(params.get("q") || "")
        setSelectedCity(params.get("city") || "")
        setSelectedCategory(params.get("category") || "")
        setSearchSort(params.get("sort") || "")
        setSearchSync((count) => count + 1)
      }
      setView(target)
      return
    }
    setView("home")
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr"
    writeStored("maroc-locale", locale)
  }, [locale])

  useEffect(() => {
    defaultTitle.current = document.title
    applyUrl()
    setSaved(readStored("maroc-favorites", []))
    setRole(readStored<Role>("maroc-demo-role", "visitor"))
    const onPopState = () => { applyUrl(); window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }) }
    const onOpen = (event: Event) => openPlace((event as CustomEvent<string>).detail)
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing = target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setPaletteOpen((open) => !open) }
      else if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) { event.preventDefault(); setPaletteOpen(true) }
    }
    window.addEventListener("popstate", onPopState)
    window.addEventListener("maroc:open-place", onOpen)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("popstate", onPopState)
      window.removeEventListener("maroc:open-place", onOpen)
      window.removeEventListener("keydown", onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A distinct title per view makes history entries and screen-reader announcements meaningful.
  useEffect(() => {
    if (!defaultTitle.current) return
    const labels: Record<string, string> = { search: t.browse, city: cityById(selectedCity)?.name ?? "", map: t.map, favorites: t.favorites, itinerary: t.itinerary, toolkit: toolkitCopy[locale].tools, login: t.login, contribute: t.contribute, contributions: t.mySubmissions, admin: t.admin }
    const label = view === "detail" ? places.find((p) => p.id === detail)?.name[locale] : labels[view]
    document.title = label ? `${label} · Maroc Guide` : defaultTitle.current
  }, [view, detail, selectedCity, locale, t])

  const localeChange = (next: Locale) => {
    writeStored("maroc-locale", next)
    router.replace(`${pathname}${window.location.search}`, { locale: next })
  }

  const toggleSave = (id: string) => {
    setSaved((current) => {
      const adding = !current.includes(id)
      const next = adding ? [...current, id] : current.filter((x) => x !== id)
      writeStored("maroc-favorites", next)
      setToastMessage(adding ? t.favoriteAdded : t.favoriteRemoved)
      return next
    })
  }

  const addItinerary = (id: string) => {
    setInitialPlaceId(id)
    navigateView("itinerary")
  }

  const goBackFromDetail = () => {
    if (window.history.state?.mg) window.history.back()
    else navigateView(previousView === "detail" ? "search" : previousView === "home" ? "search" : previousView)
  }

  const leaveAdmin = () => commit("home", `/${locale}`)
  const rtl = locale === "ar"
  const [maintenanceMode, setMaintenanceMode] = useState(false)
  useEffect(() => {
    const syncMaintenance = () => setMaintenanceMode(Boolean(readStored<{ settings?: { maintenanceMode?: boolean } } | null>("maroc-admin-v1", null)?.settings?.maintenanceMode))
    syncMaintenance()
    window.addEventListener("storage", syncMaintenance)
    return () => window.removeEventListener("storage", syncMaintenance)
  }, [view])

  const home = (
    <Home t={t} locale={locale} setView={navigateView} openCity={openCity} openSearch={openSearch} openNearby={openNearby} openPlace={openPlace} saved={saved} toggleSave={toggleSave} onNotify={setToastMessage} />
  )

  return (
    <div className="app" dir={rtl ? "rtl" : "ltr"}>
      <a className="skip-link" href="#main" onClick={(event) => { event.preventDefault(); mainRef.current?.focus() }}>{u("skip")}</a>
      <Header locale={locale} setLocale={localeChange} view={view} setView={navigateView} role={role} setRole={updateRole} t={t} savedCount={saved.length} onOpenSearch={() => setPaletteOpen(true)} />
      {maintenanceMode && view !== "admin" && <div className="maintenance-banner" role="status">{t.maintenanceBanner}</div>}
      <main id="main" ref={mainRef} tabIndex={-1}>
        {view === "home" ? home : view === "search" ? (
          <SearchPanel t={t} locale={locale} city={selectedCity} query={query} category={selectedCategory} initialSort={searchSort} syncKey={searchSync} setCategory={setSelectedCategory} setCity={setSelectedCity} setQuery={setQuery} open={openPlace} toggleSave={toggleSave} saved={saved} setView={navigateView} />
        ) : view === "city" ? (
          <CityScreen city={selectedCity} locale={locale} t={t} open={openPlace} setView={navigateView} openSearch={openSearch} toggleSave={toggleSave} saved={saved} />
        ) : view === "detail" ? (
          <EnhancedPlaceDetail id={detail} locale={locale} t={t} setView={navigateView} toggleSave={toggleSave} saved={saved} addItinerary={addItinerary} onBack={goBackFromDetail} onNotify={setToastMessage} />
        ) : view === "map" ? (
          <MapScreen t={t} locale={locale} open={openPlace} />
        ) : view === "itinerary" ? (
          <ItineraryPlanner t={t} locale={locale} initialPlaceId={initialPlaceId} />
        ) : view === "toolkit" ? (
          <TravelToolkit locale={locale} onNavigate={navigateView} onOpenPlace={openPlace} />
        ) : view === "favorites" ? (
          <Favorites t={t} locale={locale} saved={saved} toggleSave={toggleSave} open={openPlace} setView={navigateView} />
        ) : view === "login" ? (
          <Login t={t} setView={navigateView} />
        ) : view === "contribute" && hasPermission(role, "contributions", "create") ? (
          <ContributorWorkspace t={t} locale={locale} />
        ) : view === "contributions" && hasPermission(role, "contributions", "read") && role !== "visitor" ? (
          <MyContributions t={t} locale={locale} />
        ) : view === "admin" && role === "administrator" ? (
          <AdministratorConsole locale={locale} onHome={leaveAdmin} />
        ) : view === "admin" ? (
          <AdminAccessDenied locale={locale} onHome={leaveAdmin} />
        ) : home}
      </main>
      <nav className="mobile-dock" aria-label={t.browse}>
        <button type="button" aria-current={view === "home" ? "page" : undefined} onClick={() => navigateView("home")}><Compass /><span>{t.home}</span></button>
        <button type="button" aria-current={view === "search" ? "page" : undefined} onClick={() => navigateView("search")}><Search /><span>{t.browse}</span></button>
        <button type="button" aria-current={view === "map" ? "page" : undefined} onClick={() => navigateView("map")}><MapIcon /><span>{t.map}</span></button>
        <button type="button" aria-current={view === "favorites" ? "page" : undefined} onClick={() => navigateView("favorites")}><Heart /><span>{t.favorites}</span></button>
        <button type="button" aria-current={view === "itinerary" ? "page" : undefined} onClick={() => navigateView("itinerary")}><Bookmark /><span>{t.itinerary}</span></button>
      </nav>
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        locale={locale}
        t={t}
        toolsLabel={toolkitCopy[locale].tools}
        onNavigate={navigateView}
        onOpenPlace={openPlace}
        onOpenCity={openCity}
        onNearMe={openNearby}
        onLocale={localeChange}
        onTheme={theme.set}
      />
      <Toast message={toastMessage} onClose={() => setToastMessage("")} dismissLabel={t.dismiss} />
    </div>
  )
}

export default function GuideApp(props: { initialLocale?: Locale; initialView?: string }) {
  return (
    <LocationProvider>
      <GuideShell {...props} />
    </LocationProvider>
  )
}
