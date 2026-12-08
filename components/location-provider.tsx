"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { cities, type City } from "@/lib/api"
import { isValidCoords, nearestItems, roundCoords, MOROCCO_CENTER } from "@/lib/geo.mjs"
import { haversineKm } from "@/lib/itinerary.mjs"
import { readStored, removeStored, writeStored } from "@/lib/storage"

export type LocationStatus = "idle" | "locating" | "ready" | "denied" | "unavailable" | "unsupported"
export type UserPosition = { lat: number; lng: number; accuracy?: number; source: "device" | "city"; cityId?: string; at: number }

type LocationContextValue = {
  status: LocationStatus
  position: UserPosition | null
  nearestCity: { city: City; km: number } | null
  /** Straight-line distance from the visitor to Morocco's centre, used to detect visitors abroad. */
  kmFromMorocco: number | null
  request: () => Promise<UserPosition | null>
  chooseCity: (cityId: string) => void
  clear: () => void
}

const STORAGE_KEY = "maroc-location"
const MAX_AGE_MS = 1000 * 60 * 60 * 24
const LocationContext = createContext<LocationContextValue | null>(null)

export function LocationProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LocationStatus>("idle")
  const [position, setPosition] = useState<UserPosition | null>(null)
  const pending = useRef<Promise<UserPosition | null> | null>(null)

  // Restore a previous, user-approved position. We never prompt on load.
  useEffect(() => {
    const stored = readStored<UserPosition | null>(STORAGE_KEY, null)
    if (stored && isValidCoords(stored) && Date.now() - stored.at < MAX_AGE_MS) {
      setPosition(stored)
      setStatus("ready")
    }
  }, [])

  const persist = (next: UserPosition) => {
    setPosition(next)
    setStatus("ready")
    writeStored(STORAGE_KEY, next)
  }

  const request = useCallback((): Promise<UserPosition | null> => {
    if (pending.current) return pending.current
    if (typeof navigator === "undefined" || !("geolocation" in navigator) || !window.isSecureContext) {
      setStatus("unsupported")
      return Promise.resolve(null)
    }
    setStatus("locating")
    pending.current = new Promise<UserPosition | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const rounded = roundCoords({ lat: coords.latitude, lng: coords.longitude })
          const next: UserPosition = { ...rounded, accuracy: Math.round(coords.accuracy), source: "device", at: Date.now() }
          persist(next)
          resolve(next)
        },
        (error) => {
          setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable")
          resolve(null)
        },
        { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 },
      )
    }).finally(() => { pending.current = null })
    return pending.current
  }, [])

  const chooseCity = useCallback((cityId: string) => {
    const city = cities.find((item) => item.id === cityId)
    if (!city) return
    persist({ lat: city.lat, lng: city.lng, source: "city", cityId: city.id, at: Date.now() })
  }, [])

  const clear = useCallback(() => {
    removeStored(STORAGE_KEY)
    setPosition(null)
    setStatus("idle")
  }, [])

  const value = useMemo<LocationContextValue>(() => {
    const nearest = position ? nearestItems(position, cities, 1)[0] : null
    return {
      status,
      position,
      nearestCity: nearest && nearest.km !== null ? { city: nearest.item, km: nearest.km } : null,
      kmFromMorocco: position ? haversineKm(position, MOROCCO_CENTER) : null,
      request,
      chooseCity,
      clear,
    }
  }, [status, position, request, chooseCity, clear])

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>
}

export function useLocation() {
  const context = useContext(LocationContext)
  if (!context) throw new Error("useLocation must be used inside <LocationProvider>")
  return context
}
