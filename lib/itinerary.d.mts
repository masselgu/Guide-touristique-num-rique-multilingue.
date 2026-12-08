export type Point = { lat: number; lng: number }
export type RouteLeg = { fromId: string | undefined; toId: string | undefined; km: number }
export function haversineKm(from: Point, to: Point): number
export function nearestNeighborRoute<T extends Point>(places: T[]): T[]
export function summarizeRoute(route: Array<Point & { id?: string }>): {
  legs: RouteLeg[]
  distanceKm: number
  walkingMinutes: number
  drivingMinutes: number
}
