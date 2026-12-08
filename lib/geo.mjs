import { haversineKm } from "./itinerary.mjs"

/** Rough bounding box around Morocco (including the southern provinces) used to flag far-away visitors. */
export const MOROCCO_CENTER = { lat: 31.79, lng: -7.09 }

export function isValidCoords(point) {
  return Boolean(point)
    && Number.isFinite(point.lat) && Number.isFinite(point.lng)
    && point.lat >= -90 && point.lat <= 90
    && point.lng >= -180 && point.lng <= 180
}

/** Rounds to ~100 m so we never persist a more precise position than the UI needs. */
export function roundCoords(point, digits = 3) {
  const factor = 10 ** digits
  return { lat: Math.round(point.lat * factor) / factor, lng: Math.round(point.lng * factor) / factor }
}

/** Returns items decorated with their straight-line distance, closest first. */
export function withDistance(origin, items) {
  if (!isValidCoords(origin)) return items.map((item) => ({ item, km: null }))
  return items
    .map((item) => ({ item, km: haversineKm(origin, item) }))
    .sort((a, b) => a.km - b.km)
}

export function nearestItems(origin, items, limit = 5) {
  return withDistance(origin, items).slice(0, limit)
}

/** Formats a distance in km using the visitor's locale: "850 m", "4,3 km", "212 km". */
export function formatDistance(km, locale = "en") {
  if (!Number.isFinite(km)) return ""
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 50) * 50)
    if (meters >= 1000) return formatDistance(1, locale)
    return new Intl.NumberFormat(locale, { style: "unit", unit: "meter", unitDisplay: "short", maximumFractionDigits: 0 }).format(meters)
  }
  const digits = km < 10 ? 1 : 0
  return new Intl.NumberFormat(locale, { style: "unit", unit: "kilometer", unitDisplay: "short", minimumFractionDigits: 0, maximumFractionDigits: digits }).format(km)
}

export function googleDirectionsUrl(to, from) {
  const params = new URLSearchParams({ api: "1", destination: `${to.lat},${to.lng}`, travelmode: "driving" })
  if (isValidCoords(from)) params.set("origin", `${from.lat},${from.lng}`)
  return `https://www.google.com/maps/dir/?${params.toString()}`
}

export function wazeUrl(to) {
  return `https://waze.com/ul?ll=${to.lat}%2C${to.lng}&navigate=yes`
}
