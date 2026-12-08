"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowDownUp, ArrowLeft, ArrowRight, Bookmark, Car, Check, Clock3, Coins, Handshake, Heart, MapPin, MoonStar, Navigation, Printer, Search, Share2, Shirt, ShieldCheck, Sparkles, Wallet, X, type LucideIcon } from "lucide-react"
import { categories, cities, cityById, places, type Locale, type Place } from "@/lib/api"
import { placeBlur } from "@/lib/image-data"
import { categoryNames, featureCopy } from "@/lib/feature-copy"
import { haversineKm, nearestNeighborRoute, summarizeRoute } from "@/lib/itinerary.mjs"
import { formatDistance, googleDirectionsUrl, wazeUrl } from "@/lib/geo.mjs"
import { readStored, removeStored, writeStored } from "@/lib/storage"
import { useTranslations } from "next-intl"
import { Listbox } from "./ui/listbox"
import { Dialog } from "./ui/primitives"
import { useLocation } from "./location-provider"
import { z } from "zod"

const PlaceMap = dynamic(() => import("./place-map"), { ssr: false, loading: () => <div className="map-skeleton" aria-label="Map loading" /> })
const STORE_KEY = "maroc-contributions"
const contributionSchema = z.object({ name: z.string().trim().min(2).max(120), fr: z.string().trim().min(12).max(2000), en: z.string().max(2000), ar: z.string().max(2000), category: z.string().min(1), lat: z.number().finite().min(-90).max(90), lng: z.number().finite().min(-180).max(180) })
type Contribution = {
  id: string
  kind: "new" | "edit"
  status: "pending" | "approved" | "rejected"
  placeId?: string
  name: string
  city: string
  category: string
  descriptions: Record<Locale, string>
  lat: number
  lng: number
  comment?: string
  createdAt: string
}

function copy(locale: Locale) { return featureCopy[locale] }
function readContributions(): Contribution[] {
  const stored = readStored<Contribution[] | null>(STORE_KEY, null)
  if (stored) return stored
  return [
    { id: "sample-pending", kind: "new", status: "pending", name: "Jardin secret de la médina", city: "marrakech", category: "Activities", descriptions: { fr: "Un jardin paisible proposé par la communauté.", en: "A quiet garden suggested by the community.", ar: "حديقة هادئة اقترحها المجتمع." }, lat: 31.6295, lng: -7.9811, createdAt: "2026-10-01T09:00:00.000Z" },
    { id: "sample-approved", kind: "edit", placeId: "place-1", status: "approved", name: "Jardin Majorelle — horaires", city: "marrakech", category: "Activities", descriptions: { fr: "Précision proposée sur les horaires d’ouverture.", en: "Suggested update to opening hours.", ar: "تحديث مقترح لساعات العمل." }, lat: 31.641, lng: -8.003, createdAt: "2026-09-28T09:00:00.000Z" },
    { id: "sample-rejected", kind: "new", status: "rejected", name: "Point de vue du Rif", city: "chefchaouen", category: "Activities", descriptions: { fr: "Point de vue à vérifier avant publication.", en: "A viewpoint that needs verification.", ar: "نقطة مشاهدة تحتاج إلى التحقق." }, lat: 35.1688, lng: -5.2636, comment: "Merci d’ajouter une source vérifiable pour cet emplacement.", createdAt: "2026-09-22T09:00:00.000Z" },
  ]
}
function writeContributions(items: Contribution[]) { writeStored(STORE_KEY, items) }
function useContributions() {
  const [items, setItems] = useState<Contribution[]>([])
  useEffect(() => setItems(readContributions()), [])
  const update = (next: Contribution[]) => { setItems(next); writeContributions(next) }
  return [items, update] as const
}
function priceText(value: number, locale: Locale) { return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value) }
function decimalText(value: number, locale: Locale, digits = 1) { return new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value) }

export function ItineraryPlanner({ t, locale, initialPlaceId }: { t: Record<string, string>; locale: Locale; initialPlaceId?: string }) {
  const text = copy(locale)
  const u = useTranslations("ui")
  const { nearestCity } = useLocation()
  const [hours, setHours] = useState(5)
  const [budget, setBudget] = useState(300)
  const [city, setCity] = useState(() => places.find((place) => place.id === initialPlaceId)?.city || nearestCity?.city.id || cities[0].id)
  const [dialog, setDialog] = useState<null | { kind: "save" | "rename" | "delete"; tripId?: string; value: string }>(null)
  const [days, setDays] = useState(1)
  const [selected, setSelected] = useState<string[]>(initialPlaceId ? [initialPlaceId] : [])
  const [manualOrder, setManualOrder] = useState(false)
  const [saved, setSaved] = useState(false)
  const [savedTrips, setSavedTrips] = useState<Array<{ id: string; name?: string; city: string; days: number; hours: number; budget: number; ids: string[]; savedAt: string }>>([])
  const [notice, setNotice] = useState("")
  useEffect(() => setSavedTrips(readStored("maroc-itineraries", [])), [])
  const candidates = useMemo(() => places.filter((place) => place.city === city), [city])
  const suggestions = useMemo(() => candidates.filter((place) => place.city === city && place.duration <= hours * 60 && place.price <= budget).slice(0, 8), [candidates, city, hours, budget])
  const selectedPlaces = selected.map((id) => places.find((place) => place.id === id)).filter((place): place is Place => Boolean(place))
  const route = useMemo(() => manualOrder && selectedPlaces.length ? selectedPlaces : nearestNeighborRoute(selectedPlaces.length ? selectedPlaces : suggestions), [manualOrder, selectedPlaces, suggestions])
  const summary = summarizeRoute(route)
  const admissionCost = route.reduce((sum, place) => sum + place.price, 0)
  const visitMinutes = route.reduce((sum, place) => sum + place.duration, 0)
  const travelMinutes = summary.walkingMinutes
  const overTime = visitMinutes + travelMinutes > hours * 60 * days
  const overBudget = admissionCost > budget * days
  const groupedDays = Array.from({ length: days }, (_, index) => route.slice(Math.floor(route.length * index / days), Math.floor(route.length * (index + 1) / days)))
  const toggle = (id: string) => { setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]); setManualOrder(false); setSaved(false) }
  const build = () => { setSelected(suggestions.map((place) => place.id)); setManualOrder(false); setSaved(false) }
  const reorderStop = (fromId: string, toId: string) => { const next = [...route.map((place) => place.id)]; const from = next.indexOf(fromId); const to = next.indexOf(toId); if (from < 0 || to < 0) return; next.splice(from, 1); next.splice(to, 0, fromId); setSelected(next); setManualOrder(true); setSaved(false) }
  const itineraryCityName = locale === "ar" ? cityById(city)?.arabic || cityById(city)?.name : cityById(city)?.name
  const itineraryText = [
    `${t.itinerary} — ${itineraryCityName} · ${days} ${text.days}`,
    ...groupedDays.flatMap((day, dayIndex) => [`\n${text.dayPrefix} ${dayIndex + 1}`, ...day.map((place, index) => `${index + 1}. ${place.name[locale]} — ${place.duration} min, ${place.price} MAD`)]),
    `\n${text.distance}: ${decimalText(summary.distanceKm, locale)} km · ${text.walking}: ${summary.walkingMinutes} min · ${text.driving}: ${summary.drivingMinutes} min`,
  ].join("\n")
  const persistTrips = (next: typeof savedTrips) => { setSavedTrips(next); writeStored("maroc-itineraries", next) }
  const saveItinerary = () => setDialog({ kind: "save", value: `${itineraryCityName || city} · ${new Date().toLocaleDateString(locale)}` })
  const copyText = async () => { await navigator.clipboard.writeText(itineraryText); setNotice(text.copied) }
  const share = async () => {
    if (navigator.share) await navigator.share({ title: t.itinerary, text: itineraryText })
    else await copyText()
  }
  const shareWhatsApp = () => window.open(`https://wa.me/?text=${encodeURIComponent(itineraryText)}`, "_blank", "noopener,noreferrer")
  const duplicateTrip = (trip: (typeof savedTrips)[number]) => persistTrips([{ ...trip, id: `trip-${Date.now()}`, name: `${trip.name || trip.city} (${text.copySuffix})`, savedAt: new Date().toISOString() }, ...savedTrips])
  const renameTrip = (trip: (typeof savedTrips)[number]) => setDialog({ kind: "rename", tripId: trip.id, value: trip.name || trip.city })
  const deleteTrip = (trip: (typeof savedTrips)[number]) => setDialog({ kind: "delete", tripId: trip.id, value: "" })
  const submitDialog = (event: React.FormEvent) => {
    event.preventDefault()
    if (!dialog) return
    const name = dialog.value.trim()
    if (dialog.kind === "delete") persistTrips(savedTrips.filter((item) => item.id !== dialog.tripId))
    else {
      if (!name) return
      if (dialog.kind === "rename") persistTrips(savedTrips.map((item) => item.id === dialog.tripId ? { ...item, name } : item))
      else {
        persistTrips([{ id: `trip-${Date.now()}`, name, city, days, hours, budget, ids: route.map((place) => place.id), savedAt: new Date().toISOString() }, ...savedTrips])
        setSaved(true)
        setNotice(text.tripSaved)
      }
    }
    setDialog(null)
  }
  const loadTrip = (trip: (typeof savedTrips)[number]) => { setCity(trip.city); setDays(trip.days); setHours(trip.hours); setBudget(trip.budget); setSelected(trip.ids); setSaved(false) }
  return <div className="page-shell">
    <div className="page-heading"><div><p className="eyebrow">{t.tailoredEyebrow}</p><h1>{t.plan}</h1><p className="muted">{t.planDesc}</p></div></div>
    <div className="planner enhanced-planner"><div className="planner-controls">
      <div className="planner-field"><span>{t.chooseCity}</span><Listbox ariaLabel={t.chooseCity} value={city} onChange={(nextCity) => { setCity(nextCity); setSelected([]); setSaved(false) }} options={cities.map((item) => ({ value: item.id, label: locale === "ar" ? item.arabic : item.name }))} /></div>
      <div className="planner-field"><span>{text.days}</span><Listbox ariaLabel={text.days} value={String(days)} onChange={(val) => setDays(Number(val))} options={[1, 2, 3].map((value) => ({ value: String(value), label: String(value) }))} /></div>
      <label>{t.hoursAvailable}<span>{priceText(hours, locale)} h</span><input type="range" min="1" max="12" value={hours} onChange={(event) => setHours(Number(event.target.value))} /></label>
      <label>{t.budgetInput}<span>{priceText(budget, locale)} MAD</span><input type="range" min="0" max="1500" step="50" value={budget} onChange={(event) => setBudget(Number(event.target.value))} /></label>
      <button className="primary-button" onClick={build}><Sparkles size={17} />{t.build}</button>
      <p className="muted small-print">{text.travelEstimate}</p>
    </div><div className="planner-results">
      <div className="planner-title"><h2>{selected.length ? t.itinerary : text.suggestions}</h2><span className="eyebrow">{route.length} {text.stops}</span></div>
      {!route.length && <p className="feature-status">{text.noResults}</p>}
      {groupedDays.map((day, dayIndex) => day.length > 0 && <section className="itinerary-day" key={dayIndex}><h3>{text.dayPrefix} {dayIndex + 1}</h3>{day.map((place, index) => {
        const routeIndex = route.findIndex((item) => item.id === place.id)
        const leg = summary.legs[routeIndex - 1]
        return <div className="itinerary-item enhanced-itinerary-item" key={place.id} draggable={selected.includes(place.id)} onDragStart={(event) => event.dataTransfer.setData("text/plain", place.id)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); reorderStop(event.dataTransfer.getData("text/plain"), place.id) }}><span className="step-number">{String(index + 1).padStart(2, "0")}</span><Image src={place.images[0]} alt="" width={58} height={58} unoptimized /><div className="itinerary-info"><strong>{place.name[locale]}</strong><span>{place.duration} min · {priceText(place.price, locale)} MAD</span>{leg && <small>{text.distance}: {decimalText(leg.km, locale)} km</small>}</div><button aria-label={`${selected.includes(place.id) ? t.remove : t.add}: ${place.name[locale]}`} onClick={() => toggle(place.id)}>{selected.includes(place.id) ? <X size={16} /> : <Bookmark size={16} />}</button></div>
      })}</section>)}
      <div className="itinerary-total"><span>{t.total}</span><strong><Clock3 size={15} />{decimalText(visitMinutes / 60, locale)} h + {travelMinutes} min</strong><strong><Wallet size={15} />{priceText(admissionCost, locale)} MAD</strong></div>
      <div className="route-estimates"><span>{text.distance}: <strong>{decimalText(summary.distanceKm, locale)} km</strong></span><span>{text.walking}: <strong>{summary.walkingMinutes} min</strong></span><span>{text.driving}: <strong>{summary.drivingMinutes} min</strong></span></div>
      {route.length > 1 && <PlaceMap items={route} locale={locale} route />}
      {overTime && <p className="feature-warning" role="alert">{text.exceedTime}</p>}{overBudget && <p className="feature-warning" role="alert">{text.exceedBudget}</p>}
      <div className="feature-actions"><button className="primary-button" onClick={saveItinerary}><Bookmark size={16} />{saved ? t.approved : t.saveItinerary}</button><button className="outline-button" onClick={share}><Share2 size={16} />{text.shareText}</button><button className="outline-button" onClick={copyText}>{text.copyText}</button><button className="outline-button" onClick={shareWhatsApp}>{text.shareWhatsApp}</button><button className="outline-button" onClick={() => window.print()}><Printer size={16} />{text.print}</button></div>
      {notice && <p className="success-message" role="status">{notice}</p>}
    </div></div>
    <section className="contribution-section"><h2>{text.savedTrips}</h2>{savedTrips.length ? <div className="contribution-list">{savedTrips.map((trip) => <article className="timeline-card" key={trip.id}><div><strong>{trip.name || trip.city}</strong><span>{(locale === "ar" ? cityById(trip.city)?.arabic : cityById(trip.city)?.name) || trip.city} · {trip.ids.length} {text.stops}</span></div><div className="feature-actions"><button className="outline-button small-button" onClick={() => loadTrip(trip)}>{text.openTrip}</button><button className="outline-button small-button" onClick={() => renameTrip(trip)}>{text.renameTrip}</button><button className="outline-button small-button" onClick={() => duplicateTrip(trip)}>{text.duplicateTrip}</button><button className="reject-button" onClick={() => deleteTrip(trip)}>{text.deleteTrip}</button></div></article>)}</div> : <p className="feature-status">{t.empty}</p>}</section>
    <Dialog open={dialog !== null} title={dialog?.kind === "delete" ? text.deleteTrip : dialog?.kind === "rename" ? text.renameTrip : t.saveItinerary} closeLabel={text.close} onOpenChange={(next) => !next && setDialog(null)}>
      <form className="proposal-form" onSubmit={submitDialog}>
        {dialog?.kind === "delete" ? <p>{text.deleteTripConfirm}</p> : (
          <label>{u("tripNameLabel")}<input autoFocus required maxLength={80} value={dialog?.value ?? ""} onChange={(event) => setDialog((current) => current && { ...current, value: event.target.value })} /></label>
        )}
        <div className="feature-actions">
          <button type="button" className="outline-button" onClick={() => setDialog(null)}>{u("cancel")}</button>
          <button type="submit" className={dialog?.kind === "delete" ? "reject-button" : "primary-button"}>{dialog?.kind === "delete" ? u("delete") : u("save")}</button>
        </div>
      </form>
    </Dialog>
  </div>
}

export function PracticalTips({ locale }: { locale: Locale }) {
  const text = copy(locale)
  const tips: [LucideIcon, string, string][] = [
    [Handshake, text.tipBargainTitle, text.tipBargainBody], [Coins, text.tipTippingTitle, text.tipTippingBody],
    [Shirt, text.tipDressTitle, text.tipDressBody], [MoonStar, text.tipRamadanTitle, text.tipRamadanBody],
    [Car, text.tipTransportTitle, text.tipTransportBody], [ShieldCheck, text.tipSafetyTitle, text.tipSafetyBody],
  ]
  return <section className="section practical-tips"><div className="section-heading"><div><p className="eyebrow">MAROC GUIDE</p><h2>{text.tipsTitle}</h2></div></div><div className="tips-grid">{tips.map(([Icon, title, body]) => <article className="tip-card" key={title}><span className="tip-icon" aria-hidden="true"><Icon size={22} /></span><h3>{title}</h3><p>{body}</p></article>)}</div></section>
}

export function EnhancedPlaceDetail({ id, locale, t, setView, toggleSave, saved, addItinerary, onBack, onNotify }: { id: string; locale: Locale; t: Record<string, string>; setView: (view: string) => void; toggleSave: (id: string) => void; saved: string[]; addItinerary: (id: string) => void; onBack?: () => void; onNotify?: (message: string) => void }) {
  const text = copy(locale)
  const g = useTranslations("geo")
  const { position } = useLocation()
  const place = places.find((item) => item.id === id) || places[0]
  const distanceKm = position ? haversineKm(position, place) : null
  const [lightbox, setLightbox] = useState<number | null>(null)
  const lightboxRef = useRef<HTMLDivElement>(null)
  const touchStartX = useRef<number | null>(null)
  const [visited, setVisited] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [reportNotice, setReportNotice] = useState("")
  useEffect(() => { setVisited(readStored<string[]>("maroc-visited", []).includes(place.id)) }, [place.id])
  useEffect(() => {
    if (lightbox === null) return
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const frame = window.requestAnimationFrame(() => lightboxRef.current?.querySelector<HTMLElement>(".lightbox-close")?.focus())
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setLightbox(null); return }
      if (event.key === "ArrowLeft") {
        event.preventDefault()
        setLightbox((current) => current === null ? null : (current + (locale === "ar" ? 1 : place.images.length - 1)) % place.images.length)
        return
      }
      if (event.key === "ArrowRight") {
        event.preventDefault()
        setLightbox((current) => current === null ? null : (current + (locale === "ar" ? place.images.length - 1 : 1)) % place.images.length)
        return
      }
      if (event.key !== "Tab" || !lightboxRef.current) return
      const focusable = Array.from(lightboxRef.current.querySelectorAll<HTMLElement>("button:not([disabled])"))
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener("keydown", onKeyDown)
      previousFocus?.focus?.()
    }
  }, [lightbox !== null, locale, place.images.length])
  const toggleVisited = () => { const next = readStored<string[]>("maroc-visited", []); const updated = next.includes(place.id) ? next.filter((item) => item !== place.id) : [...next, place.id]; writeStored("maroc-visited", updated); setVisited(updated.includes(place.id)) }
  const submitReport = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); const form = new FormData(event.currentTarget); const reports = readStored<Array<{ placeId: string; message: string; createdAt: string }>>("maroc-place-reports", []); writeStored("maroc-place-reports", [{ placeId: place.id, message: String(form.get("report") || ""), createdAt: new Date().toISOString() }, ...reports]); setReporting(false); setReportNotice(text.reportSaved) }
  const city = cityById(place.city)
  const related = places.filter((item) => item.id !== place.id && item.city === place.city).slice(0, 3)
  const share = async () => {
    const sharedUrl = new URL(window.location.href)
    sharedUrl.search = new URLSearchParams({ place: place.id, lang: locale }).toString()
    const url = sharedUrl.toString()
    if (navigator.share) await navigator.share({ title: place.name[locale], url })
    else {
      await navigator.clipboard.writeText(url)
      onNotify?.(t.linkCopied || "Link copied")
    }
  }
  return <div className="page-shell detail-page"><button className="back-link dark-back" onClick={() => onBack ? onBack() : setView("search")}><ArrowLeft size={16} className="flip-rtl" />{onBack ? (t.back || t.allPlaces) : t.allPlaces}</button>
    <div className="detail-gallery">{place.images.map((image, index) => {
      const blur = placeBlur[`${place.id}-${index === 0 ? "a" : "b"}`]
      const isLocal = image.startsWith("/images/")
      return <button className="gallery-image-button" type="button" key={image} onClick={() => setLightbox(index)} aria-label={`${text.openPhoto} ${index + 1}`}><Image className={index === 0 ? "gallery-main" : ""} src={image} alt={place.imageAlts?.[index]?.[locale] || (index === 0 ? place.name[locale] : `${place.name[locale]} — ${text.related}`)} width={index === 0 ? 900 : 480} height={index === 0 ? 560 : 280} placeholder={isLocal && blur ? "blur" : "empty"} blurDataURL={isLocal ? blur : undefined} unoptimized={!isLocal} /></button>
    })}</div>
    {lightbox !== null && <div ref={lightboxRef} className="lightbox-overlay" role="dialog" aria-modal="true" aria-label={text.gallery} onTouchStart={(event) => { touchStartX.current = event.changedTouches[0]?.clientX ?? null }} onTouchEnd={(event) => { const end = event.changedTouches[0]?.clientX; if (touchStartX.current === null || end === undefined) return; const delta = end - touchStartX.current; if (Math.abs(delta) > 45) setLightbox((current) => current === null ? null : (current + (delta < 0 ? 1 : place.images.length - 1)) % place.images.length); touchStartX.current = null }} onClick={() => setLightbox(null)}><button type="button" className="lightbox-close" onClick={() => setLightbox(null)} aria-label={text.close}><X size={20} aria-hidden="true" /></button><button type="button" className="lightbox-arrow" aria-label={text.previousPhoto} onClick={(event) => { event.stopPropagation(); setLightbox((lightbox + place.images.length - 1) % place.images.length) }}>‹</button><Image src={place.images[lightbox]} alt={place.imageAlts?.[lightbox]?.[locale] || place.name[locale]} width={1200} height={800} unoptimized onClick={(event) => event.stopPropagation()} /><button type="button" className="lightbox-arrow" aria-label={text.nextPhoto} onClick={(event) => { event.stopPropagation(); setLightbox((lightbox + 1) % place.images.length) }}>›</button></div>}
    <div className="detail-layout"><div><p className="eyebrow">{categoryNames[place.category][locale]} · {locale === "ar" ? city?.arabic : city?.name}</p><h1>{place.name[locale]}</h1><p className="detail-description">{place.description[locale]}</p>
      <h3>{text.bestTime}</h3><p>{place.hours} · {text.morningVisit}</p>
      <div className="practical-grid"><div><Clock3 /><span>{t.hours}</span><strong>{place.hours}</strong></div><div><Wallet /><span>{t.price}</span><strong>{place.price === 0 ? t.free : `${priceText(place.price, locale)} MAD`}</strong></div><div><Clock3 /><span>{t.duration}</span><strong>{priceText(place.duration, locale)} {t.minutes}</strong></div><div><MapPin /><span>{t.city}</span><strong>{locale === "ar" ? city?.arabic : city?.name}</strong></div></div>
      <h3>{text.related}</h3><div className="related-list">{related.map((item) => <button className="related-place" key={item.id} onClick={() => window.dispatchEvent(new CustomEvent("maroc:open-place", { detail: item.id }))}><Image src={item.images[0]} alt="" width={64} height={64} unoptimized /><span>{item.name[locale]}</span><ArrowRight size={16} /></button>)}</div>
      <h3>{t.map}</h3><PlaceMap items={[place]} locale={locale} />
    </div><aside className="detail-aside"><p className="eyebrow">{t.prepareVisitEyebrow}</p><button className="primary-button" onClick={() => addItinerary(place.id)}><Bookmark size={17} />{t.add}</button><button className="outline-button full-button" onClick={() => toggleSave(place.id)}><Heart size={17} />{saved.includes(place.id) ? t.favorites : t.save}</button><button className="outline-button full-button" onClick={share}><Share2 size={17} />{text.sharePlace}</button><button className="outline-button full-button" aria-pressed={visited} onClick={toggleVisited}>{visited ? text.visited : text.markVisited}</button><button className="text-link" onClick={() => setReporting((value) => !value)}>{text.reportProblem}</button>{reporting && <form className="proposal-form" onSubmit={submitReport}><label>{text.reportProblem}<textarea name="report" required minLength={8} /></label><button className="primary-button" type="submit">{text.sendReport}</button></form>}{reportNotice && <p className="success-message" role="status">{reportNotice}</p>}<div className="aside-directions">{distanceKm !== null && <p className="aside-distance"><Navigation size={16} aria-hidden="true" /><strong>{formatDistance(distanceKm, locale)}</strong><span>{g("fromYou")}</span></p>}<a className="outline-button full-button" href={googleDirectionsUrl(place, position)} target="_blank" rel="noopener noreferrer"><Navigation size={17} aria-hidden="true" />{g("directions")}</a><a className="text-link" href={wazeUrl(place)} target="_blank" rel="noopener noreferrer">{g("waze")}</a></div><p className="aside-note">{text.travelEstimate}</p></aside></div>
  </div>
}

export function ContributorWorkspace({ t, locale }: { t: Record<string, string>; locale: Locale }) {
  const text = copy(locale)
  const g = useTranslations("geo")
  const { request: requestLocation } = useLocation()
  const formRef = useRef<HTMLFormElement>(null)
  const [items, updateItems] = useContributions()
  const [kind, setKind] = useState<"new" | "edit">("new")
  const [placeId, setPlaceId] = useState(places[0].id)
  const selectedPlace = places.find((place) => place.id === placeId) || places[0]
  const [city, setCity] = useState(selectedPlace.city)
  const cityPlaces = places.filter((place) => place.city === city)
  const center = cityById(city)
  const [location, setLocation] = useState({ lat: selectedPlace.lat, lng: selectedPlace.lng })
  const [message, setMessage] = useState("")
  const [photoUrl, setPhotoUrl] = useState("")
  const [photoError, setPhotoError] = useState("")
  const [locating, setLocating] = useState(false)
  const [locatingError, setLocatingError] = useState("")
  const locateMe = async () => {
    setLocating(true)
    setLocatingError("")
    const found = await requestLocation()
    setLocating(false)
    if (!found) {
      setLocatingError(g("denied"))
      return
    }
    const point = { lat: found.lat, lng: found.lng }
    setLocation(point)
    writeStored("maroc-contribution-draft", { fields: formRef.current ? Object.fromEntries(new FormData(formRef.current).entries()) : {}, location: point })
  }
  useEffect(() => {
    const draft = readStored<{ fields?: Record<string, string>; location?: { lat: number; lng: number } } | null>("maroc-contribution-draft", null)
    if (!draft) return
    if (draft.location) setLocation(draft.location)
    if (draft.fields?.city && cities.some((item) => item.id === draft.fields?.city)) setCity(draft.fields.city)
    for (const [name, value] of Object.entries(draft.fields || {})) {
      const field = formRef.current?.elements.namedItem(name)
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) field.value = value
    }
  }, [])
  const defaults = kind === "edit" ? selectedPlace : undefined
  useEffect(() => {
    if (kind === "edit") { setCity(selectedPlace.city); setLocation({ lat: selectedPlace.lat, lng: selectedPlace.lng }) }
  }, [kind, selectedPlace])
  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl) }, [photoUrl])
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const validation = contributionSchema.safeParse({ name: String(form.get("name") || ""), fr: String(form.get("fr") || ""), en: String(form.get("en") || ""), ar: String(form.get("ar") || ""), category: String(form.get("category") || ""), lat: location.lat, lng: location.lng })
    if (!validation.success) { setMessage(t.invalid); return }
    const { name, fr, en, ar, category } = validation.data
    const contribution: Contribution = {
      id: `submission-${Date.now()}`, kind, placeId: kind === "edit" ? placeId : undefined, status: "pending", name,
      city, category, descriptions: { fr, en, ar },
      lat: location.lat, lng: location.lng, createdAt: new Date().toISOString(),
    }
    updateItems([contribution, ...items])
    setMessage(t.created)
    removeStored("maroc-contribution-draft")
    event.currentTarget.reset()
    setPhotoUrl("")
  }
  return <div className="page-shell form-page"><div className="page-heading"><div><p className="eyebrow">{t.contributeEyebrow}</p><h1>{t.contribute}</h1><p className="muted">{t.contributeSubtitle || t.contributeEyebrow}</p></div></div>
    <form ref={formRef} key={`${kind}-${placeId}`} className="proposal-form" onInput={(event) => { const form = event.currentTarget; writeStored("maroc-contribution-draft", { fields: Object.fromEntries(new FormData(form).entries()), location }) }} onSubmit={submit}>
      <label>{text.proposeEdit}<select value={kind} onChange={(event) => setKind(event.target.value as "new" | "edit")}><option value="new">{text.newPlace}</option><option value="edit">{text.proposeEdit}</option></select></label>
      {kind === "edit" && <label>{text.existingPlace}<select value={placeId} onChange={(event) => setPlaceId(event.target.value)}>{places.map((place) => <option key={place.id} value={place.id}>{place.name[locale]}</option>)}</select></label>}
      <label>{t.name}<input required name="name" defaultValue={defaults?.name[locale]} /></label>
      <div className="form-row"><label>{t.chooseCity}<select required name="city" value={city} onChange={(event) => { const nextCity = event.target.value; setCity(nextCity); const nextCenter = cityById(nextCity); if (nextCenter) setLocation({ lat: nextCenter.lat, lng: nextCenter.lng }) }}>{cities.map((item) => <option key={item.id} value={item.id}>{locale === "ar" ? item.arabic : item.name}</option>)}</select></label>
        <label>{t.category}<select required name="category" defaultValue={defaults?.category || "Monuments"}>{categories.map((item) => <option key={item} value={item}>{categoryNames[item][locale]}</option>)}</select></label></div>
      <label>{t.description} · {text.langFr}<textarea name="fr" required minLength={12} rows={3} defaultValue={defaults?.description.fr} /></label>
      <label>{t.description} · {text.langEn}<textarea name="en" rows={3} defaultValue={defaults?.description.en} /></label>
      <label>{t.description} · {text.langAr}<textarea name="ar" rows={3} dir="rtl" defaultValue={defaults?.description.ar} /></label>
      <div className="location-picker-row"><label>{text.pickLocation}<span className="muted">{text.selectedLocation}: {location.lat.toFixed(5)}, {location.lng.toFixed(5)}</span></label><button type="button" className="outline-button small-button" disabled={locating} onClick={() => void locateMe()}><MapPin size={15} />{locating ? g("locating") : text.locateMe}</button></div>
      {locatingError && <p className="form-error" role="alert">{locatingError}</p>}
      <PlaceMap items={cityPlaces} locale={locale} selection={location} onLocationSelect={(point) => { setLocation(point); writeStored("maroc-contribution-draft", { fields: formRef.current ? Object.fromEntries(new FormData(formRef.current).entries()) : {}, location: point }) }} center={center ? [center.lat, center.lng] : undefined} />
      <label className="upload-box"><MapPin />{t.upload}<input className="sr-only" type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) { setPhotoError(text.photoLimit); return } setPhotoError(""); setPhotoUrl(URL.createObjectURL(file)) }} /></label>
      {photoError && <p className="form-error" role="alert">{photoError}</p>}{photoUrl && <Image className="upload-preview" src={photoUrl} alt={locale === "ar" ? "معاينة الصورة المحددة" : locale === "fr" ? "Aperçu de la photo sélectionnée" : "Selected photo preview"} width={720} height={400} unoptimized />}
      {message && <p className={message === t.created ? "success-message" : "form-error"} role="status">{message}</p>}<button className="primary-button" type="submit">{t.send}<ArrowRight size={17} /></button>
    </form>
    <section className="contribution-section"><h2>{t.mySubmissions}</h2>{items.length ? items.map((item) => <ContributionTimeline key={item.id} item={item} locale={locale} />) : <p className="feature-status">{t.empty}</p>}</section>
  </div>
}

function ContributionTimeline({ item, locale }: { item: Contribution; locale: Locale }) {
  const text = copy(locale)
  const cityName = (locale === "ar" ? cityById(item.city)?.arabic : cityById(item.city)?.name) || item.city
  return <article className="timeline-card"><div><strong>{item.name}</strong><span>{cityName} · {item.kind === "edit" ? text.proposeEdit : text.newPlace}</span></div>
    <ol className="status-timeline" aria-label={text.contributionTimeline}><li className="complete">{text.proposed}</li><li className={item.status === "pending" ? "current" : "complete"}>{text.review}</li><li className={item.status === "approved" || item.status === "rejected" ? `current ${item.status}` : ""}>{item.status === "approved" ? "✓" : item.status === "rejected" ? "×" : "…"} {item.status === "approved" ? text.statusApproved : item.status === "rejected" ? text.statusRejected : text.statusPending}</li></ol>
    {item.comment && <p className="muted">{item.comment}</p>}</article>
}

export function MyContributions({ t, locale }: { t: Record<string, string>; locale: Locale }) {
  const [items] = useContributions()
  return <div className="page-shell"><div className="page-heading"><div><p className="eyebrow">{t.contributionsEyebrow}</p><h1>{t.mySubmissions}</h1></div></div>{items.length ? <div className="contribution-list">{items.map((item) => <ContributionTimeline key={item.id} item={item} locale={locale} />)}</div> : <p className="feature-status">{t.empty}</p>}</div>
}

export function ModerationDashboard({ t, locale }: { t: Record<string, string>; locale: Locale }) {
  const text = copy(locale)
  const [items, updateItems] = useContributions()
  const [tab, setTab] = useState<"queue" | "places" | "users">("queue")
  const [selectedId, setSelectedId] = useState("")
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [comment, setComment] = useState("")
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("all")
  const [sort, setSort] = useState("newest")
  const selected = items.find((item) => item.id === selectedId)
  const filtered = useMemo(() => items.filter((item) => (status === "all" || item.status === status) && `${item.name} ${cityById(item.city)?.name || ""}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())).sort((a, b) => sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : sort === "name-asc" ? a.name.localeCompare(b.name) : sort === "name-desc" ? b.name.localeCompare(a.name) : b.createdAt.localeCompare(a.createdAt)), [items, search, sort, status])
  const directoryRows = useMemo((): Array<[string, string, string]> => {
    const rows: Array<[string, string, string]> = tab === "places"
      ? places.map((place) => [place.name[locale], cityById(place.city)?.name || "", categoryNames[place.category][locale]])
      : [["Amine El Fassi", "amine@example.com", t.contributor], ["Lina Benali", "lina@example.com", t.visitor], ["Youssef Alaoui", "youssef@example.com", t.administrator]]
    return rows.filter((row) => row.join(" ").toLocaleLowerCase().includes(search.toLocaleLowerCase())).sort((a, b) => sort === "name-desc" || sort === "oldest" ? b[0].localeCompare(a[0]) : a[0].localeCompare(b[0]))
  }, [tab, locale, search, sort, t])
  const decide = (decision: "approved" | "rejected") => {
    if (!selected) return
    if (decision === "rejected" && !comment.trim()) { setError(text.requiredComment); return }
    updateItems(items.map((item) => item.id === selected.id ? { ...item, status: decision, comment: comment.trim() } : item))
    setSelectedId(""); setComment(""); setError("")
  }
  const bulkDecide = (decision: "approved" | "rejected") => {
    const bulkComment = decision === "rejected" ? window.prompt(text.rejectReason, "")?.trim() || "" : ""
    if (decision === "rejected" && !bulkComment) { setError(text.requiredComment); return }
    updateItems(items.map((item) => selectedIds.includes(item.id) && item.status === "pending" ? { ...item, status: decision, comment: bulkComment } : item))
    setSelectedIds([]); setError("")
  }
  return <div className="page-shell"><div className="page-heading"><div><p className="eyebrow">ESPACE ÉQUIPE</p><h1>{t.admin}</h1><p className="muted">{t.moderation}</p></div></div>
    <div className="admin-stats"><div><span>{t.moderation}</span><strong>{items.filter((item) => item.status === "pending").length}</strong></div><div><span>{t.allPlaces}</span><strong>{places.length}</strong></div><div><span>{t.users}</span><strong>3</strong></div></div>
    <div className="admin-tabs">{([["queue", t.moderation], ["places", t.allPlaces], ["users", t.users]] as const).map(([key, label]) => <button className={tab === key ? "active" : ""} onClick={() => { setTab(key); setSelectedId("") }} key={key}>{label}</button>)}</div>
    <div className="admin-filters"><label className="filter-select"><Search /><input aria-label={text.adminSearch} placeholder={text.adminSearch} value={search} onChange={(event) => setSearch(event.target.value)} /></label>{tab === "queue" && <label className="filter-select"><select aria-label={text.statusFilter} value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">{text.statusFilter}</option><option value="pending">{t.pending}</option><option value="approved">{t.approved}</option><option value="rejected">{t.rejected}</option></select></label>}<label className="filter-select"><ArrowDownUp /><select aria-label={t.sort} value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">{text.newest}</option><option value="oldest">{text.oldest}</option><option value="name-asc">{text.nameAsc}</option><option value="name-desc">{text.nameDesc}</option></select></label></div>
    {tab === "queue" && selectedIds.length > 0 && <div className="feature-actions"><span>{selectedIds.length} {text.selectedCount}</span><button className="primary-button" onClick={() => bulkDecide("approved")}>{t.approve}</button><button className="reject-button" onClick={() => bulkDecide("rejected")}>{t.reject}</button><button className="text-link" onClick={() => setSelectedIds([])}>{text.clearSelection}</button></div>}
    {selected ? <section className="review-detail"><button className="text-link" onClick={() => { setSelectedId(""); setComment("") }}><ArrowRight />{text.backHome}</button><h2>{selected.name}</h2><div className="compare-grid"><article><h3>{text.currentData}</h3>{selected.placeId ? <><p>{places.find((place) => place.id === selected.placeId)?.name[locale]}</p><p>{places.find((place) => place.id === selected.placeId)?.description[locale]}</p><p>{places.find((place) => place.id === selected.placeId)?.category}</p></> : <p>{text.noCurrentData}</p>}</article><article><h3>{text.compare}</h3><p><strong>{selected.name}</strong></p><p>{selected.descriptions[locale] || selected.descriptions.fr}</p><p>{categoryNames[selected.category][locale]} · {locale === "ar" ? cityById(selected.city)?.arabic : cityById(selected.city)?.name}</p><p>{selected.lat.toFixed(5)}, {selected.lng.toFixed(5)}</p></article></div><label>{text.reason}<textarea value={comment} onChange={(event) => { setComment(event.target.value); setError("") }} placeholder={text.rejectReason} /></label>{error && <p className="form-error" role="alert">{error}</p>}<div className="feature-actions"><button className="primary-button" onClick={() => decide("approved")}><Check />{t.approve}</button><button className="reject-button" onClick={() => decide("rejected")}><X />{t.reject}</button></div></section> : tab === "queue" ? <div className="admin-table" role="table" aria-label={t.moderation}>{filtered.map((item) => <div className="moderation-row" role="row" key={item.id}><label className="admin-select"><input type="checkbox" aria-label={`${text.selectItem}: ${item.name}`} checked={selectedIds.includes(item.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} />{text.selectItem}</label><div><strong>{item.name}</strong><span>{cityById(item.city)?.name} · {new Intl.DateTimeFormat(locale).format(new Date(item.createdAt))}</span></div><span className={`status ${item.status}`}>{item.status === "pending" ? t.pending : item.status === "approved" ? t.approved : t.rejected}</span><button className="outline-button small-button" onClick={() => setSelectedId(item.id)}>{text.compare}</button></div>)}{filtered.length === 0 && <p className="feature-status">{text.noResults}</p>}</div> : <div className="admin-table" role="table" aria-label={tab === "places" ? t.allPlaces : t.users}>{directoryRows.map((row, index) => <div className="moderation-row" role="row" key={index}><div><strong>{row[0]}</strong><span>{row[1]}</span></div><span className="status approved">{row[2]}</span></div>)}</div>}
  </div>
}

export function GuideNotFound({ locale: initialLocale }: { locale: Locale }) {
  const [locale, setLocale] = useState(initialLocale)
  useEffect(() => {
    const stored = readStored<Locale | null>("maroc-locale", null)
    if (stored === "fr" || stored === "en" || stored === "ar") setLocale(stored)
  }, [])
  const text = copy(locale)
  return <main className="not-found" dir={locale === "ar" ? "rtl" : "ltr"}><p className="eyebrow">404</p><h1>{text.notFound}</h1><a className="primary-button" href="/">{text.backHome}</a></main>
}
