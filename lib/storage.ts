"use client"
export type Role = "visitor" | "contributor" | "administrator"


export function readStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback
  try {
    const value = window.localStorage.getItem(key)
    return value ? (JSON.parse(value) as T) : fallback
  } catch {
    return fallback
  }
}

export function writeStored<T>(key: string, value: T): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage may be unavailable or full; callers keep the current in-memory state.
  }
}

export function removeStored(key: string): void {
  if (typeof window === "undefined") return
  try { window.localStorage.removeItem(key) } catch { /* Storage can be disabled by the browser. */ }
}
