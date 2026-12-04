"use client"

import Image from "next/image"
import { Clock3, Heart, MapPin, Navigation, Wallet } from "lucide-react"
import { cityById, type City, type Locale, type Place } from "@/lib/api"
import { cityBlur, placeBlur } from "@/lib/image-data"
import { categoryNames } from "@/lib/feature-copy"
import { formatDistance } from "@/lib/geo.mjs"

type PlaceCardProps = {
  place: Place
  locale: Locale
  onOpen: () => void
  saved: boolean
  toggleSave: (id: string) => void
  t: Record<string, string>
  /** Straight-line distance from the visitor, in km. Hidden when unknown. */
  distanceKm?: number | null
  /** Pre-translated "{distance} away" label so the card stays presentational. */
  distanceLabel?: (distance: string) => string
}

export function PlaceCard({ place, locale, onOpen, saved, toggleSave, t, distanceKm, distanceLabel }: PlaceCardProps) {
  const city = cityById(place.city)
  const viewPlace = { fr: "Voir le lieu", en: "View place", ar: "عرض المكان" }[locale]
  const blur = placeBlur[`${place.id}-a`]
  const isLocal = place.images[0].startsWith("/images/")
  const number = new Intl.NumberFormat(locale)
  const distance = typeof distanceKm === "number" ? formatDistance(distanceKm, locale) : ""
  return (
    <article className="place-card">
      <button className="place-image" type="button" onClick={onOpen} aria-label={`${viewPlace}: ${place.name[locale]}`}>
        <Image
          src={place.images[0]}
          alt={place.imageAlts?.[0]?.[locale] || place.name[locale]}
          fill
          sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
          placeholder={isLocal && blur ? "blur" : "empty"}
          blurDataURL={isLocal ? blur : undefined}
          unoptimized={!isLocal}
        />
        <span className={`image-category cat-${place.category.toLowerCase()}`}>{categoryNames[place.category][locale]}</span>
      </button>
      <button
        className={`heart ${saved ? "is-saved" : ""}`}
        type="button"
        aria-label={saved ? t.remove || "Remove" : t.save || "Save"}
        aria-pressed={saved}
        onClick={() => toggleSave(place.id)}
      >
        <Heart size={18} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
      </button>
      <div className="place-card-content">
        <p className="eyebrow place-city">
          <span><MapPin size={13} aria-hidden="true" />{locale === "ar" ? city?.arabic : city?.name}</span>
          {distance && <span className="distance-chip"><Navigation size={12} aria-hidden="true" />{distanceLabel ? distanceLabel(distance) : distance}</span>}
        </p>
        <button className="place-title" type="button" onClick={onOpen}>{place.name[locale]}</button>
        <p className="place-description">{place.description[locale]}</p>
        <div className="place-meta">
          <span><Clock3 size={14} aria-hidden="true" />{number.format(place.duration)} {t.minutes}</span>
          <span><Wallet size={14} aria-hidden="true" />{place.price === 0 ? t.free : `${number.format(place.price)} MAD`}</span>
        </div>
      </div>
    </article>
  )
}

export function CityCard({
  city,
  locale,
  index,
  regionLabel,
  onOpen,
  distanceKm,
  isNearest = false,
  nearestLabel,
}: {
  city: City
  locale: Locale
  index: number
  regionLabel: string
  onOpen: () => void
  distanceKm?: number | null
  isNearest?: boolean
  nearestLabel?: string
}) {
  const blur = cityBlur[city.imageKey]
  const name = locale === "ar" ? city.arabic : city.name
  return (
    <button className={`city-tile${isNearest ? " is-nearest" : ""}`} type="button" onClick={onOpen} aria-label={`${name} — ${regionLabel}`}>
      <Image
        src={city.image}
        alt={city.imageAlt[locale]}
        fill
        sizes="(max-width: 700px) 70vw, (max-width: 1100px) 33vw, 20vw"
        placeholder={blur ? "blur" : "empty"}
        blurDataURL={blur}
        className="city-tile-img"
      />
      <span className="city-tile-overlay" aria-hidden="true" />
      <span className="city-index">{String(index + 1).padStart(2, "0")}</span>
      {isNearest && nearestLabel && <span className="city-nearest"><Navigation size={12} aria-hidden="true" />{nearestLabel}</span>}
      <span className="city-text">
        <span className="city-name">{name}</span>
        <span className="city-region">{regionLabel}{typeof distanceKm === "number" ? ` · ${formatDistance(distanceKm, locale)}` : ""}</span>
      </span>
    </button>
  )
}
