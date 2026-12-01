import { create } from 'zustand'
import {
  type Base,
  type Hospital,
  type HospitalDepartment,
  type HospitalDepartmentType,
  type Unit,
  type Incident,
  type Coordinates,
  type IncidentPriority,
  type UnitType,
  type CallScenario,
  type ActiveCallState,
  VehicleStatus,
  VEHICLE_PRICES,
  DISPATCHER_LEVELS,
  getDispatcherLevelInfo,
} from '../types/dispatch'
import {
  mockHospitals,
  mockIncidents,
  computeHospitalMetrics,
} from '../data/mockData'
import { mockBases } from '../data/basesData'
import { callScenarios } from '../data/callScenarios'
import { generateCallScenario } from '../data/callGenerator'
import {
  fetchRoadRoute,
  advanceUnitPosition,
  calculateDistance,
  calculateDistanceKm,
  formatDistance,
} from '../services/routingService'
import { soundManager } from '../services/soundManager'

export type GameSpeed = 1 | 2 | 5

interface DispatchState {
  // Data
  incidents: Incident[]
  units: Unit[]
  bases: Base[]
  hospitals: Hospital[]

  // Ekonomika a progrese
  budget: number // Aktuální rozpočet v CZK
  xp: number // Zkušenostní body (XP)
  level: number // Úroveň dispečera
  financialHistory: Array<{
    message: string
    change: number
    timestamp: number
    type: 'INCOME' | 'EXPENSE' | 'PENALTY' | 'GRANT'
  }>

  // Výběr v UI
  selectedIncidentId: string | null
  selectedUnitId: string | null

  // Herní stav
  gameTime: number // v sekundách
  isPaused: boolean
  gameSpeed: GameSpeed
  isMuted: boolean

  // Admin centrum a modální okna
  isAdminCenterOpen: boolean
  isBuyBaseModalOpen: boolean
  buyUnitModalBaseId: string | null
  hospitalSelectionModalUnitId: string | null
  dispatchModalIncident: Incident | null

  // Tísňové hovory a reputace operátora
  incomingCallScenario: CallScenario | null
  activeCallState: ActiveCallState | null
  isEmergencyCallsPaused: boolean
  nextCallCountdown: number // sekundy do příštího hovoru
  reputationScore: number // 0-100 % (nebo body)
  reputationHistory: Array<{ message: string; change: number; timestamp: number }>
  totalCallsAnswered: number
  totalCorrectDiagnoses: number

  // Akce dispečinku
  dispatchUnit: (unitId: string, incidentId: string) => void
  updateTick: (deltaSec?: number) => void
  selectIncident: (id: string | null) => void
  selectUnit: (id: string | null) => void
  togglePause: () => void
  setPaused: (isPaused: boolean) => void
  setGameSpeed: (speed: GameSpeed) => void
  toggleMute: () => void
  setMuted: (isMuted: boolean) => void
  addNewIncident: (incident: Incident) => void
  resetGame: () => void

  // Modální dialogy a nákupy
  setAdminCenterOpen: (open: boolean) => void
  setBuyBaseModalOpen: (open: boolean) => void
  openBuyUnitModal: (baseId: string) => void
  closeBuyUnitModal: () => void
  openHospitalSelectionModal: (unitId: string) => void
  closeHospitalSelectionModal: () => void
  openDispatchModal: (incident: Incident) => void
  closeDispatchModal: () => void

  // Akce ekonomiky
  buyBase: (baseId: string) => { success: boolean; message: string }
  buyUnit: (baseId: string, unitType: 'RZP' | 'RV') => { success: boolean; message: string }
  sellUnit: (unitId: string) => { success: boolean; message: string }
  setBudget: (budget: number) => void
  addBudget: (
    amount: number,
    reason: string,
    type?: 'INCOME' | 'EXPENSE' | 'PENALTY' | 'GRANT',
  ) => void
  setXp: (xp: number) => void
  addXp: (amount: number) => void

  // Manuální navádění a vysílání sanitek do nemocnic
  dispatchUnitToHospital: (
    unitId: string,
    hospitalId: string,
    departmentType?: HospitalDepartmentType,
  ) => { success: boolean; error?: string }

  // Správa kapacit nemocnic a oddělení (Admin centrum)
  setDepartmentOccupiedBeds: (
    hospitalId: string,
    departmentId: string,
    occupiedBeds: number,
  ) => void
  toggleDepartmentOverload: (hospitalId: string, departmentId: string) => void
  setHospitalOverload: (hospitalId: string, isOverloaded: boolean) => void
  toggleHospitalOverload: (hospitalId: string) => void
  setHospitalPreset: (
    hospitalId: string,
    preset: 'EMPTY' | 'NORMAL' | 'HEAVY' | 'OVERLOAD',
  ) => void

  // Admin správa vozidel a posádek
  setUnitStatus: (unitId: string, status: VehicleStatus) => void
  teleportUnit: (
    unitId: string,
    coordinates: Coordinates,
    destinationName?: string,
  ) => void
  instantFinishUnitAction: (unitId: string) => void
  recallUnitToBase: (unitId: string) => void

  // Admin správa událostí
  forceResolveIncident: (incidentId: string) => void
  deleteIncident: (incidentId: string) => void
  clearResolvedIncidents: () => void
  triggerScenarioCall: (scenarioId: string) => void
  advanceGameTime: (seconds: number) => void
  setReputationScore: (score: number) => void

  // Akce tísňové linky 155
  toggleEmergencyCallsPaused: () => void
  setEmergencyCallsPaused: (paused: boolean) => void
  triggerIncomingCall: (scenarioId?: string) => void
  answerCall: () => void
  dismissIncomingCall: () => void
  askCallQuestion: (questionId: string) => void
  startTcpr: () => void
  stopTcpr: () => void
  tcprCompress: () => void
  updateCallDraft: (updates: Partial<ActiveCallState>) => void
  finishCallAndDispatch: (options: {
    priority: IncidentPriority
    requiredUnits: UnitType[]
    title?: string
    notes?: string
    dispatchImmediateUnitId?: string
    dispatchImmediateUnitIds?: string[]
  }) => void
}

export { calculateDistance, calculateDistanceKm, formatDistance }

/**
 * Asynchronní vyžádání a přiřazení silniční trasy pro pozemní jednotku
 */
const triggerRouteFetch = (
  unitId: string,
  start: Coordinates,
  target: Coordinates,
) => {
  fetchRoadRoute(start, target)
    .then((route) => {
      useDispatchStore.setState((state) => ({
        units: state.units.map((u) => {
          if (
            u.id === unitId &&
            u.targetCoordinates &&
            u.targetCoordinates[0] === target[0] &&
            u.targetCoordinates[1] === target[1]
          ) {
            return {
              ...u,
              routeCoordinates: route,
              routeIndex: 0,
              isRouting: false,
            }
          }
          return u
        }),
      }))
    })
    .catch(() => {
      // V případě chyby bude posádka navigována přímo
    })
}

export interface OptimalHospitalResult {
  hospital: Hospital
  department?: HospitalDepartment
  wasDiverted: boolean
  divertedFrom?: Hospital
  reason?: string
}

/**
 * Nalezení nejvhodnější nemocnice a oddělení pro transport pacienta:
 * - Zohledňuje požadované specializované oddělení (Iktové centrum pro CMP, Kardiocentrum pro AIM, Trauma centrum pro polytraumata...)
 * - Ověřuje, zda nemocnice dané oddělení reálně má (např. Slaný nemá Iktové centrum)
 * - Zohledňuje aktuální kapacitu konkrétního oddělení
 */
export const findOptimalHospital = (
  coords: Coordinates,
  requiredDepartment: HospitalDepartmentType | string | undefined,
  hospitals: Hospital[],
  incidentContext?: string,
): OptimalHospitalResult => {
  if (hospitals.length === 0) {
    return {
      hospital: mockHospitals[0],
      department: mockHospitals[0]?.departments[0],
      wasDiverted: false,
    }
  }

  // Automatické odvození specializace ze symptomů, pokud není zadána explicitně
  let effectiveDepartment = requiredDepartment
  if (!effectiveDepartment && incidentContext) {
    const text = incidentContext.toLowerCase()
    if (
      text.includes('cmp') ||
      text.includes('iktus') ||
      text.includes('mrtvice') ||
      text.includes('mozkov') ||
      text.includes('fast') ||
      text.includes('ochrnutí') ||
      text.includes('afázie')
    ) {
      effectiveDepartment = 'Iktové centrum'
    } else if (
      text.includes('infarkt') ||
      text.includes('aim') ||
      text.includes('stemi') ||
      text.includes('koronární') ||
      text.includes('zástava') ||
      text.includes('bolest na hrudi')
    ) {
      effectiveDepartment = 'Kardiocentrum'
    } else if (
      text.includes('polytrauma') ||
      text.includes('autonehod') ||
      text.includes('nehod') ||
      text.includes('zaklíněn') ||
      text.includes('pád z výšky') ||
      text.includes('kraniotrauma')
    ) {
      effectiveDepartment = 'Trauma centrum'
    } else if (
      text.includes('popálen') ||
      text.includes('popál') ||
      text.includes('poleptán') ||
      text.includes('ohně')
    ) {
      effectiveDepartment = 'Popáleninové centrum'
    } else if (
      text.includes('porod') ||
      text.includes('rodí') ||
      text.includes('těhotn') ||
      text.includes('kontrakce')
    ) {
      effectiveDepartment = 'Gynekologie a porodnice'
    } else if (
      text.includes('anafylax') ||
      text.includes('edém') ||
      text.includes('bezvědomí') ||
      text.includes('dušnost')
    ) {
      effectiveDepartment = 'JIP'
    }
  }

  // Pomocná kontrola dostupnosti oddělení v nemocnici
  const isDeptAvailable = (h: Hospital, deptType?: string) => {
    if (h.isOverloaded && h.occupancyPercent >= 100) return false
    if (!deptType) {
      return h.departments.some(
        (d) =>
          !d.isOverloaded &&
          d.occupancyPercent < 100 &&
          d.occupiedBeds < d.bedCapacity,
      )
    }
    const dept = h.departments.find(
      (d) =>
        d.type === deptType ||
        (deptType === 'Trauma centrum' && d.type.toLowerCase().includes('trauma')),
    )
    if (!dept) return false
    return (
      !dept.isOverloaded &&
      dept.occupancyPercent < 100 &&
      dept.occupiedBeds < dept.bedCapacity
    )
  }

  // 1. Filtrovat nemocnice mající dané specializované centrum
  let candidateHospitals = effectiveDepartment
    ? hospitals.filter((h) =>
        h.departments.some(
          (d) =>
            d.type === effectiveDepartment ||
            (effectiveDepartment === 'Trauma centrum' &&
              d.type.toLowerCase().includes('trauma')),
        ),
      )
    : hospitals

  if (candidateHospitals.length === 0) {
    candidateHospitals = hospitals
  }

  // 2. Seřadit podle geografické vzdálenosti k místu události
  const sortedByDistance = [...candidateHospitals].sort((a, b) => {
    const distA = calculateDistance(coords, a.coordinates)
    const distB = calculateDistance(coords, b.coordinates)
    return distA - distB
  })

  const nearestHospital = sortedByDistance[0]

  // 3. Ověřit, zda je nejbližší nemocnice a její oddělení volné (< 100 %)
  if (isDeptAvailable(nearestHospital, effectiveDepartment)) {
    const dept = nearestHospital.departments.find(
      (d) => d.type === effectiveDepartment,
    )
    return {
      hospital: nearestHospital,
      department: dept || nearestHospital.departments[0],
      wasDiverted: false,
    }
  }

  // 4. Nejbližší nemocnice má STOP STAV -> Odklon do další nejbližší volné specializované nemocnice
  const availableSpecialized = sortedByDistance.find((h) =>
    isDeptAvailable(h, effectiveDepartment),
  )

  if (availableSpecialized) {
    const dept = availableSpecialized.departments.find(
      (d) => d.type === effectiveDepartment,
    )
    return {
      hospital: availableSpecialized,
      department: dept || availableSpecialized.departments[0],
      wasDiverted: true,
      divertedFrom: nearestHospital,
      reason: `${nearestHospital.name} (${effectiveDepartment || 'příjem'}) má 100 % STOP STAV – doporučen odklon do ${availableSpecialized.name}`,
    }
  }

  // 5. Pokud jsou všechna specializovaná centra plná, hledáme jakoukoliv volnou nemocnici
  const anyAvailable = [...hospitals]
    .filter((h) => isDeptAvailable(h))
    .sort(
      (a, b) =>
        calculateDistance(coords, a.coordinates) -
        calculateDistance(coords, b.coordinates),
    )[0]

  if (anyAvailable) {
    return {
      hospital: anyAvailable,
      department: anyAvailable.departments[0],
      wasDiverted: true,
      divertedFrom: nearestHospital,
      reason: `Všechna specializovaná centra (${effectiveDepartment}) jsou 100 % plná – doporučen nouzový odklon do ${anyAvailable.name}`,
    }
  }

  // 6. Pokud jsou všechny nemocnice přetížené, zvolíme nejméně vytíženou
  const leastOccupied = [...hospitals].sort(
    (a, b) => a.occupancyPercent - b.occupancyPercent,
  )[0]

  return {
    hospital: leastOccupied,
    department: leastOccupied.departments[0],
    wasDiverted: true,
    divertedFrom: nearestHospital,
    reason: `Globální přetížení příjmů – transport do ${leastOccupied.name}`,
  }
}

/**
 * Nalezení nejbližší nemocnice pro transport (pomocná funkce)
 */
export const findNearestHospital = (
  coords: Coordinates,
  hospitals: Hospital[],
): Hospital => {
  return findOptimalHospital(coords, undefined, hospitals).hospital
}

export const INITIAL_BASE_IDS = ['base-kladno', 'base-beroun', 'base-mlada-boleslav']

export const getInitialBases = (): Base[] =>
  mockBases.filter((b) => INITIAL_BASE_IDS.includes(b.id))

export const getInitialUnits = (): Unit[] => [
  // ZZS Kladno (1x RZP, 1x RV)
  {
    id: 'unit-kladno-rzp-1',
    name: 'RZP Kladno 1',
    type: 'RZP',
    currentCoordinates: [50.1432, 14.1053],
    homeBase: 'ZZS Kladno',
    homeBaseId: 'base-kladno',
    status: VehicleStatus.STATUS_5,
    assignedIncidentId: null,
    targetCoordinates: null,
    targetType: null,
  },
  {
    id: 'unit-kladno-rv',
    name: 'RV Kladno',
    type: 'RV',
    currentCoordinates: [50.1432, 14.1053],
    homeBase: 'ZZS Kladno',
    homeBaseId: 'base-kladno',
    status: VehicleStatus.STATUS_5,
    assignedIncidentId: null,
    targetCoordinates: null,
    targetType: null,
  },
  // ZZS Beroun (1x RZP)
  {
    id: 'unit-beroun-rzp-1',
    name: 'RZP Beroun 1',
    type: 'RZP',
    currentCoordinates: [49.9634, 14.0762],
    homeBase: 'ZZS Beroun',
    homeBaseId: 'base-beroun',
    status: VehicleStatus.STATUS_5,
    assignedIncidentId: null,
    targetCoordinates: null,
    targetType: null,
  },
  // ZZS Mladá Boleslav (1x RZP)
  {
    id: 'unit-mb-rzp-1',
    name: 'RZP Mladá Boleslav 1',
    type: 'RZP',
    currentCoordinates: [50.4189, 14.9124],
    homeBase: 'ZZS Mladá Boleslav',
    homeBaseId: 'base-mlada-boleslav',
    status: VehicleStatus.STATUS_5,
    assignedIncidentId: null,
    targetCoordinates: null,
    targetType: null,
  },
]

/**
 * Zustand store pro správu IZS dispečinku a herní smyčky
 */
export const useDispatchStore = create<DispatchState>((set, get) => ({
  incidents: mockIncidents,
  units: getInitialUnits(),
  bases: getInitialBases(),
  hospitals: mockHospitals,

  // Ekonomika a progrese
  budget: 450000,
  xp: 0,
  level: 1,
  financialHistory: [
    {
      message: 'Zahájení směny – schválený rozpočet zřizovatele: 450 000 Kč',
      change: 450000,
      timestamp: 27000,
      type: 'GRANT',
    },
  ],

  selectedIncidentId: null,
  selectedUnitId: null,

  gameTime: 27000, // 07:30:00 (začátek ranní směny)
  isPaused: false,
  gameSpeed: 1,
  isMuted: soundManager.getMuted(),

  isAdminCenterOpen: false,
  isBuyBaseModalOpen: false,
  buyUnitModalBaseId: null,
  hospitalSelectionModalUnitId: null,
  dispatchModalIncident: null,

  // Tísňové hovory a reputace operátora
  incomingCallScenario: null,
  activeCallState: null,
  isEmergencyCallsPaused: false,
  nextCallCountdown: 35, // První náhodný hovor přijde po 35 sekundách
  reputationScore: 100, // Výchozí reputace operátora 100 %
  reputationHistory: [
    {
      message: 'Zahájení směny na dispečinku ZZS – výchozí reputace 100 %',
      change: 0,
      timestamp: 0,
    },
  ],
  totalCallsAnswered: 0,
  totalCorrectDiagnoses: 0,

  selectIncident: (id) =>
    set((state) => ({
      selectedIncidentId: state.selectedIncidentId === id ? null : id,
      selectedUnitId: null,
    })),

  selectUnit: (id) =>
    set((state) => ({
      selectedUnitId: state.selectedUnitId === id ? null : id,
      selectedIncidentId: null,
    })),

  togglePause: () => set((state) => ({ isPaused: !state.isPaused })),

  setPaused: (isPaused) => set({ isPaused }),

  setGameSpeed: (gameSpeed) => set({ gameSpeed }),

  toggleMute: () => {
    const newMuted = soundManager.toggleMute()
    set({ isMuted: newMuted })
  },

  setMuted: (isMuted) => {
    soundManager.setMuted(isMuted)
    set({ isMuted })
  },

  addNewIncident: (incident) =>
    set((state) => ({
      incidents: [incident, ...state.incidents],
    })),

  resetGame: () => {
    soundManager.stopPhoneRinging()
    set({
      incidents: mockIncidents,
      units: getInitialUnits(),
      bases: getInitialBases(),
      budget: 450000,
      xp: 0,
      level: 1,
      financialHistory: [
        {
          message: 'Restart směny – rozpočet: 450 000 Kč (07:30)',
          change: 450000,
          timestamp: 27000,
          type: 'GRANT',
        },
      ],
      selectedIncidentId: null,
      selectedUnitId: null,
      gameTime: 27000,
      isPaused: false,
      gameSpeed: 1,
      incomingCallScenario: null,
      activeCallState: null,
      isEmergencyCallsPaused: false,
      nextCallCountdown: 35,
      reputationScore: 100,
      reputationHistory: [
        {
          message: 'Restart směny – výchozí reputace 100 % (07:30)',
          change: 0,
          timestamp: 27000,
        },
      ],
      totalCallsAnswered: 0,
      totalCorrectDiagnoses: 0,
      hospitals: mockHospitals,
      isAdminCenterOpen: false,
      isBuyBaseModalOpen: false,
      buyUnitModalBaseId: null,
      hospitalSelectionModalUnitId: null,
      dispatchModalIncident: null,
    })
    // Inicializace výchozích tras pro posádky v pohybu
    initializeDefaultRoutes()
  },

  setAdminCenterOpen: (isAdminCenterOpen) => set({ isAdminCenterOpen }),

  setBuyBaseModalOpen: (isBuyBaseModalOpen) => set({ isBuyBaseModalOpen }),

  openBuyUnitModal: (baseId) => set({ buyUnitModalBaseId: baseId }),

  closeBuyUnitModal: () => set({ buyUnitModalBaseId: null }),

  setBudget: (budget) => set({ budget }),

  addBudget: (amount, reason, type = amount >= 0 ? 'INCOME' : 'EXPENSE') => {
    const { budget, gameTime, financialHistory } = get()
    const nextBudget = Math.max(0, budget + amount)
    set({
      budget: nextBudget,
      financialHistory: [
        {
          message: reason,
          change: amount,
          timestamp: gameTime,
          type,
        },
        ...financialHistory,
      ],
    })
  },

  setXp: (xp) => {
    const levelInfo = getDispatcherLevelInfo(xp)
    set({ xp, level: levelInfo.level })
  },

  addXp: (amount) => {
    const { xp, gameTime } = get()
    const newXp = xp + amount
    const oldLevelInfo = getDispatcherLevelInfo(xp)
    const newLevelInfo = getDispatcherLevelInfo(newXp)

    let additionalBudget = 0
    let levelHistoryEntry: {
      message: string
      change: number
      timestamp: number
      type: 'GRANT'
    } | null = null

    if (newLevelInfo.level > oldLevelInfo.level) {
      const grant =
        newLevelInfo.level <= DISPATCHER_LEVELS.length
          ? DISPATCHER_LEVELS[newLevelInfo.level - 1].grantReward
          : 0
      additionalBudget = grant
      if (grant > 0) {
        levelHistoryEntry = {
          message: `🎉 Povýšení na úroveň ${newLevelInfo.level}: ${newLevelInfo.title}! Krajská dotace: +${grant.toLocaleString('cs-CZ')} Kč`,
          change: grant,
          timestamp: gameTime,
          type: 'GRANT',
        }
      }
      soundManager.playDispatchAlert()
    }

    set((state) => ({
      xp: newXp,
      level: newLevelInfo.level,
      budget: state.budget + additionalBudget,
      financialHistory: levelHistoryEntry
        ? [levelHistoryEntry, ...state.financialHistory]
        : state.financialHistory,
    }))
  },

  buyBase: (baseId) => {
    const { bases, budget } = get()
    const targetBase = mockBases.find((b) => b.id === baseId)

    if (!targetBase) {
      return { success: false, message: 'Základna nebyla nalezena v databázi.' }
    }

    if (bases.some((b) => b.id === baseId)) {
      return { success: false, message: 'Tuto výjezdovou základnu již vlastníte!' }
    }

    if (budget < targetBase.price) {
      return {
        success: false,
        message: `Nedostatek financí! Požadováno: ${targetBase.price.toLocaleString('cs-CZ')} Kč, váš rozpočet: ${budget.toLocaleString('cs-CZ')} Kč`,
      }
    }

    // Vytvoření výchozího vozidla 1x RZP pro novou základnu
    const baseShortName = targetBase.name
      .replace('ZZS ', '')
      .replace(/\s*\(.*\)/, '')
      .trim()
    const cleanId = targetBase.id.replace('base-', '')

    const newUnit: Unit = {
      id: `unit-${cleanId}-rzp-1`,
      name: `RZP ${baseShortName} 1`,
      type: 'RZP',
      currentCoordinates: targetBase.coordinates,
      homeBase: targetBase.name,
      homeBaseId: targetBase.id,
      status: VehicleStatus.STATUS_5,
      assignedIncidentId: null,
      targetCoordinates: null,
      targetType: null,
    }

    get().addBudget(
      -targetBase.price,
      `Nákup výjezdové základny ${targetBase.name} (včetně 1x RZP)`,
      'EXPENSE',
    )

    set((state) => ({
      bases: [...state.bases, targetBase],
      units: [...state.units, newUnit],
    }))

    soundManager.playDispatchAlert()

    return {
      success: true,
      message: `Základna ${targetBase.name} byla úspěšně zakoupena a uvedena do provozu s 1x RZP!`,
    }
  },

  buyUnit: (baseId, unitType) => {
    const { bases, units, budget } = get()
    const base = bases.find((b) => b.id === baseId)

    if (!base) {
      return { success: false, message: 'Základna nebyla nalezena mezi vlastněnými.' }
    }

    const price = VEHICLE_PRICES[unitType]
    if (budget < price) {
      return {
        success: false,
        message: `Nedostatek financí na nákup ${unitType}! Cena: ${price.toLocaleString('cs-CZ')} Kč, rozpočet: ${budget.toLocaleString('cs-CZ')} Kč`,
      }
    }

    const existingOfType = units.filter(
      (u) =>
        (u.homeBaseId === baseId || u.homeBase === base.name) &&
        u.type === unitType,
    ).length

    const maxSlot = base.maxSlots[unitType] ?? 0
    if (existingOfType >= maxSlot) {
      return {
        success: false,
        message: `Kapacita základny pro vozidla ${unitType} (${maxSlot}) je již plně vyčerpána!`,
      }
    }

    const baseShortName = base.name
      .replace('ZZS ', '')
      .replace(/\s*\(.*\)/, '')
      .trim()
    const cleanId = base.id.replace('base-', '')

    const unitName =
      unitType === 'RV' && existingOfType === 0
        ? `RV ${baseShortName}`
        : `${unitType} ${baseShortName} ${existingOfType + 1}`

    const newUnit: Unit = {
      id: `unit-${cleanId}-${unitType.toLowerCase()}-${Date.now().toString().slice(-4)}`,
      name: unitName,
      type: unitType,
      currentCoordinates: base.coordinates,
      homeBase: base.name,
      homeBaseId: base.id,
      status: VehicleStatus.STATUS_5,
      assignedIncidentId: null,
      targetCoordinates: null,
      targetType: null,
    }

    get().addBudget(
      -price,
      `Nákup nového zásahového vozidla ${unitName}`,
      'EXPENSE',
    )

    set((state) => ({
      units: [...state.units, newUnit],
    }))

    soundManager.playRadioChirp()

    return {
      success: true,
      message: `Vozidlo ${unitName} bylo úspěšně pořízeno a zařazeno na základnu ${base.name}!`,
    }
  },

  sellUnit: (unitId) => {
    const { units } = get()
    const unit = units.find((u) => u.id === unitId)
    if (!unit) return { success: false, message: 'Vozidlo nebylo nalezeno.' }
    if (unit.status !== VehicleStatus.STATUS_5) {
      return { success: false, message: 'Nelze vyřadit vozidlo, které je právě ve výjezdu!' }
    }

    const refund = Math.round(VEHICLE_PRICES[unit.type] * 0.6)
    get().addBudget(
      refund,
      `Odpis / odprodej vozidla ${unit.name} (+60 % ceny)`,
      'INCOME',
    )

    set((state) => ({
      units: state.units.filter((u) => u.id !== unitId),
    }))

    return {
      success: true,
      message: `Vozidlo ${unit.name} bylo vyřazeno z provozu. Získáno: ${refund.toLocaleString('cs-CZ')} Kč.`,
    }
  },

  openHospitalSelectionModal: (unitId) =>
    set({ hospitalSelectionModalUnitId: unitId }),

  closeHospitalSelectionModal: () =>
    set({ hospitalSelectionModalUnitId: null }),

  openDispatchModal: (incident) =>
    set({ dispatchModalIncident: incident, selectedIncidentId: incident.id }),

  closeDispatchModal: () =>
    set({ dispatchModalIncident: null }),

  /**
   * Manuální vyslání / navedení posádky do nemocnice hráčem
   */
  dispatchUnitToHospital: (unitId, hospitalId, departmentType) => {
    const { units, hospitals, incidents } = get()
    const unit = units.find((u) => u.id === unitId)
    const hospital = hospitals.find((h) => h.id === hospitalId)

    if (!unit || !hospital) {
      return { success: false, error: 'Posádka nebo nemocnice nebyla nalezena.' }
    }

    const assignedInc = incidents.find((i) => i.id === unit.assignedIncidentId)
    const reqDept =
      departmentType || assignedInc?.requiredDepartment || unit.transportDepartment

    // Specifická kontrola pro CMP / Iktus
    const isCmp =
      reqDept === 'Iktové centrum' ||
      (assignedInc &&
        (assignedInc.title.toLowerCase().includes('cmp') ||
          assignedInc.title.toLowerCase().includes('iktus') ||
          assignedInc.description.toLowerCase().includes('cmp') ||
          assignedInc.description.toLowerCase().includes('iktus') ||
          assignedInc.description.toLowerCase().includes('fast+')))

    if (
      isCmp &&
      !hospital.departments.some((d) => d.type === 'Iktové centrum')
    ) {
      return {
        success: false,
        error: `Nemocnice ${hospital.name} nedisponuje Iktovým centrem! Pacient s podezřením na CMP (mrtvici) musí být transportován výhradně do certifikovaného Iktového centra (např. ON Kladno, FN Motol, ÚVN, Na Homolce).`,
      }
    }

    // Vyhledání cílového oddělení
    let targetDept = hospital.departments.find(
      (d) =>
        d.type === reqDept ||
        (reqDept === 'Trauma centrum' && d.type.toLowerCase().includes('trauma')),
    )

    if (!targetDept) {
      if (
        reqDept &&
        reqDept !== 'Urgentní příjem' &&
        reqDept !== 'Interna' &&
        reqDept !== 'Chirurgie'
      ) {
        return {
          success: false,
          error: `Nemocnice ${hospital.name} nedisponuje požadovaným specializovaným pracovištěm (${reqDept})!`,
        }
      }
      targetDept =
        hospital.departments.find((d) => d.type === 'Urgentní příjem') ||
        hospital.departments[0]
    }

    if (!targetDept) {
      return {
        success: false,
        error: `V nemocnici ${hospital.name} není dostupné žádné vhodné oddělení pro příjem.`,
      }
    }

    // Kontrola kapacity oddělení
    if (
      targetDept.isOverloaded ||
      targetDept.occupancyPercent >= 100 ||
      targetDept.occupiedBeds >= targetDept.bedCapacity
    ) {
      return {
        success: false,
        error: `Oddělení ${targetDept.name} v ${hospital.name} má hlášen 100 % STOP STAV (plná kapacita ${targetDept.occupiedBeds}/${targetDept.bedCapacity} lůžek)! Nelze vyslat – zvolte jiné zařízení.`,
      }
    }

    // Kontrola celkového STOP STAVU nemocnice
    if (hospital.isOverloaded && hospital.occupancyPercent >= 100) {
      return {
        success: false,
        error: `Nemocnice ${hospital.name} má hlášen celkový 100 % STOP STAV! Zvolte jiné zařízení.`,
      }
    }

    // Obsazení 1 lůžka v cílovém oddělení
    const updatedHospitals = hospitals.map((h) => {
      if (h.id !== hospital.id) return h
      const updatedDepts = h.departments.map((d) => {
        if (d.id !== targetDept!.id) return d
        const nextOccupied = Math.min(d.bedCapacity, d.occupiedBeds + 1)
        const nextPercent = Math.min(
          100,
          Math.round((nextOccupied / d.bedCapacity) * 100),
        )
        return {
          ...d,
          occupiedBeds: nextOccupied,
          occupancyPercent: nextPercent,
          isOverloaded: nextPercent >= 100,
        }
      })
      const metrics = computeHospitalMetrics(updatedDepts)
      return {
        ...h,
        departments: updatedDepts,
        ...metrics,
      }
    })

    // Aktualizace posádky do stavu STATUS_3 (Transport)
    const updatedUnits = units.map((u) => {
      if (u.id !== unitId) return u
      return {
        ...u,
        status: VehicleStatus.STATUS_3,
        targetCoordinates: hospital.coordinates,
        targetType: 'HOSPITAL' as const,
        destinationName: `${hospital.name} (${targetDept!.name})`,
        routeCoordinates:
          u.type === 'LZS'
            ? [u.currentCoordinates, hospital.coordinates]
            : undefined,
        routeIndex: 0,
        isRouting: u.type !== 'LZS',
        actionTimer: undefined,
        totalActionTime: undefined,
        isReadyForHospitalTransport: false,
        transportDepartment: targetDept!.type,
      }
    })

    if (unit.type !== 'LZS') {
      triggerRouteFetch(unit.id, unit.currentCoordinates, hospital.coordinates)
    }

    // Aktualizace události
    const updatedIncidents = incidents.map((inc) => {
      if (inc.id !== unit.assignedIncidentId) return inc
      return {
        ...inc,
        assignedHospitalId: hospital.id,
        assignedHospitalName: hospital.name,
        assignedDepartmentType: targetDept!.type,
        isReadyForHospitalTransport: false,
      }
    })

    soundManager.playRadioChirp()

    set({
      hospitals: updatedHospitals,
      units: updatedUnits,
      incidents: updatedIncidents,
      hospitalSelectionModalUnitId: null,
    })

    return { success: true }
  },

  // Správa obsazenosti lůžek oddělení (Admin centrum)
  setDepartmentOccupiedBeds: (hospitalId, departmentId, occupiedBeds) => {
    set((state) => ({
      hospitals: state.hospitals.map((h) => {
        if (h.id !== hospitalId) return h
        const updatedDepts = h.departments.map((d) => {
          if (d.id !== departmentId) return d
          const clamped = Math.max(0, Math.min(d.bedCapacity, occupiedBeds))
          const pct =
            d.bedCapacity > 0
              ? Math.min(100, Math.round((clamped / d.bedCapacity) * 100))
              : 0
          return {
            ...d,
            occupiedBeds: clamped,
            occupancyPercent: pct,
            isOverloaded: pct >= 100,
          }
        })
        const metrics = computeHospitalMetrics(updatedDepts)
        return {
          ...h,
          departments: updatedDepts,
          ...metrics,
        }
      }),
    }))
  },

  toggleDepartmentOverload: (hospitalId, departmentId) => {
    set((state) => ({
      hospitals: state.hospitals.map((h) => {
        if (h.id !== hospitalId) return h
        const updatedDepts = h.departments.map((d) => {
          if (d.id !== departmentId) return d
          const isCurrentlyOver =
            d.isOverloaded || d.occupancyPercent >= 100
          const nextOcc = isCurrentlyOver
            ? Math.round(d.bedCapacity * 0.6)
            : d.bedCapacity
          const pct = isCurrentlyOver ? 60 : 100
          return {
            ...d,
            occupiedBeds: nextOcc,
            occupancyPercent: pct,
            isOverloaded: !isCurrentlyOver,
          }
        })
        const metrics = computeHospitalMetrics(updatedDepts)
        return {
          ...h,
          departments: updatedDepts,
          ...metrics,
        }
      }),
    }))
  },

  setHospitalOverload: (hospitalId, isOverloaded) => {
    set((state) => ({
      hospitals: state.hospitals.map((h) => {
        if (h.id !== hospitalId) return h
        const updatedDepts = h.departments.map((d) => {
          const occ = isOverloaded ? d.bedCapacity : Math.round(d.bedCapacity * 0.65)
          const pct = isOverloaded ? 100 : 65
          return {
            ...d,
            occupiedBeds: occ,
            occupancyPercent: pct,
            isOverloaded,
          }
        })
        const metrics = computeHospitalMetrics(updatedDepts)
        return {
          ...h,
          departments: updatedDepts,
          ...metrics,
          isOverloaded,
        }
      }),
    }))
  },

  toggleHospitalOverload: (hospitalId) => {
    const { hospitals } = get()
    const hosp = hospitals.find((h) => h.id === hospitalId)
    if (!hosp) return
    const isCurrentlyOver =
      hosp.isOverloaded || hosp.occupancyPercent >= 100
    get().setHospitalOverload(hospitalId, !isCurrentlyOver)
  },

  setHospitalPreset: (hospitalId, preset) => {
    set((state) => ({
      hospitals: state.hospitals.map((h) => {
        if (h.id !== hospitalId) return h
        const multiplier =
          preset === 'EMPTY'
            ? 0
            : preset === 'NORMAL'
              ? 0.6
              : preset === 'HEAVY'
                ? 0.85
                : 1.0
        const isOver = preset === 'OVERLOAD'
        const updatedDepts = h.departments.map((d) => {
          const occ = isOver
            ? d.bedCapacity
            : Math.round(d.bedCapacity * multiplier)
          const pct = isOver ? 100 : Math.round(multiplier * 100)
          return {
            ...d,
            occupiedBeds: occ,
            occupancyPercent: pct,
            isOverloaded: isOver,
          }
        })
        const metrics = computeHospitalMetrics(updatedDepts)
        return {
          ...h,
          departments: updatedDepts,
          ...metrics,
          isOverloaded: isOver,
        }
      }),
    }))
  },

  // Admin správa vozidel
  setUnitStatus: (unitId, status) => {
    set((state) => ({
      units: state.units.map((u) => {
        if (u.id !== unitId) return u
        return {
          ...u,
          status,
          actionTimer: undefined,
          totalActionTime: undefined,
          isReadyForHospitalTransport: false,
        }
      }),
    }))
  },

  teleportUnit: (unitId, coordinates, destinationName) => {
    set((state) => ({
      units: state.units.map((u) => {
        if (u.id !== unitId) return u
        return {
          ...u,
          currentCoordinates: coordinates,
          targetCoordinates: null,
          targetType: null,
          destinationName: destinationName || u.destinationName,
          routeCoordinates: undefined,
          routeIndex: 0,
          isRouting: false,
        }
      }),
    }))
  },

  instantFinishUnitAction: (unitId) => {
    set((state) => ({
      units: state.units.map((u) => {
        if (u.id !== unitId) return u
        return {
          ...u,
          actionTimer: 0,
        }
      }),
    }))
  },

  recallUnitToBase: (unitId) => {
    const { units, bases } = get()
    const unit = units.find((u) => u.id === unitId)
    if (!unit) return
    const homeBase = bases.find(
      (b) => b.id === unit.homeBaseId || b.name === unit.homeBase,
    )
    if (!homeBase) return

    set((state) => ({
      units: state.units.map((u) => {
        if (u.id !== unitId) return u
        return {
          ...u,
          status: VehicleStatus.STATUS_5,
          assignedIncidentId: null,
          targetCoordinates: homeBase.coordinates,
          targetType: 'BASE' as const,
          destinationName: homeBase.name,
          routeCoordinates:
            u.type === 'LZS'
              ? [u.currentCoordinates, homeBase.coordinates]
              : undefined,
          routeIndex: 0,
          isRouting: u.type !== 'LZS',
          actionTimer: undefined,
          totalActionTime: undefined,
          isReadyForHospitalTransport: false,
        }
      }),
    }))

    if (unit.type !== 'LZS') {
      triggerRouteFetch(unit.id, unit.currentCoordinates, homeBase.coordinates)
    }
  },

  // Admin správa událostí
  forceResolveIncident: (incidentId) => {
    const { gameTime } = get()
    set((state) => ({
      incidents: state.incidents.map((inc) => {
        if (inc.id !== incidentId) return inc
        return {
          ...inc,
          status: 'RESOLVED',
          resolvedAtTime: gameTime,
          isReadyForHospitalTransport: false,
          requiresTransportBackup: false,
        }
      }),
    }))
  },

  deleteIncident: (incidentId) => {
    set((state) => ({
      incidents: state.incidents.filter((i) => i.id !== incidentId),
      selectedIncidentId:
        state.selectedIncidentId === incidentId ? null : state.selectedIncidentId,
    }))
  },

  clearResolvedIncidents: () => {
    set((state) => ({
      incidents: state.incidents.filter((i) => i.status !== 'RESOLVED'),
    }))
  },

  triggerScenarioCall: (scenarioId) => {
    get().triggerIncomingCall(scenarioId)
  },

  advanceGameTime: (seconds) => {
    set((state) => ({ gameTime: state.gameTime + seconds }))
  },

  setReputationScore: (reputationScore) => {
    const clamped = Math.max(0, Math.min(100, Math.round(reputationScore)))
    set((state) => ({
      reputationScore: clamped,
      reputationHistory: [
        {
          message: `Admin úprava reputace operátora na ${clamped} %`,
          change: clamped - state.reputationScore,
          timestamp: state.gameTime,
        },
        ...state.reputationHistory,
      ],
    }))
  },

  /**
   * Pozastavení / obnovení příjmu tísňových hovorů linky 155
   */
  toggleEmergencyCallsPaused: () => {
    const nextPaused = !get().isEmergencyCallsPaused
    if (nextPaused) {
      soundManager.stopPhoneRinging()
      set({
        isEmergencyCallsPaused: true,
        incomingCallScenario: null,
      })
    } else {
      set({
        isEmergencyCallsPaused: false,
      })
    }
  },

  setEmergencyCallsPaused: (paused: boolean) => {
    if (paused) {
      soundManager.stopPhoneRinging()
      set({
        isEmergencyCallsPaused: true,
        incomingCallScenario: null,
      })
    } else {
      set({
        isEmergencyCallsPaused: false,
      })
    }
  },

  /**
   * Vyvolání nového příchozího hovoru na linku 155
   */
  triggerIncomingCall: (scenarioId?: string) => {
    const { incomingCallScenario, activeCallState, incidents, isEmergencyCallsPaused, bases } = get()
    if (incomingCallScenario || activeCallState || (!scenarioId && isEmergencyCallsPaused)) return

    let rawTemplate: CallScenario | undefined
    if (scenarioId) {
      rawTemplate = callScenarios.find((s) => s.id === scenarioId)
    }

    if (!rawTemplate) {
      const activeCallIds = incidents
        .map((i) => i.fromCallId)
        .filter(Boolean)
      const available = callScenarios.filter((s) => !activeCallIds.includes(s.id))
      const pool = available.length > 0 ? available : callScenarios
      rawTemplate = pool[Math.floor(Math.random() * pool.length)]
    }

    if (!rawTemplate) return

    // Dynamické vygenerování unikátního scénáře s náhodným volajícím a lokací v okruhu vlastněných základen
    const scenario = generateCallScenario(rawTemplate, undefined, bases)

    soundManager.playIncomingCallAlarm()
    soundManager.startPhoneRinging()

    set({
      incomingCallScenario: scenario,
    })
  },

  /**
   * Přijetí příchozího tísňového hovoru operátorem
   */
  answerCall: () => {
    const { incomingCallScenario, gameTime } = get()
    if (!incomingCallScenario) return

    soundManager.stopPhoneRinging()

    const initialDraft: ActiveCallState = {
      scenario: incomingCallScenario,
      transcript: [
        {
          speaker: 'CALLER',
          text: incomingCallScenario.initialCallerText,
          timestamp: gameTime,
        },
      ],
      discoveredLocation: {},
      discoveredConsciousness: undefined,
      discoveredBreathing: undefined,
      discoveredTrauma: undefined,
      availableQuestionIds: [
        ...incomingCallScenario.initialAvailableQuestionIds,
      ],
      askedQuestionIds: [],
      isTcprActive: false,
      tcprCompressionCount: 0,
      callQualityScore: 100,
      selectedPriority: incomingCallScenario.correctPriority,
      selectedUnits: [...incomingCallScenario.recommendedUnits],
      operatorNotes: '',
    }

    set({
      incomingCallScenario: null,
      activeCallState: initialDraft,
    })
  },

  dismissIncomingCall: () => {
    soundManager.stopPhoneRinging()
    set({
      incomingCallScenario: null,
      nextCallCountdown: 30,
    })
  },

  askCallQuestion: (questionId: string) => {
    const { activeCallState, gameTime } = get()
    if (!activeCallState) return

    const scenario = activeCallState.scenario
    if (!scenario) return

    const question = scenario.allQuestions.find((q) => q.id === questionId)
    if (!question) return

    const nextDiscoveredLocation = { ...activeCallState.discoveredLocation }
    if (question.revealsLocation) {
      Object.assign(nextDiscoveredLocation, question.revealsLocation)
    }

    let nextConsciousness = activeCallState.discoveredConsciousness
    if (question.revealsConsciousness !== undefined) {
      nextConsciousness = question.revealsConsciousness
    }

    let nextBreathing = activeCallState.discoveredBreathing
    if (question.revealsBreathing !== undefined) {
      nextBreathing = question.revealsBreathing
    }

    let nextTrauma = activeCallState.discoveredTrauma
    if (question.revealsTrauma !== undefined) {
      nextTrauma = question.revealsTrauma
    }

    let nextAvailable = activeCallState.availableQuestionIds.filter(
      (id) => id !== questionId,
    )
    if (question.followUpQuestions) {
      for (const fId of question.followUpQuestions) {
        if (
          !nextAvailable.includes(fId) &&
          !activeCallState.askedQuestionIds.includes(fId)
        ) {
          nextAvailable.push(fId)
        }
      }
    }

    let nextQuality = activeCallState.callQualityScore
    if (question.qualityPenalty) {
      nextQuality = Math.max(0, nextQuality - question.qualityPenalty)
    }

    let tcprUnlocked = activeCallState.isTcprActive
    if (question.unlocksTcpr) {
      tcprUnlocked = true
    }

    set({
      activeCallState: {
        ...activeCallState,
        transcript: [
          ...activeCallState.transcript,
          {
            speaker: 'OPERATOR',
            text: question.text,
            timestamp: gameTime,
          },
          {
            speaker: 'CALLER',
            text: question.callerResponse,
            timestamp: gameTime + 1,
          },
        ],
        discoveredLocation: nextDiscoveredLocation,
        discoveredConsciousness: nextConsciousness,
        discoveredBreathing: nextBreathing,
        discoveredTrauma: nextTrauma,
        availableQuestionIds: nextAvailable,
        askedQuestionIds: [...activeCallState.askedQuestionIds, questionId],
        callQualityScore: nextQuality,
        isTcprActive: tcprUnlocked,
      },
    })
  },

  startTcpr: () => {
    const { activeCallState } = get()
    if (!activeCallState) return
    set({
      activeCallState: {
        ...activeCallState,
        isTcprActive: true,
      },
    })
  },

  stopTcpr: () => {
    const { activeCallState } = get()
    if (!activeCallState) return
    set({
      activeCallState: {
        ...activeCallState,
        isTcprActive: false,
      },
    })
  },

  tcprCompress: () => {
    const { activeCallState } = get()
    if (!activeCallState) return
    soundManager.playMetronomeTick()
    set({
      activeCallState: {
        ...activeCallState,
        tcprCompressionCount: activeCallState.tcprCompressionCount + 1,
      },
    })
  },

  updateCallDraft: (updates) => {
    const { activeCallState } = get()
    if (!activeCallState) return
    set({
      activeCallState: {
        ...activeCallState,
        ...updates,
      },
    })
  },

  finishCallAndDispatch: (options) => {
    const { activeCallState, gameTime, reputationScore, reputationHistory } =
      get()
    if (!activeCallState) return

    const scenario = activeCallState.scenario
    if (!scenario) return

    const isPriorityCorrect = options.priority === scenario.correctPriority
    const unitsMatch = scenario.recommendedUnits.every((u) =>
      options.requiredUnits.includes(u),
    )

    let scoreDelta = 0
    let repMessage = ''
    let budgetDelta = 0
    let xpDelta = 0

    if (isPriorityCorrect && unitsMatch) {
      scoreDelta = +5
      repMessage = `Vynikající vyhodnocení hovoru: ${scenario.diagnosis} (+5 % reputace, +15 000 Kč, +50 XP)`
      budgetDelta = 15000
      xpDelta = 50
    } else if (isPriorityCorrect) {
      scoreDelta = +2
      repMessage = `Správná priorita (${options.priority}), dílčí nepřesnost v posádkách (+2 % reputace, +6 000 Kč, +25 XP)`
      budgetDelta = 6000
      xpDelta = 25
    } else {
      scoreDelta = -10
      repMessage = `Chybná triáž události (zadáno ${options.priority}, správně ${scenario.correctPriority}) (-10 % reputace, -10 000 Kč pokuta)`
      budgetDelta = -10000
      xpDelta = 0
    }

    const newScore = Math.max(0, Math.min(100, reputationScore + scoreDelta))
    const locationCoords = scenario.location.coordinates

    const limitSeconds =
      options.priority === 'P1'
        ? 480
        : options.priority === 'P2'
          ? 900
          : options.priority === 'P3'
            ? 1200
            : 1800
    const rewardBudget =
      options.priority === 'P1'
        ? 45000
        : options.priority === 'P2'
          ? 30000
          : options.priority === 'P3'
            ? 18000
            : 10000
    const rewardXp =
      options.priority === 'P1'
        ? 150
        : options.priority === 'P2'
          ? 100
          : options.priority === 'P3'
            ? 60
            : 35

    const newIncident: Incident = {
      id: `inc-call-${Date.now()}`,
      title: options.title || scenario.diagnosis,
      description: `${scenario.initialCallerText} | Volající: ${scenario.callerName} (${scenario.callerPhone}) | Adresa: ${scenario.location.exactAddress}`,
      priority: options.priority,
      coordinates: locationCoords,
      requiredUnits: options.requiredUnits,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      createdAtGameTime: gameTime,
      responseDeadlineGameTime: gameTime + limitSeconds,
      rewardBudget,
      rewardXp,
      assignedUnitIds: [],
      fromCallId: scenario.id,
      callProtocolScore: activeCallState.callQualityScore,
      tcprActive: activeCallState.isTcprActive,
      tcprStartTime: activeCallState.isTcprActive ? gameTime : undefined,
      requiredDepartment: scenario.recommendedDepartment,
    }

    set((state) => ({
      incidents: [newIncident, ...state.incidents],
      activeCallState: null,
      incomingCallScenario: null,
      nextCallCountdown: 45,
      reputationScore: newScore,
      reputationHistory: [
        {
          message: repMessage,
          change: scoreDelta,
          timestamp: gameTime,
        },
        ...reputationHistory,
      ],
      totalCallsAnswered: state.totalCallsAnswered + 1,
      totalCorrectDiagnoses:
        state.totalCorrectDiagnoses + (isPriorityCorrect ? 1 : 0),
    }))

    // Aktualizace financí a XP za hovor
    if (budgetDelta !== 0) {
      get().addBudget(
        budgetDelta,
        budgetDelta > 0
          ? 'Odměna za vyhodnocení tísňového hovoru'
          : 'Pokuta za chybnou triáž tísňového hovoru',
        budgetDelta > 0 ? 'INCOME' : 'PENALTY',
      )
    }
    if (xpDelta > 0) {
      get().addXp(xpDelta)
    }

    // Okamžité vyslání vybraných jednotek
    const unitIdsToDispatch =
      options.dispatchImmediateUnitIds ||
      (options.dispatchImmediateUnitId ? [options.dispatchImmediateUnitId] : [])
    for (const uid of unitIdsToDispatch) {
      get().dispatchUnit(uid, newIncident.id)
    }

    soundManager.playDispatchAlert()
  },

  /**
   * Vyslání posádky k události
   */
  dispatchUnit: (unitId: string, incidentId: string) => {
    const { units, incidents } = get()
    const targetIncident = incidents.find((inc) => inc.id === incidentId)
    const targetUnit = units.find((u) => u.id === unitId)

    if (!targetIncident || !targetUnit) return

    soundManager.playRadioChirp()

    if (targetUnit.type !== 'LZS') {
      triggerRouteFetch(
        targetUnit.id,
        targetUnit.currentCoordinates,
        targetIncident.coordinates,
      )
    }

    set((state) => ({
      units: state.units.map((unit) => {
        if (unit.id !== unitId) return unit
        return {
          ...unit,
          status: VehicleStatus.STATUS_1,
          assignedIncidentId: incidentId,
          targetCoordinates: targetIncident.coordinates,
          targetType: 'INCIDENT',
          destinationName: targetIncident.title,
          routeCoordinates:
            unit.type === 'LZS'
              ? [unit.currentCoordinates, targetIncident.coordinates]
              : undefined,
          routeIndex: 0,
          isRouting: unit.type !== 'LZS',
          actionTimer: undefined,
          totalActionTime: undefined,
          isReadyForHospitalTransport: false,
        }
      }),
      incidents: state.incidents.map((inc) => {
        if (inc.id !== incidentId) return inc

        const currentAssigned = inc.assignedUnitIds || []
        return {
          ...inc,
          status: inc.status === 'PENDING' ? 'DISPATCHED' : inc.status,
          assignedUnitIds: currentAssigned.includes(unitId)
            ? currentAssigned
            : [...currentAssigned, unitId],
        }
      }),
    }))
  },

  /**
   * Hlavní herní tiktak krok (spouští se v herní smyčce)
   */
  updateTick: (rawDelta = 1) => {
    const {
      isPaused,
      gameSpeed,
      units,
      incidents,
      bases,
      hospitals,
      activeCallState,
      isAdminCenterOpen,
      hospitalSelectionModalUnitId,
      dispatchModalIncident,
    } = get()

    // Automatické zastavení času, pokud je otevřené jakékoliv modální okno (hovor, admin centrum, výběr nemocnice, vyslání posádky) nebo je hra pozastavena
    const isAnyModalOpen = Boolean(
      activeCallState !== null ||
      isAdminCenterOpen ||
      hospitalSelectionModalUnitId !== null ||
      dispatchModalIncident !== null
    )

    if (isPaused || isAnyModalOpen) return

    // Fiktivní čas běží plynule a svižněji (faktor 2.5x), aby hra měla optimální spád
    const FICTIONAL_TIME_FACTOR = 2.5
    const deltaSec = rawDelta * FICTIONAL_TIME_FACTOR * gameSpeed
    const nextGameTime = get().gameTime + deltaSec

    const updatedUnits: Unit[] = []
    let hasIncidentChanges = false
    let updatedIncidents: Incident[] = incidents
    let hasHospitalChanges = false
    let updatedHospitals: Hospital[] = hospitals

    for (const unit of units) {
      let currentUnit: Unit = { ...unit }

      switch (currentUnit.status) {
        case VehicleStatus.STATUS_1: {
          // VÝJEZD K PŘÍPADU: Jízda po silnici (LZS letí přímo)
          if (currentUnit.targetCoordinates) {
            const { newCoordinates, newRouteIndex, arrived } =
              advanceUnitPosition(currentUnit, deltaSec, true)

            currentUnit.currentCoordinates = newCoordinates
            currentUnit.routeIndex = newRouteIndex

            if (arrived) {
              // Posádka dorazila na místo zásahu -> STATUS_2
              currentUnit.status = VehicleStatus.STATUS_2
              currentUnit.actionTimer = 15 // 15 sekund ošetřování na místě
              currentUnit.totalActionTime = 15
              currentUnit.routeCoordinates = undefined
              currentUnit.routeIndex = 0
              currentUnit.isReadyForHospitalTransport = false

              // Přepnutí události na ON_SCENE a vyhodnocení dojezdového limitu
              if (currentUnit.assignedIncidentId) {
                const incIndex = updatedIncidents.findIndex(
                  (i) => i.id === currentUnit.assignedIncidentId,
                )
                if (incIndex !== -1) {
                  if (!hasIncidentChanges) {
                    updatedIncidents = [...incidents]
                    hasIncidentChanges = true
                  }

                  const inc = updatedIncidents[incIndex]
                  let isFirstArrival = false
                  let inLimit = true

                  if (!inc.firstArrivedGameTime) {
                    isFirstArrival = true
                    inLimit =
                      inc.responseDeadlineGameTime === undefined ||
                      nextGameTime <= inc.responseDeadlineGameTime

                    let repChange = 0
                    let repMsg = ''
                    if (inLimit) {
                      repChange = +3
                      repMsg = `Včasný dojezd posádky k události "${inc.title}" (+3 % reputace)`
                    } else {
                      const lateMin = Math.max(
                        1,
                        Math.ceil(
                          (nextGameTime -
                            (inc.responseDeadlineGameTime ?? nextGameTime)) /
                            60,
                        ),
                      )
                      repChange = -8
                      repMsg = `Zpožděný dojezd posádky k události "${inc.title}" (zpoždění ${lateMin} min, -8 % reputace)`
                    }

                    const currentRep = get().reputationScore
                    const nextRep = Math.max(
                      0,
                      Math.min(100, currentRep + repChange),
                    )
                    set({
                      reputationScore: nextRep,
                      reputationHistory: [
                        {
                          message: repMsg,
                          change: repChange,
                          timestamp: nextGameTime,
                        },
                        ...get().reputationHistory,
                      ],
                    })
                  }

                  updatedIncidents[incIndex] = {
                    ...updatedIncidents[incIndex],
                    status:
                      updatedIncidents[incIndex].status !== 'RESOLVED'
                        ? 'ON_SCENE'
                        : updatedIncidents[incIndex].status,
                    firstArrivedGameTime:
                      inc.firstArrivedGameTime ?? nextGameTime,
                    isResponseInLimit: isFirstArrival
                      ? inLimit
                      : inc.isResponseInLimit,
                  }
                }
              }
            }
          }
          break
        }

        case VehicleStatus.STATUS_2: {
          // NA MÍSTĚ ZÁSAHU: Odpočet ošetřování pacienta
          const timer = (currentUnit.actionTimer ?? 15) - deltaSec
          currentUnit.actionTimer = Math.max(0, timer)

          if (currentUnit.actionTimer <= 0) {
            const assignedInc = updatedIncidents.find(
              (i) => i.id === currentUnit.assignedIncidentId,
            )

            // Závažné události (P1, P2) vyžadují transport do nemocnice
            const requiresHospitalTransport =
              !assignedInc ||
              assignedInc.priority === 'P1' ||
              assignedInc.priority === 'P2'

            const isTransportCapable = (type: string) =>
              type === 'RZP' || type === 'LZS'

            // SPECIFIKUM PRO RV: Lékař v osobním voze nemůže transportovat pacienta
            if (currentUnit.type === 'RV' && requiresHospitalTransport) {
              const transportUnitOnScene = units.find(
                (u) =>
                  u.id !== currentUnit.id &&
                  u.assignedIncidentId === currentUnit.assignedIncidentId &&
                  isTransportCapable(u.type) &&
                  u.status === VehicleStatus.STATUS_2,
              )

              const transportUnitDispatched = units.find(
                (u) =>
                  u.id !== currentUnit.id &&
                  u.assignedIncidentId === currentUnit.assignedIncidentId &&
                  isTransportCapable(u.type) &&
                  u.status === VehicleStatus.STATUS_1,
              )

              if (transportUnitOnScene) {
                // Transportní posádka je na místě a převezme pacienta
                const homeBase = bases.find(
                  (b) =>
                    b.id === currentUnit.homeBaseId ||
                    b.name === currentUnit.homeBase,
                )

                currentUnit.status = VehicleStatus.STATUS_5
                currentUnit.assignedIncidentId = null
                currentUnit.actionTimer = undefined
                currentUnit.totalActionTime = undefined
                currentUnit.isReadyForHospitalTransport = false

                if (homeBase) {
                  currentUnit.targetCoordinates = homeBase.coordinates
                  currentUnit.targetType = 'BASE'
                  currentUnit.destinationName = homeBase.name
                  currentUnit.routeCoordinates = undefined
                  currentUnit.routeIndex = 0
                  currentUnit.isRouting = true

                  triggerRouteFetch(
                    currentUnit.id,
                    currentUnit.currentCoordinates,
                    homeBase.coordinates,
                  )
                }
              } else {
                // RV čeká na dojezd transportní posily
                currentUnit.actionTimer = 0
                if (assignedInc && !assignedInc.requiresTransportBackup) {
                  const incIndex = updatedIncidents.findIndex(
                    (i) => i.id === assignedInc.id,
                  )
                  if (incIndex !== -1) {
                    if (!hasIncidentChanges) {
                      updatedIncidents = [...incidents]
                      hasIncidentChanges = true
                    }
                    updatedIncidents[incIndex] = {
                      ...updatedIncidents[incIndex],
                      requiresTransportBackup: true,
                      transportBackupMessage: transportUnitDispatched
                        ? 'RV na místě – čeká na dojezd posily RZP k transportu'
                        : 'Vyžadován převoz! RV nemůže transportovat pacienta – vyšlete RZP!',
                    }
                  }
                }
              }
            } else if (requiresHospitalTransport) {
              // TRANSPORTNÍ POSÁDKA (RZP / LZS): Ošetření na místě je dokončeno.
              // POSÁDKA NEODJÍŽDÍ AUTOMATICKY – čeká na pokyn a navedení dispečerem!
              currentUnit.isReadyForHospitalTransport = true
              currentUnit.actionTimer = 0

              if (assignedInc && !assignedInc.isReadyForHospitalTransport) {
                const incIndex = updatedIncidents.findIndex(
                  (i) => i.id === assignedInc.id,
                )
                if (incIndex !== -1) {
                  if (!hasIncidentChanges) {
                    updatedIncidents = [...incidents]
                    hasIncidentChanges = true
                  }
                  updatedIncidents[incIndex] = {
                    ...updatedIncidents[incIndex],
                    isReadyForHospitalTransport: true,
                    requiresTransportBackup: false,
                    transportBackupMessage: undefined,
                  }
                }
              }
            } else {
              // Událost vyřešena na místě bez nutnosti hospitalizace
              if (assignedInc) {
                const incIndex = updatedIncidents.findIndex(
                  (i) => i.id === assignedInc.id,
                )
                if (incIndex !== -1 && updatedIncidents[incIndex].status !== 'RESOLVED') {
                  if (!hasIncidentChanges) {
                    updatedIncidents = [...incidents]
                    hasIncidentChanges = true
                  }
                  const resolvedInc = updatedIncidents[incIndex]
                  updatedIncidents[incIndex] = {
                    ...resolvedInc,
                    status: 'RESOLVED',
                    resolvedAtTime: nextGameTime,
                    resolvedByUnitName: currentUnit.name,
                    requiresTransportBackup: false,
                    transportBackupMessage: undefined,
                  }

                  // Finanční a XP odměna za úspěšný zásah na místě
                  const baseReward =
                    resolvedInc.rewardBudget ??
                    (resolvedInc.priority === 'P1'
                      ? 45000
                      : resolvedInc.priority === 'P2'
                        ? 30000
                        : 18000)
                  const baseRewardXp =
                    resolvedInc.rewardXp ??
                    (resolvedInc.priority === 'P1'
                      ? 150
                      : resolvedInc.priority === 'P2'
                        ? 100
                        : 60)
                  const wasInLimit = resolvedInc.isResponseInLimit !== false
                  const earnedBudget = wasInLimit
                    ? baseReward + 10000
                    : Math.round(baseReward * 0.7)
                  const budgetMsg = wasInLimit
                    ? `Vyřešení události "${resolvedInc.title}" na místě v limitu (+${earnedBudget.toLocaleString('cs-CZ')} Kč)`
                    : `Vyřešení události "${resolvedInc.title}" na místě se zpožděním (+${earnedBudget.toLocaleString('cs-CZ')} Kč)`

                  get().addBudget(earnedBudget, budgetMsg, 'INCOME')
                  get().addXp(baseRewardXp)
                }
              }

              // Návrat na domovskou základnu -> STATUS_5
              const homeBase = bases.find(
                (b) =>
                  b.id === currentUnit.homeBaseId ||
                  b.name === currentUnit.homeBase,
              )

              currentUnit.status = VehicleStatus.STATUS_5
              currentUnit.assignedIncidentId = null
              currentUnit.actionTimer = undefined
              currentUnit.totalActionTime = undefined
              currentUnit.isReadyForHospitalTransport = false

              if (homeBase) {
                currentUnit.targetCoordinates = homeBase.coordinates
                currentUnit.targetType = 'BASE'
                currentUnit.destinationName = homeBase.name
                currentUnit.routeCoordinates =
                  currentUnit.type === 'LZS'
                    ? [currentUnit.currentCoordinates, homeBase.coordinates]
                    : undefined
                currentUnit.routeIndex = 0
                currentUnit.isRouting = currentUnit.type !== 'LZS'

                if (currentUnit.type !== 'LZS') {
                  triggerRouteFetch(
                    currentUnit.id,
                    currentUnit.currentCoordinates,
                    homeBase.coordinates,
                  )
                }
              } else {
                currentUnit.targetCoordinates = null
                currentUnit.targetType = null
                currentUnit.destinationName = undefined
                currentUnit.routeCoordinates = undefined
                currentUnit.routeIndex = 0
              }
            }
          }
          break
        }

        case VehicleStatus.STATUS_3: {
          // TRANSPORT PACIENTA: Jízda z místa do nemocnice po silnici
          if (currentUnit.targetCoordinates) {
            const { newCoordinates, newRouteIndex, arrived } =
              advanceUnitPosition(currentUnit, deltaSec, true)

            currentUnit.currentCoordinates = newCoordinates
            currentUnit.routeIndex = newRouteIndex

            if (arrived) {
              // Příjezd do nemocnice -> STATUS_4 (Předání na příjmu)
              currentUnit.status = VehicleStatus.STATUS_4
              currentUnit.actionTimer = 10 // 10 sekund předání v nemocnici
              currentUnit.totalActionTime = 10
              currentUnit.routeCoordinates = undefined
              currentUnit.routeIndex = 0
              currentUnit.isReadyForHospitalTransport = false

              // Vyřešení incidentu při předání na příjmu
              if (currentUnit.assignedIncidentId) {
                const incIndex = updatedIncidents.findIndex(
                  (i) => i.id === currentUnit.assignedIncidentId,
                )
                if (incIndex !== -1 && updatedIncidents[incIndex].status !== 'RESOLVED') {
                  if (!hasIncidentChanges) {
                    updatedIncidents = [...incidents]
                    hasIncidentChanges = true
                  }
                  const resolvedInc = updatedIncidents[incIndex]
                  updatedIncidents[incIndex] = {
                    ...resolvedInc,
                    status: 'RESOLVED',
                    resolvedAtTime: nextGameTime,
                    resolvedByUnitName: currentUnit.name,
                  }

                  // Finanční a XP odměna za předání pacienta do nemocnice
                  const baseReward =
                    resolvedInc.rewardBudget ??
                    (resolvedInc.priority === 'P1'
                      ? 45000
                      : resolvedInc.priority === 'P2'
                        ? 30000
                        : 18000)
                  const baseRewardXp =
                    resolvedInc.rewardXp ??
                    (resolvedInc.priority === 'P1'
                      ? 150
                      : resolvedInc.priority === 'P2'
                        ? 100
                        : 60)
                  const wasInLimit = resolvedInc.isResponseInLimit !== false
                  const earnedBudget = wasInLimit
                    ? baseReward + 10000
                    : Math.round(baseReward * 0.7)
                  const budgetMsg = wasInLimit
                    ? `Předání pacienta z události "${resolvedInc.title}" v nemocnici v limitu (+${earnedBudget.toLocaleString('cs-CZ')} Kč)`
                    : `Předání pacienta z události "${resolvedInc.title}" v nemocnici se zpožděním (+${earnedBudget.toLocaleString('cs-CZ')} Kč)`

                  get().addBudget(earnedBudget, budgetMsg, 'INCOME')
                  get().addXp(baseRewardXp)
                }
              }
            }
          }
          break
        }

        case VehicleStatus.STATUS_4: {
          // PŘEDÁNÍ V NEMOCNICI: Odpočet předání pacienta
          const timer = (currentUnit.actionTimer ?? 10) - deltaSec
          currentUnit.actionTimer = Math.max(0, timer)

          if (currentUnit.actionTimer <= 0) {
            // Uvolnění obsazeného lůžka v cílovém oddělení
            const targetCoords = currentUnit.targetCoordinates
            if (targetCoords) {
              const destHospIndex = updatedHospitals.findIndex(
                (h) =>
                  Math.abs(h.coordinates[0] - targetCoords[0]) < 0.008 &&
                  Math.abs(h.coordinates[1] - targetCoords[1]) < 0.008,
              )
              if (destHospIndex !== -1) {
                if (!hasHospitalChanges) {
                  updatedHospitals = hospitals.map((h) => ({
                    ...h,
                    departments: h.departments.map((d) => ({ ...d })),
                  }))
                  hasHospitalChanges = true
                }
                const hosp = updatedHospitals[destHospIndex]
                const deptType = currentUnit.transportDepartment
                const updatedDepts = hosp.departments.map((d) => {
                  if (!deptType || d.type === deptType) {
                    const nextOccupied = Math.max(0, d.occupiedBeds - 1)
                    const nextPercent = Math.min(
                      100,
                      Math.round((nextOccupied / d.bedCapacity) * 100),
                    )
                    return {
                      ...d,
                      occupiedBeds: nextOccupied,
                      occupancyPercent: nextPercent,
                      isOverloaded: nextPercent >= 100,
                    }
                  }
                  return d
                })
                const metrics = computeHospitalMetrics(updatedDepts)
                updatedHospitals[destHospIndex] = {
                  ...hosp,
                  departments: updatedDepts,
                  ...metrics,
                }
              }
            }

            // Předání dokončeno -> STATUS_5 (Volný / Návrat na základnu)
            const homeBase = bases.find(
              (b) =>
                b.id === currentUnit.homeBaseId ||
                b.name === currentUnit.homeBase,
            )

            currentUnit.status = VehicleStatus.STATUS_5
            currentUnit.assignedIncidentId = null
            currentUnit.actionTimer = undefined
            currentUnit.totalActionTime = undefined
            currentUnit.isReadyForHospitalTransport = false
            currentUnit.transportDepartment = undefined

            if (homeBase) {
              currentUnit.targetCoordinates = homeBase.coordinates
              currentUnit.targetType = 'BASE'
              currentUnit.destinationName = homeBase.name
              currentUnit.routeCoordinates =
                currentUnit.type === 'LZS'
                  ? [currentUnit.currentCoordinates, homeBase.coordinates]
                  : undefined
              currentUnit.routeIndex = 0
              currentUnit.isRouting = currentUnit.type !== 'LZS'

              if (currentUnit.type !== 'LZS') {
                triggerRouteFetch(
                  currentUnit.id,
                  currentUnit.currentCoordinates,
                  homeBase.coordinates,
                )
              }
            } else {
              currentUnit.targetCoordinates = null
              currentUnit.targetType = null
              currentUnit.destinationName = undefined
              currentUnit.routeCoordinates = undefined
              currentUnit.routeIndex = 0
            }
          }
          break
        }

        case VehicleStatus.STATUS_5: {
          // VOLNÝ: Návrat na domovskou základnu po silnici
          if (currentUnit.targetCoordinates) {
            const { newCoordinates, newRouteIndex, arrived } =
              advanceUnitPosition(currentUnit, deltaSec, false)

            currentUnit.currentCoordinates = newCoordinates
            currentUnit.routeIndex = newRouteIndex

            if (arrived) {
              // Dorazil na domovskou základnu
              currentUnit.targetCoordinates = null
              currentUnit.targetType = null
              currentUnit.destinationName = undefined
              currentUnit.routeCoordinates = undefined
              currentUnit.routeIndex = 0
            }
          }
          break
        }

        case VehicleStatus.STATUS_6:
        default:
          break
      }

      // Autentický radio-bip při změně statusu posádky nebo návratu na základnu
      const statusChanged = currentUnit.status !== unit.status
      const baseArrival =
        unit.status === VehicleStatus.STATUS_5 &&
        unit.targetCoordinates !== null &&
        currentUnit.targetCoordinates === null

      if (statusChanged || baseArrival) {
        soundManager.playRadioChirp()
      }

      updatedUnits.push(currentUnit)
    }

    // Správa časovače příchozích hovorů (náhodný nepředvídatelný interval 35-75s)
    const { incomingCallScenario, isEmergencyCallsPaused, nextCallCountdown } = get()
    let updatedCountdown = nextCallCountdown

    if (!isEmergencyCallsPaused && !incomingCallScenario && !activeCallState) {
      updatedCountdown -= deltaSec
      if (updatedCountdown <= 0) {
        get().triggerIncomingCall()
        updatedCountdown = Math.floor(Math.random() * 40) + 35
      }
    }

    set({
      gameTime: nextGameTime,
      units: updatedUnits,
      incidents: hasIncidentChanges ? updatedIncidents : incidents,
      hospitals: hasHospitalChanges ? updatedHospitals : hospitals,
      nextCallCountdown: updatedCountdown,
    })
  },
}))

/**
 * Inicializace výchozích tras pro mock posádky
 */
const initializeDefaultRoutes = () => {
  const state = useDispatchStore.getState()
  for (const unit of state.units) {
    if (unit.targetCoordinates && unit.type !== 'LZS') {
      triggerRouteFetch(unit.id, unit.currentCoordinates, unit.targetCoordinates)
    }
  }
}

// Spustit výchozí načtení tras pro počáteční stav
initializeDefaultRoutes()
