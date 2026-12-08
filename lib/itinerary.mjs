const EARTH_RADIUS_KM = 6371.0088

export function haversineKm(from, to) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180
  const latitudeDelta = toRadians(to.lat - from.lat)
  const longitudeDelta = toRadians(to.lng - from.lng)
  const fromLatitude = toRadians(from.lat)
  const toLatitude = toRadians(to.lat)
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(longitudeDelta / 2) ** 2
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function nearestNeighborRoute(places) {
  if (places.length < 2) return [...places]
  const remaining = [...places]
  const route = [remaining.shift()]
  while (remaining.length) {
    const current = route.at(-1)
    let nearestIndex = 0
    let nearestDistance = haversineKm(current, remaining[0])
    for (let index = 1; index < remaining.length; index += 1) {
      const distance = haversineKm(current, remaining[index])
      if (distance < nearestDistance) {
        nearestIndex = index
        nearestDistance = distance
      }
    }
    route.push(remaining.splice(nearestIndex, 1)[0])
  }
  return route
}

export function summarizeRoute(route) {
  const legs = route.slice(1).map((place, index) => ({
    fromId: route[index].id,
    toId: place.id,
    km: haversineKm(route[index], place),
  }))
  const distanceKm = legs.reduce((total, leg) => total + leg.km, 0)
  return {
    legs,
    distanceKm,
    walkingMinutes: Math.round((distanceKm / 4.5) * 60),
    drivingMinutes: Math.round((distanceKm / 35) * 60),
  }
}
