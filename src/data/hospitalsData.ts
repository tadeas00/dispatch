import {
  type Hospital,
  type HospitalDepartment,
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

const buildHospital = (
  id: string,
  name: string,
  coordinates: [number, number],
  address: string,
  catchmentArea: string,
  departmentsData: Array<{
    id: string
    type: HospitalDepartment['type']
    name: string
    bedCapacity: number
    occupiedBeds: number
  }>,
): Hospital => {
  const departments: HospitalDepartment[] = departmentsData.map((d) => {
    const occupancyPercent =
      d.bedCapacity > 0 ? Math.min(100, Math.round((d.occupiedBeds / d.bedCapacity) * 100)) : 0
    return {
      ...d,
      occupancyPercent,
      isOverloaded: occupancyPercent >= 100,
    }
  })

  const metrics = computeHospitalMetrics(departments)

  return {
    id,
    name,
    coordinates,
    address,
    catchmentArea,
    departments,
    ...metrics,
  }
}

/**
 * Kompletní seznam nemocnic ve Středočeském kraji a spádových pražských terciárních center
 * přesně podle reality (včetně specializovaných center, iktových center, kardiocenter,
 * popáleninových a traumatologických pracovišť).
 */
export const mockHospitals: Hospital[] = [
  // 1. Nemocnice Mělník
  buildHospital(
    'hosp-melnik',
    'Nemocnice Mělník',
    [50.3448, 14.4842],
    'Pražská 528/29, 276 01 Mělník',
    'Mělnicko, Kralupsko a Neratovicko',
    [
      {
        id: 'melnik-urgent',
        type: 'Urgentní příjem',
        name: 'Urgentní příjem & expektační lůžka',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'melnik-jip',
        type: 'JIP',
        name: 'Multioborová JIP & ARO',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'melnik-chir',
        type: 'Chirurgie',
        name: 'Chirurgické oddělení a traumatologie',
        bedCapacity: 16,
        occupiedBeds: 11,
      },
      {
        id: 'melnik-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 20,
        occupiedBeds: 14,
      },
      {
        id: 'melnik-neuro',
        type: 'Neurologie',
        name: 'Neurologické oddělení',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
      {
        id: 'melnik-gyn',
        type: 'Gynekologie a porodnice',
        name: 'Gynekologicko-porodnické oddělení',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
    ],
  ),

  // 2. Nemocnice Brandýs nad Labem
  buildHospital(
    'hosp-brandys',
    'Nemocnice Brandýs nad Labem',
    [50.1878, 14.6465],
    'Brázdimská 1000/3, 250 01 Brandýs nad Labem-Stará Boleslav',
    'Brandýsko, Čelákovicko a Praha-východ',
    [
      {
        id: 'brandys-urgent',
        type: 'Urgentní příjem',
        name: 'Příjmová ambulance',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'brandys-jip',
        type: 'JIP',
        name: 'Multioborová JIP',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'brandys-chir',
        type: 'Chirurgie',
        name: 'Všeobecná chirurgie a traumatologie',
        bedCapacity: 14,
        occupiedBeds: 9,
      },
      {
        id: 'brandys-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 16,
        occupiedBeds: 11,
      },
    ],
  ),

  // 3. Nemocnice Nymburk
  buildHospital(
    'hosp-nymburk',
    'Nemocnice Nymburk',
    [50.1915, 15.0448],
    'Boleslavská třída 425/9, 288 02 Nymburk',
    'Nymbursko, Poděbradsko a Sadská',
    [
      {
        id: 'nymburk-urgent',
        type: 'Urgentní příjem',
        name: 'Centrální příjem pacientů',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'nymburk-jip',
        type: 'JIP',
        name: 'Centrální JIP a ARO',
        bedCapacity: 8,
        occupiedBeds: 6,
      },
      {
        id: 'nymburk-chir',
        type: 'Chirurgie',
        name: 'Chirurgické oddělení',
        bedCapacity: 14,
        occupiedBeds: 10,
      },
      {
        id: 'nymburk-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 18,
        occupiedBeds: 13,
      },
      {
        id: 'nymburk-neuro',
        type: 'Neurologie',
        name: 'Neurologické oddělení',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
    ],
  ),

  // 4. Oblastní nemocnice Kolín
  buildHospital(
    'hosp-kolin',
    'Oblastní nemocnice Kolín',
    [50.0245, 15.1945],
    'Žižkova 146, 280 02 Kolín',
    'Kolínsko, Kutnohorsko, Čáslavsko a Poděbradsko',
    [
      {
        id: 'kolin-iktus',
        type: 'Iktové centrum',
        name: 'Iktové centrum (Certifikované IC MZ ČR / CMP)',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'kolin-kardio',
        type: 'Kardiocentrum',
        name: 'Kardiocentrum (Intervenční kardiologie, PCI & Koronární JIP)',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
      {
        id: 'kolin-urgent',
        type: 'Urgentní příjem',
        name: 'Centrální urgentní příjem',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
      {
        id: 'kolin-aro',
        type: 'ARO',
        name: 'Centrální ARO a resuscitační péče',
        bedCapacity: 8,
        occupiedBeds: 6,
      },
      {
        id: 'kolin-jip',
        type: 'JIP',
        name: 'Multioborová JIP',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
      {
        id: 'kolin-chir',
        type: 'Chirurgie',
        name: 'Chirurgické oddělení & traumatologie',
        bedCapacity: 20,
        occupiedBeds: 14,
      },
      {
        id: 'kolin-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 22,
        occupiedBeds: 16,
      },
      {
        id: 'kolin-neuro',
        type: 'Neurologie',
        name: 'Neurologické oddělení',
        bedCapacity: 12,
        occupiedBeds: 9,
      },
    ],
  ),

  // 5. Nemocnice Slaný
  buildHospital(
    'hosp-slany',
    'Nemocnice Slaný',
    [50.2312, 14.0862],
    'Politických vězňů 576, 274 01 Slaný',
    'Slánsko a severní Kladensko',
    [
      {
        id: 'slany-urgent',
        type: 'Urgentní příjem',
        name: 'Příjmová ambulance a expektační lůžka',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'slany-jip',
        type: 'JIP',
        name: 'Multidisciplinární JIP / ARO',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'slany-chir',
        type: 'Chirurgie',
        name: 'Chirurgické a ortopedické oddělení',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
      {
        id: 'slany-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 14,
        occupiedBeds: 10,
      },
    ],
  ),

  // 6. Nemocnice Hořovice
  buildHospital(
    'hosp-horovice',
    'Nemocnice Hořovice',
    [49.8398, 13.9118],
    'K Nemocnici 1106/14, 268 01 Hořovice',
    'Hořovicko, Berounsko a Rokycansko',
    [
      {
        id: 'horovice-urgent',
        type: 'Urgentní příjem',
        name: 'Centrální urgentní příjem',
        bedCapacity: 10,
        occupiedBeds: 6,
      },
      {
        id: 'horovice-jip',
        type: 'JIP',
        name: 'Centrální multioborová JIP',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'horovice-aro',
        type: 'ARO',
        name: 'Anesteziologicko-resuscitační oddělení (ARO)',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'horovice-chir',
        type: 'Chirurgie',
        name: 'Chirurgické a traumatologické centrum',
        bedCapacity: 18,
        occupiedBeds: 12,
      },
      {
        id: 'horovice-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 18,
        occupiedBeds: 13,
      },
      {
        id: 'horovice-neuro',
        type: 'Neurologie',
        name: 'Neurologické oddělení',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'horovice-gyn',
        type: 'Gynekologie a porodnice',
        name: 'Perinatologické a porodnické centrum',
        bedCapacity: 16,
        occupiedBeds: 11,
      },
    ],
  ),

  // 7. Oblastní nemocnice Kladno
  buildHospital(
    'hosp-kladno',
    'Oblastní nemocnice Kladno',
    [50.1344, 14.1119],
    'Vančurova 1548, 272 59 Kladno',
    'Kladensko, Rakovnicko, Slánsko a Praha-západ',
    [
      {
        id: 'kladno-iktus',
        type: 'Iktové centrum',
        name: 'Iktové centrum (Certifikované IC MZ ČR / CMP)',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'kladno-kardio',
        type: 'Kardiocentrum',
        name: 'Kardiologie & Koronární jednotka',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
      {
        id: 'kladno-urgent',
        type: 'Urgentní příjem',
        name: 'Centrální urgentní příjem dospělých',
        bedCapacity: 14,
        occupiedBeds: 9,
      },
      {
        id: 'kladno-aro',
        type: 'ARO',
        name: 'Klinika anesteziologie a resuscitace (KARIM)',
        bedCapacity: 8,
        occupiedBeds: 6,
      },
      {
        id: 'kladno-jip',
        type: 'JIP',
        name: 'Centrální multioborová JIP',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
      {
        id: 'kladno-chir',
        type: 'Chirurgie',
        name: 'Chirurgické oddělení & Traumatologie',
        bedCapacity: 22,
        occupiedBeds: 15,
      },
      {
        id: 'kladno-int',
        type: 'Interna',
        name: 'Centrální interní oddělení',
        bedCapacity: 24,
        occupiedBeds: 18,
      },
      {
        id: 'kladno-neuro',
        type: 'Neurologie',
        name: 'Neurologické oddělení',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
    ],
  ),

  // 8. Městská nemocnice Neratovice
  buildHospital(
    'hosp-neratovice',
    'Městská nemocnice Neratovice',
    [50.2592, 14.5152],
    'Alšova 462, 277 11 Neratovice',
    'Neratovicko, Mělnicko a Brandýsko',
    [
      {
        id: 'neratovice-urgent',
        type: 'Urgentní příjem',
        name: 'Akutní příjmová ambulance',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'neratovice-jip',
        type: 'JIP',
        name: 'Interní JIP',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'neratovice-chir',
        type: 'Chirurgie',
        name: 'Chirurgické oddělení',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
      {
        id: 'neratovice-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 14,
        occupiedBeds: 9,
      },
      {
        id: 'neratovice-gyn',
        type: 'Gynekologie a porodnice',
        name: 'Gynekologicko-porodnické oddělení',
        bedCapacity: 10,
        occupiedBeds: 6,
      },
    ],
  ),

  // 9. Nemocnice Rudolfa a Stefanie Benešov
  buildHospital(
    'hosp-benesov',
    'Nemocnice Rudolfa a Stefanie Benešov',
    [49.7842, 14.6853],
    'Máchova 400, 256 01 Benešov',
    'Benešovsko, Vlašimsko, Posázaví a Sedlčansko',
    [
      {
        id: 'benesov-iktus',
        type: 'Iktové centrum',
        name: 'Iktové centrum (Certifikované IC MZ ČR / CMP)',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'benesov-urgent',
        type: 'Urgentní příjem',
        name: 'Centrální příjem a expektační lůžka',
        bedCapacity: 10,
        occupiedBeds: 6,
      },
      {
        id: 'benesov-aro',
        type: 'ARO',
        name: 'Anesteziologicko-resuscitační oddělení (ARO)',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'benesov-jip',
        type: 'JIP',
        name: 'Centrální JIP',
        bedCapacity: 8,
        occupiedBeds: 6,
      },
      {
        id: 'benesov-chir',
        type: 'Chirurgie',
        name: 'Chirurgické oddělení a traumatologie',
        bedCapacity: 18,
        occupiedBeds: 12,
      },
      {
        id: 'benesov-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 20,
        occupiedBeds: 15,
      },
      {
        id: 'benesov-neuro',
        type: 'Neurologie',
        name: 'Neurologické oddělení',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
    ],
  ),

  // 10. Masarykova nemocnice Rakovník
  buildHospital(
    'hosp-rakovnik',
    'Masarykova nemocnice Rakovník',
    [50.1068, 13.7256],
    'Dukel. hrdinů 200, 269 01 Rakovník',
    'Rakovnicko, Křivoklátsko a Jesenicko',
    [
      {
        id: 'rakovnik-urgent',
        type: 'Urgentní příjem',
        name: 'Příjmová ambulance a expektační lůžka',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'rakovnik-jip',
        type: 'JIP',
        name: 'Multioborová JIP & ARO',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'rakovnik-chir',
        type: 'Chirurgie',
        name: 'Všeobecná chirurgie',
        bedCapacity: 14,
        occupiedBeds: 9,
      },
      {
        id: 'rakovnik-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 16,
        occupiedBeds: 11,
      },
    ],
  ),

  // 11. Městská nemocnice Městec Králové
  buildHospital(
    'hosp-mestec',
    'Městská nemocnice Městec Králové',
    [50.2072, 15.2974],
    'Prezidenta Beneše 343, 289 03 Městec Králové',
    'Městec Králové, Novobydžovsko a východní Nymbursko',
    [
      {
        id: 'mestec-urgent',
        type: 'Urgentní příjem',
        name: 'Příjmová ambulance a akutní příjem',
        bedCapacity: 4,
        occupiedBeds: 2,
      },
      {
        id: 'mestec-jip',
        type: 'JIP',
        name: 'Interní JIP',
        bedCapacity: 4,
        occupiedBeds: 3,
      },
      {
        id: 'mestec-int',
        type: 'Interna',
        name: 'Interní lůžkové oddělení',
        bedCapacity: 14,
        occupiedBeds: 9,
      },
      {
        id: 'mestec-chir',
        type: 'Chirurgie',
        name: 'Chirurgická ambulance a jednodenní chirurgie',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
    ],
  ),

  // 12. Oblastní nemocnice Příbram
  buildHospital(
    'hosp-pribram',
    'Oblastní nemocnice Příbram',
    [49.6896, 14.0094],
    'Generála R. Tesaříka 80, 261 01 Příbram I',
    'Příbramsko, Dobříšsko, Sedlčansko a Březnicko',
    [
      {
        id: 'pribram-iktus',
        type: 'Iktové centrum',
        name: 'Iktové centrum (Certifikované IC MZ ČR / CMP)',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'pribram-urgent',
        type: 'Urgentní příjem',
        name: 'Centrální urgentní příjem',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
      {
        id: 'pribram-aro',
        type: 'ARO',
        name: 'Anesteziologicko-resuscitační oddělení (ARO)',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'pribram-jip',
        type: 'JIP',
        name: 'Centrální multioborová JIP',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
      {
        id: 'pribram-chir',
        type: 'Chirurgie',
        name: 'Chirurgické oddělení a traumatologie',
        bedCapacity: 20,
        occupiedBeds: 14,
      },
      {
        id: 'pribram-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 22,
        occupiedBeds: 16,
      },
      {
        id: 'pribram-neuro',
        type: 'Neurologie',
        name: 'Neurologické oddělení',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
    ],
  ),

  // 13. Městská nemocnice Čáslav
  buildHospital(
    'hosp-caslav',
    'Městská nemocnice Čáslav',
    [49.9084, 15.4026],
    'Jeníkovská 348/17, 286 01 Čáslav',
    'Čáslavsko a jihovýchodní Kutnohorsko',
    [
      {
        id: 'caslav-urgent',
        type: 'Urgentní příjem',
        name: 'Příjmová ambulance',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'caslav-jip',
        type: 'JIP',
        name: 'Multidisciplinární JIP a ARO',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'caslav-chir',
        type: 'Chirurgie',
        name: 'Chirurgické oddělení',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
      {
        id: 'caslav-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 14,
        occupiedBeds: 9,
      },
    ],
  ),

  // 14. Nemocnice Kutná Hora
  buildHospital(
    'hosp-kutnahora',
    'Nemocnice Kutná Hora',
    [49.9538, 15.2758],
    'Vojtěšská 237/26, 284 01 Kutná Hora',
    'Kutnohorsko a okolí',
    [
      {
        id: 'kutnahora-urgent',
        type: 'Urgentní příjem',
        name: 'Akutní příjmová ambulance',
        bedCapacity: 6,
        occupiedBeds: 3,
      },
      {
        id: 'kutnahora-jip',
        type: 'JIP',
        name: 'Interní JIP',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'kutnahora-int',
        type: 'Interna',
        name: 'Interní lůžkové oddělení',
        bedCapacity: 14,
        occupiedBeds: 9,
      },
      {
        id: 'kutnahora-chir',
        type: 'Chirurgie',
        name: 'Jednodenní a plánovaná chirurgie',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
    ],
  ),

  // 15. Klaudianova nemocnice Mladá Boleslav
  buildHospital(
    'hosp-mladaboleslav',
    'Klaudianova nemocnice Mladá Boleslav',
    [50.4194, 14.9135],
    'třída Václava Klementa 147, 293 01 Mladá Boleslav',
    'Mladoboleslavsko, Mnichovohradišťsko, Turnovsko a Benátecko',
    [
      {
        id: 'mb-iktus',
        type: 'Iktové centrum',
        name: 'Iktové centrum (Certifikované IC MZ ČR / CMP)',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'mb-kardio',
        type: 'Kardiocentrum',
        name: 'Kardiologie & Koronární jednotka',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
      {
        id: 'mb-urgent',
        type: 'Urgentní příjem',
        name: 'Centrální urgentní příjem',
        bedCapacity: 14,
        occupiedBeds: 9,
      },
      {
        id: 'mb-aro',
        type: 'ARO',
        name: 'Anesteziologicko-resuscitační oddělení (ARO)',
        bedCapacity: 8,
        occupiedBeds: 6,
      },
      {
        id: 'mb-jip',
        type: 'JIP',
        name: 'Centrální multioborová JIP',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
      {
        id: 'mb-chir',
        type: 'Chirurgie',
        name: 'Chirurgické oddělení a traumatologie',
        bedCapacity: 22,
        occupiedBeds: 15,
      },
      {
        id: 'mb-int',
        type: 'Interna',
        name: 'Centrální interní oddělení',
        bedCapacity: 24,
        occupiedBeds: 17,
      },
      {
        id: 'mb-neuro',
        type: 'Neurologie',
        name: 'Neurologické oddělení',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
    ],
  ),

  // 16. Klinika Dr. Pírka, Mladá Boleslav
  buildHospital(
    'hosp-drpirka',
    'Klinika Dr. Pírka, Mladá Boleslav',
    [50.4103, 14.9215],
    'Na Celně 885, 293 01 Mladá Boleslav',
    'Mladoboleslavsko a specializovaná ortopedie pro celou ČR',
    [
      {
        id: 'pirka-orto',
        type: 'Ortopedie',
        name: 'Ortopedické centrum a traumatologie skeletu',
        bedCapacity: 16,
        occupiedBeds: 11,
      },
      {
        id: 'pirka-chir',
        type: 'Chirurgie',
        name: 'Chirurgické centrum & Miniinvazivní chirurgie',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
      {
        id: 'pirka-jip',
        type: 'JIP',
        name: 'Pooperační intenzivní péče & JIP',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'pirka-urgent',
        type: 'Urgentní příjem',
        name: 'Akutní chirurgická a traumatologická ambulance',
        bedCapacity: 6,
        occupiedBeds: 3,
      },
    ],
  ),

  // 17. Nemocnice Beroun
  buildHospital(
    'hosp-beroun',
    'Nemocnice Beroun',
    [49.9615, 14.0722],
    'Prof. Veselého 493, 266 01 Beroun',
    'Berounsko, Hořovicko a Praha-západ',
    [
      {
        id: 'beroun-urgent',
        type: 'Urgentní příjem',
        name: 'Příjmová ambulance a expektační lůžka',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'beroun-jip',
        type: 'JIP',
        name: 'Multioborová JIP',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
      {
        id: 'beroun-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 16,
        occupiedBeds: 11,
      },
      {
        id: 'beroun-chir',
        type: 'Chirurgie',
        name: 'Jednodenní a artroskopická chirurgie',
        bedCapacity: 10,
        occupiedBeds: 6,
      },
      {
        id: 'beroun-rehab',
        type: 'Rehabilitace',
        name: 'Centrum rehabilitační a akutní následné péče',
        bedCapacity: 20,
        occupiedBeds: 14,
      },
    ],
  ),

  // 18. Nemocnice Říčany
  buildHospital(
    'hosp-ricany',
    'Nemocnice Říčany',
    [49.9918, 14.6588],
    'Smiřických 315/26, 251 01 Říčany',
    'Říčansko, Praha-východ a dálnice D1',
    [
      {
        id: 'ricany-urgent',
        type: 'Urgentní příjem',
        name: 'Akutní příjmová ambulance',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'ricany-jip',
        type: 'JIP',
        name: 'Interní a multioborová JIP',
        bedCapacity: 6,
        occupiedBeds: 4,
      },
      {
        id: 'ricany-int',
        type: 'Interna',
        name: 'Interní oddělení',
        bedCapacity: 16,
        occupiedBeds: 11,
      },
      {
        id: 'ricany-chir',
        type: 'Chirurgie',
        name: 'Chirurgická ambulance a jednodenní chirurgie',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
    ],
  ),

  // --- SPÁDOVÁ PRAŽSKÁ TERCIÁRNÍ CENTRA (KCC, TRAUMA I. TYPU, POPÁLENINY) ---

  // FN v Motole
  buildHospital(
    'hosp-motol',
    'FN v Motole',
    [50.0716, 14.3411],
    'V Úvalu 84, 150 06 Praha 5 – Motol',
    'Praha-západ, Kladensko a celokrajská superspecializovaná péče',
    [
      {
        id: 'motol-urgent',
        type: 'Urgentní příjem',
        name: 'Centrální urgentní příjem dospělých a dětí',
        bedCapacity: 20,
        occupiedBeds: 16,
      },
      {
        id: 'motol-iktus',
        type: 'Iktové centrum',
        name: 'Komplexní cerebrovaskulární centrum (KCC / Iktus)',
        bedCapacity: 12,
        occupiedBeds: 9,
      },
      {
        id: 'motol-trauma',
        type: 'Trauma centrum',
        name: 'Traumacentrum I. typu (Polytraumata & replantace)',
        bedCapacity: 16,
        occupiedBeds: 13,
      },
      {
        id: 'motol-kardio',
        type: 'Kardiocentrum',
        name: 'Komplexní kardiovaskulární centrum (KCC)',
        bedCapacity: 14,
        occupiedBeds: 11,
      },
      {
        id: 'motol-aro',
        type: 'ARO',
        name: 'Klinika anesteziologie, resuscitace a intenzivní medicíny (KARIM)',
        bedCapacity: 18,
        occupiedBeds: 15,
      },
      {
        id: 'motol-burn',
        type: 'Popáleninové centrum',
        name: 'Dětské popáleninové centrum',
        bedCapacity: 8,
        occupiedBeds: 5,
      },
    ],
  ),

  // Ústřední vojenská nemocnice (ÚVN)
  buildHospital(
    'hosp-uvn',
    'Ústřední vojenská nemocnice (ÚVN)',
    [50.0886, 14.3644],
    'U Vojenské nemocnice 1200, 169 02 Praha 6 – Střešovice',
    'Praha 6, Praha-západ a Středočeský kraj',
    [
      {
        id: 'uvn-urgent',
        type: 'Urgentní příjem',
        name: 'Emergency / Centrální urgentní příjem',
        bedCapacity: 16,
        occupiedBeds: 11,
      },
      {
        id: 'uvn-iktus',
        type: 'Iktové centrum',
        name: 'Komplexní cerebrovaskulární centrum (KCC ÚVN)',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
      {
        id: 'uvn-trauma',
        type: 'Trauma centrum',
        name: 'Traumatologické centrum (Neurotraumatologie)',
        bedCapacity: 12,
        occupiedBeds: 9,
      },
      {
        id: 'uvn-kardio',
        type: 'Kardiocentrum',
        name: 'Kardiologické a intervenční centrum',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
      {
        id: 'uvn-aro',
        type: 'ARO',
        name: 'Klinika anesteziologie a resuscitace (KAR)',
        bedCapacity: 12,
        occupiedBeds: 8,
      },
    ],
  ),

  // Nemocnice Na Homolce
  buildHospital(
    'hosp-homolka',
    'Nemocnice Na Homolce',
    [50.0734, 14.3475],
    'Roentgenova 37/2, 150 00 Praha 5',
    'Celorepublikové centrum pro kardiochirurgii a neurochirurgii',
    [
      {
        id: 'homolka-urgent',
        type: 'Urgentní příjem',
        name: 'Specializovaný urgentní příjem',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
      {
        id: 'homolka-iktus',
        type: 'Iktové centrum',
        name: 'Komplexní cerebrovaskulární centrum (KCC Neuro)',
        bedCapacity: 10,
        occupiedBeds: 8,
      },
      {
        id: 'homolka-kardio',
        type: 'Kardiocentrum',
        name: 'Kardiocentrum & Katetrizační sály (PCI / Infarkty)',
        bedCapacity: 18,
        occupiedBeds: 15,
      },
      {
        id: 'homolka-aro',
        type: 'ARO',
        name: 'Kardio-neurochirurgická JIP / ARO',
        bedCapacity: 12,
        occupiedBeds: 10,
      },
    ],
  ),

  // Fakultní nemocnice Královské Vinohrady (FNKV)
  buildHospital(
    'hosp-fnkv',
    'Fakultní nemocnice Královské Vinohrady (FNKV)',
    [50.0756, 14.4752],
    'Šrobárova 1150/50, 100 34 Praha 10',
    'Praha-východ, Kolínsko, Kutnohorsko a popáleninové centrum pro Čechy',
    [
      {
        id: 'fnkv-urgent',
        type: 'Urgentní příjem',
        name: 'Centrální urgentní příjem FNKV',
        bedCapacity: 16,
        occupiedBeds: 12,
      },
      {
        id: 'fnkv-trauma',
        type: 'Trauma centrum',
        name: 'Traumacentrum I. typu (Polytraumata dospělých)',
        bedCapacity: 16,
        occupiedBeds: 13,
      },
      {
        id: 'fnkv-burn',
        type: 'Popáleninové centrum',
        name: 'Klinika popáleninové medicíny (Popáleninové centrum ČR)',
        bedCapacity: 14,
        occupiedBeds: 10,
      },
      {
        id: 'fnkv-iktus',
        type: 'Iktové centrum',
        name: 'Komplexní cerebrovaskulární centrum (KCC)',
        bedCapacity: 10,
        occupiedBeds: 7,
      },
      {
        id: 'fnkv-kardio',
        type: 'Kardiocentrum',
        name: 'Kardiocentrum 3. LF UK a FNKV',
        bedCapacity: 12,
        occupiedBeds: 9,
      },
      {
        id: 'fnkv-aro',
        type: 'ARO',
        name: 'Klinika anesteziologie a resuscitace (KARIM)',
        bedCapacity: 14,
        occupiedBeds: 11,
      },
    ],
  ),
]
