/**
 * Typové definice pro IZS dispečink
 */

/**
 * Statusy posádek / vozidel dle radioprovozu IZS
 */
export enum VehicleStatus {
  STATUS_1 = 'STATUS_1', // Výjezd k případu
  STATUS_2 = 'STATUS_2', // Na místě zásahu
  STATUS_3 = 'STATUS_3', // Transport pacienta
  STATUS_4 = 'STATUS_4', // Předáno na příjmu (nemocnice)
  STATUS_5 = 'STATUS_5', // Volný na základně (připraven)
  STATUS_6 = 'STATUS_6', // Mimo službu / Nedostupný
}

/**
 * Uživatelsky přívětivé popisky jednotlivých statusů vozidel
 */
export const VEHICLE_STATUS_LABELS: Record<VehicleStatus, string> = {
  [VehicleStatus.STATUS_1]: 'Výjezd k případu',
  [VehicleStatus.STATUS_2]: 'Na místě zásahu',
  [VehicleStatus.STATUS_3]: 'Transport pacienta',
  [VehicleStatus.STATUS_4]: 'Předáno na příjmu (nemocnice)',
  [VehicleStatus.STATUS_5]: 'Volný na základně (připraven)',
  [VehicleStatus.STATUS_6]: 'Mimo službu / Nedostupný',
}

/**
 * Typ výjezdové posádky:
 * - RZP: Rychlá zdravotnická pomoc (záchranář + řidič)
 * - RV: Rendez-Vous (lékař + řidič/záchranář v osobním voze)
 * - LZS: Letecká záchranná služba (vrtulník)
 */
export type UnitType = 'RZP' | 'RV' | 'LZS'

/**
 * Geografické souřadnice [zeměpisná šířka (lat), zeměpisná délka (lng)]
 */
export type Coordinates = [number, number]

/**
 * Typy specializovaných oddělení v nemocnicích
 */
export type HospitalDepartmentType =
  | 'Urgentní příjem'
  | 'Iktové centrum'
  | 'Kardiocentrum'
  | 'Trauma centrum'
  | 'JIP'
  | 'ARO'
  | 'Chirurgie'
  | 'Interna'
  | 'Neurologie'
  | 'Ortopedie'
  | 'Gynekologie a porodnice'
  | 'Rehabilitace'
  | 'Popáleninové centrum'

/**
 * Interface pro jednotlivé oddělení nemocnice s vlastní kapacitou
 */
export interface HospitalDepartment {
  id: string
  type: HospitalDepartmentType
  name: string
  bedCapacity: number // Celková kapacita lůžek oddělení
  occupiedBeds: number // Aktuálně obsazená lůžka oddělení
  occupancyPercent: number // Aktuální vytížení v %
  isOverloaded?: boolean // Indikátor přetížení (při 100 % = STOP STAV)
}

/**
 * Interface pro spádovou nemocnici (příjem pacientů)
 */
export interface Hospital {
  id: string
  name: string
  coordinates: Coordinates
  address?: string
  departments: HospitalDepartment[] // Seznam jednotlivých oddělení s vlastními kapacitami
  bedCapacity: number // Celková agregovaná kapacita lůžek
  occupiedBeds: number // Celkově obsazená lůžka
  occupancyPercent: number // Celkové vytížení v %
  isOverloaded?: boolean // Indikátor celkového přetížení
  catchmentArea?: string // Spádová oblast (např. Kladensko, Slánsko, Praha-západ...)
}

/**
 * Konfigurace parkovacích kapacit / slotů pro vozidla na základně
 */
export interface BaseSlotConfig {
  RZP: number
  RV: number
  LZS?: number
}

/**
 * Ceny pořízení nových vozidel
 */
export const VEHICLE_PRICES: Record<UnitType, number> = {
  RZP: 160000,
  RV: 210000,
  LZS: 950000,
}

/**
 * Interface pro výjezdovou základnu
 */
export interface Base {
  id: string
  name: string
  coordinates: Coordinates
  address?: string
  district?: string // Spádový okres / oblast (např. Kladensko, Berounsko, Mladoboleslavsko...)
  price: number // Pořizovací cena základny v CZK
  maxSlots: BaseSlotConfig // Maximální počet parkovacích míst pro posádky
  description?: string // Doplňující popis základny
}

/**
 * Typ cíle pohybu posádky
 */
export type UnitTargetType = 'INCIDENT' | 'HOSPITAL' | 'BASE' | null

/**
 * Interface pro posádku (Unit)
 */
export interface Unit {
  id: string
  name: string // např. 'RV Kladno', 'RZP Stochov'
  type: UnitType
  currentCoordinates: Coordinates
  homeBase: string
  homeBaseId?: string
  status: VehicleStatus
  assignedIncidentId: string | null
  // Atributy stavového automatu a simulace
  targetCoordinates?: Coordinates | null
  targetType?: UnitTargetType
  destinationName?: string
  actionTimer?: number // Odpočet akce (např. ošetřování na místě, předání v nemocnici v sekundách)
  totalActionTime?: number
  isReadyForHospitalTransport?: boolean // Posádka na místě dokončila ošetření a čeká na pokyn hráče k transportu do nemocnice
  transportDepartment?: HospitalDepartmentType // Cílové oddělení pro transport
  // Navigace po silnicích
  routeCoordinates?: Coordinates[] // Průjezdní body po reálných silnicích
  routeIndex?: number // Aktuální index na trase
  isRouting?: boolean // Indikátor stahování trasy
}

/**
 * Stupně naléhavosti / priority události
 */
export type IncidentPriority = 'P1' | 'P2' | 'P3' | 'P4'

export const INCIDENT_PRIORITY_LABELS: Record<IncidentPriority, string> = {
  P1: 'P1 - Kritická',
  P2: 'P2 - Naléhavá',
  P3: 'P3 - Standardní',
  P4: 'P4 - Neakutní',
}

/**
 * Stav zpracování události na dispečinku
 */
export type IncidentStatus = 'PENDING' | 'DISPATCHED' | 'ON_SCENE' | 'RESOLVED'

export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  PENDING: 'Nevyřízeno / Čeká na vyslání',
  DISPATCHED: 'Vyslany posádky',
  ON_SCENE: 'Zásah na místě',
  RESOLVED: 'Ukončeno / Vyřešeno',
}

/**
 * Interface pro událost / mimořádnou událost (Incident)
 */
export interface Incident {
  id: string
  title: string
  description: string
  priority: IncidentPriority // P1 kritická, P2 naléhavá, P3 standard, P4 neakutní
  coordinates: Coordinates // souřadnice události
  requiredUnits: UnitType[] // co je potřeba na místě (např. ['RV', 'RZP'])
  status: IncidentStatus // PENDING, DISPATCHED, ON_SCENE, RESOLVED
  createdAt?: string
  createdAtGameTime?: number // Herní čas vzniku události v sekundách
  responseDeadlineGameTime?: number // Herní čas, do kdy musí posádka dorazit na místo
  firstArrivedGameTime?: number // Herní čas, kdy dorazila první posádka
  isResponseInLimit?: boolean // Dorazila posádka v dojezdovém limitu
  rewardBudget?: number // Finanční odměna za vyřešení
  rewardXp?: number // XP odměna za vyřešení
  assignedUnitIds?: string[]
  resolvedAtTime?: number
  resolvedByUnitName?: string
  requiresTransportBackup?: boolean // Indikátor: RV na místě potřebuje posilu RZP pro transport
  transportBackupMessage?: string // Popis požadavku na transport
  // Metadata spojená s tísňovým hovorem
  fromCallId?: string
  callProtocolScore?: number // Hodnocení postupu operátora (0-100 %)
  tcprActive?: boolean // Probíhá telefonicky asistovaná resuscitace
  tcprStartTime?: number // Čas zahájení T-CPR
  // Spádovost a transport do nemocnice
  requiredDepartment?: HospitalDepartmentType // Požadované specializované oddělení (Kardiocentrum, Trauma centrum, Iktové centrum, JIP...)
  assignedHospitalId?: string // Cílová nemocnice pro transport
  assignedHospitalName?: string
  assignedDepartmentType?: HospitalDepartmentType // Vybrané cílové oddělení
  hospitalDiverted?: boolean // Byla posádka odkloněna z důvodu přetížení původní nemocnice?
  isReadyForHospitalTransport?: boolean // Čeká na výběr cílové nemocnice dispečerem
}

/**
 * Kategorie otázek operátora v tísňovém hovoru
 */
export type QuestionCategory = 'LOCATION' | 'CONSCIOUSNESS' | 'BREATHING' | 'TRAUMA' | 'DETAILS' | 'TCPR'

/**
 * Kvalitativní stupeň zvolené otázky operátora
 */
export type QuestionQuality = 'OPTIMAL' | 'ACCEPTABLE' | 'POOR' | 'DANGEROUS'

/**
 * Otázka operátora v dialogovém stromu
 */
export interface CallQuestion {
  id: string
  text: string
  category: QuestionCategory
  callerResponse: string
  revealsLocation?: {
    city?: string
    street?: string
    landmark?: string
    exactAddress?: string
  }
  revealsConsciousness?: boolean // zda pacient vnímá
  revealsBreathing?: boolean // zda dýchá normálně
  revealsTrauma?: boolean // zda došlo k úrazu / krvácení
  isCritical?: boolean // klíčová otázka protokolu pro správnou diagnózu
  isDistractor?: boolean // zavádějící nebo zbytečná otázka snižující efektivitu
  quality?: QuestionQuality // kvalita otázky
  qualityPenalty?: number // penalizace za nevhodný / zbytečný dotaz
  feedbackMessage?: string // vysvětlení dopadu otázky pro operátora
  unlocksTcpr?: boolean // odemkne T-CPR protokol (např. při zjištění bezdeší)
  followUpQuestions?: string[] // ID dalších odemčených otázek
}

/**
 * Definice scénáře tísňového hovoru (155)
 */
export interface CallScenario {
  id: string
  callerName: string
  callerPhone: string
  initialCallerText: string // První věta volajícího po zvednutí
  patientAge?: string
  patientGender?: 'MALE' | 'FEMALE' | 'CHILD'
  location: {
    city: string
    street: string
    exactAddress: string
    landmark?: string
    coordinates: Coordinates
  }
  diagnosis: string
  correctPriority: IncidentPriority
  recommendedUnits: UnitType[]
  recommendedDepartment?: HospitalDepartmentType // např. Kardiocentrum, Trauma centrum, JIP
  requiresTcpr: boolean // Vyžaduje telefonickou resuscitaci (bezdeší)
  tcprInstructions?: string[]
  allQuestions: CallQuestion[]
  initialAvailableQuestionIds: string[]
  notesForOperator?: string
}

/**
 * Záznam o probíhajícím hovoru na dispečinku
 */
export interface ActiveCallState {
  scenario: CallScenario
  transcript: Array<{
    speaker: 'OPERATOR' | 'CALLER' | 'SYSTEM'
    text: string
    timestamp: number
  }>
  askedQuestionIds: string[]
  availableQuestionIds: string[] // Aktuálně nabízené otázky v daném kroku rozhovoru
  callQualityScore: number // Index kvality hovoru v % (začíná na 100 %, klesá při špatných/zbytečných otázkách)
  isTcprActive: boolean
  tcprCompressionCount: number
  discoveredLocation: {
    city?: string
    street?: string
    exactAddress?: string
    landmark?: string
  }
  discoveredConsciousness?: boolean
  discoveredBreathing?: boolean
  discoveredTrauma?: boolean
  isCallerResponding?: boolean // Zda volající právě formuluje odpověď (mírný cooldown)
  selectedPriority: IncidentPriority
  selectedUnits: UnitType[]
  operatorNotes: string
}

/**
 * Úrovně a hodnosti dispečera
 */
export interface DispatcherLevel {
  level: number
  title: string
  minXp: number
  grantReward: number // Finanční bonus od kraje při postupu na nový level
}

export const DISPATCHER_LEVELS: DispatcherLevel[] = [
  { level: 1, title: 'Začínající operátor ZOS', minXp: 0, grantReward: 0 },
  { level: 2, title: 'Mladší dispečer', minXp: 300, grantReward: 75000 },
  { level: 3, title: 'Samostatný dispečer', minXp: 800, grantReward: 120000 },
  { level: 4, title: 'Zkušený dispečer ZOS', minXp: 1600, grantReward: 180000 },
  { level: 5, title: 'Dispečer specialista', minXp: 2800, grantReward: 250000 },
  { level: 6, title: 'Vedoucí směny dispečinku', minXp: 4500, grantReward: 350000 },
  { level: 7, title: 'Šéfdispečer kraje', minXp: 7000, grantReward: 500000 },
  { level: 8, title: 'Legendární operátor IZS', minXp: 11000, grantReward: 800000 },
]

export const getDispatcherLevelInfo = (xp: number) => {
  let current = DISPATCHER_LEVELS[0]
  let next = DISPATCHER_LEVELS[1] || null

  for (let i = 0; i < DISPATCHER_LEVELS.length; i++) {
    if (xp >= DISPATCHER_LEVELS[i].minXp) {
      current = DISPATCHER_LEVELS[i]
      next = DISPATCHER_LEVELS[i + 1] || null
    } else {
      break
    }
  }

  const currentLevelMinXp = current.minXp
  const nextLevelXp = next ? next.minXp : current.minXp + 5000
  const progressPercent = next
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(((xp - currentLevelMinXp) / (nextLevelXp - currentLevelMinXp)) * 100),
        ),
      )
    : 100

  return {
    level: current.level,
    title: current.title,
    currentXp: xp,
    currentLevelMinXp,
    nextLevelXp,
    progressPercent,
    isMaxLevel: !next,
  }
}
