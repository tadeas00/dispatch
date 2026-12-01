import React, { useEffect } from 'react'
import {
  MapContainer as LeafletMapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  type Base,
  type Hospital,
  type Unit,
  type UnitType,
  type Incident,
  type Coordinates,
  VehicleStatus,
  VEHICLE_STATUS_LABELS,
  INCIDENT_STATUS_LABELS,
  INCIDENT_PRIORITY_LABELS,
} from '../types/dispatch'
import { useDispatchStore } from '../store/dispatchStore'

interface MapViewProps {
  center?: Coordinates
  zoom?: number
  className?: string
  bases?: Base[]
  hospitals?: Hospital[]
  units?: Unit[]
  incidents?: Incident[]
  selectedIncidentId?: string | null
  selectedUnitId?: string | null
  archiveSearchQuery?: string
  onSelectIncident?: (incident: Incident) => void
  onSelectUnit?: (unit: Unit) => void
  onOpenDispatchModal?: (incident: Incident) => void
}

/**
 * Vytvoření HTML/SVG DivIcon pro výjezdovou základnu
 */
const createBaseIcon = (baseName: string) => {
  return L.divIcon({
    className: 'bg-transparent border-0',
    html: `
      <div class="flex flex-col items-center cursor-pointer group">
        <div class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-900/95 text-blue-300 border border-blue-600/70 shadow-lg whitespace-nowrap mb-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
          🏛️ ${baseName}
        </div>
        <div class="w-8 h-8 rounded-full bg-slate-900 border-2 border-blue-500 text-blue-400 flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>
            <path d="M9 9v.01"/><path d="M9 12v.01"/><path d="M9 15v.01"/><path d="M9 18v.01"/>
          </svg>
        </div>
      </div>
    `,
    iconSize: [120, 52],
    iconAnchor: [60, 42],
    popupAnchor: [0, -42],
  })
}

/**
 * Vytvoření HTML/SVG DivIcon pro nemocnici (příjem)
 */
const createHospitalIcon = (
  hospitalName: string,
  occupancyPercent: number,
  departments: { type: string }[] = [],
) => {
  const isOverloaded = occupancyPercent >= 100
  const isHeavy = occupancyPercent >= 85 && !isOverloaded

  let badgeColor = 'bg-slate-900/95 text-blue-300 border-blue-500/70'
  let capColor = 'bg-blue-500/20 text-blue-300 border-blue-600/60'
  let circleColor = 'border-blue-500 text-blue-400'

  if (isOverloaded) {
    badgeColor = 'bg-red-950/95 text-red-200 border-red-500 animate-pulse'
    capColor = 'bg-red-600 text-white border-red-400 font-black'
    circleColor = 'border-red-500 text-red-400 animate-pulse ring-2 ring-red-500/50'
  } else if (isHeavy) {
    badgeColor = 'bg-amber-950/95 text-amber-200 border-amber-500/70'
    capColor = 'bg-amber-500/30 text-amber-300 border-amber-600/60'
    circleColor = 'border-amber-500 text-amber-400'
  }

  const hasTrauma = departments.some((d) =>
    d.type.toLowerCase().includes('trauma'),
  )
  const hasKardio = departments.some((d) =>
    d.type.toLowerCase().includes('kardio'),
  )
  const hasIktus = departments.some((d) =>
    d.type === 'Iktové centrum',
  )
  const hasBurn = departments.some((d) =>
    d.type === 'Popáleninové centrum',
  )
  const hasOrtho = departments.some((d) =>
    d.type === 'Ortopedie',
  )

  return L.divIcon({
    className: 'bg-transparent border-0',
    html: `
      <div class="flex flex-col items-center cursor-pointer group">
        <div class="px-2 py-0.5 rounded text-[10px] font-bold ${badgeColor} border shadow-lg whitespace-nowrap mb-1 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:scale-105 pointer-events-none">
          <span>🏥 ${hospitalName}</span>
          <span class="px-1 py-0.2 rounded text-[9px] font-mono border ${capColor}">
            ${occupancyPercent} % ${isOverloaded ? 'STOP STAV' : 'plno'}
          </span>
        </div>
        <div class="relative w-8 h-8 rounded-full bg-slate-900 border-2 ${circleColor} flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          ${
            hasTrauma
              ? `<span class="absolute -top-1 -left-1 w-3.5 h-3.5 bg-rose-600 border border-white/80 rounded-full flex items-center justify-center text-[7px] text-white font-black shadow" title="Traumacentrum">T</span>`
              : ''
          }
          ${
            hasKardio
              ? `<span class="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-600 border border-white/80 rounded-full flex items-center justify-center text-[7px] text-white font-black shadow" title="Kardiocentrum">K</span>`
              : ''
          }
          ${
            hasIktus
              ? `<span class="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-purple-600 border border-white/80 rounded-full flex items-center justify-center text-[7px] text-white font-black shadow" title="Iktové centrum">IC</span>`
              : ''
          }
          ${
            hasBurn && !hasIktus
              ? `<span class="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-orange-600 border border-white/80 rounded-full flex items-center justify-center text-[7px] text-white font-black shadow" title="Popáleninové centrum">🔥</span>`
              : ''
          }
          ${
            hasOrtho && !hasTrauma
              ? `<span class="absolute -bottom-1 -left-1 w-3.5 h-3.5 bg-cyan-600 border border-white/80 rounded-full flex items-center justify-center text-[7px] text-white font-black shadow" title="Ortopedie">🦴</span>`
              : ''
          }
        </div>
      </div>
    `,
    iconSize: [160, 52],
    iconAnchor: [80, 42],
    popupAnchor: [0, -42],
  })
}

/**
 * Třídy barev podle statusu posádky
 */
const getUnitStatusClasses = (status: VehicleStatus) => {
  switch (status) {
    case VehicleStatus.STATUS_5: // Volný
      return 'bg-emerald-600 border-emerald-300 text-white'
    case VehicleStatus.STATUS_1: // Výjezd
      return 'bg-amber-600 border-amber-300 text-white animate-pulse'
    case VehicleStatus.STATUS_2: // Na místě
      return 'bg-purple-600 border-purple-300 text-white'
    case VehicleStatus.STATUS_3: // Transport
      return 'bg-sky-600 border-sky-300 text-white animate-pulse'
    case VehicleStatus.STATUS_4: // Předáno v nemocnici
      return 'bg-teal-600 border-teal-300 text-white'
    case VehicleStatus.STATUS_6: // Mimo službu
    default:
      return 'bg-slate-700 border-slate-500 text-slate-300 opacity-70'
  }
}

interface UnitIconData {
  name: string
  type: UnitType
  status: VehicleStatus
  actionTimer?: number
}

/**
 * Vytvoření HTML/SVG DivIcon pro posádku (sanitka / LZS)
 * Popisek nad autem je ve výchozím stavu skrytý a zobrazuje se při najetí myší (nebo při výběru).
 */
const createUnitIcon = (unit: UnitIconData, isSelected: boolean) => {
  const colorClass = getUnitStatusClasses(unit.status)
  const ringClass = isSelected
    ? 'ring-4 ring-yellow-400 ring-offset-2 ring-offset-slate-900 scale-110'
    : ''

  // Jízda pod majáky (STATUS_1 - Výjezd, STATUS_3 - Transport): bliká červeno-modrý stroboskopický maják
  const isEmergency =
    unit.status === VehicleStatus.STATUS_1 ||
    unit.status === VehicleStatus.STATUS_3

  const isFlying = unit.type === 'LZS'

  return L.divIcon({
    className: 'bg-transparent border-0',
    html: `
      <div class="flex flex-col items-center cursor-pointer group">
        <div class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-900/95 text-slate-100 border border-slate-700 shadow-md whitespace-nowrap mb-1 transition-all duration-200 flex items-center gap-1 ${
          isSelected
            ? 'opacity-100 scale-105'
            : 'opacity-0 group-hover:opacity-100 group-hover:scale-105'
        } pointer-events-none">
          <span>${isFlying ? '🚁' : '🚑'}</span>
          <span>${unit.name}</span>
          ${
            unit.actionTimer !== undefined && unit.actionTimer > 0
              ? `<span class="bg-amber-500/20 text-amber-300 px-1 py-0.1 rounded font-mono text-[9px]">${Math.ceil(unit.actionTimer)}s</span>`
              : ''
          }
        </div>
        <div class="relative w-8 h-8 rounded-full flex items-center justify-center shadow-2xl border-2 ${colorClass} ${ringClass} group-hover:scale-110 transition-transform">
          ${
            isEmergency
              ? `<span class="absolute -top-1.5 -right-1.5 flex h-4 w-4 pointer-events-none">
                  <span class="animate-izs-ring absolute inline-flex h-full w-full rounded-full border-2"></span>
                  <span class="animate-izs-siren relative inline-flex rounded-full h-4 w-4 border border-white/90 shadow-md"></span>
                 </span>`
              : ''
          }
          <span class="text-[10px] font-black">${unit.type}</span>
        </div>
      </div>
    `,
    iconSize: [120, 52],
    iconAnchor: [60, 42],
    popupAnchor: [0, -42],
  })
}

/**
 * Třídy barev podle priority události
 */
const getIncidentPriorityClasses = (priority: string) => {
  switch (priority) {
    case 'P1':
      return 'bg-red-600 border-red-300 text-white animate-pulse'
    case 'P2':
      return 'bg-amber-600 border-amber-300 text-white'
    case 'P3':
      return 'bg-blue-600 border-blue-300 text-white'
    case 'P4':
    default:
      return 'bg-slate-600 border-slate-300 text-slate-100'
  }
}

/**
 * Vytvoření HTML/SVG DivIcon pro událost
 * Popisek události zůstává trvale viditelný.
 * Pokud jsou na místě zásahu přítomny posádky (STATUS_2), zobrazí se na blipu události indikátor (např. 2x RZP, 1x RV).
 */
const createIncidentIcon = (
  priority: string,
  status: string,
  title: string,
  requiresTransportBackup: boolean | undefined,
  isSelected: boolean,
  onSceneBadges: string[] = [],
) => {
  const colorClass = getIncidentPriorityClasses(priority)
  const ringClass = isSelected
    ? 'ring-4 ring-red-400 ring-offset-2 ring-offset-slate-900 scale-110'
    : ''

  const isResolved = status === 'RESOLVED'
  const hasExtraBadges = requiresTransportBackup || onSceneBadges.length > 0
  const height = hasExtraBadges ? 68 : 56
  const anchorY = hasExtraBadges ? 56 : 44

  return L.divIcon({
    className: 'bg-transparent border-0',
    html: `
      <div class="flex flex-col items-center cursor-pointer group ${isResolved ? 'opacity-60' : ''}">
        ${
          requiresTransportBackup
            ? `<div class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-950/95 text-amber-300 border border-amber-500 shadow animate-pulse whitespace-nowrap mb-0.5 flex items-center gap-1">
                <span>🚨</span>
                <span>Vyžaduje RZP!</span>
               </div>`
            : ''
        }
        ${
          onSceneBadges.length > 0 && !isResolved
            ? `<div class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-950/95 text-purple-200 border border-purple-500 shadow whitespace-nowrap mb-0.5 flex items-center gap-1 animate-pulse">
                <span>🚑</span>
                <span>Na místě: ${onSceneBadges.join(', ')}</span>
               </div>`
            : ''
        }
        <div class="px-1.5 py-0.5 rounded text-[10px] font-bold ${
          isResolved
            ? 'bg-emerald-950/95 text-emerald-300 border border-emerald-800'
            : 'bg-slate-950/95 text-rose-300 border border-rose-800'
        } shadow whitespace-nowrap mb-1 group-hover:scale-105 transition-transform flex items-center gap-1">
          <span class="font-black ${isResolved ? 'text-emerald-400' : 'text-rose-400'}">${priority}</span>
          <span>${title.length > 20 ? title.slice(0, 18) + '...' : title}</span>
          ${isResolved ? '<span class="text-[9px] text-emerald-400 font-mono">(Archiv)</span>' : ''}
        </div>
        <div class="w-8 h-8 rounded-full flex items-center justify-center shadow-xl border-2 ${
          isResolved ? 'bg-emerald-800 border-emerald-400 text-white' : colorClass
        } ${ringClass} group-hover:scale-110 transition-transform">
          ${
            isResolved
              ? `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 6 9 17l-5-5"/>
                 </svg>`
              : `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/>
                  <line x1="12" y1="17" x2="12.01" y2="17"/>
                 </svg>`
          }
        </div>
      </div>
    `,
    iconSize: [160, height],
    iconAnchor: [80, anchorY],
    popupAnchor: [0, -anchorY],
  })
}

/**
 * Kontroler pro plynulé vystředění mapy při výběru incidentu nebo posádky
 * (centruje se pouze jednou při změně výběru, nikoliv při každém plynulém pohybu posádky,
 * aby nedocházelo k narušování uživatelského zoomování a posunu mapy).
 */
const MapCenterController: React.FC<{
  selectedIncidentId?: string | null
  selectedUnitId?: string | null
  incidents: Incident[]
  units: Unit[]
}> = ({ selectedIncidentId, selectedUnitId, incidents, units }) => {
  const map = useMap()
  const lastTargetIdRef = React.useRef<string | null>(null)

  useEffect(() => {
    const currentId = selectedIncidentId
      ? `inc-${selectedIncidentId}`
      : selectedUnitId
        ? `unit-${selectedUnitId}`
        : null

    if (!currentId) {
      lastTargetIdRef.current = null
      return
    }

    // Centrovat pouze v momentě, kdy dojde ke změně vybraného prvku
    if (currentId !== lastTargetIdRef.current) {
      lastTargetIdRef.current = currentId

      if (selectedIncidentId) {
        const inc = incidents.find((i) => i.id === selectedIncidentId)
        if (inc) {
          map.flyTo(inc.coordinates, 14, { duration: 0.8, easeLinearity: 0.25 })
        }
      } else if (selectedUnitId) {
        const u = units.find((un) => un.id === selectedUnitId)
        if (u) {
          map.flyTo(u.currentCoordinates, 14, { duration: 0.8, easeLinearity: 0.25 })
        }
      }
    }
  }, [map, selectedIncidentId, selectedUnitId, incidents, units])

  return null
}

/**
 * Memoizovaný marker pro výjezdovou základnu
 */
const MapBaseMarker: React.FC<{
  base: Base
  baseUnits: Unit[]
}> = React.memo(
  ({ base, baseUnits }) => {
    const icon = React.useMemo(() => createBaseIcon(base.name), [base.name])

    return (
      <Marker position={base.coordinates} icon={icon}>
        <Popup>
          <div className="text-slate-100 min-w-[190px]">
            <div className="flex items-center gap-1.5 font-bold text-sm text-blue-400 border-b border-slate-700 pb-1 mb-1.5">
              <span>🏛️</span>
              <span>{base.name}</span>
            </div>
            {base.address && (
              <p className="text-xs text-slate-300 mb-2">{base.address}</p>
            )}
            <div className="mt-2">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Přiřazené posádky ({baseUnits.length}):
              </p>
              <ul className="space-y-1">
                {baseUnits.map((u) => (
                  <li
                    key={u.id}
                    className="text-xs flex items-center justify-between bg-slate-800/80 px-2 py-1 rounded"
                  >
                    <span className="font-medium text-slate-200">{u.name}</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {u.status.replace('_', ' ')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Popup>
      </Marker>
    )
  },
  (prevProps, nextProps) => {
    if (prevProps.base.id !== nextProps.base.id || prevProps.base.name !== nextProps.base.name) {
      return false
    }
    if (prevProps.baseUnits.length !== nextProps.baseUnits.length) return false
    for (let i = 0; i < prevProps.baseUnits.length; i++) {
      const pu = prevProps.baseUnits[i]
      const nu = nextProps.baseUnits[i]
      if (pu.id !== nu.id || pu.name !== nu.name || pu.status !== nu.status) return false
    }
    return true
  },
)

/**
 * Memoizovaný marker pro nemocnici (příjem)
 */
const MapHospitalMarker: React.FC<{
  hospital: Hospital
}> = React.memo(
  ({ hospital }) => {
    const isOverloaded = hospital.occupancyPercent >= 100
    const isHeavy = hospital.occupancyPercent >= 85 && !isOverloaded

    const icon = React.useMemo(
      () =>
        createHospitalIcon(
          hospital.name,
          hospital.occupancyPercent,
          hospital.departments,
        ),
      [hospital.name, hospital.occupancyPercent, hospital.departments],
    )

    return (
      <Marker position={hospital.coordinates} icon={icon}>
        <Popup>
          <div className="text-slate-100 min-w-[260px]">
            <div className="flex items-center justify-between border-b border-slate-700 pb-1 mb-2">
              <div className="flex items-center gap-1.5 font-bold text-sm text-blue-300">
                <span>🏥</span>
                <span>{hospital.name}</span>
              </div>
              <span
                className={`px-1.5 py-0.5 text-[10px] font-bold rounded border ${
                  isOverloaded
                    ? 'bg-red-950 text-red-300 border-red-700 animate-pulse'
                    : isHeavy
                      ? 'bg-amber-950 text-amber-300 border-amber-700'
                      : 'bg-blue-950 text-blue-300 border-blue-700'
                }`}
              >
                {hospital.occupancyPercent} % vytížení
              </span>
            </div>

            {hospital.address && (
              <p className="text-xs text-slate-300 mb-2">{hospital.address}</p>
            )}

            {hospital.catchmentArea && (
              <p className="text-[10px] text-slate-400 mb-2 font-mono">
                Spádová oblast: {hospital.catchmentArea}
              </p>
            )}

            {/* Kapacita a teploměr celkového vytížení */}
            <div className="p-2 rounded bg-slate-800/90 border border-slate-700/70 mb-2 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Celková obsazenost:</span>
                <span className="font-mono font-bold text-slate-100">
                  {hospital.occupiedBeds} / {hospital.bedCapacity} lůžek
                </span>
              </div>
              {/* Progress bar */}
              <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-700">
                <div
                  className={`h-full transition-all duration-300 ${
                    isOverloaded
                      ? 'bg-red-500'
                      : isHeavy
                        ? 'bg-amber-500'
                        : 'bg-blue-500'
                  }`}
                  style={{
                    width: `${Math.min(100, hospital.occupancyPercent)}%`,
                  }}
                />
              </div>
            </div>

            {/* Varování při 100% STOP STAVU */}
            {isOverloaded && (
              <div className="p-2 mb-2 rounded bg-red-950/90 border border-red-500/80 text-red-200 text-xs flex items-start gap-1.5 animate-pulse">
                <span className="text-sm">🛑</span>
                <div>
                  <strong className="block text-red-300">
                    STOP STAV (100 % plno):
                  </strong>
                  <span className="text-[11px] leading-tight block">
                    Příjem je plně obsazen. Posádky nemohou být do tohoto zařízení vyslány.
                  </span>
                </div>
              </div>
            )}

            {/* Rozpad oddělení */}
            {hospital.departments && hospital.departments.length > 0 && (
              <div className="mb-2 space-y-1">
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Oddělení a stav lůžek:
                </p>
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {hospital.departments.map((dept) => {
                    const isDeptOver =
                      dept.isOverloaded || dept.occupancyPercent >= 100
                    const isDeptHeavy =
                      dept.occupancyPercent >= 80 && !isDeptOver

                    return (
                      <div
                        key={dept.id}
                        className="p-1 rounded bg-slate-800/90 border border-slate-700/60 text-[10px] flex items-center justify-between"
                      >
                        <span className="font-medium text-slate-200 truncate pr-1">
                          {dept.type === 'Iktové centrum'
                            ? '🧠 '
                            : dept.type === 'Kardiocentrum'
                              ? '❤️ '
                              : dept.type === 'Trauma centrum'
                                ? '🚨 '
                                : dept.type === 'Popáleninové centrum'
                                  ? '🔥 '
                                  : dept.type === 'Ortopedie'
                                    ? '🦴 '
                                    : dept.type === 'Gynekologie a porodnice'
                                      ? '👶 '
                                      : dept.type === 'Rehabilitace'
                                        ? '🏃 '
                                        : ''}
                          {dept.name}
                        </span>
                        <span
                          className={`font-mono font-bold px-1 rounded text-[9px] shrink-0 border ${
                            isDeptOver
                              ? 'bg-red-600 text-white border-red-400'
                              : isDeptHeavy
                                ? 'bg-amber-950 text-amber-300 border-amber-700'
                                : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}
                        >
                          {dept.occupiedBeds}/{dept.bedCapacity} ({dept.occupancyPercent}%)
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </Popup>
      </Marker>
    )
  },
  (prevProps, nextProps) => {
    if (
      prevProps.hospital.id !== nextProps.hospital.id ||
      prevProps.hospital.name !== nextProps.hospital.name ||
      prevProps.hospital.occupancyPercent !== nextProps.hospital.occupancyPercent ||
      prevProps.hospital.occupiedBeds !== nextProps.hospital.occupiedBeds ||
      prevProps.hospital.bedCapacity !== nextProps.hospital.bedCapacity
    ) {
      return false
    }
    if (prevProps.hospital.departments.length !== nextProps.hospital.departments.length) return false
    for (let i = 0; i < prevProps.hospital.departments.length; i++) {
      const pd = prevProps.hospital.departments[i]
      const nd = nextProps.hospital.departments[i]
      if (
        pd.id !== nd.id ||
        pd.occupiedBeds !== nd.occupiedBeds ||
        pd.occupancyPercent !== nd.occupancyPercent
      ) {
        return false
      }
    }
    return true
  },
)

/**
 * Memoizovaný marker pro událost
 */
const MapIncidentMarker: React.FC<{
  incident: Incident
  isSelected: boolean
  unitsOnScene: Unit[]
  onSelectIncident: (incident: Incident) => void
  onOpenDispatchModal?: (incident: Incident) => void
}> = React.memo(
  ({
    incident,
    isSelected,
    unitsOnScene,
    onSelectIncident,
    onOpenDispatchModal,
  }) => {
    const onSceneBadges = React.useMemo(() => {
      const typeCounts: Record<string, number> = {}
      unitsOnScene.forEach((u) => {
        typeCounts[u.type] = (typeCounts[u.type] || 0) + 1
      })
      return Object.entries(typeCounts).map(([type, count]) => `${count}x ${type}`)
    }, [unitsOnScene])

    const icon = React.useMemo(
      () =>
        createIncidentIcon(
          incident.priority,
          incident.status,
          incident.title,
          incident.requiresTransportBackup,
          isSelected,
          onSceneBadges,
        ),
      [
        incident.priority,
        incident.status,
        incident.title,
        incident.requiresTransportBackup,
        isSelected,
        onSceneBadges,
      ],
    )

    const eventHandlers = React.useMemo(
      () => ({
        click: () => onSelectIncident(incident),
      }),
      [onSelectIncident, incident],
    )

    return (
      <Marker
        position={incident.coordinates}
        icon={icon}
        eventHandlers={eventHandlers}
      >
        <Popup>
          <div className="text-slate-100 min-w-[240px]">
            <div className="flex items-center justify-between border-b border-slate-700 pb-1 mb-1.5">
              <span className="font-bold text-sm text-rose-300">
                {incident.title}
              </span>
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-rose-950 text-rose-300 border border-rose-800">
                {incident.priority}
              </span>
            </div>
            <p className="text-xs text-slate-300 mb-2.5">
              {incident.description}
            </p>

            {/* Upozornění na potřebu transportní posily (RV na místě) */}
            {incident.requiresTransportBackup && (
              <div className="p-2 mb-2 rounded bg-amber-950/80 border border-amber-500/80 text-amber-200 text-xs flex items-start gap-1.5 animate-pulse">
                <span className="text-sm">🚨</span>
                <div>
                  <strong className="block text-amber-300">Vyžadován převoz:</strong>
                  <span>
                    {incident.transportBackupMessage ||
                      'Lékař v RV nemůže pacienta transportovat, vyšlete RZP!'}
                  </span>
                </div>
              </div>
            )}

            {/* Přehled posádek na místě zásahu */}
            {unitsOnScene.length > 0 && (
              <div className="p-2 rounded bg-purple-950/70 border border-purple-500/60 mb-2.5 space-y-1">
                <span className="text-[11px] font-black uppercase text-purple-300 flex items-center gap-1">
                  <span>🚑</span>
                  <span>Posádky na místě ({unitsOnScene.length}):</span>
                </span>
                <div className="space-y-1">
                  {unitsOnScene.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between text-xs bg-slate-900/80 px-2 py-1 rounded border border-purple-500/30"
                    >
                      <span className="font-semibold text-slate-100">{u.name}</span>
                      {u.actionTimer !== undefined && u.actionTimer > 0 && (
                        <span className="text-[10px] font-mono text-amber-300 bg-amber-950/80 px-1 py-0.2 rounded border border-amber-800">
                          ošetřování: {Math.ceil(u.actionTimer)}s
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-xs space-y-1.5 bg-slate-800/80 p-2 rounded border border-slate-700/60 mb-2.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Priorita:</span>
                <span className="font-semibold text-amber-300">
                  {INCIDENT_PRIORITY_LABELS[incident.priority]}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Stav:</span>
                <span className="font-medium text-cyan-300">
                  {INCIDENT_STATUS_LABELS[incident.status] || incident.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Požadavek:</span>
                <span className="font-mono text-cyan-300">
                  {incident.requiredUnits.join(', ')}
                </span>
              </div>
              {incident.resolvedByUnitName && (
                <div className="flex justify-between border-t border-slate-700/80 pt-1 text-emerald-400">
                  <span>Vyřešila posádka:</span>
                  <span className="font-semibold">{incident.resolvedByUnitName}</span>
                </div>
              )}
            </div>

            {incident.status !== 'RESOLVED' && (
              <button
                onClick={() => onOpenDispatchModal?.(incident)}
                className={`w-full py-1.5 px-3 rounded ${
                  incident.requiresTransportBackup
                    ? 'bg-amber-600 hover:bg-amber-500 animate-bounce'
                    : 'bg-red-600 hover:bg-red-500'
                } text-white font-bold text-xs tracking-wider uppercase transition-colors shadow-lg flex items-center justify-center gap-1.5 cursor-pointer`}
              >
                <span>🚑</span>
                <span>
                  {incident.requiresTransportBackup
                    ? 'Vyslat posilu (RZP)'
                    : 'Vyslat posádku'}
                </span>
              </button>
            )}
          </div>
        </Popup>
      </Marker>
    )
  },
  (prevProps, nextProps) => {
    if (
      prevProps.incident.id !== nextProps.incident.id ||
      prevProps.incident.priority !== nextProps.incident.priority ||
      prevProps.incident.status !== nextProps.incident.status ||
      prevProps.incident.title !== nextProps.incident.title ||
      prevProps.incident.description !== nextProps.incident.description ||
      prevProps.incident.requiresTransportBackup !== nextProps.incident.requiresTransportBackup ||
      prevProps.incident.transportBackupMessage !== nextProps.incident.transportBackupMessage ||
      prevProps.incident.resolvedByUnitName !== nextProps.incident.resolvedByUnitName
    ) {
      return false
    }
    if (prevProps.isSelected !== nextProps.isSelected) return false
    if (prevProps.onSelectIncident !== nextProps.onSelectIncident) return false
    if (prevProps.onOpenDispatchModal !== nextProps.onOpenDispatchModal) return false

    if (prevProps.unitsOnScene.length !== nextProps.unitsOnScene.length) return false
    for (let i = 0; i < prevProps.unitsOnScene.length; i++) {
      const p = prevProps.unitsOnScene[i]
      const n = nextProps.unitsOnScene[i]
      if (
        p.id !== n.id ||
        p.name !== n.name ||
        p.type !== n.type ||
        Math.ceil(p.actionTimer ?? 0) !== Math.ceil(n.actionTimer ?? 0)
      ) {
        return false
      }
    }
    return true
  },
)

/**
 * Memoizovaný marker pro posádku (vozidlo)
 * Důležité: useMemo pro DivIcon závisí pouze na vizuálních vlastnostech (id, name, type, status, isSelected, timerCeil),
 * nikoliv na currentCoordinates. Díky tomu Leaflet při plynulém pohybu pouze aktualizuje souřadnice přes setLatLng,
 * aniž by znovu vytvářel DOM element, což zajišťuje nepřerušené plynulé blikání majáku i při 60 FPS běhu hry!
 */
const MapUnitMarker: React.FC<{
  unit: Unit
  isSelected: boolean
  onSelectUnit: (unit: Unit) => void
}> = React.memo(({ unit, isSelected, onSelectUnit }) => {
  const { name, type, status, actionTimer } = unit
  const timerCeil = actionTimer !== undefined && actionTimer > 0 ? Math.ceil(actionTimer) : 0

  const icon = React.useMemo(
    () =>
      createUnitIcon(
        {
          name,
          type,
          status,
          actionTimer: timerCeil,
        },
        isSelected,
      ),
    [name, type, status, isSelected, timerCeil],
  )

  const eventHandlers = React.useMemo(
    () => ({
      click: () => onSelectUnit(unit),
    }),
    [onSelectUnit, unit],
  )

  return (
    <Marker
      position={unit.currentCoordinates}
      icon={icon}
      eventHandlers={eventHandlers}
    >
      <Popup>
        <div className="text-slate-100 min-w-[220px]">
          <div className="flex items-center justify-between border-b border-slate-700 pb-1 mb-1.5">
            <span className="font-bold text-sm text-slate-200">{unit.name}</span>
            <span className="px-1.5 py-0.2 text-[10px] font-mono font-bold rounded bg-slate-800 text-cyan-400 border border-slate-600">
              {unit.type}
            </span>
          </div>
          <div className="text-xs space-y-1 mb-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Domovská základna:</span>
              <span className="text-slate-200">{unit.homeBase}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Status:</span>
              <span className="font-bold text-emerald-400">
                {VEHICLE_STATUS_LABELS[unit.status]}
              </span>
            </div>
            {unit.destinationName && (
              <div className="flex justify-between">
                <span className="text-slate-400">Cíl jízdy:</span>
                <span className="text-amber-300 font-medium truncate max-w-[130px]">
                  {unit.destinationName}
                </span>
              </div>
            )}
            {unit.actionTimer !== undefined && unit.actionTimer > 0 && (
              <div className="flex justify-between bg-slate-800/80 p-1.5 rounded mt-1 border border-slate-700">
                <span className="text-slate-400">
                  {unit.status === VehicleStatus.STATUS_2
                    ? 'Ošetřování na místě:'
                    : 'Předání na příjmu:'}
                </span>
                <span className="font-mono font-bold text-amber-300">
                  {Math.ceil(unit.actionTimer)}s
                </span>
              </div>
            )}
          </div>
        </div>
      </Popup>
    </Marker>
  )
})

export const MapView: React.FC<MapViewProps> = ({
  center = [50.1432, 14.1053], // Kladno střed
  zoom = 12,
  className = 'w-full h-full',
  bases: propsBases,
  hospitals: propsHospitals,
  units: propsUnits,
  incidents: propsIncidents,
  selectedIncidentId: propsSelectedIncidentId,
  selectedUnitId: propsSelectedUnitId,
  archiveSearchQuery = '',
  onSelectIncident: propsOnSelectIncident,
  onSelectUnit: propsOnSelectUnit,
  onOpenDispatchModal,
}) => {
  // Přístup ke store, pokud nejsou data předána explicitně přes props
  const storeBases = useDispatchStore((state) => state.bases)
  const storeHospitals = useDispatchStore((state) => state.hospitals)
  const storeUnits = useDispatchStore((state) => state.units)
  const storeIncidents = useDispatchStore((state) => state.incidents)
  const storeSelectedIncidentId = useDispatchStore(
    (state) => state.selectedIncidentId,
  )
  const storeSelectedUnitId = useDispatchStore((state) => state.selectedUnitId)
  const storeSelectIncident = useDispatchStore((state) => state.selectIncident)
  const storeSelectUnit = useDispatchStore((state) => state.selectUnit)

  const bases = propsBases ?? storeBases
  const hospitals = propsHospitals ?? storeHospitals
  const units = propsUnits ?? storeUnits
  const incidents = propsIncidents ?? storeIncidents
  const selectedIncidentId =
    propsSelectedIncidentId !== undefined
      ? propsSelectedIncidentId
      : storeSelectedIncidentId
  const selectedUnitId =
    propsSelectedUnitId !== undefined ? propsSelectedUnitId : storeSelectedUnitId

  // Filtrování událostí na mapě:
  // - Aktivní události (status !== 'RESOLVED') se zobrazují vždy.
  // - Vyřešené události z archivu jsou z mapy skryté, ledaže jsou právě vybrány (kliknutím v archivu)
  //   nebo odpovídají vyhledávacímu dotazu v archivu.
  const displayedIncidents = React.useMemo(() => {
    return incidents.filter((incident) => {
      if (incident.status !== 'RESOLVED') return true
      if (selectedIncidentId === incident.id) return true
      if (archiveSearchQuery && archiveSearchQuery.trim().length > 0) {
        const query = archiveSearchQuery.toLowerCase().trim()
        return (
          incident.title.toLowerCase().includes(query) ||
          incident.description.toLowerCase().includes(query) ||
          incident.id.toLowerCase().includes(query)
        )
      }
      return false
    })
  }, [incidents, selectedIncidentId, archiveSearchQuery])

  // Filtrování posádek (vozidel) zobrazených na mapě:
  // 1. Skrýt vozidla mimo službu (STATUS_6)
  // 2. Skrýt vozidla zaparkovaná na základně (STATUS_5 bez aktivního cíle)
  // 3. Skrýt samostatné značky vozidel na místě události (STATUS_2) - jsou vizualizována indikátorem na blipu události
  const visibleUnits = React.useMemo(() => {
    return units.filter((unit) => {
      if (unit.status === VehicleStatus.STATUS_6) return false
      if (unit.status === VehicleStatus.STATUS_5 && !unit.targetCoordinates) {
        return false
      }
      if (unit.status === VehicleStatus.STATUS_2) return false
      return true
    })
  }, [units])

  const handleSelectIncident = React.useCallback(
    (incident: Incident) => {
      if (propsOnSelectIncident) {
        propsOnSelectIncident(incident)
      } else {
        storeSelectIncident(incident.id)
      }
    },
    [propsOnSelectIncident, storeSelectIncident],
  )

  const handleSelectUnit = React.useCallback(
    (unit: Unit) => {
      if (propsOnSelectUnit) {
        propsOnSelectUnit(unit)
      } else {
        storeSelectUnit(unit.id)
      }
    },
    [propsOnSelectUnit, storeSelectUnit],
  )

  return (
    <div className={`relative w-full h-full min-h-screen ${className}`}>
      <LeafletMapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        zoomAnimation={true}
        fadeAnimation={true}
        markerZoomAnimation={true}
        wheelPxPerZoomLevel={120}
        className="w-full h-full h-screen z-0"
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.esri.com/">Esri</a> &copy; OpenStreetMap contributors'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
          maxZoom={16}
        />

        <MapCenterController
          selectedIncidentId={selectedIncidentId}
          selectedUnitId={selectedUnitId}
          incidents={incidents}
          units={units}
        />

        {/* Trasy (Polylines) pro posádky v pohybu */}
        {visibleUnits.map((unit) => {
          if (!unit.targetCoordinates) return null

          const isEmergency =
            unit.status === VehicleStatus.STATUS_1 ||
            unit.status === VehicleStatus.STATUS_3

          if (unit.type === 'LZS') {
            // LZS: Letecká záchranná služba - přímý let vzdušnou čarou (vzdušný koridor)
            return (
              <React.Fragment key={`route-group-${unit.id}`}>
                {/* Podkladový stín letového koridoru */}
                <Polyline
                  positions={[unit.currentCoordinates, unit.targetCoordinates]}
                  color="#0f172a"
                  weight={5}
                  opacity={0.5}
                />
                {/* Letecký koridor vrtulníku */}
                <Polyline
                  positions={[unit.currentCoordinates, unit.targetCoordinates]}
                  color="#ec4899"
                  dashArray="8, 10"
                  weight={2.5}
                  opacity={0.85}
                />
              </React.Fragment>
            )
          }

          // Pozemní vozidla (RZP, RV): Navigace po reálných silnicích
          const remainingRoute =
            unit.routeCoordinates && unit.routeCoordinates.length > 0
              ? [
                  unit.currentCoordinates,
                  ...unit.routeCoordinates.slice(unit.routeIndex ?? 0),
                ]
              : [unit.currentCoordinates, unit.targetCoordinates]

          return (
            <React.Fragment key={`route-group-${unit.id}`}>
              {/* Vnější okraj navigace (casing jako v GPS navigaci) */}
              <Polyline
                positions={remainingRoute}
                color="#0f172a"
                weight={6}
                opacity={0.7}
              />
              {/* Vnitřní navigační trasa po silnici */}
              <Polyline
                positions={remainingRoute}
                color={isEmergency ? '#f59e0b' : '#38bdf8'}
                dashArray={unit.isRouting ? '4, 6' : undefined}
                weight={3.5}
                opacity={0.9}
              />
            </React.Fragment>
          )
        })}

        {/* 1. Výjezdové základny */}
        {bases.map((base) => {
          const baseUnits = units.filter(
            (u) => u.homeBase === base.name || u.homeBaseId === base.id,
          )

          return (
            <MapBaseMarker
              key={base.id}
              base={base}
              baseUnits={baseUnits}
            />
          )
        })}

        {/* 2. Nemocnice (Spádové příjmy a centra) */}
        {hospitals.map((hospital) => {
          return (
            <MapHospitalMarker
              key={hospital.id}
              hospital={hospital}
            />
          )
        })}

        {/* 3. Události (Incidenty - pouze aktivní, nebo vybrané/vyhledané z archivu) */}
        {displayedIncidents.map((incident) => {
          const isSelected = selectedIncidentId === incident.id
          const unitsOnScene = units.filter(
            (u) =>
              u.status === VehicleStatus.STATUS_2 &&
              u.assignedIncidentId === incident.id,
          )

          return (
            <MapIncidentMarker
              key={incident.id}
              incident={incident}
              isSelected={isSelected}
              unitsOnScene={unitsOnScene}
              onSelectIncident={handleSelectIncident}
              onOpenDispatchModal={onOpenDispatchModal}
            />
          )
        })}

        {/* 4. Posádky (Vozidla - pouze aktivní na trase nebo v transportu/předání) */}
        {visibleUnits.map((unit) => {
          const isSelected = selectedUnitId === unit.id

          return (
            <MapUnitMarker
              key={unit.id}
              unit={unit}
              isSelected={isSelected}
              onSelectUnit={handleSelectUnit}
            />
          )
        })}
      </LeafletMapContainer>
    </div>
  )
}

export default MapView
