import React, { useState, useCallback } from 'react'
import { MapView } from './MapView'
import { CallModal } from './CallModal'
import { HospitalSelectionModal } from './HospitalSelectionModal'
import { AdminCenterModal } from './AdminCenterModal'
import { BuyBaseModal } from './BuyBaseModal'
import { BuyUnitModal } from './BuyUnitModal'
import {
  PhoneCall,
  PhoneForwarded,
  AlertTriangle,
  Building2,
  Clock,
  Truck,
  AlertCircle,
  Play,
  Pause,
  RotateCcw,
  Send,
  X,
  Navigation,
  Archive,
  ChevronDown,
  ChevronUp,
  Shield,
  Volume2,
  VolumeX,
  Sliders,
  Layers,
  Check,
  Coins,
  Award,
  Plus,
} from 'lucide-react'
import {
  type Incident,
  type IncidentPriority,
  type Unit,
  type UnitType,
  VehicleStatus,
  VEHICLE_STATUS_LABELS,
  INCIDENT_PRIORITY_LABELS,
  INCIDENT_STATUS_LABELS,
  getDispatcherLevelInfo,
} from '../types/dispatch'
import { useDispatchStore, type GameSpeed } from '../store/dispatchStore'
import { mockBases } from '../data/basesData'
import { useGameLoop } from '../hooks/useGameLoop'
import { calculateDistanceKm, formatDistance } from '../services/routingService'

/**
 * Pomocná funkce pro barevné schéma priorit událostí
 */
const getPriorityBadge = (priority: IncidentPriority) => {
  switch (priority) {
    case 'P1':
      return {
        badgeClass: 'bg-red-950/80 text-red-300 border-red-800/80 font-bold',
        borderClass: 'border-l-red-500',
        textClass: 'text-red-400',
      }
    case 'P2':
      return {
        badgeClass: 'bg-amber-950/80 text-amber-300 border-amber-800/80 font-bold',
        borderClass: 'border-l-amber-500',
        textClass: 'text-amber-400',
      }
    case 'P3':
      return {
        badgeClass: 'bg-blue-950/80 text-blue-300 border-blue-800/80 font-bold',
        borderClass: 'border-l-blue-500',
        textClass: 'text-blue-400',
      }
    case 'P4':
    default:
      return {
        badgeClass: 'bg-slate-800 text-slate-300 border-slate-700',
        borderClass: 'border-l-slate-500',
        textClass: 'text-slate-400',
      }
  }
}

/**
 * Pomocná funkce pro barevné odznaky statusu vozidel
 */
const getVehicleStatusBadge = (status: VehicleStatus) => {
  switch (status) {
    case VehicleStatus.STATUS_5: // Volný na základně
      return 'bg-emerald-950/80 text-emerald-400 border-emerald-800/70'
    case VehicleStatus.STATUS_1: // Výjezd
      return 'bg-amber-950/80 text-amber-300 border-amber-800/70 animate-pulse'
    case VehicleStatus.STATUS_2: // Na místě zásahu
      return 'bg-purple-950/80 text-purple-300 border-purple-800/70'
    case VehicleStatus.STATUS_3: // Transport pacienta
      return 'bg-sky-950/80 text-sky-300 border-sky-800/70 animate-pulse'
    case VehicleStatus.STATUS_4: // Předáno na příjmu
      return 'bg-teal-950/80 text-teal-300 border-teal-800/70'
    case VehicleStatus.STATUS_6: // Mimo službu
    default:
      return 'bg-slate-800 text-slate-400 border-slate-700'
  }
}

export const DispatchDashboard: React.FC = () => {
  // Spuštění herní smyčky dispečinku
  const {
    formattedGameTime,
    isPaused,
    gameSpeed,
    togglePause,
    setGameSpeed,
    resetGame,
  } = useGameLoop({ tickIntervalMs: 200 })

  // Data ze Zustand store
  const incidents = useDispatchStore((state) => state.incidents)
  const units = useDispatchStore((state) => state.units)
  const bases = useDispatchStore((state) => state.bases)
  const hospitals = useDispatchStore((state) => state.hospitals)
  const selectedIncidentId = useDispatchStore((state) => state.selectedIncidentId)
  const selectedUnitId = useDispatchStore((state) => state.selectedUnitId)
  const selectIncident = useDispatchStore((state) => state.selectIncident)
  const selectUnit = useDispatchStore((state) => state.selectUnit)
  const dispatchUnit = useDispatchStore((state) => state.dispatchUnit)

  // Ekonomika a progrese
  const budget = useDispatchStore((state) => state.budget)
  const xp = useDispatchStore((state) => state.xp)
  const gameTime = useDispatchStore((state) => state.gameTime)
  const setBuyBaseModalOpen = useDispatchStore((state) => state.setBuyBaseModalOpen)
  const openBuyUnitModal = useDispatchStore((state) => state.openBuyUnitModal)

  const levelInfo = getDispatcherLevelInfo(xp)

  // Admin centrum a modální okna
  const isAdminCenterOpen = useDispatchStore((state) => state.isAdminCenterOpen)
  const setAdminCenterOpen = useDispatchStore((state) => state.setAdminCenterOpen)
  const hospitalSelectionModalUnitId = useDispatchStore(
    (state) => state.hospitalSelectionModalUnitId,
  )
  const openHospitalSelectionModal = useDispatchStore(
    (state) => state.openHospitalSelectionModal,
  )
  const closeHospitalSelectionModal = useDispatchStore(
    (state) => state.closeHospitalSelectionModal,
  )

  // Tísňové hovory a reputace
  const incomingCallScenario = useDispatchStore((state) => state.incomingCallScenario)
  const isEmergencyCallsPaused = useDispatchStore((state) => state.isEmergencyCallsPaused)
  const toggleEmergencyCallsPaused = useDispatchStore(
    (state) => state.toggleEmergencyCallsPaused,
  )
  const reputationScore = useDispatchStore((state) => state.reputationScore)
  const totalCallsAnswered = useDispatchStore((state) => state.totalCallsAnswered)
  const answerCall = useDispatchStore((state) => state.answerCall)
  const dismissIncomingCall = useDispatchStore((state) => state.dismissIncomingCall)
  const isMuted = useDispatchStore((state) => state.isMuted)
  const toggleMute = useDispatchStore((state) => state.toggleMute)

  // Modální dialog pro vyslání posádek (synchronizován se storem pro automatickou pauzu)
  const dispatchModalIncident = useDispatchStore((state) => state.dispatchModalIncident)
  const openDispatchModal = useDispatchStore((state) => state.openDispatchModal)
  const closeDispatchModal = useDispatchStore((state) => state.closeDispatchModal)

  const [selectedUnitIdsForDispatch, setSelectedUnitIdsForDispatch] = useState<string[]>([])
  const [dispatchUnitFilter, setDispatchUnitFilter] = useState<'ALL' | UnitType>('ALL')
  const [isArchiveOpen, setIsArchiveOpen] = useState(true)
  const [archiveSearch, setArchiveSearch] = useState('')
  const [rightPanelTab, setRightPanelTab] = useState<'BASES' | 'HOSPITALS'>('BASES')

  const availableUnits = units.filter(
    (u) => u.status === VehicleStatus.STATUS_5,
  )

  const activeIncidents = incidents.filter((i) => i.status !== 'RESOLVED')
  const resolvedIncidents = incidents.filter((i) => i.status === 'RESOLVED')

  const filteredResolvedIncidents = resolvedIncidents.filter((incident) => {
    if (!archiveSearch.trim()) return true
    const q = archiveSearch.toLowerCase().trim()
    return (
      incident.title.toLowerCase().includes(q) ||
      incident.description.toLowerCase().includes(q) ||
      incident.id.toLowerCase().includes(q)
    )
  })

  const activeIncidentsCount = activeIncidents.length
  const readyUnitsCount = availableUnits.length

  // Posádky čekající na manuální volbu cílové nemocnice
  const transportPendingUnits = units.filter(
    (u) => u.isReadyForHospitalTransport,
  )

  const modalAvailableUnitsWithDistance = dispatchModalIncident
    ? availableUnits
        .map((unit) => {
          const distKm = calculateDistanceKm(
            unit.currentCoordinates,
            dispatchModalIncident.coordinates,
          )
          return {
            unit,
            distKm,
            formattedDist: formatDistance(distKm),
          }
        })
        .sort((a, b) => a.distKm - b.distKm)
    : []

  const filteredModalAvailableUnits = modalAvailableUnitsWithDistance.filter(
    ({ unit }) => dispatchUnitFilter === 'ALL' || unit.type === dispatchUnitFilter,
  )

  const handleOpenDispatch = useCallback((incident: Incident) => {
    setSelectedUnitIdsForDispatch([])
    setDispatchUnitFilter('ALL')
    openDispatchModal(incident)
  }, [openDispatchModal])

  const handleSelectIncident = useCallback((incident: Incident) => {
    selectIncident(incident.id)
  }, [selectIncident])

  const handleSelectUnit = useCallback((unit: Unit) => {
    selectUnit(unit.id)
  }, [selectUnit])

  const toggleUnitSelection = (unitId: string) => {
    setSelectedUnitIdsForDispatch((prev) =>
      prev.includes(unitId) ? prev.filter((id) => id !== unitId) : [...prev, unitId],
    )
  }

  const handleConfirmMultipleDispatch = () => {
    if (dispatchModalIncident && selectedUnitIdsForDispatch.length > 0) {
      selectedUnitIdsForDispatch.forEach((uId) => {
        dispatchUnit(uId, dispatchModalIncident.id)
      })
      setSelectedUnitIdsForDispatch([])
      closeDispatchModal()
    }
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 font-sans">
      {/* Horní ovládací lišta (Herní HUD: Čas, Rychlost, Stav, Admin centrum) */}
      <header className="h-12 min-h-12 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between z-20 shadow-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <h1 className="font-bold text-sm tracking-wider uppercase text-slate-100">
              Dispečink IZS Středočeský kraj
            </h1>
          </div>
          <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-mono">
            Kladno & okolí
          </span>
        </div>

        {/* Herní čas a ovládání simulace */}
        <div className="flex items-center gap-3">
          {/* Tlačítko Admin centrum */}
          <button
            onClick={() => setAdminCenterOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-purple-950/90 border border-purple-500/80 hover:bg-purple-900 text-purple-200 text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer ring-1 ring-purple-500/30 hover:scale-105 active:scale-95"
            title="Otevřít testovací Admin centrum (přetížení nemocnic, správa vozidel, generátor výjezdů)"
          >
            <Sliders className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
            <span>Admin centrum</span>
          </button>

          {/* Rozpočet ZZS */}
          <div
            title={`Finanční rozpočet záchranné služby pro nákup základen a techniky: ${budget.toLocaleString('cs-CZ')} Kč`}
            className="flex items-center gap-2 px-3 py-1 rounded-md border border-emerald-600/70 bg-emerald-950/80 text-xs font-bold shadow-sm"
          >
            <Coins className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] text-slate-400 font-normal">Rozpočet:</span>
            <span className="font-mono text-emerald-300 font-bold">
              {budget.toLocaleString('cs-CZ')} Kč
            </span>
          </div>

          {/* Úroveň dispečera a XP */}
          <div
            title={`Úroveň dispečera: ${levelInfo.level} (${levelInfo.title}) | ${levelInfo.currentXp} XP / ${levelInfo.nextLevelXp} XP`}
            className="flex items-center gap-2 px-3 py-1 rounded-md border border-purple-600/70 bg-purple-950/80 text-xs font-bold shadow-sm"
          >
            <Award className="w-3.5 h-3.5 text-purple-400" />
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-1.5 leading-none">
                <span className="text-[10px] text-purple-300 font-mono font-bold">
                  LVL {levelInfo.level}
                </span>
                <span className="text-[11px] text-white truncate max-w-[120px]">
                  {levelInfo.title}
                </span>
              </div>
              <div className="w-20 bg-slate-900 h-1 rounded-full mt-1 overflow-hidden border border-purple-800">
                <div
                  className="bg-purple-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Reputace operátora */}
          <div
            title={`Reputace operátora: ${reputationScore} % (${totalCallsAnswered} vyřízených hovorů)`}
            className={`flex items-center gap-2 px-3 py-1 rounded-md border text-xs font-bold shadow-sm ${
              reputationScore >= 80
                ? 'bg-emerald-950/80 border-emerald-700 text-emerald-300'
                : reputationScore >= 50
                  ? 'bg-amber-950/80 border-amber-700 text-amber-300'
                  : 'bg-red-950/80 border-red-700 text-red-300 animate-pulse'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span className="text-[11px] text-slate-400 font-normal">Reputace:</span>
            <span className="font-mono">{reputationScore}%</span>
            <span className="text-[10px] px-1 rounded bg-slate-900 border border-slate-700 font-mono">
              {reputationScore >= 90
                ? 'A+'
                : reputationScore >= 80
                  ? 'A'
                  : reputationScore >= 70
                    ? 'B'
                    : reputationScore >= 50
                      ? 'C'
                      : 'POZOR'}
            </span>
          </div>

          <div className="flex items-center gap-2 bg-slate-950 px-3 py-1 rounded-md border border-slate-800">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span className="text-xs text-slate-400 font-medium">Čas směny (24h):</span>
            <span className="font-mono font-bold text-sm text-cyan-300 tracking-wider">
              {formattedGameTime}
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-800/80 p-1 rounded-md border border-slate-700">
            <button
              onClick={togglePause}
              title={isPaused ? 'Spustit simulaci (Play)' : 'Pozastavit (Pause)'}
              className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                isPaused
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  <span>Pauza</span>
                </>
              )}
            </button>

            <div className="h-4 w-px bg-slate-700 mx-1" />

            {([1, 2, 5] as GameSpeed[]).map((speed) => (
              <button
                key={speed}
                onClick={() => setGameSpeed(speed)}
                className={`px-2 py-0.5 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                  gameSpeed === speed
                    ? 'bg-cyan-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/60'
                }`}
              >
                {speed}x
              </button>
            ))}

            <div className="h-4 w-px bg-slate-700 mx-1" />

            <button
              onClick={resetGame}
              title="Restartovat simulaci"
              className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-700/60 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-px bg-slate-700 mx-1" />

            {/* Vypínač zvuku (Mute toggle) */}
            <button
              onClick={toggleMute}
              title={isMuted ? 'Zapnout zvuk (Unmute)' : 'Ztlumit zvuk (Mute)'}
              className={`px-2 py-1 rounded text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isMuted
                  ? 'bg-rose-950/90 border border-rose-700/80 text-rose-300 hover:bg-rose-900 shadow-xs'
                  : 'bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:text-cyan-300 hover:border-cyan-500/50 shadow-xs'
              }`}
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span className="font-mono text-[11px] font-bold">MUTE</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="font-mono text-[11px] text-slate-300">ZVUK</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hlavní obsahová část se 3 panely */}
      <div className="flex flex-1 h-[calc(100vh-48px)] overflow-hidden relative">
        {/* Globální upozornění na posádky čekající na volbu nemocnice */}
        {transportPendingUnits.length > 0 && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 max-w-lg w-full px-4 pointer-events-auto">
            {transportPendingUnits.map((u) => (
              <div
                key={u.id}
                className="p-3 bg-slate-900/95 border-2 border-emerald-500/90 rounded-xl shadow-2xl flex items-center justify-between gap-3 text-xs backdrop-blur-md animate-bounce ring-2 ring-emerald-500/30"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping shrink-0" />
                  <div>
                    <strong className="text-emerald-300 font-bold block text-xs">
                      {u.name} – OŠETŘENÍ DOKONČENO!
                    </strong>
                    <span className="text-slate-200 text-[11px] block">
                      Pacient čeká na navedení do cílové nemocnice.
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => openHospitalSelectionModal(u.id)}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shrink-0 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Navést do nemocnice</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Levý panel: Seznam tísňových hovorů a událostí (300px) */}
        <aside className="w-[300px] min-w-[300px] max-w-[300px] h-full flex flex-col border-r border-slate-800 bg-slate-900/95 shadow-xl z-10">
          {/* Hlavička panelu */}
          <div className="p-3 border-b border-slate-800 flex items-center justify-between bg-slate-900">
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-amber-400 animate-pulse" />
              <h2 className="font-bold text-xs uppercase tracking-wider text-slate-200">
                Příjem & Události
              </h2>
            </div>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4 divide-y divide-slate-800">
            {/* Sekce: Tísňové hovory (Linka 155) */}
            <section className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 pb-1">
                <span className="flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-amber-400" />
                  Tísňová linka 155
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={toggleEmergencyCallsPaused}
                    title={
                      isEmergencyCallsPaused
                        ? 'Obnovit příjem tísňových volání'
                        : 'Zastavit příjem tísňových volání'
                    }
                    className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer border ${
                      isEmergencyCallsPaused
                        ? 'bg-amber-950/80 hover:bg-amber-900 border-amber-600/70 text-amber-300'
                        : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    {isEmergencyCallsPaused ? (
                      <>
                        <Play className="w-3 h-3 fill-current text-amber-400" />
                        <span>Spustit</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3 fill-current text-slate-400" />
                        <span>Zastavit</span>
                      </>
                    )}
                  </button>
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono text-[11px] ${
                      isEmergencyCallsPaused
                        ? 'bg-amber-950 text-amber-400 border border-amber-800/80'
                        : incomingCallScenario
                          ? 'bg-red-500/20 text-red-300 border border-red-500/40 animate-pulse'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {isEmergencyCallsPaused
                      ? 'POZASTAVENO'
                      : incomingCallScenario
                        ? 'VYZVÁNÍ'
                        : 'Aktivní'}
                  </span>
                </div>
              </div>

              {/* UPOZORNĚNÍ NA PŘÍCHOZÍ HOVOR (VYZVÁNĚNÍ) / STAV LINKY */}
              {incomingCallScenario ? (
                <div className="p-3 rounded-xl bg-gradient-to-b from-red-950/95 via-slate-900 to-red-950/90 border-2 border-red-500 shadow-2xl shadow-red-900/60 animate-pulse space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-red-400 flex items-center gap-1.5">
                      <PhoneForwarded className="w-4 h-4 animate-bounce" />
                      PŘÍCHOZÍ TÍSŇOVÝ HOVOR
                    </span>
                    <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-red-600 text-white rounded">
                      155
                    </span>
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="font-semibold text-slate-200">
                      Volající: <span className="text-amber-300">{incomingCallScenario.callerName}</span>
                    </div>
                    <p className="text-[11px] text-slate-300 italic line-clamp-2 bg-slate-950/60 p-2 rounded border border-slate-800">
                      "{incomingCallScenario.initialCallerText}"
                    </p>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={answerCall}
                      className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center gap-1.5 cursor-pointer ring-2 ring-emerald-400/50"
                    >
                      <PhoneCall className="w-4 h-4" />
                      <span>Přijmout hovor</span>
                    </button>
                    <button
                      onClick={dismissIncomingCall}
                      title="Odmítnout / Ztišit"
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : isEmergencyCallsPaused ? (
                <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/60 text-xs text-amber-300/90 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="text-[11px] font-medium">Příjem volání je pozastaven</span>
                  </div>
                  <button
                    onClick={toggleEmergencyCallsPaused}
                    className="text-[10px] font-bold text-amber-400 hover:text-amber-200 underline cursor-pointer"
                  >
                    Obnovit příjem
                  </button>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-800 text-xs text-slate-400 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[11px] text-slate-300 font-medium">Linka 155 v pohotovosti</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">PŘÍJEM AKTIVNÍ</span>
                </div>
              )}
            </section>

            {/* Sekce: Mimořádné události (Incidenty) */}
            <section className="pt-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 pb-1">
                <span>Aktivní události ({activeIncidentsCount})</span>
                <span className="bg-red-500/20 text-red-300 px-1.5 py-0.5 rounded font-mono text-[10px]">
                  P1: {activeIncidents.filter((i) => i.priority === 'P1').length}
                </span>
              </div>

              {activeIncidents.length === 0 ? (
                <div className="p-4 rounded-lg bg-slate-800/20 border border-slate-800 text-center text-xs text-slate-500">
                  Žádné aktivní mimořádné události
                </div>
              ) : (
                <div className="space-y-2">
                  {activeIncidents.map((incident) => {
                    const isSelected = selectedIncidentId === incident.id
                    const priorityStyle = getPriorityBadge(incident.priority)
                    const readyUnitForIncident = units.find(
                      (u) =>
                        u.assignedIncidentId === incident.id &&
                        u.isReadyForHospitalTransport,
                    )

                    return (
                      <div
                        key={incident.id}
                        onClick={() => selectIncident(incident.id)}
                        className={`p-2.5 rounded-md bg-slate-800/80 border-l-4 ${priorityStyle.borderClass} border-slate-700/50 hover:bg-slate-800 transition-all cursor-pointer ${
                          isSelected ? 'ring-2 ring-red-500 bg-slate-800' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span
                            className={`font-semibold ${priorityStyle.textClass} flex items-center gap-1 truncate pr-1`}
                          >
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{incident.title}</span>
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] rounded border shrink-0 ${priorityStyle.badgeClass}`}
                            title={INCIDENT_PRIORITY_LABELS[incident.priority]}
                          >
                            {incident.priority}
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 line-clamp-2 mt-1">
                          {incident.description}
                        </p>

                        {/* Banner: Připraven k transportu */}
                        {readyUnitForIncident && (
                          <div className="p-2 my-2 rounded bg-emerald-950/90 border border-emerald-500 text-emerald-200 text-xs flex items-center justify-between gap-1.5 animate-pulse">
                            <div>
                              <strong className="block text-emerald-300">Připraven k transportu!</strong>
                              <span className="text-[10px] block">Ošetření dokončeno.</span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                openHospitalSelectionModal(readyUnitForIncident.id)
                              }}
                              className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] uppercase shadow cursor-pointer shrink-0"
                            >
                              Navést
                            </button>
                          </div>
                        )}

                        {/* Výstražný banner: RV na místě vyžaduje posilu RZP pro transport */}
                        {incident.requiresTransportBackup && (
                          <div className="p-2 my-2 rounded bg-amber-950/80 border border-amber-500/80 text-amber-200 text-xs flex items-start gap-1.5 animate-pulse">
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            <div>
                              <strong className="block text-amber-300">Požadavek na převoz (RV na místě):</strong>
                              <span className="text-[11px] leading-tight block">
                                {incident.transportBackupMessage || 'RV nemůže transportovat pacienta, vyšlete RZP!'}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Informace o spádovosti a cílové nemocnici */}
                        {incident.requiredDepartment && (
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-cyan-300 bg-slate-900/90 px-1.5 py-0.5 rounded border border-cyan-800/60 font-mono">
                            <span>{incident.requiredDepartment === 'Iktové centrum' ? '🧠' : '🏥'}</span>
                            <span>Spádovost: <strong>{incident.requiredDepartment}</strong></span>
                          </div>
                        )}

                        {incident.assignedHospitalName && (
                          <div className={`mt-1 flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border font-mono ${
                            incident.hospitalDiverted
                              ? 'bg-amber-950/80 text-amber-200 border-amber-600/80'
                              : 'bg-blue-950/80 text-blue-200 border-blue-700/80'
                          }`}>
                            <span>🏥</span>
                            <span className="truncate">
                              Cíl transportu: <strong>{incident.assignedHospitalName}</strong>
                            </span>
                          </div>
                        )}

                        <div className="mt-2.5 pt-1.5 border-t border-slate-700/50 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400 font-mono">
                            Potřeba:{' '}
                            <strong className="text-cyan-300">
                              {incident.requiredUnits.join(', ')}
                            </strong>
                          </span>
                          <span className="text-amber-300/90 font-medium">
                            {INCIDENT_STATUS_LABELS[incident.status]}
                          </span>
                        </div>

                        {/* Časový limit dojezdu a odměna */}
                        {incident.responseDeadlineGameTime !== undefined && (
                          <div className="mt-1.5 pt-1.5 border-t border-slate-700/40 flex items-center justify-between text-[10px] font-mono">
                            {incident.firstArrivedGameTime !== undefined ? (
                              <span
                                className={`flex items-center gap-1 font-bold ${
                                  incident.isResponseInLimit !== false
                                    ? 'text-emerald-400'
                                    : 'text-rose-400'
                                }`}
                              >
                                <Clock className="w-3 h-3" />
                                {incident.isResponseInLimit !== false
                                  ? 'Dojezd: V limitu (+bonus)'
                                  : 'Dojezd: Po limitu (Zpoždění)'}
                              </span>
                            ) : (
                              (() => {
                                const remaining = Math.max(
                                  0,
                                  incident.responseDeadlineGameTime - gameTime,
                                )
                                const mins = Math.floor(remaining / 60)
                                const secs = Math.floor(remaining % 60)
                                const isLate =
                                  gameTime > incident.responseDeadlineGameTime

                                return (
                                  <span
                                    className={`flex items-center gap-1 font-bold ${
                                      isLate
                                        ? 'text-red-400 animate-pulse'
                                        : remaining < 180
                                          ? 'text-amber-400'
                                          : 'text-cyan-400'
                                    }`}
                                  >
                                    <Clock className="w-3 h-3" />
                                    {isLate
                                      ? `Zpoždění: +${Math.floor(
                                          (gameTime -
                                            incident.responseDeadlineGameTime) /
                                            60,
                                        )} min`
                                      : `Limit: ${mins}:${
                                          secs < 10 ? '0' : ''
                                        }${secs}`}
                                  </span>
                                )
                              })()
                            )}

                            <span className="text-emerald-300 font-bold">
                              +{(incident.rewardBudget ?? 30000).toLocaleString('cs-CZ')} Kč
                            </span>
                          </div>
                        )}

                        {/* Tlačítko pro rychlé vyslání posádky při výběru události */}
                        {isSelected && incident.status === 'PENDING' && (
                          <div className="mt-2.5 pt-2 border-t border-slate-700">
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleOpenDispatch(incident)
                              }}
                              className="w-full py-1.5 px-3 rounded bg-red-600 hover:bg-red-500 text-white font-bold text-xs tracking-wider uppercase transition-colors shadow flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Vyslat posádku</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Sekce: Archiv vyřešených výjezdů */}
            <section className="pt-3 space-y-2">
              <button
                onClick={() => setIsArchiveOpen(!isArchiveOpen)}
                className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400 pb-1 hover:text-slate-200 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Archive className="w-3.5 h-3.5" />
                  Archiv výjezdů ({resolvedIncidents.length})
                </span>
                {isArchiveOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {isArchiveOpen && (
                <div className="space-y-2 pt-1">
                  <input
                    type="text"
                    value={archiveSearch}
                    onChange={(e) => setArchiveSearch(e.target.value)}
                    placeholder="Vyhledat v archivu..."
                    className="w-full px-2 py-1 bg-slate-950 border border-slate-800 rounded text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />

                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {filteredResolvedIncidents.map((incident) => (
                      <div
                        key={incident.id}
                        onClick={() => selectIncident(incident.id)}
                        className="p-2 rounded bg-slate-900/60 border border-slate-800 hover:bg-slate-800/80 transition-colors cursor-pointer text-xs"
                      >
                        <div className="flex items-center justify-between text-[11px] mb-0.5">
                          <span className="font-semibold text-slate-300 truncate pr-1">
                            {incident.title}
                          </span>
                          <span className="text-emerald-400 font-mono text-[10px] shrink-0">
                            Vyřešeno
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 truncate">
                          {incident.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </aside>

        {/* Středový panel: Interaktivní mapa */}
        <main className="flex-1 h-full relative z-0">
          <MapView
            incidents={incidents}
            units={units}
            bases={bases}
            hospitals={hospitals}
            selectedIncidentId={selectedIncidentId}
            selectedUnitId={selectedUnitId}
            onSelectIncident={handleSelectIncident}
            onSelectUnit={handleSelectUnit}
            onOpenDispatchModal={handleOpenDispatch}
            archiveSearchQuery={archiveSearch}
          />

          {/* Modální okno pro výběr a vyslání jedné či více posádek na incident */}
          {dispatchModalIncident && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
              <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-100 ring-2 ring-cyan-500/20">
                <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4 text-cyan-400" />
                    <h3 className="font-extrabold text-sm tracking-wide">VYSÍLÁNÍ POSÁDEK K UDÁLOSTI</h3>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedUnitIdsForDispatch([])
                      closeDispatchModal()
                    }}
                    className="p-1 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 space-y-4">
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs space-y-1 shadow-inner">
                    <div className="font-bold text-rose-300 flex items-center justify-between">
                      <span>{dispatchModalIncident.title}</span>
                      <span className="px-1.5 py-0.2 rounded font-mono text-[10px] bg-red-950 text-red-300 border border-red-700">
                        {dispatchModalIncident.priority}
                      </span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {dispatchModalIncident.description}
                    </p>
                    <div className="text-slate-400 pt-1 font-mono text-[11px] flex items-center gap-1">
                      <span>Doporučené síly:</span>
                      <span className="text-cyan-300 font-bold">{dispatchModalIncident.requiredUnits.join(' + ')}</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Dostupné posádky ({availableUnits.length}):
                      </h4>
                      <span className="text-[11px] text-cyan-300 font-medium">
                        Vyberte libovolný počet posádek
                      </span>
                    </div>

                    {/* Filtr typu posádek: Vše, RZP, RV, LZS */}
                    <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800 mb-2.5">
                      {(
                        [
                          { id: 'ALL', label: 'Vše' },
                          { id: 'RZP', label: 'RZP' },
                          { id: 'RV', label: 'RV' },
                          { id: 'LZS', label: 'LZS' },
                        ] as const
                      ).map((f) => {
                        const isFilterActive = dispatchUnitFilter === f.id
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setDispatchUnitFilter(f.id)}
                            className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer text-center ${
                              isFilterActive
                                ? 'bg-cyan-600 text-white shadow-md'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                            }`}
                          >
                            {f.label}
                          </button>
                        )
                      })}
                    </div>

                    {availableUnits.length === 0 ? (
                      <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Všechny posádky jsou aktuálně na výjezdu nebo mimo službu!</span>
                      </div>
                    ) : filteredModalAvailableUnits.length === 0 ? (
                      <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-400 text-xs flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>Žádná volná posádka typu {dispatchUnitFilter}.</span>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {filteredModalAvailableUnits.map(({ unit, formattedDist }) => {
                          const isSelected = selectedUnitIdsForDispatch.includes(unit.id)

                          return (
                            <div
                              key={unit.id}
                              onClick={() => toggleUnitSelection(unit.id)}
                              className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between text-xs group ${
                                isSelected
                                  ? 'bg-emerald-950/60 border-emerald-500 shadow-md ring-1 ring-emerald-500/40 text-white'
                                  : 'bg-slate-800/90 hover:bg-slate-800 border-slate-700 hover:border-slate-500 text-slate-200'
                              }`}
                            >
                              <div className="min-w-0 pr-2 flex items-center gap-2.5">
                                <div
                                  className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                                    isSelected
                                      ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                                      : 'bg-slate-900 border-slate-700 group-hover:border-slate-500 text-transparent'
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                </div>

                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 font-bold">
                                    <Truck className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-emerald-400' : 'text-cyan-400'}`} />
                                    <span className="truncate">{unit.name}</span>
                                    <span className="px-1 py-0.2 rounded font-mono text-[10px] font-bold border shrink-0 bg-blue-950 text-blue-300 border-blue-700">
                                      {unit.type}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                                    Základna: {unit.homeBase}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <div className="flex items-center gap-1 text-[11px] text-cyan-300 font-mono font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                                  <Navigation className="w-3 h-3 text-cyan-400" />
                                  <span>{formattedDist}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    toggleUnitSelection(unit.id)
                                  }}
                                  className={`px-2.5 py-1 rounded font-bold text-[11px] transition-all shadow flex items-center gap-1 cursor-pointer ${
                                    isSelected
                                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                      : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                                  }`}
                                >
                                  {isSelected ? (
                                    <>
                                      <Check className="w-3 h-3 stroke-[3]" />
                                      <span>Vybráno</span>
                                    </>
                                  ) : (
                                    <span>Vyslat</span>
                                  )}
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
                  <div className="text-xs text-slate-400">
                    Vybráno k vyslání:{' '}
                    <span className="font-mono font-extrabold text-emerald-400 text-sm">
                      {selectedUnitIdsForDispatch.length}
                    </span>{' '}
                    posádek
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setSelectedUnitIdsForDispatch([])
                        closeDispatchModal()
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Zrušit
                    </button>
                    <button
                      onClick={handleConfirmMultipleDispatch}
                      disabled={selectedUnitIdsForDispatch.length === 0}
                      className={`px-4 py-1.5 rounded-lg text-xs font-extrabold transition-all shadow-md flex items-center gap-1.5 cursor-pointer ${
                        selectedUnitIdsForDispatch.length > 0
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/60 hover:scale-[1.02] active:scale-[0.98]'
                          : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
                      }`}
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Vyslat vybrané posádky ({selectedUnitIdsForDispatch.length})</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Pravý panel: Přehled výjezdových základen a nemocnic (320px) */}
        <aside className="w-[320px] min-w-[320px] max-w-[320px] h-full flex flex-col border-l border-slate-800 bg-slate-900/95 shadow-xl z-10">
          {/* Záložky panelu */}
          <div className="p-2 border-b border-slate-800 flex items-center gap-1.5 bg-slate-950">
            <button
              onClick={() => setRightPanelTab('BASES')}
              className={`flex-1 py-1.5 px-2 rounded text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                rightPanelTab === 'BASES'
                  ? 'bg-slate-800 text-blue-400 border border-blue-600/50 shadow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Základny ({readyUnitsCount}/{units.length})</span>
            </button>
            <button
              onClick={() => setRightPanelTab('HOSPITALS')}
              className={`flex-1 py-1.5 px-2 rounded text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                rightPanelTab === 'HOSPITALS'
                  ? 'bg-slate-800 text-emerald-400 border border-emerald-600/50 shadow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Nemocnice ({hospitals.length})</span>
            </button>
          </div>

          {/* Obsah záložky 1: Výjezdové základny & Posádky */}
          {rightPanelTab === 'BASES' && (
            <div className="flex-1 overflow-y-auto flex flex-col">
              {/* Tlačítko nákupu nové základny */}
              <div className="p-3 bg-slate-950 border-b border-slate-800">
                <button
                  onClick={() => setBuyBaseModalOpen(true)}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-blue-900/40 flex items-center justify-between transition-all cursor-pointer ring-1 ring-blue-400/50 hover:scale-[1.01] active:scale-[0.98]"
                >
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-blue-200" />
                    <span>Koupit novou základnu</span>
                  </div>
                  <span className="text-[10px] bg-blue-950/90 px-2 py-0.5 rounded-full font-mono font-bold text-blue-200 border border-blue-400/40">
                    {bases.length} / {mockBases.length}
                  </span>
                </button>
              </div>

              <div className="p-3 space-y-4 flex-1 overflow-y-auto">
                {bases.map((base) => {
                  const baseUnits = units.filter(
                    (u) => u.homeBase === base.name || u.homeBaseId === base.id,
                  )

                  const rzpCount = baseUnits.filter((u) => u.type === 'RZP').length
                  const rvCount = baseUnits.filter((u) => u.type === 'RV').length
                  const maxRzp = base.maxSlots?.RZP ?? 3
                  const maxRv = base.maxSlots?.RV ?? 1
                  const isFull = rzpCount >= maxRzp && rvCount >= maxRv

                  return (
                    <section
                      key={base.id}
                      className="space-y-2.5 bg-slate-950/70 p-3 rounded-xl border border-slate-800"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-slate-300 border-b border-slate-800 pb-1.5">
                        <div className="flex items-center gap-1.5 truncate">
                          <span>🏛️</span>
                          <span className="truncate">{base.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono text-[10px] text-cyan-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-700">
                            RZP: {rzpCount}/{maxRzp} • RV: {rvCount}/{maxRv}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        {baseUnits.map((unit) => {
                          const isSelected = selectedUnitId === unit.id
                          const isReadyForTransport = unit.isReadyForHospitalTransport

                          return (
                            <div
                              key={unit.id}
                              onClick={() => selectUnit(unit.id)}
                              className={`p-2 rounded border transition-all text-xs flex flex-col gap-1 cursor-pointer ${
                                isSelected
                                  ? 'bg-slate-800 border-blue-500 ring-1 ring-blue-500'
                                  : isReadyForTransport
                                    ? 'bg-emerald-950/50 border-emerald-500 ring-1 ring-emerald-500/50'
                                    : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-slate-200 flex items-center gap-1 truncate pr-1">
                                  <Truck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                  <span className="truncate">{unit.name}</span>
                                </span>
                                <span
                                  className={`px-1.5 py-0.2 rounded font-mono text-[10px] font-bold border shrink-0 ${getVehicleStatusBadge(unit.status)}`}
                                >
                                  {unit.status}
                                </span>
                              </div>

                              <div className="flex items-center justify-between text-[11px] text-slate-400">
                                <span>{VEHICLE_STATUS_LABELS[unit.status]}</span>

                                {unit.actionTimer !== undefined && unit.actionTimer > 0 && (
                                  <span className="font-mono text-amber-300 font-bold bg-amber-950/60 px-1 rounded border border-amber-800/80">
                                    {Math.ceil(unit.actionTimer)}s
                                  </span>
                                )}
                              </div>

                              {/* Tlačítko pro navedení posádky do nemocnice */}
                              {isReadyForTransport && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    openHospitalSelectionModal(unit.id)
                                  }}
                                  className="mt-1 w-full py-1 px-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center justify-center gap-1 shadow animate-pulse cursor-pointer"
                                >
                                  <Navigation className="w-3 h-3" />
                                  <span>Navést do nemocnice</span>
                                </button>
                              )}

                              {unit.destinationName && !isReadyForTransport && (
                                <div className="flex items-center gap-1 text-[10px] text-cyan-300/90 bg-slate-900/60 px-1.5 py-0.5 rounded truncate">
                                  <Navigation className="w-2.5 h-2.5 shrink-0" />
                                  <span className="truncate">{unit.destinationName}</span>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>

                      {/* Tlačítko pro dokoupení vozidla k základně */}
                      <button
                        onClick={() => openBuyUnitModal(base.id)}
                        className={`w-full py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                          isFull
                            ? 'bg-slate-900/50 text-slate-500 border-slate-800'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-700/80 hover:border-purple-500/60 text-slate-300 hover:text-purple-200 shadow-sm'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5 text-purple-400" />
                        <span>
                          {isFull
                            ? 'Kapacita parkoviště naplněna'
                            : 'Dokoupit vozidlo k základně'}
                        </span>
                      </button>
                    </section>
                  )
                })}
              </div>
            </div>
          )}

          {/* Obsah záložky 2: Spádové nemocnice a detailní oddělení */}
          {rightPanelTab === 'HOSPITALS' && (
            <div className="flex-1 overflow-y-auto p-3 space-y-3.5">
              {hospitals.map((hospital) => {
                const isOverloaded = hospital.isOverloaded || hospital.occupancyPercent >= 100
                const isHeavy = hospital.occupancyPercent >= 85 && !isOverloaded
                const hasIktus = hospital.departments.some((d) => d.type === 'Iktové centrum')

                // Posádky jedoucí do této nemocnice (STATUS_3) nebo předávající pacienta (STATUS_4)
                const incomingTransports = units.filter(
                  (u) =>
                    (u.status === VehicleStatus.STATUS_3 ||
                      u.status === VehicleStatus.STATUS_4) &&
                    u.targetCoordinates &&
                    Math.abs(u.targetCoordinates[0] - hospital.coordinates[0]) < 0.008 &&
                    Math.abs(u.targetCoordinates[1] - hospital.coordinates[1]) < 0.008,
                )

                return (
                  <div
                    key={hospital.id}
                    className={`p-3 rounded-xl border transition-all text-xs flex flex-col gap-2.5 ${
                      isOverloaded
                        ? 'bg-red-950/30 border-red-600/80 ring-1 ring-red-500/40'
                        : isHeavy
                          ? 'bg-amber-950/20 border-amber-700/60'
                          : 'bg-slate-800/70 border-slate-700/70'
                    }`}
                  >
                    {/* Hlavička nemocnice */}
                    <div className="flex items-start justify-between gap-1.5 border-b border-slate-700/60 pb-2">
                      <div>
                        <div className="font-bold text-slate-100 flex items-center gap-1.5">
                          <span>🏥</span>
                          <span className="text-sm">{hospital.name}</span>
                        </div>
                        {hospital.catchmentArea && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Spád: {hospital.catchmentArea}
                          </div>
                        )}
                        {hasIktus && (
                          <span className="inline-block px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-950 text-purple-300 border border-purple-700 mt-1">
                            🧠 Iktové centrum
                          </span>
                        )}
                      </div>

                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-mono whitespace-nowrap border shrink-0 ${
                          isOverloaded
                            ? 'bg-red-600 text-white border-red-400 animate-pulse'
                            : isHeavy
                              ? 'bg-amber-950 text-amber-300 border-amber-700'
                              : 'bg-blue-950 text-blue-300 border-blue-700'
                        }`}
                      >
                        {hospital.occupancyPercent} % {isOverloaded ? 'STOP STAV' : 'plno'}
                      </span>
                    </div>

                    {/* Oddělení s kapacitami */}
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                        <Layers className="w-3 h-3" />
                        <span>Kapacita jednotlivých oddělení:</span>
                      </div>

                      <div className="space-y-1.5">
                        {hospital.departments.map((dept) => {
                          const isDeptOver = dept.isOverloaded || dept.occupancyPercent >= 100
                          const isDeptHeavy = dept.occupancyPercent >= 80 && !isDeptOver

                          return (
                            <div
                              key={dept.id}
                              className="p-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px]"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-medium text-slate-200 truncate pr-1 text-[11px]">
                                  {dept.type === 'Iktové centrum' ? '🧠 ' : dept.type === 'Kardiocentrum' ? '❤️ ' : ''}
                                  {dept.name}
                                </span>
                                <span
                                  className={`font-mono font-bold px-1 rounded text-[10px] border ${
                                    isDeptOver
                                      ? 'bg-red-600 text-white border-red-400'
                                      : isDeptHeavy
                                        ? 'bg-amber-950 text-amber-300 border-amber-700'
                                        : 'bg-slate-800 text-slate-300 border-slate-700'
                                  }`}
                                >
                                  {dept.occupiedBeds}/{dept.bedCapacity} ({dept.occupancyPercent}%)
                                </span>
                              </div>

                              <div className="w-full bg-slate-950 rounded-full h-1 overflow-hidden border border-slate-800">
                                <div
                                  className={`h-full transition-all duration-300 ${
                                    isDeptOver
                                      ? 'bg-red-500'
                                      : isDeptHeavy
                                        ? 'bg-amber-500'
                                        : 'bg-emerald-500'
                                  }`}
                                  style={{
                                    width: `${Math.min(100, dept.occupancyPercent)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Příjezdy a předávání posádek */}
                    {incomingTransports.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-700/60 space-y-1">
                        <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                          Aktivní transporty:
                        </div>
                        {incomingTransports.map((u) => (
                          <div
                            key={u.id}
                            className="flex items-center justify-between text-[11px] text-slate-300 bg-slate-900/80 px-2 py-1 rounded"
                          >
                            <span className="font-semibold text-cyan-300 flex items-center gap-1">
                              <Truck className="w-3 h-3 text-cyan-400" />
                              {u.name}
                            </span>
                            <span className="font-mono text-[10px] text-amber-300">
                              {u.status === VehicleStatus.STATUS_4
                                ? `Předání (${Math.ceil(u.actionTimer ?? 0)}s)`
                                : 'Na cestě'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </aside>
      </div>

      {/* Modal okno pro příjem a vedení tísňového hovoru (Linka 155) */}
      <CallModal />

      {/* Modal okno pro manuální volbu a navedení posádky do nemocnice */}
      {hospitalSelectionModalUnitId && (
        <HospitalSelectionModal
          unitId={hospitalSelectionModalUnitId}
          onClose={closeHospitalSelectionModal}
        />
      )}

      {/* Modální okna pro ekonomiku, nákup základen a vozidel */}
      <BuyBaseModal />
      <BuyUnitModal />

      {/* Admin centrum pro testování a simulaci */}
      {isAdminCenterOpen && (
        <AdminCenterModal onClose={() => setAdminCenterOpen(false)} />
      )}
    </div>
  )
}

export default DispatchDashboard
