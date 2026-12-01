import { type Coordinates, type UnitType, type Unit } from '../types/dispatch'

// Keš pro již vypočtené silniční trasy
const routeCache = new Map<string, Coordinates[]>()

/**
 * Získání klíče do keše pro dvojici souřadnic
 */
const getCacheKey = (start: Coordinates, end: Coordinates): string => {
  return `${start[0].toFixed(4)},${start[1].toFixed(4)}->${end[0].toFixed(4)},${end[1].toFixed(4)}`
}

/**
 * Rychlosti jednotlivých typů posádek (ve stupních souřadnic za sekundu):
 * - LZS (vrtulník): ~240 km/h vzdušnou čarou přímo k cíli (bez překážek)
 * - RV (Rendez-Vous osobní vůz s lékařem): lehký rychlý vůz, vysoká dynamika
 * - RZP (standardní sanitka 3.5t): standardní sanitní vůz
 * 
 * V režimu výjezdu k případu (STATUS_1) a transportu pacienta (STATUS_3) jedou vozidla
 * pod majáky plnou rychlostí (isEmergency = true).
 * Při návratu na základnu (STATUS_5) jedou bez majáků běžnou klidnou rychlostí (isEmergency = false).
 */
export const getUnitSpeed = (unitType: UnitType, isEmergency = true): number => {
  if (unitType === 'LZS') {
    // Vrtulník je výrazně nejrychlejší vzdušnou čarou (~220-250 km/h)
    return isEmergency ? 0.00095 : 0.00065
  }

  // Pozemní vozidla jedou po silnicích se zohledněním hmotnosti a typu vozu
  const multiplier = isEmergency ? 1.0 : 0.58
  switch (unitType) {
    case 'RV':
      return 0.00042 * multiplier // Lehký rychlý vůz lékaře (~90-110 km/h)
    case 'RZP':
      return 0.00035 * multiplier // Běžná sanitka (~75-90 km/h)
    default:
      return 0.00033 * multiplier
  }
}

/**
 * Stažení reálné silniční trasy z OSRM (Open Source Routing Machine)
 */
export const fetchRoadRoute = async (
  start: Coordinates,
  end: Coordinates,
): Promise<Coordinates[]> => {
  const cacheKey = getCacheKey(start, end)
  if (routeCache.has(cacheKey)) {
    return routeCache.get(cacheKey)!
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 4000)

    // OSRM API vyžaduje formát: /route/v1/driving/{lng1},{lat1};{lng2},{lat2}
    const url = `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`

    const response = await fetch(url, { signal: controller.signal })
    clearTimeout(timeoutId)

    if (response.ok) {
      const data = await response.json()
      if (data?.routes?.[0]?.geometry?.coordinates) {
        // OSRM vrací [lng, lat] -> převedeme na [lat, lng]
        const rawCoords: [number, number][] = data.routes[0].geometry.coordinates
        const roadRoute: Coordinates[] = rawCoords.map(([lng, lat]) => [lat, lng])

        if (roadRoute.length > 1) {
          routeCache.set(cacheKey, roadRoute)
          return roadRoute
        }
      }
    }
  } catch {
    // V případě výpadku sítě nebo timeoutu použijeme záložní body
  }

  // Záložní trasa: start -> cíl
  const fallbackRoute: Coordinates[] = [start, end]
  routeCache.set(cacheKey, fallbackRoute)
  return fallbackRoute
}

/**
 * Výpočet euklidovské vzdálenosti mezi dvěma body v souřadnicovém prostoru
 */
export const calculateDistance = (a: Coordinates, b: Coordinates): number => {
  const dLat = b[0] - a[0]
  const dLng = b[1] - a[1]
  return Math.sqrt(dLat * dLat + dLng * dLng)
}

/**
 * Přesný výpočet geografické vzdálenosti v kilometrech (Haversine formula)
 */
export const calculateDistanceKm = (a: Coordinates, b: Coordinates): number => {
  const R = 6371 // poloměr Země v km
  const dLat = ((b[0] - a[0]) * Math.PI) / 180
  const dLng = ((b[1] - a[1]) * Math.PI) / 180
  const lat1 = (a[0] * Math.PI) / 180
  const lat2 = (b[0] * Math.PI) / 180

  const sinDLat = Math.sin(dLat / 2)
  const sinDLng = Math.sin(dLng / 2)
  const aHarm =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng
  const c = 2 * Math.atan2(Math.sqrt(aHarm), Math.sqrt(1 - aHarm))
  return R * c
}

/**
 * Formátování vzdálenosti pro UI (např. "850 m" nebo "4.2 km")
 */
export const formatDistance = (distKm: number): string => {
  if (distKm < 1) {
    return `${Math.round(distKm * 1000)} m`
  }
  return `${distKm.toFixed(1)} km`
}

/**
 * Plynulý posun posádky podél silniční trasy nebo vzdušnou čarou (LZS)
 */
export const advanceUnitPosition = (
  unit: Unit,
  deltaSec: number,
  isEmergency = true,
): {
  newCoordinates: Coordinates
  newRouteIndex: number
  arrived: boolean
} => {
  if (!unit.targetCoordinates) {
    return {
      newCoordinates: unit.currentCoordinates,
      newRouteIndex: 0,
      arrived: false,
    }
  }

  const speed = getUnitSpeed(unit.type, isEmergency)
  const stepBudget = speed * deltaSec

  // 1. Letecká záchranná služba (LZS) - létá VZDUŠNOU ČAROU přímo k cíli
  if (unit.type === 'LZS') {
    const dLat = unit.targetCoordinates[0] - unit.currentCoordinates[0]
    const dLng = unit.targetCoordinates[1] - unit.currentCoordinates[1]
    const dist = Math.sqrt(dLat * dLat + dLng * dLng)

    if (dist <= stepBudget || dist < 0.0006) {
      return {
        newCoordinates: [unit.targetCoordinates[0], unit.targetCoordinates[1]],
        newRouteIndex: 0,
        arrived: true,
      }
    }

    const ratio = stepBudget / dist
    return {
      newCoordinates: [
        unit.currentCoordinates[0] + dLat * ratio,
        unit.currentCoordinates[1] + dLng * ratio,
      ],
      newRouteIndex: 0,
      arrived: false,
    }
  }

  // 2. Pozemní vozidla (RZP, RV) - jedou po SILNICI (navigace po bodech trasy)
  const route = unit.routeCoordinates
  if (!route || route.length <= 1) {
    // Pokud ještě není stažena silniční trasa, dočasný pomalý posun k cíli
    const dLat = unit.targetCoordinates[0] - unit.currentCoordinates[0]
    const dLng = unit.targetCoordinates[1] - unit.currentCoordinates[1]
    const dist = Math.sqrt(dLat * dLat + dLng * dLng)

    if (dist <= stepBudget || dist < 0.0006) {
      return {
        newCoordinates: [unit.targetCoordinates[0], unit.targetCoordinates[1]],
        newRouteIndex: 0,
        arrived: true,
      }
    }

    const ratio = stepBudget / dist
    return {
      newCoordinates: [
        unit.currentCoordinates[0] + dLat * ratio,
        unit.currentCoordinates[1] + dLng * ratio,
      ],
      newRouteIndex: 0,
      arrived: false,
    }
  }

  // Posun po bodech silniční trasy
  let currentPos: Coordinates = [unit.currentCoordinates[0], unit.currentCoordinates[1]]
  let currentIndex = unit.routeIndex ?? 0
  let remainingBudget = stepBudget

  while (remainingBudget > 0 && currentIndex < route.length) {
    const nextWaypoint = route[currentIndex]
    const dLat = nextWaypoint[0] - currentPos[0]
    const dLng = nextWaypoint[1] - currentPos[1]
    const distToWaypoint = Math.sqrt(dLat * dLat + dLng * dLng)

    if (distToWaypoint <= remainingBudget) {
      // Dosáhl aktuálního průjezdního bodu
      currentPos = [nextWaypoint[0], nextWaypoint[1]]
      remainingBudget -= distToWaypoint
      currentIndex++

      if (currentIndex >= route.length) {
        // Dojel do cíle
        return {
          newCoordinates: [unit.targetCoordinates[0], unit.targetCoordinates[1]],
          newRouteIndex: route.length - 1,
          arrived: true,
        }
      }
    } else {
      // Posun směrem k následujícímu bodu o zbývající budget
      const ratio = remainingBudget / distToWaypoint
      currentPos = [
        currentPos[0] + dLat * ratio,
        currentPos[1] + dLng * ratio,
      ]
      remainingBudget = 0
    }
  }

  const distToTarget = calculateDistance(currentPos, unit.targetCoordinates)
  const isArrived = currentIndex >= route.length || distToTarget < 0.0006

  return {
    newCoordinates: isArrived
      ? [unit.targetCoordinates[0], unit.targetCoordinates[1]]
      : currentPos,
    newRouteIndex: currentIndex,
    arrived: isArrived,
  }
}
