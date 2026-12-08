"use client"

import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet"
import MarkerClusterGroup from "react-leaflet-cluster"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import "react-leaflet-cluster/dist/assets/MarkerCluster.css"
import "react-leaflet-cluster/dist/assets/MarkerCluster.Default.css"
import { useEffect, useMemo, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { LocateFixed, Loader2 } from "lucide-react"
import { cityById, type Category, type Locale, type Place } from "@/lib/api"
import { formatDistance, googleDirectionsUrl, wazeUrl } from "@/lib/geo.mjs"
import { haversineKm } from "@/lib/itinerary.mjs"
import { useLocation } from "./location-provider"
import fr from "@/messages/fr.json"
import en from "@/messages/en.json"
import ar from "@/messages/ar.json"

const mapMessages = { fr: fr.map, en: en.map, ar: ar.map }

const markerIcons = new Map<Category | "pin", L.DivIcon>()
function iconFor(category?: Category) {
  const key = category ?? "pin"
  let icon = markerIcons.get(key)
  if (!icon) {
    icon = L.divIcon({ className: "custom-marker-wrap", html: `<span class="custom-marker cat-${(category ?? "pin").toLowerCase()}"></span>`, iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -12] })
    markerIcons.set(key, icon)
  }
  return icon
}
const userIcon = L.divIcon({ className: "user-marker-wrap", html: '<span class="user-marker"><i></i></span>', iconSize: [22, 22], iconAnchor: [11, 11] })

function FitBounds({ items, center, paused }: { items: Place[]; center?: [number, number]; paused: boolean }) {
  const map = useMap()
  useEffect(() => {
    if (paused) return
    if (center) map.setView(center, 11)
    else if (items.length > 1) map.fitBounds(items.map((place) => [place.lat, place.lng]), { padding: [36, 36], maxZoom: 7 })
    else if (items[0]) map.setView([items[0].lat, items[0].lng], 13)
  }, [items, center, map, paused])
  return null
}

function MapBehaviour({ onSelect }: { onSelect?: (point: { lat: number; lng: number }) => void }) {
  const map = useMap()
  // Wheel-zoom only while the map has focus, so the page can still scroll past it.
  useEffect(() => {
    const container = map.getContainer()
    const enable = () => map.scrollWheelZoom.enable()
    const disable = () => map.scrollWheelZoom.disable()
    container.addEventListener("focus", enable)
    container.addEventListener("blur", disable)
    container.addEventListener("mousedown", enable)
    container.addEventListener("mouseleave", disable)
    return () => {
      container.removeEventListener("focus", enable)
      container.removeEventListener("blur", disable)
      container.removeEventListener("mousedown", enable)
      container.removeEventListener("mouseleave", disable)
    }
  }, [map])
  useMapEvents({ click: ({ latlng }) => onSelect?.({ lat: latlng.lat, lng: latlng.lng }) })
  return null
}

type Props = {
  items: Place[]
  selection?: { lat: number; lng: number } | null
  onLocationSelect?: (point: { lat: number; lng: number }) => void
  center?: [number, number]
  locale?: Locale
  route?: boolean
  /** Flies to this place and opens its popup. */
  focusId?: string
}

export default function PlaceMap({ items, selection, onLocationSelect, center, locale = "fr", route = false, focusId }: Props) {
  const g = useTranslations("geo")
  const { position, status, request } = useLocation()
  const labels = mapMessages[locale]
  const initial: [number, number] = center || (items[0] ? [items[0].lat, items[0].lng] : [31.7917, -7.0926])
  const [map, setMap] = useState<L.Map | null>(null)
  const [userFocus, setUserFocus] = useState(false)
  const markers = useRef(new Map<string, L.Marker>())
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const locating = status === "locating"
  const error = status === "denied" ? g("denied") : status === "unavailable" ? g("unavailable") : status === "unsupported" ? g("unsupported") : ""

  const locate = async () => {
    const found = position ?? (await request())
    if (found && map) {
      setUserFocus(true)
      map.flyTo([found.lat, found.lng], found.source === "city" ? 11 : 13, { duration: 0.9 })
    }
  }

  useEffect(() => {
    if (!map || !focusId) return
    const place = items.find((item) => item.id === focusId)
    if (!place) return
    setUserFocus(true)
    map.flyTo([place.lat, place.lng], 14, { duration: 0.8 })
    const open = () => markers.current.get(place.id)?.openPopup()
    map.once("moveend", open)
    return () => { map.off("moveend", open) }
  }, [focusId, items, map])

  return (
    <div className="map-frame">
      <div className="map-toolbar">
        <button type="button" className="outline-button small-button" disabled={locating} onClick={() => void locate()}>
          {locating ? <Loader2 className="spin" size={15} aria-hidden="true" /> : <LocateFixed size={15} aria-hidden="true" />}
          {locating ? labels.loading : labels.near}
        </button>
        {error && <span role="status" className="map-message">{error}</span>}
      </div>
      <MapContainer center={initial} zoom={5} scrollWheelZoom={false} className="leaflet-map" ref={setMap}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FitBounds items={items} center={center} paused={userFocus} />
        <MapBehaviour onSelect={onLocationSelect} />
        <MarkerClusterGroup chunkedLoading>
          {items.map((place) => {
            const km = position ? haversineKm(position, place) : null
            return (
              <Marker key={place.id} position={[place.lat, place.lng]} icon={iconFor(place.category)} ref={(marker) => { if (marker) markers.current.set(place.id, marker); else markers.current.delete(place.id) }}>
                <Popup>
                  <strong>{place.name[locale]}</strong><br />
                  {locale === "ar" ? cityById(place.city)?.arabic : cityById(place.city)?.name}<br />
                  {place.price === 0 ? labels.free : `${number.format(place.price)} MAD`}
                  {km !== null && <><br />{g("away", { distance: formatDistance(km, locale) })}</>}
                  <br />
                  <a target="_blank" rel="noreferrer" href={googleDirectionsUrl(place, position)}>{g("directions")}</a> · <a target="_blank" rel="noreferrer" href={wazeUrl(place)}>{labels.waze}</a>
                </Popup>
              </Marker>
            )
          })}
        </MarkerClusterGroup>
        {route && items.length > 1 && <Polyline positions={items.map((place) => [place.lat, place.lng])} pathOptions={{ color: "#c9491f", weight: 4, opacity: 0.85 }} />}
        {selection && <Marker position={[selection.lat, selection.lng]} icon={iconFor()}><Popup>{selection.lat.toFixed(5)}, {selection.lng.toFixed(5)}</Popup></Marker>}
        {position && (
          <>
            {position.source === "device" && position.accuracy && position.accuracy < 5000 && <Circle center={[position.lat, position.lng]} radius={position.accuracy} pathOptions={{ className: "user-accuracy", weight: 1 }} />}
            <Marker position={[position.lat, position.lng]} icon={userIcon} zIndexOffset={1000}><Popup>{position.source === "city" ? g("usingCity", { city: cityById(position.cityId ?? "")?.[locale === "ar" ? "arabic" : "name"] ?? "" }) : g("on")}</Popup></Marker>
          </>
        )}
      </MapContainer>
    </div>
  )
}
