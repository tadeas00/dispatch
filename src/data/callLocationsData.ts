import type { Base, Coordinates } from '../types/dispatch'
import { mockBases } from './basesData'

export interface GeneratedCallLocation {
  city: string
  street: string
  exactAddress: string
  landmark?: string
  coordinates: Coordinates
  baseId: string
  baseName: string
  floorAndFlat?: string
}

interface BaseAreaInfo {
  city: string
  districts?: string[]
  streets: string[]
  landmarks: string[]
  houseNumberRange: [number, number]
  highways?: Array<{
    name: string
    kmRange: [number, number]
    direction: string
    junction: string
  }>
}

/**
 * Regionální databáze autentických ulic, orientačních bodů a čtvrtí pro výjezdové základny ZZS
 */
export const baseAreaRegistry: Record<string, BaseAreaInfo> = {
  'base-kladno': {
    city: 'Kladno',
    districts: ['Kročehlavy', 'Rozdělov', 'Sítná', 'Ostrovec', 'Švermov', 'Dubí', 'Centrum'],
    streets: [
      'náměstí Sítná',
      'Dlouhá',
      'Vašíčkova',
      'Na Stráni',
      'gen. Klapálka',
      'Vítězná',
      'Dukelských hrdinů',
      'Americká',
      'Pražská',
      'Arménská',
      'Anglická',
      'Polská',
      'Ukrajinská',
      'Jaroslava Kociána',
      'Jana Wericha',
      'Vrchlického',
      'Huťská',
    ],
    landmarks: [
      'U nákupního centra Oáza',
      'Naproti hotelu Kladno na Sítné',
      'U kostela sv. Václava v Rozdělově',
      'Nad železniční zastávkou Kladno-Ostrovec',
      'Poblíž Aquaparku Kladno',
      'U Centrálního parku Sítná',
      'Kousek od OC Central Kladno',
    ],
    houseNumberRange: [12, 3200],
    highways: [
      { name: 'D6', kmRange: [12, 22], direction: 'směr Karlovy Vary', junction: 'sjezd Velká Dobrá / Kladno-jih' },
      { name: 'D6', kmRange: [14, 24], direction: 'směr Praha', junction: 'sjezd Braškov' },
    ],
  },
  'base-slany': {
    city: 'Slaný',
    districts: ['Centrum', 'Kvíček', 'Dolín', 'Želevčice'],
    streets: [
      'Pražská',
      'Wilsonova',
      'Soukenická',
      'Husova',
      'Gorkého',
      'Palackého',
      'Vítězná',
      'Lidická',
      'Cimburkova',
      'Brokoffova',
      'Tomanova',
      'Chadova',
    ],
    landmarks: [
      'U kruhového objezdu směrem na Kladno',
      'U městského parku',
      'Nedaleko Masarykova náměstí',
      'U Grandhotelu',
      'U plaveckého bazénu',
    ],
    houseNumberRange: [10, 1400],
    highways: [
      { name: 'D7', kmRange: [18, 28], direction: 'směr Chomutov', junction: 'sjezd Slaný-jih' },
      { name: 'D7', kmRange: [18, 28], direction: 'směr Praha', junction: 'sjezd Slaný-sever' },
    ],
  },
  'base-beroun': {
    city: 'Beroun',
    districts: ['Centrum', 'Závodí', 'Jarov', 'Hostim'],
    streets: [
      'Plzeňská',
      'Husovo náměstí',
      'Třída Míru',
      'Švermova',
      'Kollárova',
      'Talichova',
      'Slavašovská',
      'Konečná',
      'V Zahradách',
    ],
    landmarks: [
      'U Husova náměstí',
      'Nedaleko řeky Berounky u Závodí',
      'U zimního stadionu v Berouně',
      'Poblíž městské hory',
    ],
    houseNumberRange: [8, 1600],
    highways: [
      { name: 'D5', kmRange: [14, 22], direction: 'směr Plzeň', junction: 'sjezd Beroun-východ' },
      { name: 'D5', kmRange: [14, 22], direction: 'směr Praha', junction: 'sjezd Beroun-centrum' },
    ],
  },
  'base-rakovnik': {
    city: 'Rakovník',
    districts: ['Centrum', 'Zátiší', 'Vinohrady'],
    streets: [
      'Dukelských Hrdinů',
      'Pražská',
      'Nádražní',
      'Otakara Jaroše',
      'Čs. Legií',
      'Vladislavova',
      'Luženská',
      'Na Sekyře',
    ],
    landmarks: [
      'Poblíž Husova náměstí',
      'U vlakového nádraží Rakovník',
      'U sokolovny',
      'Poblíž městského lesoparku',
    ],
    houseNumberRange: [15, 1200],
    highways: [
      { name: 'D6', kmRange: [30, 42], direction: 'směr Karlovy Vary', junction: 'sjezd Nové Strašecí / Řevničov' },
      { name: 'D6', kmRange: [30, 42], direction: 'směr Praha', junction: 'sjezd Krušovice' },
    ],
  },
  'base-pribram': {
    city: 'Příbram',
    districts: ['Příbram I', 'Příbram VII', 'Březové Hory', 'Zdaboř'],
    streets: [
      'Březnická',
      'Tř. Osvobození',
      'Milínská',
      'Dlouhá',
      'Náměstí T. G. Masaryka',
      'Čs. armády',
      'Seifertova',
      'Brodská',
    ],
    landmarks: [
      'Nedaleko Svaté Hory',
      'U náměstí 17. listopadu',
      'U Hornického muzea na Březových Horách',
      'Poblíž rybníka Kaňka',
    ],
    houseNumberRange: [10, 1800],
    highways: [
      { name: 'D4', kmRange: [38, 48], direction: 'směr Strakonice', junction: 'sjezd Příbram-sever' },
      { name: 'D4', kmRange: [38, 48], direction: 'směr Praha', junction: 'sjezd Háje' },
    ],
  },
  'base-benesov': {
    city: 'Benešov',
    districts: ['Centrum', 'Spořilov', 'Konopiště'],
    streets: [
      'Konopišťská',
      'Jiráskova',
      'Nádražní',
      'Táborská',
      'Černoleská',
      'Pražská',
      'Masarykovo náměstí',
      'Křižíkova',
    ],
    landmarks: [
      'Nedaleko zámeckého parku Konopiště',
      'U Masarykova náměstí',
      'U nádraží Benešov u Prahy',
      'Poblíž plaveckého bazénu',
    ],
    houseNumberRange: [10, 1500],
    highways: [
      { name: 'D1', kmRange: [29, 38], direction: 'směr Brno', junction: 'sjezd Mirošovice / Benešov (I/3)' },
      { name: 'D1', kmRange: [29, 38], direction: 'směr Praha', junction: 'sjezd Ostředek' },
    ],
  },
  'base-kolin': {
    city: 'Kolín',
    districts: ['Kolín I', 'Kolín II', 'Kolín III', 'Zálabí', 'Štítary'],
    streets: [
      'Žižkova',
      'Legerova',
      'Kutnohorská',
      'Benešova',
      'Pražská',
      'Jaselská',
      'Havlíčkova',
      'Roháčova',
    ],
    landmarks: [
      'U Karlova náměstí v Kolíně',
      'U lávky přes Labe na Zálabí',
      'Nedaleko Kmochova ostrova',
      'Poblíž nemocnice Kolín',
    ],
    houseNumberRange: [12, 1900],
    highways: [
      { name: 'D11', kmRange: [39, 50], direction: 'směr Hradec Králové', junction: 'sjezd Poděbrady-jih / Kolín' },
      { name: 'D11', kmRange: [39, 50], direction: 'směr Praha', junction: 'sjezd Dobšice' },
    ],
  },
  'base-kutnahora': {
    city: 'Kutná Hora',
    districts: ['Centrum', 'Sedlec', 'Malín', 'Hlouška', 'Kaňk'],
    streets: [
      'Masarykova',
      'Husova',
      'Havlíčkovo náměstí',
      'Československých legií',
      'Benešova',
      'Na Náměti',
      'Vítězná',
      'Lorecká',
    ],
    landmarks: [
      'Nedaleko Chrámu svaté Barbory',
      'U Kostnice v Sedlci',
      'U Palackého náměstí',
      'Poblíž Kamenné kašny',
    ],
    houseNumberRange: [10, 1100],
  },
  'base-mladaboleslav': {
    city: 'Mladá Boleslav',
    districts: ['Centrum', 'Čejetice', 'Debř', 'Bezděčín'],
    streets: [
      'Jičínská',
      'tř. Václava Klementa',
      'Havlíčkova',
      'Ptácká',
      'Palackého',
      'Na Radouči',
      '17. listopadu',
      'Husova',
    ],
    landmarks: [
      'U Škoda Auto Muzea',
      'U OC Bondy',
      'Poblíž parku Štěpánka',
      'U Staroměstského náměstí',
    ],
    houseNumberRange: [10, 2100],
    highways: [
      { name: 'D10', kmRange: [39, 48], direction: 'směr Turnov', junction: 'sjezd Mladá Boleslav-centrum' },
      { name: 'D10', kmRange: [39, 48], direction: 'směr Praha', junction: 'sjezd Bezděčín' },
    ],
  },
  'base-nymburk': {
    city: 'Nymburk',
    districts: ['Centrum', 'Drahelice', 'Jankovice'],
    streets: [
      'Boleslavská',
      'Palackého třída',
      'Dlabačova',
      'Soudní',
      'Nádražní',
      'Dlouhá třída',
      'Kolínská',
      'Poděbradská',
    ],
    landmarks: [
      'U Nymburských hradeb',
      'Poblíž náměstí Přemyslovců',
      'U lávky pro pěší přes Labe',
      'Poblíž vlakového nádraží',
    ],
    houseNumberRange: [10, 1400],
  },
  'base-melnik': {
    city: 'Mělník',
    districts: ['Centrum', 'Rousovice', 'Podolí', 'Mlazice'],
    streets: [
      'Pražská',
      'Kokořínská',
      'Legionářů',
      'Náměstí Míru',
      'Fibichova',
      'Bezručova',
      'Českolipská',
      'Plavební',
    ],
    landmarks: [
      'Poblíž zámku Mělník a soutoku Labe s Vltavou',
      'U Náměstí Míru',
      'U Masarykova kulturního domu',
    ],
    houseNumberRange: [10, 1600],
  },
  'base-brandys': {
    city: 'Brandýs nad Labem-Stará Boleslav',
    districts: ['Brandýs', 'Stará Boleslav'],
    streets: [
      'Pražská',
      'Kralupská',
      'Fr. Melichara',
      'Boleslavská',
      'Mělnická',
      'Zámecká',
      'Ivana Olbrachta',
    ],
    landmarks: [
      'Nedaleko zámku Brandýs nad Labem',
      'U Masarykova náměstí',
      'U poutní baziliky sv. Václava',
    ],
    houseNumberRange: [10, 1500],
    highways: [
      { name: 'D10', kmRange: [12, 19], direction: 'směr Liberec', junction: 'sjezd Brandýs nad Labem' },
      { name: 'D10', kmRange: [12, 19], direction: 'směr Praha', junction: 'sjezd Stará Boleslav' },
    ],
  },
  'base-ricany': {
    city: 'Říčany',
    districts: ['Centrum', 'Radošovice', 'Strašín', 'Voděrádky'],
    streets: [
      'Černokostelecká',
      'Komenského nám.',
      '17. listopadu',
      'Olivova',
      'Smiřických',
      'Bezručova',
      'Táborská',
      'Štefánikova',
    ],
    landmarks: [
      'U Masarykova náměstí',
      'U rybníka Marvánek',
      'Poblíž Olivovy dětské léčebny',
      'U vlakového nádraží Říčany',
    ],
    houseNumberRange: [10, 1800],
    highways: [
      { name: 'D1', kmRange: [10, 18], direction: 'směr Brno', junction: 'sjezd Říčany / Modletice' },
      { name: 'D1', kmRange: [10, 18], direction: 'směr Praha', junction: 'sjezd Všechromy' },
    ],
  },
  'base-roztoky': {
    city: 'Roztoky u Prahy',
    districts: ['Centrum', 'Žalov', 'Tiché údolí'],
    streets: [
      'Masarykova',
      'Nádražní',
      'Legií',
      'Tiché údolí',
      'Lidická',
      'Za potokem',
      'Tyršovo náměstí',
    ],
    landmarks: [
      'Poblíž zámku Roztoky u Prahy',
      'V Tichém údolí',
      'U nádraží Roztoky u Prahy',
    ],
    houseNumberRange: [10, 1100],
  },
  'base-hostivice': {
    city: 'Hostivice',
    districts: ['Centrum', 'Břve', 'Palouky'],
    streets: [
      'Tyršova',
      'Husovo náměstí',
      'Čsl. armády',
      'Litovická',
      'Sportovců',
      'Koutského',
      'Cihlářská',
    ],
    landmarks: [
      'U Husova náměstí v Hostivici',
      'U Břevského rybníka',
      'Poblíž železniční stanice Hostivice',
    ],
    houseNumberRange: [10, 1400],
    highways: [
      { name: 'D6', kmRange: [2, 8], direction: 'směr Karlovy Vary', junction: 'sjezd Hostivice / Jeneč' },
      { name: 'D6', kmRange: [2, 8], direction: 'směr Praha', junction: 'sjezd Praha-Řepy' },
    ],
  },
}

/**
 * Generování náhodných souřadnic v reálném akčním rádiu výjezdové základny (cca 0.4 – 4.5 km)
 */
export const generateCoordinatesAroundBase = (
  baseCoordinates: Coordinates,
  minDistKm = 0.4,
  maxDistKm = 4.5,
): Coordinates => {
  const [baseLat, baseLng] = baseCoordinates
  const distKm = minDistKm + Math.random() * (maxDistKm - minDistKm)
  const angle = Math.random() * 2 * Math.PI

  // Přibližné přepočty stupňů zeměpisné šířky a délky pro ČR (~50° severní šířky)
  const kmPerLat = 111.2
  const kmPerLng = 71.5

  const deltaLat = (distKm / kmPerLat) * Math.sin(angle)
  const deltaLng = (distKm / kmPerLng) * Math.cos(angle)

  return [
    Number((baseLat + deltaLat).toFixed(4)),
    Number((baseLng + deltaLng).toFixed(4)),
  ]
}

/**
 * Generátor náhodného čísla domu
 */
const generateHouseNumber = (min: number, max: number): number => {
  return Math.floor(min + Math.random() * (max - min))
}

/**
 * Generátor patra a bytu
 */
const generateFloorAndFlat = (): string => {
  const floor = Math.floor(1 + Math.random() * 8)
  const flat = Math.floor(1 + Math.random() * 24)
  const templates = [
    `${floor}. patro, byt č. ${flat}`,
    `přízemí rodinného domu`,
    `${floor}. patro panelového domu (byt ${flat})`,
    `1. patro rodinného domu`,
    `podkrovní byt`,
  ]
  return templates[Math.floor(Math.random() * templates.length)]
}

/**
 * Získání náhodné výjezdové základny (ze seznamu dostupných / aktivních základen)
 */
export const getRandomBase = (allowLzs = false, availableBases?: Base[]): Base => {
  const basePool = availableBases && availableBases.length > 0 ? availableBases : mockBases
  const validBases = allowLzs
    ? basePool
    : basePool.filter((b) => b.id !== 'base-LPRG')

  const finalPool = validBases.length > 0 ? validBases : basePool
  return finalPool[Math.floor(Math.random() * finalPool.length)]
}

/**
 * Vygenerování kompletní realistické lokace v okruhu vybrané výjezdové základny
 */
export const generateLocationForBase = (
  base: Base,
  isHighway = false,
): GeneratedCallLocation => {
  const areaInfo = baseAreaRegistry[base.id] || {
    city: base.name.replace('ZZS ', '').replace(/\s*\(.*\)/, '').trim(),
    streets: ['Nádražní', 'Pražská', 'Husova', 'Mírová', 'Palackého', 'Dvořákova', 'Smetanova'],
    landmarks: ['U vlakového nádraží', 'Poblíž městského úřadu', 'U centrálního náměstí'],
    houseNumberRange: [10, 800] as [number, number],
  }

  // Případ nehody na dálnici / rychlostní silnici
  if (isHighway && areaInfo.highways && areaInfo.highways.length > 0) {
    const hw = areaInfo.highways[Math.floor(Math.random() * areaInfo.highways.length)]
    const km = (hw.kmRange[0] + Math.random() * (hw.kmRange[1] - hw.kmRange[0])).toFixed(1)
    const coordinates = generateCoordinatesAroundBase(base.coordinates, 1.5, 6.0)

    const city = `${hw.name} (km ${km})`
    const street = `Dálnice ${hw.name} ${hw.direction}, km ${km}`
    const exactAddress = `Dálnice ${hw.name}, km ${km} ${hw.direction} (${hw.junction})`
    const landmark = `${hw.junction}, ${hw.direction}`

    return {
      city,
      street,
      exactAddress,
      landmark,
      coordinates,
      baseId: base.id,
      baseName: base.name,
    }
  }

  // Běžná adresa v obci / městě
  const streetName = areaInfo.streets[Math.floor(Math.random() * areaInfo.streets.length)]
  const houseNum = generateHouseNumber(areaInfo.houseNumberRange[0], areaInfo.houseNumberRange[1])
  const district = areaInfo.districts && areaInfo.districts.length > 0 && Math.random() > 0.4
    ? ` - ${areaInfo.districts[Math.floor(Math.random() * areaInfo.districts.length)]}`
    : ''
  
  const cityWithDistrict = `${areaInfo.city}${district}`
  const streetWithNumber = `${streetName} ${houseNum}`
  const floorAndFlat = generateFloorAndFlat()
  const landmark = areaInfo.landmarks && areaInfo.landmarks.length > 0 && Math.random() > 0.3
    ? areaInfo.landmarks[Math.floor(Math.random() * areaInfo.landmarks.length)]
    : undefined

  const exactAddress = `${streetWithNumber}, ${cityWithDistrict} (${floorAndFlat})`
  const coordinates = generateCoordinatesAroundBase(base.coordinates, 0.4, 4.0)

  return {
    city: areaInfo.city,
    street: streetWithNumber,
    exactAddress,
    landmark,
    coordinates,
    baseId: base.id,
    baseName: base.name,
    floorAndFlat,
  }
}
