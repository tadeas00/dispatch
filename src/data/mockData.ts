import {
  type Hospital,
  type HospitalDepartment,
  type Incident,
} from '../types/dispatch'

/**
 * Pomocná funkce pro výpočet agregovaných statistik nemocnice z jejích oddělení
 */
export const computeHospitalMetrics = (departments: HospitalDepartment[]) => {
  const bedCapacity = departments.reduce((acc, d) => acc + d.bedCapacity, 0)
  const occupiedBeds = departments.reduce((acc, d) => acc + d.occupiedBeds, 0)
  const occupancyPercent =
    bedCapacity > 0 ? Math.min(100, Math.round((occupiedBeds / bedCapacity) * 100)) : 0
  const isOverloaded =
    occupancyPercent >= 100 || departments.every((d) => d.isOverloaded || d.occupancyPercent >= 100)

  return { bedCapacity, occupiedBeds, occupancyPercent, isOverloaded }
}

/**
 * Spádové nemocnice a urgentní příjmy s detailním rozdělením na jednotlivá oddělení
 */
export const mockHospitals: Hospital[] = [
  {
    id: 'hosp-kladno',
    name: 'Oblastní nemocnice Kladno',
    coordinates: [50.1344, 14.1119],
    address: 'Vančurova 1548, 272 59 Kladno',
    catchmentArea: 'Kladensko, Slánsko a Rakovnicko',
    departments: [
      {
        id: 'kladno-urgent',
        type: 'Urgentní příjem',
        name: 'Urgentní příjem (Expektační lůžka)',
        bedCapacity: 12,
        occupiedBeds: 8,
        occupancyPercent: 67,
      },
      {
        id: 'kladno-iktus',
        type: 'Iktové centrum',
        name: 'Iktové centrum (CMP / Iktová JIP)',
        bedCapacity: 6,
        occupiedBeds: 4,
        occupancyPercent: 67,
      },
      {
        id: 'kladno-kardio',
        type: 'Kardiocentrum',
        name: 'Kardiologie & Koronární jednotka',
        bedCapacity: 8,
        occupiedBeds: 6,
        occupancyPercent: 75,
      },
      {
        id: 'kladno-jip',
        type: 'JIP',
        name: 'ARO & Centrální JIP',
        bedCapacity: 10,
        occupiedBeds: 8,
        occupancyPercent: 80,
      },
      {
        id: 'kladno-chir',
        type: 'Chirurgie',
        name: 'Chirurgické oddělení',
        bedCapacity: 14,
        occupiedBeds: 10,
        occupancyPercent: 71,
      },
      {
        id: 'kladno-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 16,
        occupiedBeds: 12,
        occupancyPercent: 75,
      },
    ],
    bedCapacity: 66,
    occupiedBeds: 48,
    occupancyPercent: 73,
    isOverloaded: false,
  },
  {
    id: 'hosp-motol',
    name: 'FN v Motole',
    coordinates: [50.0716, 14.3411],
    address: 'V Úvalu 84, 150 06 Praha 5 – Motol',
    catchmentArea: 'Praha-západ, Kladensko a Praha 5/6',
    departments: [
      {
        id: 'motol-urgent',
        type: 'Urgentní příjem',
        name: 'Centrální urgentní příjem dospělých',
        bedCapacity: 20,
        occupiedBeds: 16,
        occupancyPercent: 80,
      },
      {
        id: 'motol-iktus',
        type: 'Iktové centrum',
        name: 'Komplexní cerebrovaskulární centrum (KCC / Iktus)',
        bedCapacity: 12,
        occupiedBeds: 9,
        occupancyPercent: 75,
      },
      {
        id: 'motol-trauma',
        type: 'Trauma centrum',
        name: 'Traumacentrum I. typu (Polytraumata)',
        bedCapacity: 16,
        occupiedBeds: 13,
        occupancyPercent: 81,
      },
      {
        id: 'motol-kardio',
        type: 'Kardiocentrum',
        name: 'Komplexní kardiovaskulární centrum (KCC)',
        bedCapacity: 14,
        occupiedBeds: 11,
        occupancyPercent: 78,
      },
      {
        id: 'motol-jip',
        type: 'JIP',
        name: 'Klinika anesteziologie, resuscitace a intenzivní medicíny (KARIM)',
        bedCapacity: 18,
        occupiedBeds: 15,
        occupancyPercent: 83,
      },
    ],
    bedCapacity: 80,
    occupiedBeds: 64,
    occupancyPercent: 80,
    isOverloaded: false,
  },
  {
    id: 'hosp-uvn',
    name: 'Ústřední vojenská nemocnice (ÚVN)',
    coordinates: [50.0886, 14.3644],
    address: 'U Vojenské nemocnice 1200, 169 02 Praha 6 – Střešovice',
    catchmentArea: 'Praha 6, Praha-západ a Středočeský kraj',
    departments: [
      {
        id: 'uvn-urgent',
        type: 'Urgentní příjem',
        name: 'Emergency / Urgentní příjem',
        bedCapacity: 16,
        occupiedBeds: 11,
        occupancyPercent: 69,
      },
      {
        id: 'uvn-iktus',
        type: 'Iktové centrum',
        name: 'Komplexní cerebrovaskulární centrum (KCC ÚVN)',
        bedCapacity: 10,
        occupiedBeds: 7,
        occupancyPercent: 70,
      },
      {
        id: 'uvn-trauma',
        type: 'Trauma centrum',
        name: 'Traumatologické centrum (Neurotraumatologie)',
        bedCapacity: 12,
        occupiedBeds: 9,
        occupancyPercent: 75,
      },
      {
        id: 'uvn-kardio',
        type: 'Kardiocentrum',
        name: 'Kardiologické a intervenční centrum',
        bedCapacity: 10,
        occupiedBeds: 7,
        occupancyPercent: 70,
      },
      {
        id: 'uvn-jip',
        type: 'JIP',
        name: 'Klinika anesteziologie a resuscitace (KAR)',
        bedCapacity: 12,
        occupiedBeds: 8,
        occupancyPercent: 67,
      },
    ],
    bedCapacity: 60,
    occupiedBeds: 42,
    occupancyPercent: 70,
    isOverloaded: false,
  },
  {
    id: 'hosp-homolka',
    name: 'Nemocnice Na Homolce',
    coordinates: [50.0734, 14.3475],
    address: 'Roentgenova 37/2, 150 00 Praha 5',
    catchmentArea: 'Celorepublikové centrum pro kardio a neuro',
    departments: [
      {
        id: 'homolka-urgent',
        type: 'Urgentní příjem',
        name: 'Specializovaný urgentní příjem',
        bedCapacity: 10,
        occupiedBeds: 7,
        occupancyPercent: 70,
      },
      {
        id: 'homolka-iktus',
        type: 'Iktové centrum',
        name: 'Komplexní cerebrovaskulární centrum (KCC Neuro)',
        bedCapacity: 10,
        occupiedBeds: 8,
        occupancyPercent: 80,
      },
      {
        id: 'homolka-kardio',
        type: 'Kardiocentrum',
        name: 'Kardiocentrum & Katetrizační sály (PCI / Infarkty)',
        bedCapacity: 18,
        occupiedBeds: 15,
        occupancyPercent: 83,
      },
      {
        id: 'homolka-jip',
        type: 'JIP',
        name: 'Kardio-neurochirurgická JIP / ARO',
        bedCapacity: 12,
        occupiedBeds: 10,
        occupancyPercent: 83,
      },
    ],
    bedCapacity: 50,
    occupiedBeds: 40,
    occupancyPercent: 80,
    isOverloaded: false,
  },
  {
    id: 'hosp-slany',
    name: 'Nemocnice Slaný',
    coordinates: [50.2312, 14.0862],
    address: 'Politických vězňů 576, 274 01 Slaný',
    catchmentArea: 'Slánsko a přilehlé obce',
    departments: [
      {
        id: 'slany-urgent',
        type: 'Urgentní příjem',
        name: 'Příjmová ambulance a expektační lůžka',
        bedCapacity: 6,
        occupiedBeds: 4,
        occupancyPercent: 67,
      },
      {
        id: 'slany-jip',
        type: 'JIP',
        name: 'Multidisciplinární JIP',
        bedCapacity: 6,
        occupiedBeds: 4,
        occupancyPercent: 67,
      },
      {
        id: 'slany-chir',
        type: 'Chirurgie',
        name: 'Chirurgické oddělení',
        bedCapacity: 10,
        occupiedBeds: 7,
        occupancyPercent: 70,
      },
      {
        id: 'slany-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 12,
        occupiedBeds: 8,
        occupancyPercent: 67,
      },
    ],
    bedCapacity: 34,
    occupiedBeds: 23,
    occupancyPercent: 68,
    isOverloaded: false,
  },
]

/**
 * Testovací události pro dispečink (s reálnými českými jmény a adresami z rajónů základen)
 */
export const mockIncidents: Incident[] = [

]
