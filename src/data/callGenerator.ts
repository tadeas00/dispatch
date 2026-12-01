import type {
  CallScenario,
  CallQuestion,
  Base,
  Incident,
  HospitalDepartmentType,
  UnitType,
} from '../types/dispatch'
import { callScenarios } from './callScenarios'
import { getRandomCaller, type CallerProfile } from './callersData'
import {
  getRandomBase,
  generateLocationForBase,
  type GeneratedCallLocation,
} from './callLocationsData'
import { mockBases } from './basesData'

/**
 * Nahrazení zástupných symbolů a adaptace gramatického rodu v textu
 */
export const adaptTextForCallerAndLocation = (
  text: string,
  caller: CallerProfile,
  _location?: GeneratedCallLocation,
): string => {
  let result = text

  // 1. Zvonek a jméno volajícího
  result = result.replace(/na zvonku\s+[A-Za-zěščřžýáíéůúťďňĚŠČŘŽÝÁÍÉŮÚŤĎŇ]+/gi, `na zvonku ${caller.doorbellName}`)
  result = result.replace(/Tady Král,/gi, `Tady ${caller.lastName},`)
  result = result.replace(/Tady Veselá,/gi, `Tady ${caller.lastName},`)

  // 2. Gramatický rod volajícího (slovesa minulého času a zájmena)
  if (caller.gender === 'MALE') {
    // Převod ženských tvarů na mužské
    result = result.replace(/\bodsunula\b/gi, 'odsunul')
    result = result.replace(/\bdala jsem\b/gi, 'dal jsem')
    result = result.replace(/\bDala jsem\b/g, 'Dal jsem')
    result = result.replace(/\bzkusila jsem\b/gi, 'zkusil jsem')
    result = result.replace(/\bZkusila jsem\b/g, 'Zkusil jsem')
    result = result.replace(/\bzačala jsem\b/gi, 'začal jsem')
    result = result.replace(/\bZačala jsem\b/g, 'Začal jsem')
    result = result.replace(/\bslyšela jsem\b/gi, 'slyšel jsem')
    result = result.replace(/\bSlyšela jsem\b/g, 'Slyšel jsem')
    result = result.replace(/\bupadla jsem\b/gi, 'upadl jsem')
    result = result.replace(/\bUpadla jsem\b/g, 'Upadl jsem')
    result = result.replace(/\bbyla jsem\b/gi, 'byl jsem')
    result = result.replace(/\bByla jsem\b/g, 'Byl jsem')
    result = result.replace(/\bchtěla jsem\b/gi, 'chtěl jsem')
    result = result.replace(/\bChtěla jsem\b/g, 'Chtěl jsem')
    result = result.replace(/\bvšimla jsem si\b/gi, 'všiml jsem si')
    result = result.replace(/\bVšimla jsem si\b/g, 'Všiml jsem si')
    result = result.replace(/\bpoložila jsem\b/gi, 'položil jsem')
    result = result.replace(/\bPoložila jsem\b/g, 'Položil jsem')
    result = result.replace(/\bpřikryla jsem\b/gi, 'přikryl jsem')
    result = result.replace(/\bPřikryla jsem\b/g, 'Přikryl jsem')
    result = result.replace(/\botírala jsem\b/gi, 'otíral jsem')
    result = result.replace(/\bOtírala jsem\b/g, 'Otíral jsem')
    result = result.replace(/\bnaměřila\b/gi, 'naměřil')
    result = result.replace(/\bpíchla jsem\b/gi, 'píchnul jsem')
    result = result.replace(/\bPíchla jsem\b/g, 'Píchnul jsem')
    result = result.replace(/\bzastavila jsem\b/gi, 'zastavil jsem')
    result = result.replace(/\bZastavila jsem\b/g, 'Zastavil jsem')
    result = result.replace(/\bviděla jste\b/gi, 'viděl jste')
    result = result.replace(/\bViděla jste\b/g, 'Viděl jste')
    result = result.replace(/\bNezkoušela jste\b/g, 'Nezkoušel jste')
    result = result.replace(/\bzkoušela jste\b/gi, 'zkoušel jste')
    result = result.replace(/\bjsem svědkyně\b/gi, 'jsem svědek')
  } else {
    // Převod mužských tvarů na ženské
    result = result.replace(/\brozepnul jsem\b/gi, 'rozepnula jsem')
    result = result.replace(/\bRozepnul jsem\b/g, 'Rozepnula jsem')
    result = result.replace(/\bzastavil jsem\b/gi, 'zastavila jsem')
    result = result.replace(/\bZastavil jsem\b/g, 'Zastavila jsem')
    result = result.replace(/\bvzal jsem si\b/gi, 'vzala jsem si')
    result = result.replace(/\bVzal jsem si\b/g, 'Vzala jsem si')
    result = result.replace(/\bUž jsem si vzal\b/gi, 'Už jsem si vzala')
    result = result.replace(/\bjsem svědek co zastavil\b/gi, 'jsem svědkyně co zastavila')
    result = result.replace(/\bNezkoušel jste\b/g, 'Nezkoušela jste')
    result = result.replace(/\bzkoušel jste\b/gi, 'zkoušela jste')
    result = result.replace(/\bviděl jste\b/gi, 'viděla jste')
    result = result.replace(/\bViděl jste\b/g, 'Viděla jste')
  }

  return result
}

/**
 * Adaptace otázek a odpovědí specifického scénáře pro dynamickou lokaci a volajícího
 */
const adaptScenarioQuestions = (
  questions: CallQuestion[],
  scenarioId: string,
  caller: CallerProfile,
  location: GeneratedCallLocation,
): CallQuestion[] => {
  return questions.map((q) => {
    let text = adaptTextForCallerAndLocation(q.text, caller, location)
    let callerResponse = adaptTextForCallerAndLocation(q.callerResponse, caller, location)

    const revealsLocation = q.revealsLocation ? { ...q.revealsLocation } : undefined

    // Dynamická úprava lokalizačních otázek a odpovědí
    if (q.category === 'LOCATION') {
      if (q.id.includes('exact')) {
        if (location.exactAddress.includes('Dálnice')) {
          callerResponse = `${location.exactAddress}!`
        } else {
          callerResponse = `${location.city}, ${location.street}! Jsme v ${location.floorAndFlat || 'přízemí'}, na zvonku ${caller.doorbellName}!`
        }
        if (revealsLocation) {
          revealsLocation.city = location.city
          revealsLocation.street = location.street
          revealsLocation.exactAddress = location.exactAddress
          if (location.landmark) revealsLocation.landmark = location.landmark
        }
      } else if (q.id.includes('city') || q.id.includes('highway')) {
        if (location.exactAddress.includes('Dálnice')) {
          callerResponse = `Jsme na dálnici ${location.street} (${location.landmark || location.city})!`
        } else {
          callerResponse = location.landmark
            ? `V ${location.city} (${location.landmark})!`
            : `V ${location.city} na ${location.street.split(' ')[0]} ulici!`
        }
        if (revealsLocation) {
          revealsLocation.city = location.city
          if (location.landmark) revealsLocation.landmark = location.landmark
        }
      } else if (q.id.includes('street') || q.id.includes('house') || q.id.includes('num') || q.id.includes('km') || q.id.includes('sub')) {
        if (location.exactAddress.includes('Dálnice')) {
          callerResponse = `Je tu sloupek s označením: ${location.landmark || location.street}!`
        } else {
          callerResponse = `${location.street}, ${location.floorAndFlat || ''}!`
        }
        if (revealsLocation) {
          revealsLocation.street = location.street
          revealsLocation.exactAddress = location.exactAddress
        }
      }
    }

    // Specifické adaptace vztahu pacient-volající dle typu hovoru
    if (scenarioId === 'call-cpr-01') {
      if (caller.gender === 'MALE') {
        text = text.replace(/manžel/g, 'manželka')
        text = text.replace(/manžela/g, 'manželku')
        text = text.replace(/manželovi/g, 'manželce')
        text = text.replace(/mu /g, 'jí ')
        text = text.replace(/s ním/g, 's ní')
        callerResponse = callerResponse.replace(/manžel /g, 'manželka ')
        callerResponse = callerResponse.replace(/Manžel /g, 'Manželka ')
        callerResponse = callerResponse.replace(/S ním/g, 's ní')
        callerResponse = callerResponse.replace(/s ním/g, 's ní')
        callerResponse = callerResponse.replace(/na něj/g, 'na ni')
        callerResponse = callerResponse.replace(/mu /g, 'jí ')
      }
    } else if (scenarioId === 'call-stroke-01') {
      if (caller.gender === 'FEMALE') {
        text = text.replace(/manželku/g, 'manžela')
        text = text.replace(/manželka/g, 'manžel')
        text = text.replace(/její /g, 'jeho ')
        text = text.replace(/jí /g, 'mu ')
        callerResponse = callerResponse.replace(/manželka /g, 'manžel ')
        callerResponse = callerResponse.replace(/Manželka /g, 'Manžel ')
        callerResponse = callerResponse.replace(/jí /g, 'mu ')
        callerResponse = callerResponse.replace(/Jí /g, 'Mu ')
      }
    } else if (scenarioId === 'call-asthma-01') {
      if (caller.gender === 'FEMALE') {
        text = text.replace(/přítelkyně/g, 'přítel')
        text = text.replace(/přítelkyni/g, 'přítele')
        text = text.replace(/její /g, 'jeho ')
        text = text.replace(/jí /g, 'mu ')
        callerResponse = callerResponse.replace(/přítelkyně /g, 'přítel ')
        callerResponse = callerResponse.replace(/Přítelkyně /g, 'Přítel ')
        callerResponse = callerResponse.replace(/jí /g, 'mu ')
        callerResponse = callerResponse.replace(/Jí /g, 'Mu ')
      }
    }

    return {
      ...q,
      text,
      callerResponse,
      revealsLocation,
    }
  })
}

/**
 * Generování instanciovaného scénáře tísňového hovoru (155) s náhodným volajícím a náhodnou lokací v okruhu základny
 */
export const generateCallScenario = (
  scenarioTemplateIdOrObject?: string | CallScenario,
  preferredBaseId?: string,
  availableBases?: Base[],
): CallScenario => {
  // 1. Získání šablony scénáře
  let template: CallScenario
  if (typeof scenarioTemplateIdOrObject === 'string') {
    const found = callScenarios.find((s) => s.id === scenarioTemplateIdOrObject)
    template = found || callScenarios[Math.floor(Math.random() * callScenarios.length)]
  } else if (scenarioTemplateIdOrObject) {
    template = scenarioTemplateIdOrObject
  } else {
    template = callScenarios[Math.floor(Math.random() * callScenarios.length)]
  }

  // 2. Výběr vyvolávací základny (ze seznamu hráčem vlastněných základen)
  let base: Base
  const basePool = availableBases && availableBases.length > 0 ? availableBases : mockBases
  if (preferredBaseId) {
    const foundBase = basePool.find((b) => b.id === preferredBaseId)
    base = foundBase || getRandomBase(template.recommendedUnits.includes('LZS'), basePool)
  } else {
    base = getRandomBase(template.recommendedUnits.includes('LZS'), basePool)
  }

  // 3. Výběr náhodného volajícího (muž / žena)
  const isMale = Math.random() > 0.5
  const caller = getRandomCaller(isMale ? 'MALE' : 'FEMALE')

  // 4. Generování náhodné lokace v akčním okruhu vybrané základny
  const isHighway = template.id === 'call-trauma-01'
  const location = generateLocationForBase(base, isHighway)

  // 5. Adaptace počátečního textu volajícího
  let initialCallerText = adaptTextForCallerAndLocation(template.initialCallerText, caller, location)
  let patientGender = template.patientGender

  if (template.id === 'call-cpr-01') {
    if (caller.gender === 'MALE') {
      initialCallerText = 'Prosím vás, rychle, manželka tady leží na zemi v obýváku a vůbec se nehýbe! Já nevím, co mám dělat!'
      patientGender = 'FEMALE'
    } else {
      initialCallerText = 'Prosím vás, rychle, manžel tady leží na zemi v obýváku a vůbec se nehýbe! Já nevím, co mám dělat!'
      patientGender = 'MALE'
    }
  } else if (template.id === 'call-stroke-01') {
    if (caller.gender === 'FEMALE') {
      initialCallerText = 'Dobrý den, volám kvůli manželovi... Najednou mu spadnul koutek pusy, huhlá nesmysly a padá mu pravá ruka ze stolu!'
      patientGender = 'MALE'
    } else {
      initialCallerText = 'Dobrý den, volám kvůli manželce... Najednou jí spadnul koutek pusy, huhlá nesmysly a padá jí pravá ruka ze stolu!'
      patientGender = 'FEMALE'
    }
  } else if (template.id === 'call-asthma-01') {
    if (caller.gender === 'FEMALE') {
      initialCallerText = 'Dobrý den, přítel má těžký astmatický záchvat! Nemůže vůbec popadnout dech, jen sípe a pískají mu plíce!'
      patientGender = 'MALE'
    } else {
      initialCallerText = 'Dobrý den, přítelkyně má těžký astmatický záchvat! Nemůže vůbec popadnout dech, jen sípe a pískají jí plíce!'
      patientGender = 'FEMALE'
    }
  }

  // 6. Adaptace všech otázek dialogového stromu
  const adaptedQuestions = adaptScenarioQuestions(
    template.allQuestions,
    template.id,
    caller,
    location,
  )

  return {
    ...template,
    callerName: caller.fullName,
    callerPhone: caller.phone,
    patientGender,
    initialCallerText,
    location: {
      city: location.city,
      street: location.street,
      exactAddress: location.exactAddress,
      landmark: location.landmark,
      coordinates: location.coordinates,
    },
    allQuestions: adaptedQuestions,
  }
}

/**
 * Vytvoření dynamického výjezdu / incidentu s reálnou náhodnou adresou a volajícím
 */
export const createDynamicIncident = (options: {
  id?: string
  title: string
  description: string
  priority: 'P1' | 'P2' | 'P3'
  requiredUnits: UnitType[]
  requiredDepartment?: HospitalDepartmentType
  tcprActive?: boolean
  preferredBaseId?: string
  isHighway?: boolean
  availableBases?: Base[]
  gameTime?: number
}): Incident => {
  const basePool =
    options.availableBases && options.availableBases.length > 0
      ? options.availableBases
      : mockBases

  const base = options.preferredBaseId
    ? basePool.find((b) => b.id === options.preferredBaseId) ||
      getRandomBase(options.requiredUnits.includes('LZS'), basePool)
    : getRandomBase(options.requiredUnits.includes('LZS'), basePool)

  const caller = getRandomCaller(Math.random() > 0.5 ? 'MALE' : 'FEMALE')
  const location = generateLocationForBase(base, options.isHighway)

  const timestamp = Date.now()
  const incId = options.id || `inc-dyn-${timestamp}-${Math.floor(Math.random() * 1000)}`
  const currentGameTime = options.gameTime ?? 0

  // Časové limity a odměny dle priority
  const limitSeconds =
    options.priority === 'P1' ? 480 : options.priority === 'P2' ? 900 : 1200
  const rewardBudget =
    options.priority === 'P1' ? 45000 : options.priority === 'P2' ? 30000 : 18000
  const rewardXp =
    options.priority === 'P1' ? 150 : options.priority === 'P2' ? 100 : 60

  return {
    id: incId,
    title: options.title,
    description: `${options.description} | Místo: ${location.exactAddress} | Volající: ${caller.fullName} (${caller.phone})`,
    priority: options.priority,
    coordinates: location.coordinates,
    requiredUnits: options.requiredUnits,
    requiredDepartment: options.requiredDepartment,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    createdAtGameTime: currentGameTime,
    responseDeadlineGameTime: currentGameTime + limitSeconds,
    rewardBudget,
    rewardXp,
    assignedUnitIds: [],
    tcprActive: options.tcprActive,
  }
}
