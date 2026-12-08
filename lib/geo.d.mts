export type Coords = { lat: number; lng: number }
export const MOROCCO_CENTER: Coords
export function isValidCoords(point: unknown): point is Coords
export function roundCoords(point: Coords, digits?: number): Coords
export function withDistance<T extends Coords>(origin: Coords | null | undefined, items: T[]): Array<{ item: T; km: number | null }>
export function nearestItems<T extends Coords>(origin: Coords | null | undefined, items: T[], limit?: number): Array<{ item: T; km: number | null }>
export function formatDistance(km: number, locale?: string): string
export function googleDirectionsUrl(to: Coords, from?: Coords | null): string
export function wazeUrl(to: Coords): string
