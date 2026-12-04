"use client"

import { useCallback, useId, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { ArrowRight, LocateFixed, Loader2, MapPin, MapPinOff, Navigation, ShieldCheck, X } from "lucide-react"
import { cities, places, type Locale } from "@/lib/api"
import { formatDistance, nearestItems } from "@/lib/geo.mjs"
import { useLocation, type LocationStatus } from "./location-provider"
import { useDismiss } from "./ui/use-dismiss"
import { PlaceCard } from "./ui/travel-cards"

const errorKey: Partial<Record<LocationStatus, "denied" | "unavailable" | "unsupported">> = {
  denied: "denied",
  unavailable: "unavailable",
  unsupported: "unsupported",
}

function cityName(id: string | undefined, locale: Locale) {
  const city = cities.find((item) => item.id === id)
  return city ? (locale === "ar" ? city.arabic : city.name) : ""
}

/** Header pill: one tap to locate, with a popover to refresh, stop, or choose a city instead. */
export function LocationMenu({ locale }: { locale: Locale }) {
  const t = useTranslations("geo")
  const { status, position, nearestCity, request, chooseCity, clear } = useLocation()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)

  const ready = status === "ready" && position
  const locating = status === "locating"
  const label = ready
    ? t("nearCity", { city: cityName(position.source === "city" ? position.cityId : nearestCity?.city.id, locale) })
    : locating ? t("locating") : t("locate")
  const error = errorKey[status]

  return (
    <div className="loc-menu" ref={ref}>
      <button
        type="button"
        className={`loc-pill${ready ? " is-on" : ""}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        {locating ? <Loader2 className="spin" size={16} aria-hidden="true" /> : error ? <MapPinOff size={16} aria-hidden="true" /> : <LocateFixed size={16} aria-hidden="true" />}
        <span className="loc-pill-label">{label}</span>
      </button>
      {open && (
        <div className="popover loc-popover" id={panelId} role="group" aria-label={t("nearMe")}>
          <div className="popover-head">
            <h2>{t("nearMe")}</h2>
            <button type="button" className="popover-close" aria-label={t("stop")} onClick={close}><X size={16} /></button>
          </div>
          {ready ? (
            <p className="loc-state">
              <MapPin size={16} aria-hidden="true" />
              <span>
                <strong>{t("on")}</strong>
                <small>
                  {position.source === "city"
                    ? t("usingCity", { city: cityName(position.cityId, locale) })
                    : position.accuracy ? t("accuracy", { meters: new Intl.NumberFormat(locale).format(position.accuracy) }) : ""}
                </small>
              </span>
            </p>
          ) : (
            <button type="button" className="primary-button full-button" disabled={locating} onClick={() => void request()}>
              {locating ? <Loader2 className="spin" size={16} aria-hidden="true" /> : <LocateFixed size={16} aria-hidden="true" />}
              {locating ? t("locating") : t("locate")}
            </button>
          )}
          {error && <p className="loc-error" role="alert">{t(error)}</p>}
          <label className="loc-city">
            <span>{t("pickCityHelp")}</span>
            <select value={position?.source === "city" ? position.cityId : ""} onChange={(event) => event.target.value && chooseCity(event.target.value)}>
              <option value="">{t("pickCity")}</option>
              {cities.map((city) => <option key={city.id} value={city.id}>{locale === "ar" ? city.arabic : city.name}</option>)}
            </select>
          </label>
          {ready && (
            <div className="loc-actions">
              {position.source === "device" && <button type="button" className="outline-button small-button" onClick={() => void request()}><LocateFixed size={14} aria-hidden="true" />{t("refresh")}</button>}
              <button type="button" className="text-link" onClick={() => { clear(); close() }}>{t("stop")}</button>
            </div>
          )}
          <p className="loc-privacy"><ShieldCheck size={14} aria-hidden="true" />{t("privacy")}</p>
        </div>
      )}
    </div>
  )
}

/** "Near me" call to action. Locates first when needed, then hands control to the caller. */
export function NearMeButton({ onReady, className = "" }: { onReady: () => void; className?: string }) {
  const t = useTranslations("geo")
  const { status, position, request } = useLocation()
  const locating = status === "locating"
  const go = async () => {
    if (position) { onReady(); return }
    const found = await request()
    if (found) onReady()
  }
  return (
    <button type="button" className={`near-me-button ${className}`.trim()} disabled={locating} onClick={() => void go()}>
      {locating ? <Loader2 className="spin" size={17} aria-hidden="true" /> : <Navigation size={17} aria-hidden="true" />}
      {locating ? t("locating") : t("nearMe")}
    </button>
  )
}

type NearbyProps = {
  t: Record<string, string>
  locale: Locale
  saved: string[]
  toggleSave: (id: string) => void
  openPlace: (id: string) => void
  openCity: (id: string) => void
  onSeeAll: () => void
}

/** Home section: nearest city and nearest places, or a prompt to enable location. */
export function NearbySection({ t, locale, saved, toggleSave, openPlace, openCity, onSeeAll }: NearbyProps) {
  const g = useTranslations("geo")
  const { status, position, nearestCity, kmFromMorocco, request } = useLocation()
  const error = errorKey[status]

  if (!position) {
    return (
      <section className="section nearby-section">
        <div className="nearby-prompt">
          <span className="nearby-icon" aria-hidden="true"><Navigation size={26} /></span>
          <div>
            <p className="eyebrow">{g("nearbyEyebrow")}</p>
            <h2>{g("nearbyTitle")}</h2>
            <p className="muted">{g("nearbyPrompt")}</p>
            {error && <p className="loc-error" role="alert">{g(error)}</p>}
          </div>
          <NearMeButton onReady={onSeeAll} />
        </div>
      </section>
    )
  }

  const closest = nearestItems(position, places, 4)
  const abroad = kmFromMorocco !== null && kmFromMorocco > 900
  return (
    <section className="section nearby-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{g("nearbyEyebrow")}</p>
          <h2>{g("nearbyTitle")}</h2>
          <p className="muted">{g("straightLine")}</p>
        </div>
        <button className="text-link" onClick={onSeeAll}>{g("closest")}<ArrowRight size={17} aria-hidden="true" className="flip-rtl" /></button>
      </div>
      {nearestCity && (
        <button className="nearest-city" type="button" onClick={() => openCity(nearestCity.city.id)}>
          <span className="nearby-icon" aria-hidden="true"><MapPin size={22} /></span>
          <span>
            <small>{g("nearestCity")}</small>
            <strong>{locale === "ar" ? nearestCity.city.arabic : nearestCity.city.name}</strong>
          </span>
          <span className="nearest-city-distance">{formatDistance(nearestCity.km, locale)}</span>
          <span className="nearest-city-cta">{g("exploreCity", { city: locale === "ar" ? nearestCity.city.arabic : nearestCity.city.name })}<ArrowRight size={16} aria-hidden="true" className="flip-rtl" /></span>
        </button>
      )}
      {abroad && <p className="loc-notice" role="status">{g("abroad", { distance: formatDistance(kmFromMorocco ?? 0, locale) })}</p>}
      <div className="places-grid">
        {closest.map(({ item, km }) => (
          <PlaceCard
            key={item.id}
            place={item}
            locale={locale}
            onOpen={() => openPlace(item.id)}
            saved={saved.includes(item.id)}
            toggleSave={toggleSave}
            t={t}
            distanceKm={km}
            distanceLabel={(distance) => g("away", { distance })}
          />
        ))}
      </div>
    </section>
  )
}
