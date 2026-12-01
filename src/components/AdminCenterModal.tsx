import React, { useState } from 'react'
import {
  X,
  Sliders,
  Building2,
  Truck,
  PhoneCall,
  AlertTriangle,
  RotateCcw,
  Zap,
  Trash2,
  Brain,
  HeartPulse,
  Clock,
  Layers,
  Flame,
  Shield,
  Activity,
  PlayCircle,
  Sparkles,
} from 'lucide-react'
import {
  type Incident,
  VehicleStatus,
  VEHICLE_STATUS_LABELS,
} from '../types/dispatch'
import { useDispatchStore } from '../store/dispatchStore'
import { callScenarios } from '../data/callScenarios'
import { createDynamicIncident } from '../data/callGenerator'

interface AdminCenterModalProps {
  onClose: () => void
}

type AdminTab = 'HOSPITALS' | 'UNITS' | 'INCIDENTS' | 'SYSTEM'

export const AdminCenterModal: React.FC<AdminCenterModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('HOSPITALS')
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>('hosp-kladno')

  // Data ze store
  const hospitals = useDispatchStore((state) => state.hospitals)
  const units = useDispatchStore((state) => state.units)
  const incidents = useDispatchStore((state) => state.incidents)
  const bases = useDispatchStore((state) => state.bases)
  const reputationScore = useDispatchStore((state) => state.reputationScore)

  // Akce ze store
  const setDepartmentOccupiedBeds = useDispatchStore(
    (state) => state.setDepartmentOccupiedBeds,
  )
  const toggleDepartmentOverload = useDispatchStore(
    (state) => state.toggleDepartmentOverload,
  )
  const setHospitalPreset = useDispatchStore(
    (state) => state.setHospitalPreset,
  )
  const setUnitStatus = useDispatchStore((state) => state.setUnitStatus)
  const teleportUnit = useDispatchStore((state) => state.teleportUnit)
  const instantFinishUnitAction = useDispatchStore(
    (state) => state.instantFinishUnitAction,
  )
  const recallUnitToBase = useDispatchStore(
    (state) => state.recallUnitToBase,
  )
  const forceResolveIncident = useDispatchStore(
    (state) => state.forceResolveIncident,
  )
  const deleteIncident = useDispatchStore((state) => state.deleteIncident)
  const clearResolvedIncidents = useDispatchStore(
    (state) => state.clearResolvedIncidents,
  )
  const triggerScenarioCall = useDispatchStore(
    (state) => state.triggerScenarioCall,
  )
  const addNewIncident = useDispatchStore((state) => state.addNewIncident)
  const advanceGameTime = useDispatchStore((state) => state.advanceGameTime)
  const setReputationScore = useDispatchStore(
    (state) => state.setReputationScore,
  )
  const resetGame = useDispatchStore((state) => state.resetGame)

  const selectedHospital =
    hospitals.find((h) => h.id === selectedHospitalId) || hospitals[0]

  // Rychlé vyvolání specifických mimořádných událostí
  const handleSpawnCustomIncident = (preset: 'CMP' | 'AIM' | 'POLYTRAUMA' | 'CPR' | 'ALLERGY') => {
    let newInc: Incident

    switch (preset) {
      case 'CMP':
        newInc = createDynamicIncident({
          title: 'Akutní CMP (Iktus) – FAST pozitivní',
          description: 'Muž 62 let, náhlá afázie, pokleslý koutek, plegie levé paže. Trombolytické okno.',
          priority: 'P1',
          requiredUnits: ['RZP', 'RV'],
          requiredDepartment: 'Iktové centrum',
        })
        break
      case 'AIM':
        newInc = createDynamicIncident({
          title: 'Akutní infarkt myokardu (STEMI)',
          description: 'Muž 58 let, svíravá bolest na hrudi, studený pot, dušnost. Podezření na STEMI.',
          priority: 'P1',
          requiredUnits: ['RV', 'RZP'],
          requiredDepartment: 'Kardiocentrum',
        })
        break
      case 'POLYTRAUMA':
        newInc = createDynamicIncident({
          title: 'Těžká dopravní nehoda – Polytrauma',
          description: 'Čelní střet dvou vozidel s kamionem, 2 těžce zraněné zaklíněné osoby.',
          priority: 'P1',
          requiredUnits: ['RV', 'RZP', 'LZS'],
          requiredDepartment: 'Trauma centrum',
          isHighway: true,
        })
        break
      case 'CPR':
        newInc = createDynamicIncident({
          title: 'Náhlá zástava oběhu – T-CPR probíhá',
          description: 'Žena 70 let, náhlý kolaps, lapavé dechy, zahájena telefonicky asistovaná resuscitace.',
          priority: 'P1',
          requiredUnits: ['RV', 'RZP'],
          requiredDepartment: 'Kardiocentrum',
          tcprActive: true,
        })
        break
      case 'ALLERGY':
        newInc = createDynamicIncident({
          title: 'Anafylaktická reakce – Quinckeho edém',
          description: 'Mladá žena po požití ořechů, masivní otok jazyka a hrtanu, inspirační stridor.',
          priority: 'P1',
          requiredUnits: ['RZP', 'RV'],
          requiredDepartment: 'JIP',
        })
        break
    }

    addNewIncident(newInc)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-purple-500/50 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden text-slate-100 ring-2 ring-purple-500/20 animate-in fade-in zoom-in-95 duration-200">
        {/* Hlavička Admin centra */}
        <div className="p-4 bg-gradient-to-r from-purple-950/90 via-slate-950 to-slate-950 border-b border-purple-900/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-900/60 border border-purple-400/60 flex items-center justify-center text-purple-300 shadow-lg shadow-purple-950/50">
              <Sliders className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white tracking-wide">
                  ADMIN CENTRUM & TESTOVACÍ PANEL
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-900/80 text-purple-200 border border-purple-500/60">
                  SIMULATION OVERRIDE
                </span>
              </div>
              <p className="text-xs text-purple-200/70">
                Simulace přetížení nemocnic a oddělení, manipulace se stavem posádek a generování výjezdů
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigační taby */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 px-4 gap-2 pt-2 text-xs">
          <button
            onClick={() => setActiveTab('HOSPITALS')}
            className={`px-4 py-2.5 rounded-t-lg font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'HOSPITALS'
                ? 'bg-slate-900 text-purple-300 border-t-2 border-purple-500 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <Building2 className="w-4 h-4 text-purple-400" />
            <span>Nemocnice & Oddělení</span>
          </button>

          <button
            onClick={() => setActiveTab('UNITS')}
            className={`px-4 py-2.5 rounded-t-lg font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'UNITS'
                ? 'bg-slate-900 text-purple-300 border-t-2 border-purple-500 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <Truck className="w-4 h-4 text-blue-400" />
            <span>Posádky & Pohyb</span>
          </button>

          <button
            onClick={() => setActiveTab('INCIDENTS')}
            className={`px-4 py-2.5 rounded-t-lg font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'INCIDENTS'
                ? 'bg-slate-900 text-purple-300 border-t-2 border-purple-500 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <PhoneCall className="w-4 h-4 text-amber-400" />
            <span>Generátor Výjezdů</span>
          </button>

          <button
            onClick={() => setActiveTab('SYSTEM')}
            className={`px-4 py-2.5 rounded-t-lg font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'SYSTEM'
                ? 'bg-slate-900 text-purple-300 border-t-2 border-purple-500 shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>Systém & Čas</span>
          </button>
        </div>

        {/* Obsah tabů */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* TAB 1: NEMOCNICE & ODDĚLENÍ */}
          {activeTab === 'HOSPITALS' && (
            <div className="space-y-5">
              {/* Výběr nemocnice */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
                {hospitals.map((h) => {
                  const isSelected = h.id === selectedHospital.id
                  const isOverloaded = h.isOverloaded || h.occupancyPercent >= 100
                  const hasIktus = h.departments.some((d) => d.type === 'Iktové centrum')
                  const hasKardio = h.departments.some((d) => d.type === 'Kardiocentrum')
                  const hasTrauma = h.departments.some((d) => d.type === 'Trauma centrum')

                  return (
                    <button
                      key={h.id}
                      onClick={() => setSelectedHospitalId(h.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                        isSelected
                          ? 'bg-purple-950/60 border-purple-500 ring-2 ring-purple-500/40 text-white shadow-lg'
                          : 'bg-slate-800/70 border-slate-700/80 hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-xs truncate mb-1" title={h.name}>{h.name}</div>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-mono text-slate-400">
                            {h.occupiedBeds}/{h.bedCapacity}
                          </span>
                          <span
                            className={`font-mono font-bold px-1.5 py-0.2 rounded text-[10px] border ${
                              isOverloaded
                                ? 'bg-red-600 text-white border-red-400'
                                : 'bg-slate-900 text-slate-300 border-slate-700'
                            }`}
                          >
                            {h.occupancyPercent} %
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {hasIktus && (
                          <span className="text-[8px] font-semibold text-purple-300 bg-purple-950/80 px-1 py-0.2 rounded border border-purple-800">
                            🧠 IC
                          </span>
                        )}
                        {hasKardio && (
                          <span className="text-[8px] font-semibold text-red-300 bg-red-950/80 px-1 py-0.2 rounded border border-red-800">
                            ❤️ K
                          </span>
                        )}
                        {hasTrauma && (
                          <span className="text-[8px] font-semibold text-rose-300 bg-rose-950/80 px-1 py-0.2 rounded border border-rose-800">
                            🚨 T
                          </span>
                        )}
                      </div>
                      {isOverloaded && (
                        <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 animate-ping" />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Detail vybrané nemocnice a globální presety */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800 mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-white">
                        {selectedHospital.name}
                      </h3>
                      {selectedHospital.departments.some((d) => d.type === 'Iktové centrum') && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-950 text-purple-300 border border-purple-700">
                          🧠 Iktové centrum (CMP)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Celková kapacita nemocnice: <span className="font-mono text-white font-bold">{selectedHospital.occupiedBeds}/{selectedHospital.bedCapacity} lůžek ({selectedHospital.occupancyPercent} %)</span>
                    </p>
                  </div>

                  {/* Globální presety pro celou nemocnici */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setHospitalPreset(selectedHospital.id, 'OVERLOAD')}
                      className="px-2.5 py-1.5 rounded-lg bg-red-950 hover:bg-red-900 text-red-200 border border-red-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                      <span>STOP STAV (100 %)</span>
                    </button>

                    <button
                      onClick={() => setHospitalPreset(selectedHospital.id, 'HEAVY')}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-950 hover:bg-amber-900 text-amber-200 border border-amber-700 text-xs font-bold transition-all cursor-pointer"
                    >
                      <span>Vytížit (85 %)</span>
                    </button>

                    <button
                      onClick={() => setHospitalPreset(selectedHospital.id, 'NORMAL')}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs font-bold transition-all cursor-pointer"
                    >
                      <span>Normál (60 %)</span>
                    </button>

                    <button
                      onClick={() => setHospitalPreset(selectedHospital.id, 'EMPTY')}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-200 border border-emerald-700 text-xs font-bold transition-all cursor-pointer"
                    >
                      <span>Uvolnit (0 %)</span>
                    </button>
                  </div>
                </div>

                {/* Jednotlivá oddělení nemocnice */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Jednotlivá oddělení a simulace jejich přetížení:</span>
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {selectedHospital.departments.map((dept) => {
                      const isOver = dept.isOverloaded || dept.occupancyPercent >= 100
                      const isIktus = dept.type === 'Iktové centrum'

                      return (
                        <div
                          key={dept.id}
                          className={`p-3.5 rounded-xl border transition-all ${
                            isOver
                              ? 'bg-red-950/30 border-red-700/80 ring-1 ring-red-600/50'
                              : isIktus
                                ? 'bg-purple-950/20 border-purple-800/60'
                                : 'bg-slate-900/90 border-slate-700/70'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-1.5">
                              {isIktus ? (
                                <Brain className="w-4 h-4 text-purple-400" />
                              ) : dept.type === 'Kardiocentrum' ? (
                                <HeartPulse className="w-4 h-4 text-red-400" />
                              ) : (
                                <Building2 className="w-4 h-4 text-blue-400" />
                              )}
                              <span className="font-bold text-xs text-white">
                                {dept.name}
                              </span>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-mono font-extrabold border ${
                                isOver
                                  ? 'bg-red-600 text-white border-red-400 animate-pulse'
                                  : 'bg-slate-800 text-slate-200 border-slate-700'
                              }`}
                            >
                              {dept.occupiedBeds} / {dept.bedCapacity} lůžek ({dept.occupancyPercent} %)
                            </span>
                          </div>

                          {/* Posuvník obsazenosti lůžek */}
                          <div className="space-y-1 mb-3">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                              <span>0 lůžek</span>
                              <span>Kapacita: {dept.bedCapacity}</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max={dept.bedCapacity}
                              value={dept.occupiedBeds}
                              onChange={(e) =>
                                setDepartmentOccupiedBeds(
                                  selectedHospital.id,
                                  dept.id,
                                  parseInt(e.target.value, 10),
                                )
                              }
                              className="w-full accent-purple-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
                            />
                          </div>

                          {/* Tlačítka pro rychlé přepnutí */}
                          <div className="flex items-center justify-between gap-1.5">
                            <button
                              onClick={() =>
                                toggleDepartmentOverload(
                                  selectedHospital.id,
                                  dept.id,
                                )
                              }
                              className={`px-3 py-1 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                                isOver
                                  ? 'bg-red-600 text-white border-red-400 hover:bg-red-700'
                                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-red-500 hover:text-red-300'
                              }`}
                            >
                              {isOver ? '🛑 STOP STAV aktivní' : '⚡ Přepnout STOP STAV'}
                            </button>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={() =>
                                  setDepartmentOccupiedBeds(
                                    selectedHospital.id,
                                    dept.id,
                                    0,
                                  )
                                }
                                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono cursor-pointer"
                                title="0 %"
                              >
                                0%
                              </button>
                              <button
                                onClick={() =>
                                  setDepartmentOccupiedBeds(
                                    selectedHospital.id,
                                    dept.id,
                                    Math.round(dept.bedCapacity * 0.5),
                                  )
                                }
                                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono cursor-pointer"
                                title="50 %"
                              >
                                50%
                              </button>
                              <button
                                onClick={() =>
                                  setDepartmentOccupiedBeds(
                                    selectedHospital.id,
                                    dept.id,
                                    dept.bedCapacity,
                                  )
                                }
                                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono cursor-pointer"
                                title="100 %"
                              >
                                100%
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: POSÁDKY & POHYB */}
          {activeTab === 'UNITS' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {units.map((unit) => {
                  return (
                    <div
                      key={unit.id}
                      className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-white">
                              {unit.name}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-950 text-blue-300 border border-blue-700">
                              {unit.type}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            Základna: {unit.homeBase}
                          </span>
                        </div>

                        {/* Dropdown statusu */}
                        <div>
                          <select
                            value={unit.status}
                            onChange={(e) =>
                              setUnitStatus(
                                unit.id,
                                e.target.value as VehicleStatus,
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                          >
                            {Object.entries(VEHICLE_STATUS_LABELS).map(
                              ([st, label]) => (
                                <option key={st} value={st}>
                                  {st} – {label}
                                </option>
                              ),
                            )}
                          </select>
                        </div>
                      </div>

                      {/* Informace o poloze a cíli */}
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                        <div className="p-2 rounded bg-slate-900 border border-slate-800">
                          <span className="text-[10px] text-slate-500 block uppercase">
                            Souřadnice:
                          </span>
                          <span className="font-mono text-slate-200">
                            {unit.currentCoordinates[0].toFixed(4)},{' '}
                            {unit.currentCoordinates[1].toFixed(4)}
                          </span>
                        </div>

                        <div className="p-2 rounded bg-slate-900 border border-slate-800">
                          <span className="text-[10px] text-slate-500 block uppercase">
                            Cíl / Navigace:
                          </span>
                          <span className="font-mono text-cyan-300 truncate block">
                            {unit.destinationName || 'Bez navigace'}
                          </span>
                        </div>
                      </div>

                      {/* Akce vozidla */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <button
                          onClick={() => instantFinishUnitAction(unit.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-purple-950 hover:bg-purple-900 text-purple-200 border border-purple-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                          title="Vynuluje časovač ošetřování nebo předání v nemocnici"
                        >
                          <Zap className="w-3.5 h-3.5 text-purple-400" />
                          <span>Dokončit akci</span>
                        </button>

                        <button
                          onClick={() => recallUnitToBase(unit.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <span>🏠 Na základnu</span>
                        </button>

                        {/* Teleport menu */}
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            const val = e.target.value
                            if (!val) return
                            if (val.startsWith('base:')) {
                              const bId = val.replace('base:', '')
                              const base = bases.find((b) => b.id === bId)
                              if (base)
                                teleportUnit(
                                  unit.id,
                                  base.coordinates,
                                  base.name,
                                )
                            } else if (val.startsWith('hosp:')) {
                              const hId = val.replace('hosp:', '')
                              const hosp = hospitals.find((h) => h.id === hId)
                              if (hosp)
                                teleportUnit(
                                  unit.id,
                                  hosp.coordinates,
                                  hosp.name,
                                )
                            } else if (val.startsWith('inc:')) {
                              const iId = val.replace('inc:', '')
                              const inc = incidents.find((i) => i.id === iId)
                              if (inc)
                                teleportUnit(unit.id, inc.coordinates, inc.title)
                            }
                            e.target.value = ''
                          }}
                          className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 cursor-pointer"
                        >
                          <option value="">🚀 Teleportovat na...</option>
                          <optgroup label="Výjezdové základny">
                            {bases.map((b) => (
                              <option key={b.id} value={`base:${b.id}`}>
                                Základna: {b.name}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Nemocnice">
                            {hospitals.map((h) => (
                              <option key={h.id} value={`hosp:${h.id}`}>
                                Nemocnice: {h.name}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Aktivní události">
                            {incidents
                              .filter((i) => i.status !== 'RESOLVED')
                              .map((i) => (
                                <option key={i.id} value={`inc:${i.id}`}>
                                  Případ: {i.title}
                                </option>
                              ))}
                          </optgroup>
                        </select>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* TAB 3: GENERÁTOR VÝJEZDŮ */}
          {activeTab === 'INCIDENTS' && (
            <div className="space-y-5">
              {/* Rychlé spouštěče klíčových diagnóz */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 mb-3 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-400" />
                  <span>Okamžité vyvolání specifických případů pro testování:</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  <button
                    onClick={() => handleSpawnCustomIncident('CMP')}
                    className="p-3 rounded-xl bg-purple-950/40 hover:bg-purple-950/80 border border-purple-600/70 text-left transition-all cursor-pointer group shadow-md"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Brain className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                      <span className="font-bold text-xs text-purple-200">
                        Akutní CMP (Iktus / FAST+)
                      </span>
                    </div>
                    <p className="text-[11px] text-purple-300/70">
                      Vyžaduje transport výhradně do Iktového centra (Slaný nelze!).
                    </p>
                  </button>

                  <button
                    onClick={() => handleSpawnCustomIncident('AIM')}
                    className="p-3 rounded-xl bg-red-950/40 hover:bg-red-950/80 border border-red-600/70 text-left transition-all cursor-pointer group shadow-md"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <HeartPulse className="w-4 h-4 text-red-400 group-hover:scale-110 transition-transform" />
                      <span className="font-bold text-xs text-red-200">
                        Infarkt myokardu (AIM / STEMI)
                      </span>
                    </div>
                    <p className="text-[11px] text-red-300/70">
                      Vyžaduje Kardiocentrum & katetrizační sál (PCI).
                    </p>
                  </button>

                  <button
                    onClick={() => handleSpawnCustomIncident('POLYTRAUMA')}
                    className="p-3 rounded-xl bg-rose-950/40 hover:bg-rose-950/80 border border-rose-600/70 text-left transition-all cursor-pointer group shadow-md"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <AlertTriangle className="w-4 h-4 text-rose-400 group-hover:scale-110 transition-transform" />
                      <span className="font-bold text-xs text-rose-200">
                        Polytrauma (Autonehoda)
                      </span>
                    </div>
                    <p className="text-[11px] text-rose-300/70">
                      Vyžaduje Trauma centrum (FN Motol / ÚVN).
                    </p>
                  </button>

                  <button
                    onClick={() => handleSpawnCustomIncident('CPR')}
                    className="p-3 rounded-xl bg-blue-950/40 hover:bg-blue-950/80 border border-blue-600/70 text-left transition-all cursor-pointer group shadow-md"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Activity className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
                      <span className="font-bold text-xs text-blue-200">
                        Zástava oběhu (KPR / NZP)
                      </span>
                    </div>
                    <p className="text-[11px] text-blue-300/70">
                      P1 událost s probíhající telefonickou resuscitací.
                    </p>
                  </button>

                  <button
                    onClick={() => handleSpawnCustomIncident('ALLERGY')}
                    className="p-3 rounded-xl bg-amber-950/40 hover:bg-amber-950/80 border border-amber-600/70 text-left transition-all cursor-pointer group shadow-md"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Shield className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                      <span className="font-bold text-xs text-amber-200">
                        Anafylaxe (Otok hrtanu)
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-300/70">
                      Kritická alergická reakce vyžadující JIP / ARO.
                    </p>
                  </button>
                </div>
              </div>

              {/* Spouštěč tísňových scénářů linky 155 */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                    <PhoneCall className="w-4 h-4 text-blue-400" />
                    <span>Tísňová linka 155 (Hovory a scénáře):</span>
                  </h4>
                  <button
                    onClick={() => triggerScenarioCall(undefined as unknown as string)}
                    className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-extrabold text-xs shadow-lg shadow-purple-950/60 flex items-center justify-center gap-1.5 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] border border-purple-400/40"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin" />
                    <span>🎲 Vyvolat náhodný call</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {callScenarios.map((sc) => (
                    <button
                      key={sc.id}
                      onClick={() => triggerScenarioCall(sc.id)}
                      className="p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-left transition-all cursor-pointer flex items-center justify-between"
                    >
                      <div className="truncate pr-2">
                        <span className="font-bold text-xs text-slate-200 block truncate">
                          {sc.diagnosis}
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate">
                          Náhodný volající a rajón základny ({sc.id})
                        </span>
                      </div>
                      <PlayCircle className="w-4 h-4 text-purple-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Správa existujících událostí */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Aktivní a vyřešené události ({incidents.length})
                  </h4>
                  <button
                    onClick={clearResolvedIncidents}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>Smazat vyřešené</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {incidents.map((inc) => (
                    <div
                      key={inc.id}
                      className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div className="truncate pr-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{inc.title}</span>
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold font-mono bg-slate-800 text-slate-300 border border-slate-700">
                            {inc.priority}
                          </span>
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-slate-800 text-slate-400">
                            {inc.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {inc.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {inc.status !== 'RESOLVED' && (
                          <button
                            onClick={() => forceResolveIncident(inc.id)}
                            className="px-2 py-1 rounded bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-700 text-[11px] font-bold cursor-pointer"
                          >
                            Vyřešit
                          </button>
                        )}
                        <button
                          onClick={() => deleteIncident(inc.id)}
                          className="p-1 rounded bg-red-950/60 hover:bg-red-900 text-red-400 border border-red-800 text-[11px] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SYSTÉM & ČAS */}
          {activeTab === 'SYSTEM' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  <span>Herní čas a rychloposuv simulace:</span>
                </h4>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => advanceGameTime(60)}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all cursor-pointer"
                  >
                    +1 minuta
                  </button>
                  <button
                    onClick={() => advanceGameTime(300)}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all cursor-pointer"
                  >
                    +5 minut
                  </button>
                  <button
                    onClick={() => advanceGameTime(1800)}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all cursor-pointer"
                  >
                    +30 minut
                  </button>
                  <button
                    onClick={() => advanceGameTime(3600)}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all cursor-pointer"
                  >
                    +1 hodina
                  </button>
                </div>
              </div>

              {/* Správa financí a XP */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Rozpočet dispečinku: <span className="text-white font-mono">{useDispatchStore.getState().budget.toLocaleString('cs-CZ')} Kč</span>
                  </h4>
                  <span className="text-xs text-purple-300 font-mono">
                    XP: {useDispatchStore.getState().xp} (Level {useDispatchStore.getState().level})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => useDispatchStore.getState().addBudget(100000, 'Admin přidání rozpočtu')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-200 border border-emerald-700 text-xs font-bold cursor-pointer"
                  >
                    +100 000 Kč
                  </button>
                  <button
                    onClick={() => useDispatchStore.getState().addBudget(500000, 'Admin přidání rozpočtu')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-200 border border-emerald-700 text-xs font-bold cursor-pointer"
                  >
                    +500 000 Kč
                  </button>
                  <button
                    onClick={() => useDispatchStore.getState().addXp(300)}
                    className="px-3 py-1.5 rounded-lg bg-purple-950 hover:bg-purple-900 text-purple-200 border border-purple-700 text-xs font-bold cursor-pointer"
                  >
                    +300 XP (Level)
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300">
                  Reputace operátora: <span className="text-white font-mono">{reputationScore} %</span>
                </h4>

                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={reputationScore}
                    onChange={(e) => setReputationScore(parseInt(e.target.value, 10))}
                    className="flex-1 accent-purple-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
                  />
                  <button
                    onClick={() => setReputationScore(100)}
                    className="px-3 py-1.5 rounded-lg bg-purple-950 hover:bg-purple-900 text-purple-200 border border-purple-700 text-xs font-bold cursor-pointer"
                  >
                    Reset na 100 %
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-red-950/20 border border-red-800/60 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-red-300">
                  Kompletní reset simulace
                </h4>
                <p className="text-xs text-slate-400">
                  Obnoví výchozí stav všech vozidel, nemocnic a událostí podle výchozích dat.
                </p>
                <button
                  onClick={() => {
                    resetGame()
                    onClose()
                  }}
                  className="px-4 py-2 rounded-lg bg-red-900 hover:bg-red-800 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restartovat celou směnu</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Patička */}
        <div className="p-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Admin centrum je aktivní – změny se promítají do hry v reálném čase.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-all cursor-pointer"
          >
            Zavřít panel
          </button>
        </div>
      </div>
    </div>
  )
}
