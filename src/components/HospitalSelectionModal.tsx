import React, { useState } from 'react'
import {
  X,
  Building2,
  Navigation,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Brain,
  HeartPulse,
  Activity,
  Layers,
  Info,
} from 'lucide-react'
import {
  type Hospital,
  type HospitalDepartmentType,
} from '../types/dispatch'
import {
  useDispatchStore,
  calculateDistanceKm,
  formatDistance,
} from '../store/dispatchStore'

interface HospitalSelectionModalProps {
  unitId: string
  onClose: () => void
}

export const HospitalSelectionModal: React.FC<HospitalSelectionModalProps> = ({
  unitId,
  onClose,
}) => {
  const units = useDispatchStore((state) => state.units)
  const hospitals = useDispatchStore((state) => state.hospitals)
  const incidents = useDispatchStore((state) => state.incidents)
  const dispatchUnitToHospital = useDispatchStore(
    (state) => state.dispatchUnitToHospital,
  )

  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const unit = units.find((u) => u.id === unitId)
  if (!unit) return null

  const assignedIncident = incidents.find(
    (i) => i.id === unit.assignedIncidentId,
  )

  // Automatické zjištění diagnózy a požadované specializace
  let requiredDept: HospitalDepartmentType | undefined =
    assignedIncident?.requiredDepartment || unit.transportDepartment

  const incidentContext = assignedIncident
    ? `${assignedIncident.title} ${assignedIncident.description}`.toLowerCase()
    : ''

  const isCmp =
    requiredDept === 'Iktové centrum' ||
    incidentContext.includes('cmp') ||
    incidentContext.includes('iktus') ||
    incidentContext.includes('mrtvice') ||
    incidentContext.includes('mozkov') ||
    incidentContext.includes('fast') ||
    incidentContext.includes('afázie')

  if (!requiredDept && isCmp) {
    requiredDept = 'Iktové centrum'
  }

  // Seřazení nemocnic podle vzdálenosti od aktuální polohy posádky
  const sortedHospitals = [...hospitals].map((h) => {
    const distanceKm = calculateDistanceKm(unit.currentCoordinates, h.coordinates)
    const targetDeptType = requiredDept || 'Urgentní příjem'
    const dept = h.departments.find(
      (d) =>
        d.type === targetDeptType ||
        (targetDeptType === 'Trauma centrum' && d.type.toLowerCase().includes('trauma')),
    )

    const hasRequiredDept = !requiredDept || h.departments.some(
      (d) =>
        d.type === requiredDept ||
        (requiredDept === 'Trauma centrum' && d.type.toLowerCase().includes('trauma')),
    )

    const isDeptFull = dept ? dept.isOverloaded || dept.occupancyPercent >= 100 || dept.occupiedBeds >= dept.bedCapacity : false
    const isHospFull = h.isOverloaded || h.occupancyPercent >= 100

    return {
      hospital: h,
      distanceKm,
      travelTimeMin: Math.max(2, Math.round(distanceKm * 1.6)),
      targetDept: dept,
      hasRequiredDept,
      isDeptFull,
      isHospFull,
      isEligible: hasRequiredDept && !isDeptFull && !isHospFull,
    }
  }).sort((a, b) => {
    // Upřednostnit způsobilé nemocnice se specializací, potom podle vzdálenosti
    if (a.isEligible && !b.isEligible) return -1
    if (!a.isEligible && b.isEligible) return 1
    return a.distanceKm - b.distanceKm
  })

  const handleSelectHospital = (hospital: Hospital, deptType?: HospitalDepartmentType) => {
    setErrorMessage(null)
    const result = dispatchUnitToHospital(unit.id, hospital.id, deptType || (requiredDept as any))
    if (!result.success) {
      setErrorMessage(result.error || 'Nemocnici nelze zvolit z důvodu vyčerpání kapacity.')
    } else {
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-slate-100 ring-1 ring-blue-500/30 animate-in fade-in zoom-in-95 duration-200">
        {/* Hlavička */}
        <div className="p-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-950/80 border border-blue-500/50 flex items-center justify-center text-blue-400 shadow-inner">
              <Navigation className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  NAVEDENÍ POSÁDKY DO NEMOCNICE
                </h2>
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-blue-900/60 text-blue-300 border border-blue-700/60">
                  {unit.name} ({unit.type})
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Zvolte cílové zdravotnické zařízení a oddělení pro transport pacienta z místa zásahu
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informační panel o pacientovi a události */}
        {assignedIncident && (
          <div className="p-3.5 bg-slate-800/60 border-b border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-2.5 rounded bg-slate-900/80 border border-slate-700/60 flex items-start gap-2">
              <Activity className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                  Diagnóza / Událost:
                </span>
                <span className="font-semibold text-slate-100 block">
                  {assignedIncident.title}
                </span>
                <span className="text-[11px] text-slate-300 line-clamp-1 mt-0.5">
                  {assignedIncident.description}
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded bg-slate-900/80 border border-slate-700/60 flex items-start gap-2">
              {isCmp ? (
                <Brain className="w-4 h-4 text-purple-400 shrink-0 mt-0.5 animate-pulse" />
              ) : requiredDept === 'Kardiocentrum' ? (
                <HeartPulse className="w-4 h-4 text-red-400 shrink-0 mt-0.5 animate-pulse" />
              ) : (
                <Building2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                  Požadovaná specializace:
                </span>
                <span
                  className={`font-bold inline-block px-1.5 py-0.5 rounded text-[11px] mt-0.5 border ${
                    isCmp
                      ? 'bg-purple-950 text-purple-300 border-purple-700'
                      : requiredDept === 'Kardiocentrum'
                        ? 'bg-red-950 text-red-300 border-red-700'
                        : 'bg-blue-950 text-blue-300 border-blue-700'
                  }`}
                >
                  {isCmp
                    ? '🧠 Iktové centrum (CMP / Mrtvice)'
                    : requiredDept || 'Urgentní příjem'}
                </span>
                {isCmp && (
                  <span className="text-[10px] text-purple-300/80 block mt-1">
                    ⚠️ Pacient nesmí být směřován do nemocnice bez Iktového centra!
                  </span>
                )}
              </div>
            </div>

            <div className="p-2.5 rounded bg-slate-900/80 border border-slate-700/60 flex items-start gap-2">
              <Clock className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                  Stav posádky na místě:
                </span>
                <span className="font-semibold text-emerald-400 block">
                  Připraven k okamžitému transportu
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Čeká na navedení dispečerem do nemocnice
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Chybové / varovné hlášení */}
        {errorMessage && (
          <div className="mx-4 mt-3 p-3 bg-red-950/90 border border-red-500/80 rounded-lg text-red-200 text-xs flex items-start gap-2.5 animate-bounce">
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong className="block text-red-300 font-bold mb-0.5">
                Vyslání nelze provést:
              </strong>
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-400 hover:text-white text-xs font-bold px-1"
            >
              ✕
            </button>
          </div>
        )}

        {/* Seznam spádových nemocnic */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {sortedHospitals.map(({ hospital, distanceKm, travelTimeMin, targetDept, hasRequiredDept, isDeptFull, isEligible }) => {
            const hasIktus = hospital.departments.some((d) => d.type === 'Iktové centrum')
            const hasKardio = hospital.departments.some((d) => d.type === 'Kardiocentrum')
            const hasTrauma = hospital.departments.some((d) => d.type.toLowerCase().includes('trauma'))
            const hasBurn = hospital.departments.some((d) => d.type === 'Popáleninové centrum')
            const hasOrtho = hospital.departments.some((d) => d.type === 'Ortopedie')
            const hasGyn = hospital.departments.some((d) => d.type === 'Gynekologie a porodnice')
            const hasRehab = hospital.departments.some((d) => d.type === 'Rehabilitace')

            return (
              <div
                key={hospital.id}
                className={`p-4 rounded-xl border transition-all ${
                  isEligible
                    ? 'bg-slate-800/80 border-slate-700 hover:border-blue-500/80 hover:bg-slate-800 shadow-md'
                    : !hasRequiredDept
                      ? 'bg-slate-900/60 border-slate-800/80 opacity-75'
                      : 'bg-red-950/20 border-red-800/60 opacity-85'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-700/60 pb-3 mb-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${
                        isEligible
                          ? 'bg-blue-950 text-blue-400 border-blue-600/60'
                          : !hasRequiredDept
                            ? 'bg-slate-800 text-slate-500 border-slate-700'
                            : 'bg-red-950 text-red-400 border-red-700'
                      }`}
                    >
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-sm text-white">{hospital.name}</h3>
                        {hospital.catchmentArea && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-800 text-slate-400 border border-slate-700">
                            Spádovost: {hospital.catchmentArea}
                          </span>
                        )}
                        {hasIktus && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-purple-950 text-purple-300 border border-purple-700">
                            🧠 Iktové centrum
                          </span>
                        )}
                        {hasTrauma && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-rose-950 text-rose-300 border border-rose-700">
                            🚨 Trauma centrum
                          </span>
                        )}
                        {hasKardio && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-red-950 text-red-300 border border-red-700">
                            ❤️ Kardiocentrum
                          </span>
                        )}
                        {hasBurn && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-orange-950 text-orange-300 border border-orange-700">
                            🔥 Popáleninové centrum
                          </span>
                        )}
                        {hasOrtho && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-cyan-950 text-cyan-300 border border-cyan-700">
                            🦴 Ortopedie
                          </span>
                        )}
                        {hasGyn && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-pink-950 text-pink-300 border border-pink-700">
                            👶 Porodnice & Perinatologie
                          </span>
                        )}
                        {hasRehab && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-700">
                            🏃 Rehabilitační centrum
                          </span>
                        )}
                      </div>
                      {hospital.address && (
                        <p className="text-[11px] text-slate-400 mt-0.5">{hospital.address}</p>
                      )}
                    </div>
                  </div>

                  {/* Vzdálenost a orientační čas */}
                  <div className="flex items-center gap-4 text-xs shrink-0 self-end lg:self-center">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700/80 font-mono text-slate-300">
                      <Navigation className="w-3.5 h-3.5 text-blue-400" />
                      <span>{formatDistance(distanceKm)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700/80 font-mono text-cyan-300">
                      <Clock className="w-3.5 h-3.5 text-cyan-400" />
                      <span>~{travelTimeMin} min dojezdu</span>
                    </div>
                  </div>
                </div>

                {/* Varování při absenci specializace nebo STOP STAVU */}
                {!hasRequiredDept && isCmp && (
                  <div className="mb-3 p-2.5 rounded-lg bg-amber-950/60 border border-amber-600/70 text-amber-200 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      <strong>Nemá Iktové centrum:</strong> {hospital.name} nedisponuje iktovou jednotkou – pacienta s podezřením na CMP sem nelze vyslat!
                    </span>
                  </div>
                )}

                {isDeptFull && hasRequiredDept && (
                  <div className="mb-3 p-2.5 rounded-lg bg-red-950/80 border border-red-500/80 text-red-200 text-xs flex items-center gap-2 animate-pulse">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>
                      <strong>STOP STAV oddělení ({targetDept?.name}):</strong> Kapacita je plně vyčerpána ({targetDept?.occupiedBeds}/{targetDept?.bedCapacity} lůžek, 100 %).
                    </span>
                  </div>
                )}

                {/* Rozpad oddělení nemocnice s kapacitami */}
                <div className="mb-3">
                  <div className="text-[11px] font-semibold text-slate-400 mb-1.5 flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Oddělení a aktuální obsazenost lůžek:</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {hospital.departments.map((dept) => {
                      const isOverloaded = dept.isOverloaded || dept.occupancyPercent >= 100
                      const isHeavy = dept.occupancyPercent >= 80 && !isOverloaded
                      const isTarget = dept.type === requiredDept

                      return (
                        <div
                          key={dept.id}
                          className={`p-2 rounded-lg border text-xs flex flex-col justify-between ${
                            isTarget
                              ? 'bg-blue-950/40 border-blue-500/60 ring-1 ring-blue-500/30'
                              : 'bg-slate-900/70 border-slate-700/60'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-[11px] text-slate-200 truncate pr-1">
                              {dept.type === 'Iktové centrum' ? '🧠 ' : dept.type === 'Kardiocentrum' ? '❤️ ' : ''}
                              {dept.name}
                            </span>
                            <span
                              className={`px-1 py-0.2 rounded text-[10px] font-mono font-bold border ${
                                isOverloaded
                                  ? 'bg-red-600 text-white border-red-400'
                                  : isHeavy
                                    ? 'bg-amber-950 text-amber-300 border-amber-700'
                                    : 'bg-slate-800 text-slate-300 border-slate-700'
                              }`}
                            >
                              {dept.occupiedBeds}/{dept.bedCapacity}
                            </span>
                          </div>

                          <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden border border-slate-700/60 mb-1">
                            <div
                              className={`h-full transition-all duration-300 ${
                                isOverloaded
                                  ? 'bg-red-500'
                                  : isHeavy
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(100, dept.occupancyPercent)}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-slate-400">{dept.occupancyPercent} %</span>
                            <span
                              className={`font-semibold ${
                                isOverloaded
                                  ? 'text-red-400 animate-pulse'
                                  : isHeavy
                                    ? 'text-amber-400'
                                    : 'text-emerald-400'
                              }`}
                            >
                              {isOverloaded ? 'STOP STAV' : isHeavy ? 'Vytíženo' : 'Volno'}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Tlačítko pro vyslání */}
                <div className="flex justify-end pt-1">
                  <button
                    onClick={() => handleSelectHospital(hospital, targetDept?.type)}
                    className={`px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-2 transition-all shadow-md ${
                      isEligible
                        ? 'bg-blue-600 hover:bg-blue-500 text-white ring-1 ring-blue-400 active:scale-95 cursor-pointer'
                        : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700/80 cursor-pointer'
                    }`}
                  >
                    {isEligible ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-blue-200" />
                        <span>Vyslat posádku do {hospital.name}</span>
                      </>
                    ) : !hasRequiredDept ? (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                        <span>Chybí požadované pracoviště</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-red-400" />
                        <span>Oddělení přetíženo (STOP STAV)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Patička */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-400" />
            <span>
              Při volbě plného zařízení nebo zařízení bez adekvátního pracoviště obdržíte varování a transport nebude zahájen.
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
          >
            Zavřít
          </button>
        </div>
      </div>
    </div>
  )
}
