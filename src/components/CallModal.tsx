import React, { useState, useEffect, useRef } from 'react'
import {
  Phone,
  PhoneCall,
  MapPin,
  Heart,
  Activity,
  AlertTriangle,
  Send,
  User,
  CheckCircle,
  HelpCircle,
  Clock,
  Volume2,
  Stethoscope,
  Truck,
  Navigation,
  X,
} from 'lucide-react'
import {
  type IncidentPriority,
  type UnitType,
  type QuestionCategory,
  type QuestionQuality,
  type CallQuestion,
  type ActiveCallState,
  VehicleStatus,
} from '../types/dispatch'
import { useDispatchStore } from '../store/dispatchStore'
import { calculateDistanceKm, formatDistance } from '../services/routingService'

interface CallModalContentProps {
  activeCallState: ActiveCallState
}

const CallModalContent: React.FC<CallModalContentProps> = ({ activeCallState }) => {
  const units = useDispatchStore((state) => state.units)
  const askCallQuestion = useDispatchStore((state) => state.askCallQuestion)
  const startTcpr = useDispatchStore((state) => state.startTcpr)
  const stopTcpr = useDispatchStore((state) => state.stopTcpr)
  const tcprCompress = useDispatchStore((state) => state.tcprCompress)
  const finishCallAndDispatch = useDispatchStore(
    (state) => state.finishCallAndDispatch,
  )

  const transcriptEndRef = useRef<HTMLDivElement>(null)

  // Lokální stav formuláře karty události (čistě inicializován pro daný hovor)
  const [selectedPriority, setSelectedPriority] = useState<IncidentPriority>(
    activeCallState.scenario.correctPriority || 'P1',
  )
  const [selectedUnits, setSelectedUnits] = useState<UnitType[]>([
    ...activeCallState.scenario.recommendedUnits,
  ])
  const [immediateUnitIds, setImmediateUnitIds] = useState<string[]>([])
  const [unitFilter, setUnitFilter] = useState<'ALL' | UnitType>('ALL')
  const [notes, setNotes] = useState<string>('')
  const [activeCategory, setActiveCategory] = useState<QuestionCategory | 'ALL'>('ALL')
  const [callDuration, setCallDuration] = useState<number>(0)

  // Zpětná vazba k nebezpečným / nevhodným otázkám (přívětivý zakulacený popup)
  const [feedbackToast, setFeedbackToast] = useState<{
    message: string
    quality: QuestionQuality
    penalty?: number
  } | null>(null)

  // Metronom T-CPR auto-pulse
  const [metronomeTick, setMetronomeTick] = useState<boolean>(false)

  // Časovač délky hovoru
  useEffect(() => {
    const interval = setInterval(() => {
      setCallDuration((prev) => prev + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // Automatické mizení popupu se zpětnou vazbou po 7 sekundách
  useEffect(() => {
    if (!feedbackToast) return
    const timer = setTimeout(() => {
      setFeedbackToast(null)
    }, 7000)
    return () => clearTimeout(timer)
  }, [feedbackToast])

  // Automatické scrollování přepisu hovoru
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeCallState.transcript.length])

  // T-CPR Metronom interval (~110 bpm = cca 545ms)
  useEffect(() => {
    if (!activeCallState.isTcprActive) return

    const interval = setInterval(() => {
      setMetronomeTick((prev) => !prev)
      tcprCompress()
    }, 545)

    return () => clearInterval(interval)
  }, [activeCallState.isTcprActive, tcprCompress])

  const scenario = activeCallState.scenario
  const availableUnits = units.filter((u) => u.status === VehicleStatus.STATUS_5)

  // Získání aktuálně dostupných (odemčených a dosud nepoložených) otázek pro tuto fázi hovoru.
  // Pokud se již operátor dozvěděl potřebnou informaci, další duplicitní dotazy na totéž se nezobrazují.
  const activeAvailableQuestions = scenario.allQuestions.filter((q) => {
    if (!activeCallState.availableQuestionIds.includes(q.id)) return false
    if (activeCallState.askedQuestionIds.includes(q.id)) return false

    // 1. Lokalizace: Pokud již máme přesnou adresu (nebo ulici a město), vyloučíme ostatní otázky na lokalizaci
    if (q.category === 'LOCATION') {
      const hasExactAddress = Boolean(activeCallState.discoveredLocation.exactAddress)
      const hasStreetAndCity =
        Boolean(activeCallState.discoveredLocation.street) &&
        Boolean(activeCallState.discoveredLocation.city)

      if (hasExactAddress || hasStreetAndCity) {
        return false
      }

      // Pokud již máme město, nenabízíme otázky, které zjišťují pouze samotné město bez ulice
      if (
        activeCallState.discoveredLocation.city &&
        q.revealsLocation?.city &&
        !q.revealsLocation?.street &&
        !q.revealsLocation?.exactAddress
      ) {
        return false
      }
    }

    // 2. Vědomí: Pokud již známe stav vědomí, nenabízíme další dotazy na vědomí
    if (
      q.category === 'CONSCIOUSNESS' &&
      activeCallState.discoveredConsciousness !== undefined
    ) {
      return false
    }

    // 3. Dýchání: Pokud již známe stav dýchání, nenabízíme další dotazy na dýchání
    if (
      q.category === 'BREATHING' &&
      activeCallState.discoveredBreathing !== undefined
    ) {
      return false
    }

    // 4. Úraz: Pokud již známe stav úrazu / krvácení, nenabízíme další dotazy na úraz
    if (
      q.category === 'TRAUMA' &&
      activeCallState.discoveredTrauma !== undefined
    ) {
      return false
    }

    return true
  })

  // Filtrování otázek podle kategorie
  const filteredQuestions = activeAvailableQuestions.filter((q) => {
    if (activeCategory === 'ALL') return true
    return q.category === activeCategory
  })

  const handleAskQuestion = (q: CallQuestion) => {
    askCallQuestion(q.id)

    // Pokud má otázka zpětnou vazbu nebo je nebezpečná / nevhodná, zobrazíme přívětivý popup
    if (q.feedbackMessage) {
      setFeedbackToast({
        message: q.feedbackMessage,
        quality: q.quality || (q.isDistractor ? 'POOR' : 'ACCEPTABLE'),
        penalty:
          q.qualityPenalty !== undefined
            ? q.qualityPenalty
            : q.quality === 'DANGEROUS'
              ? 20
              : q.quality === 'POOR' || q.isDistractor
                ? 10
                : 0,
      })
    }
  }

  // Zda byl odemčen T-CPR (POUZE pokud operátor zjistil bezvědomí a zástavu dechu)
  const canStartTcpr =
    activeCallState.discoveredConsciousness === false &&
    activeCallState.discoveredBreathing === false

  const toggleUnitType = (type: UnitType) => {
    if (selectedUnits.includes(type)) {
      if (selectedUnits.length > 1) {
        setSelectedUnits(selectedUnits.filter((t) => t !== type))
      }
    } else {
      setSelectedUnits([...selectedUnits, type])
    }
  }

  const toggleImmediateUnit = (unitId: string) => {
    setImmediateUnitIds((prev) =>
      prev.includes(unitId) ? prev.filter((id) => id !== unitId) : [...prev, unitId],
    )
  }

  // Seřazení dostupných posádek podle vzdálenosti od místa události
  const availableUnitsWithDistance = availableUnits
    .map((u) => {
      const distKm = calculateDistanceKm(
        u.currentCoordinates,
        scenario.location.coordinates,
      )
      return {
        unit: u,
        distKm,
        formattedDist: formatDistance(distKm),
      }
    })
    .sort((a, b) => a.distKm - b.distKm)

  const filteredAvailableUnitsWithDistance = availableUnitsWithDistance.filter(
    ({ unit }) => unitFilter === 'ALL' || unit.type === unitFilter,
  )

  const handleFinishCall = () => {
    finishCallAndDispatch({
      priority: selectedPriority,
      requiredUnits: selectedUnits,
      title: `${scenario.diagnosis} (${scenario.location.city})`,
      notes: notes.trim() || undefined,
      dispatchImmediateUnitIds: immediateUnitIds,
    })
  }

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60)
    const secs = sec % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-6xl max-h-[92vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        
        {/* HORNÍ LIŠTA HOVORU */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-red-950/90 via-slate-900 to-slate-900 border-b border-red-900/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/50 flex items-center justify-center text-red-400 shadow-inner animate-pulse">
              <PhoneCall className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-red-600 text-white shadow">
                  Aktivní hovor 155
                </span>
                <h2 className="text-base font-black text-white tracking-wide">
                  {scenario.callerName} ({scenario.callerPhone})
                </h2>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                <span>Pacient: {scenario.patientAge || 'Věk neuveden'}</span>
                <span>•</span>
                <span>Protokol: Vědomí / Dýchání / Lokalizace</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 text-xs">
              <Activity className="w-4 h-4 text-blue-400" />
              <span className="text-slate-400">Index hovoru:</span>
              <span
                className={`font-black font-mono ${
                  activeCallState.callQualityScore >= 80
                    ? 'text-emerald-400'
                    : activeCallState.callQualityScore >= 50
                      ? 'text-amber-400'
                      : 'text-red-400'
                }`}
              >
                {activeCallState.callQualityScore} %
              </span>
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 text-xs font-mono">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span className="text-slate-400">Délka hovoru:</span>
              <span className="font-bold text-emerald-400">{formatTimer(callDuration)}</span>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950/60 border border-red-800/60 text-xs text-red-300">
              <Volume2 className="w-4 h-4 text-red-400 animate-pulse" />
              <span className="font-semibold">Nahrávání aktivní</span>
            </div>
          </div>
        </div>

        {/* ZPĚTNÁ VAZBA K NEBEZPEČNÝM / NEVHODNÝM OTÁZKÁM (ZAKULACENÝ POPUP) */}
        {feedbackToast && (
          <div className="absolute top-16 right-6 z-40 max-w-md bg-slate-900/95 border border-amber-500/80 rounded-2xl p-3.5 shadow-2xl backdrop-blur-md animate-bounce-short flex items-start gap-3 ring-1 ring-amber-400/30">
            <div
              className={`p-2 rounded-xl shrink-0 ${
                feedbackToast.quality === 'DANGEROUS'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/50'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/50'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="flex-1 pr-1">
              <div className="flex items-center justify-between mb-0.5">
                <span
                  className={`text-[11px] font-black uppercase tracking-wider ${
                    feedbackToast.quality === 'DANGEROUS'
                      ? 'text-red-400'
                      : 'text-amber-400'
                  }`}
                >
                  {feedbackToast.quality === 'DANGEROUS'
                    ? 'Kritická chyba protokolu'
                    : 'Upozornění protokolu'}
                </span>
                {feedbackToast.penalty !== undefined && feedbackToast.penalty > 0 && (
                  <span className="text-[10px] font-mono text-red-400 bg-red-950/90 px-1.5 py-0.2 rounded-full border border-red-800 font-bold">
                    -{feedbackToast.penalty} % kvality
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-medium">
                {feedbackToast.message}
              </p>
            </div>
            <button
              onClick={() => setFeedbackToast(null)}
              className="text-slate-400 hover:text-white p-1 rounded-lg transition hover:bg-slate-800 cursor-pointer"
              title="Zavřít"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* HLAVNÍ OBSAH (2 SLOUPEČKY: PŘEPIS A OTÁZKY | KARTA VÝJEZDU) */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden min-h-0">
          
          {/* LEVÝ PANEL (7 sloupců): PŘEPIS ROZHOVORU & VÝBĚR OTÁZEK */}
          <div className="lg:col-span-7 flex flex-col border-r border-slate-800/80 bg-slate-950/40 overflow-hidden min-h-0">
            
            {/* Přepis rozhovoru (chat bubliny) */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 min-h-[220px]">
              <div className="text-center my-1">
                <span className="px-3 py-1 rounded-full text-[11px] font-medium bg-slate-800/80 text-slate-400 border border-slate-700/60 inline-flex items-center gap-1.5">
                  <Phone className="w-3 h-3 text-emerald-400" />
                  Spojení navázáno – Linka 155 Středočeský kraj
                </span>
              </div>

              {activeCallState.transcript.map((msg, idx) => {
                const isOperator = msg.speaker === 'OPERATOR'
                const isSystem = msg.speaker === 'SYSTEM'

                if (isSystem) {
                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-amber-950/70 border border-amber-600/70 text-amber-200 text-xs flex items-center gap-2 shadow"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>{msg.text}</span>
                    </div>
                  )
                }

                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-2.5 ${isOperator ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isOperator && (
                      <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0 mt-0.5">
                        <User className="w-4 h-4 text-rose-400" />
                      </div>
                    )}

                    <div
                      className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed shadow-md ${
                        isOperator
                          ? 'bg-blue-600 text-white rounded-tr-none'
                          : 'bg-slate-800 text-slate-100 border border-slate-700/80 rounded-tl-none font-medium'
                      }`}
                    >
                      <div className="text-[10px] font-bold opacity-75 mb-0.5">
                        {isOperator ? 'Dispečer (Vy)' : scenario.callerName}
                      </div>
                      <p>{msg.text}</p>
                    </div>

                    {isOperator && (
                      <div className="w-7 h-7 rounded-full bg-blue-700 border border-blue-500 flex items-center justify-center text-white shrink-0 mt-0.5">
                        <Headset className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                )
              })}

              {/* Indikátor probíhající odpovědi volajícího (realistický cooldown) */}
              {activeCallState.isCallerResponding && (
                <div className="flex items-start gap-2.5 justify-start animate-fadeIn">
                  <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0 mt-0.5">
                    <User className="w-4 h-4 text-rose-400" />
                  </div>
                  <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-none bg-slate-800 text-slate-300 border border-slate-700/80 text-xs shadow-md flex items-center gap-2">
                    <span className="font-medium text-slate-400">Volající odpovídá</span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-bounce"
                        style={{ animationDelay: '0ms' }}
                      ></span>
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-bounce"
                        style={{ animationDelay: '150ms' }}
                      ></span>
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-bounce"
                        style={{ animationDelay: '300ms' }}
                      ></span>
                    </span>
                  </div>
                </div>
              )}

              <div ref={transcriptEndRef} />
            </div>

            {/* SEKCE T-CPR (TELEFONICKÁ RESUSCITACE) POKUD JE INDIKOVÁNA */}
            {canStartTcpr && (
              <div className="p-3 bg-gradient-to-r from-red-950/90 via-slate-900 to-red-950/90 border-t border-b border-red-800/80 flex flex-col gap-2 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-red-500 animate-pulse" />
                    <div>
                      <span className="text-xs font-black uppercase text-red-400 tracking-wider">
                        T-CPR Protokol (Resuscitace po telefonu / TANR)
                      </span>
                      <p className="text-[11px] text-slate-300">
                        Zjištěna zástava oběhu – navigujte volajícího podle TANR krok za krokem!
                      </p>
                    </div>
                  </div>

                  {!activeCallState.isTcprActive ? (
                    <button
                      onClick={startTcpr}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-red-900/40 transition cursor-pointer"
                    >
                      <Activity className="w-4 h-4" />
                      <span>Spustit metronom</span>
                    </button>
                  ) : (
                    <button
                      onClick={stopTcpr}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 transition cursor-pointer"
                    >
                      Pozastavit
                    </button>
                  )}
                </div>

                {scenario.tcprInstructions && scenario.tcprInstructions.length > 0 && (
                  <div className="p-2 rounded-lg bg-red-950/50 border border-red-900/60 text-[11px] text-slate-200">
                    <div className="font-bold text-red-300 uppercase tracking-wide text-[10px] mb-1 flex items-center gap-1.5">
                      <CheckCircle className="w-3 h-3 text-red-400" />
                      Kroky protokolu TANR pro operátora:
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1 text-[10.5px] text-slate-300">
                      {scenario.tcprInstructions.map((instruction, idx) => (
                        <div key={idx} className="flex items-start gap-1">
                          <span className="text-red-400 font-mono font-bold">•</span>
                          <span>{instruction}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeCallState.isTcprActive && (
                  <div className="p-2.5 rounded-xl bg-slate-950/80 border border-red-700/60 flex items-center justify-between gap-3 animate-fadeIn">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-xs transition-all ${
                          metronomeTick
                            ? 'bg-red-600 text-white scale-110 shadow-lg shadow-red-600/50'
                            : 'bg-red-950 text-red-400 border border-red-800'
                        }`}
                      >
                        {activeCallState.tcprCompressionCount}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-red-300">
                          Metronom: 110 kompresí/min
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Cyklus: {Math.floor(activeCallState.tcprCompressionCount / 30) + 1}. série (
                          {activeCallState.tcprCompressionCount % 30}/30)
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={tcprCompress}
                        className="px-3 py-1 rounded bg-red-700 hover:bg-red-600 active:scale-95 text-white font-black text-xs uppercase transition shadow cursor-pointer"
                      >
                        Stlačit (Rytmus)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* VÝBĚR OTÁZEK OPERÁTORA (PROTOKOL) */}
            <div className="p-3.5 bg-slate-900/90 border-t border-slate-800 flex flex-col shrink-0 max-h-[220px]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black uppercase text-slate-300 tracking-wider flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
                  Otázky protokolu Linky 155:
                </span>

                {/* Filtry kategorií */}
                <div className="flex items-center gap-1 text-[11px]">
                  <button
                    onClick={() => setActiveCategory('ALL')}
                    className={`px-2 py-0.5 rounded transition ${
                      activeCategory === 'ALL'
                        ? 'bg-blue-600 text-white font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Vše
                  </button>
                  <button
                    onClick={() => setActiveCategory('LOCATION')}
                    className={`px-2 py-0.5 rounded transition ${
                      activeCategory === 'LOCATION'
                        ? 'bg-blue-600 text-white font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Lokalizace
                  </button>
                  <button
                    onClick={() => setActiveCategory('CONSCIOUSNESS')}
                    className={`px-2 py-0.5 rounded transition ${
                      activeCategory === 'CONSCIOUSNESS'
                        ? 'bg-blue-600 text-white font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Vědomí
                  </button>
                  <button
                    onClick={() => setActiveCategory('BREATHING')}
                    className={`px-2 py-0.5 rounded transition ${
                      activeCategory === 'BREATHING'
                        ? 'bg-blue-600 text-white font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Dýchání
                  </button>
                  <button
                    onClick={() => setActiveCategory('TCPR')}
                    className={`px-2 py-0.5 rounded transition ${
                      activeCategory === 'TCPR'
                        ? 'bg-red-600 text-white font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    TANR
                  </button>
                  <button
                    onClick={() => setActiveCategory('TRAUMA')}
                    className={`px-2 py-0.5 rounded transition ${
                      activeCategory === 'TRAUMA'
                        ? 'bg-blue-600 text-white font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Úraz
                  </button>
                </div>
              </div>

              {/* Seznam otázek */}
              <div className="grid grid-cols-1 gap-1.5 overflow-y-auto pr-1 max-h-[160px]">
                {filteredQuestions.length === 0 ? (
                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs text-slate-400 text-center flex flex-col items-center justify-center gap-1 py-4">
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                    <span>Všechny dostupné otázky pro tuto fázi byly položeny.</span>
                    <span className="text-[11px] text-slate-500">
                      Zvolte prioritu, vyberte posádky a odešlete tísňový výjezd.
                    </span>
                  </div>
                ) : (
                  filteredQuestions.map((q) => {
                    const isAsked = activeCallState.askedQuestionIds.includes(q.id)
                    const isResponding = Boolean(activeCallState.isCallerResponding)

                    return (
                      <button
                        key={q.id}
                        onClick={() => !isAsked && !isResponding && handleAskQuestion(q)}
                        disabled={isAsked || isResponding}
                        className={`text-left p-2 rounded-lg text-xs transition flex items-start justify-between gap-2 border ${
                          isAsked
                            ? 'bg-slate-950/50 border-slate-800/80 text-slate-500 cursor-default opacity-60'
                            : isResponding
                              ? 'bg-slate-800/50 border-slate-700/50 text-slate-400 opacity-60 cursor-not-allowed'
                              : 'bg-slate-800/90 hover:bg-slate-750 border-slate-700/80 text-slate-200 hover:border-blue-500/80 cursor-pointer shadow-sm'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-black uppercase shrink-0 mt-0.5 ${
                              q.category === 'LOCATION'
                                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                : q.category === 'CONSCIOUSNESS'
                                  ? 'bg-purple-950 text-purple-400 border border-purple-800'
                                  : q.category === 'BREATHING'
                                    ? 'bg-sky-950 text-sky-400 border border-sky-800'
                                    : q.category === 'TCPR'
                                      ? 'bg-red-950 text-red-400 border border-red-800'
                                      : q.category === 'TRAUMA'
                                        ? 'bg-amber-950 text-amber-400 border border-amber-800'
                                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}
                          >
                            {q.category === 'LOCATION'
                              ? 'LOKACE'
                              : q.category === 'CONSCIOUSNESS'
                                ? 'VĚDOMÍ'
                                : q.category === 'BREATHING'
                                  ? 'DECH'
                                  : q.category === 'TCPR'
                                    ? 'TANR'
                                    : q.category === 'TRAUMA'
                                      ? 'ÚRAZ'
                                      : 'INFO'}
                          </span>
                          <span className="font-medium">{q.text}</span>
                        </div>

                        {isAsked ? (
                          <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : isResponding ? (
                          <span className="text-[10px] font-medium text-slate-400 shrink-0 mt-0.5 italic">
                            Čekejte...
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-blue-400 shrink-0 mt-0.5">
                            Položit →
                          </span>
                        )}
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          </div>

          {/* PRAVÝ PANEL (5 sloupců): KARTA VÝJEZDU / DISPEČERSKÉ ZADÁNÍ */}
          <div className="lg:col-span-5 p-4 flex flex-col justify-between bg-slate-900/95 overflow-y-auto space-y-4">
            
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-rose-400" />
                  <h3 className="text-xs font-black uppercase text-slate-200 tracking-wider">
                    Karta tísňového výjezdu
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  ID: {scenario.id}
                </span>
              </div>

              {/* 1. Zjištěná lokalizace */}
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5">
                <div className="text-[11px] font-bold uppercase text-emerald-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Zjištěná lokalita výjezdu:</span>
                </div>
                <div className="text-xs font-medium text-slate-200">
                  {scenario.location.exactAddress ||
                    `${scenario.location.street}, ${scenario.location.city}`}
                </div>
                {scenario.location.landmark && (
                  <div className="text-[11px] text-slate-400 italic">
                    Orientační bod: {scenario.location.landmark}
                  </div>
                )}
              </div>

              {/* 2. Zjištěný stav pacienta */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Vědomí</div>
                  <div
                    className={`font-black mt-0.5 ${
                      activeCallState.discoveredConsciousness === false
                        ? 'text-red-400'
                        : activeCallState.discoveredConsciousness === true
                          ? 'text-emerald-400'
                          : 'text-slate-500'
                    }`}
                  >
                    {activeCallState.discoveredConsciousness === false
                      ? 'BEZVĚDOMÍ'
                      : activeCallState.discoveredConsciousness === true
                        ? 'Při vědomí'
                        : 'Nezjištěno'}
                  </div>
                </div>

                <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Dýchání</div>
                  <div
                    className={`font-black mt-0.5 ${
                      activeCallState.discoveredBreathing === false
                        ? 'text-red-400 animate-pulse'
                        : activeCallState.discoveredBreathing === true
                          ? 'text-emerald-400'
                          : 'text-slate-500'
                    }`}
                  >
                    {activeCallState.discoveredBreathing === false
                      ? 'NEDÝCHÁ (NZP)'
                      : activeCallState.discoveredBreathing === true
                        ? 'Dýchá'
                        : 'Nezjištěno'}
                  </div>
                </div>

                <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Úraz</div>
                  <div
                    className={`font-black mt-0.5 ${
                      activeCallState.discoveredTrauma === true
                        ? 'text-amber-400'
                        : activeCallState.discoveredTrauma === false
                          ? 'text-slate-300'
                          : 'text-slate-500'
                    }`}
                  >
                    {activeCallState.discoveredTrauma === true
                      ? 'Úraz / Krvácení'
                      : activeCallState.discoveredTrauma === false
                        ? 'Bez úrazu'
                        : 'Nezjištěno'}
                  </div>
                </div>
              </div>

              {/* 3. Volba priority (P1 - P4) */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase text-slate-300 tracking-wider block">
                  Stanovení priority výjezdu (Naléhavost):
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['P1', 'P2', 'P3', 'P4'] as IncidentPriority[]).map((p) => {
                    const isSelected = selectedPriority === p
                    return (
                      <button
                        key={p}
                        onClick={() => setSelectedPriority(p)}
                        className={`py-2 px-2 rounded-lg text-xs font-black transition border cursor-pointer ${
                          isSelected
                            ? p === 'P1'
                              ? 'bg-red-600 border-red-400 text-white shadow-lg shadow-red-900/50'
                              : p === 'P2'
                                ? 'bg-amber-600 border-amber-400 text-white shadow-lg shadow-amber-900/50'
                                : p === 'P3'
                                  ? 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-900/50'
                                  : 'bg-slate-700 border-slate-500 text-white'
                            : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 4. Požadované typy posádek (RZP, RV, LZS) */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase text-slate-300 tracking-wider block">
                  Doporučené složení posádek:
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['RZP', 'RV', 'LZS'] as UnitType[]).map((type) => {
                    const isSelected = selectedUnits.includes(type)
                    return (
                      <button
                        key={type}
                        onClick={() => toggleUnitType(type)}
                        className={`py-1.5 px-2 rounded-lg text-xs font-black transition border cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 border-emerald-400 text-white shadow-md'
                            : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {type}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 5. Okamžité vyslání konkrétních dostupných posádek (zaškrtávací výběr více jednotek) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase text-slate-300 tracking-wider flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Okamžitý výjezd posádek:</span>
                  </label>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-slate-400">
                      Vybráno:{' '}
                      <strong className="text-cyan-300 font-mono">{immediateUnitIds.length}</strong>
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="text-emerald-400 font-normal">Volných: {availableUnits.length}</span>
                  </div>
                </div>

                {/* Filtr typu posádek: Vše, RZP, RV, LZS */}
                <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-lg border border-slate-800">
                  {(
                    [
                      { id: 'ALL', label: 'Vše' },
                      { id: 'RZP', label: 'RZP' },
                      { id: 'RV', label: 'RV' },
                      { id: 'LZS', label: 'LZS' },
                    ] as const
                  ).map((f) => {
                    const isFilterActive = unitFilter === f.id
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setUnitFilter(f.id)}
                        className={`flex-1 py-1 px-1.5 rounded-md text-[11px] font-bold transition-all cursor-pointer text-center ${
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
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 text-xs text-amber-300/90 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Žádná volná posádka na základnách. Výjezd lze založit a vyslat posádku po uvolnění.</span>
                  </div>
                ) : filteredAvailableUnitsWithDistance.length === 0 ? (
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>Žádná volná posádka typu {unitFilter}.</span>
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {filteredAvailableUnitsWithDistance.map(({ unit: u, formattedDist }) => {
                      const isChecked = immediateUnitIds.includes(u.id)
                      const isRecommended = selectedUnits.includes(u.type)

                      return (
                        <div
                          key={u.id}
                          onClick={() => toggleImmediateUnit(u.id)}
                          className={`p-2 rounded-lg border transition-all flex items-center justify-between text-xs cursor-pointer select-none ${
                            isChecked
                              ? 'bg-blue-950/90 border-blue-500 shadow-md text-white'
                              : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-300 hover:text-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* Checkbox */}
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleImmediateUnit(u.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-blue-600 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-blue-500 shrink-0"
                            />

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-100 truncate">{u.name}</span>
                                <span
                                  className={`px-1 py-0.2 rounded font-mono text-[10px] font-bold border ${
                                    u.type === 'LZS'
                                      ? 'bg-amber-950 text-amber-300 border-amber-700'
                                      : u.type === 'RV'
                                        ? 'bg-purple-950 text-purple-300 border-purple-700'
                                        : 'bg-blue-950 text-blue-300 border-blue-700'
                                  }`}
                                >
                                  {u.type}
                                </span>
                                {isRecommended && (
                                  <span className="text-[9px] px-1 rounded bg-emerald-950/90 text-emerald-300 border border-emerald-700/80 font-bold">
                                    Doporučeno
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate mt-0.5">
                                Základna: {u.homeBase}
                              </div>
                            </div>
                          </div>

                          {/* Vzdálenost od události */}
                          <div
                            title={`Vzdálenost od místa události: ${formattedDist}`}
                            className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900/90 border border-slate-800 font-mono text-[11px] font-bold text-cyan-300 shrink-0 ml-2 shadow-xs"
                          >
                            <Navigation className="w-3 h-3 text-cyan-400" />
                            <span>{formattedDist}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* 6. Dispečerské poznámky */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-300 tracking-wider block">
                  Poznámka pro posádku do tabletu:
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Např. 3. patro, zvonek Novákovi, pacient po kolapsu, T-CPR vedeno..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>
            </div>

            {/* TLAČÍTKO UKONČENÍ A VYSLÁNÍ */}
            <div className="pt-2 border-t border-slate-800">
              <button
                onClick={handleFinishCall}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 active:scale-[0.98] text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-red-900/40 transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Ukončit hovor a předat výjezd posádkám</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export const CallModal: React.FC = () => {
  const activeCallState = useDispatchStore((state) => state.activeCallState)
  if (!activeCallState) return null

  return <CallModalContent key={activeCallState.scenario.id} activeCallState={activeCallState} />
}

function Headset(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 11h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z" />
      <path d="M19 11h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z" />
      <path d="M21 16v1a5 5 0 0 1-5 5H8" />
      <path d="M3 14V8a9 9 0 0 1 18 0v6" />
    </svg>
  )
}
