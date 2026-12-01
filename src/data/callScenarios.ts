import type { CallScenario } from '../types/dispatch'

/**
 * Databáze tísňových scénářů (Linka 155)
 * Zde jsou definovány realistické větvené dialogové stromy tísňových hovorů.
 * Operátor volí z různých formulací otázek (přesné vs. vágní vs. zbytečné/nebezpečné),
 * což ovlivňuje odpovědi volajícího, index kvality hovoru a odemykání dalších kroků.
 */
export const callScenarios: CallScenario[] = [
  // 1. NÁHLÁ ZÁSTAVA OBĚHU (NZP / TANR)
  {
    id: 'call-cpr-01',
    callerName: 'Jana Nováková',
    callerPhone: '+420 732 145 889',
    initialCallerText:
      'Prosím vás, rychle, manžel tady leží na zemi v obýváku a vůbec se nehýbe! Já nevím, co mám dělat!',
    patientAge: '58 let',
    patientGender: 'MALE',
    location: {
      city: 'Kladno',
      street: 'náměstí Sítná 3105',
      exactAddress: 'náměstí Sítná 3105, Kladno (3. patro, byt č. 12)',
      landmark: 'Výškový panelový dům naproti hotelu Kladno',
      coordinates: [50.1348, 14.1112],
    },
    diagnosis: 'Náhlá zástava oběhu (NZO) – bezvědomí, zástava dechu / lapavé dýchání (gasping)',
    correctPriority: 'P1',
    recommendedUnits: ['RV', 'RZP'],
    recommendedDepartment: 'Kardiocentrum',
    requiresTcpr: true,
    tcprInstructions: [
      '1. Poloha: Položte pacienta na záda na tvrdou zem/podlahu (sundat z gauče či postele).',
      '2. Dýchací cesty: Zakloňte mírně hlavu tahem za bradu a čelo (uvolnění zapadlého jazyka).',
      '3. Přiložení rukou: Obnažte hrudník, přiložte spodní část dlaně na střed hrudníku mezi prsní bradavky.',
      '4. Komprese: Propněte lokty, stlačujte hrudník 5–6 cm do hloubky v tempu 100–120 za minutu bez přerušení.',
      '5. Kontinuita: Vydržte v masáži až do fyzického převzetí posádkou záchranné služby.',
    ],
    notesForOperator:
      'Kritická událost P1 (NZO). Vyžaduje bleskovou lokalizaci, ověření vědomí a dýchání a okamžité zahájení systematického protokolu TANR (resuscitace po telefonu) krok za krokem spolu s vysláním RV + RZP.',
    initialAvailableQuestionIds: [
      'cpr-loc-exact',
      'cpr-loc-city',
      'cpr-loc-vague',
      'cpr-loc-gps',
    ],
    allQuestions: [
      // Fáze 1: Lokalizace
      {
        id: 'cpr-loc-exact',
        text: 'V jakém městě se nacházíte a jaká je vaše přesná adresa včetně čísla popisného a patra?',
        category: 'LOCATION',
        callerResponse:
          'Kladno, náměstí Sítná číslo 3105! Jsme ve 3. patře, byt číslo 12, na zvonku Novákovi!',
        revealsLocation: {
          city: 'Kladno',
          street: 'náměstí Sítná 3105',
          exactAddress: 'náměstí Sítná 3105, Kladno (3. patro, byt 12)',
        },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['cpr-cons-exact', 'cpr-cons-vague', 'cpr-distract-meds'],
      },
      {
        id: 'cpr-loc-city',
        text: 'V jakém městě nebo obci jste?',
        category: 'LOCATION',
        callerResponse:
          'V Kladně na Sítné v paneláku! Prosím pošlete někoho!',
        revealsLocation: { city: 'Kladno', landmark: 'Sítná' },
        quality: 'ACCEPTABLE',
        followUpQuestions: ['cpr-loc-street-sub', 'cpr-cons-exact'],
      },
      {
        id: 'cpr-loc-street-sub',
        text: 'Jaká je přesná ulice a číslo domu a bytu?',
        category: 'LOCATION',
        callerResponse:
          'Náměstí Sítná 3105, 3. patro, byt 12!',
        revealsLocation: {
          street: 'náměstí Sítná 3105',
          exactAddress: 'náměstí Sítná 3105, Kladno (3. patro, byt 12)',
        },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['cpr-cons-exact', 'cpr-cons-vague'],
      },
      {
        id: 'cpr-loc-vague',
        text: 'Kde přesně jste?',
        category: 'LOCATION',
        callerResponse:
          'Doma v obýváku přece, na zemi! Co mám dělat?!',
        quality: 'POOR',
        qualityPenalty: 5,
        feedbackMessage: 'Příliš obecný dotaz – volající v panice neuvedla město ani ulici.',
        followUpQuestions: ['cpr-loc-exact', 'cpr-loc-city'],
      },
      {
        id: 'cpr-loc-gps',
        text: 'Můžete mi nadiktovat GPS souřadnice z vašeho telefonu?',
        category: 'LOCATION',
        callerResponse:
          'To já v tomhle šoku neumím najít! Manžel tady umírá a vy po mně chcete GPS?!',
        quality: 'DANGEROUS',
        qualityPenalty: 15,
        isDistractor: true,
        feedbackMessage: 'Ztráta drahocenného času technickým požadavkem na laika v panice.',
        followUpQuestions: ['cpr-loc-exact'],
      },

      // Fáze 2: Vědomí
      {
        id: 'cpr-cons-exact',
        text: 'Je manžel při vědomí? Reaguje, když na něj hlasitě promluvíte nebo s ním zatřesete za ramena?',
        category: 'CONSCIOUSNESS',
        callerResponse:
          'Ne, vůbec! Zkouším s ním třást a křičím na něj, ale má zavřené oči a bezvládně leží!',
        revealsConsciousness: false,
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['cpr-breath-exact', 'cpr-breath-vague', 'cpr-distract-water'],
      },
      {
        id: 'cpr-cons-vague',
        text: 'Hýbe se manžel nebo nějak vnímá?',
        category: 'CONSCIOUSNESS',
        callerResponse:
          'Nehýbe se, leží jak tělo bez duše!',
        revealsConsciousness: false,
        quality: 'ACCEPTABLE',
        followUpQuestions: ['cpr-breath-exact', 'cpr-distract-water'],
      },
      {
        id: 'cpr-distract-meds',
        text: 'Měl manžel v minulosti nějaké nemoci nebo bere pravidelně léky?',
        category: 'DETAILS',
        callerResponse:
          'Léčí se na tlak, ale teď vůbec nereaguje! Řekněte mi, co mám dělat!',
        quality: 'POOR',
        qualityPenalty: 10,
        isDistractor: true,
        feedbackMessage: 'Při podezření na bezvědomí neztrácejte čas anamnézou – ihned ověřte vědomí a dýchání.',
        followUpQuestions: ['cpr-cons-exact'],
      },

      // Fáze 3: Dýchání (identifikace NZO / lapavého dýchání)
      {
        id: 'cpr-breath-exact',
        text: 'Dýchá manžel normálně? Zakloňte mu mírně hlavu a sledujte, zda se zvedá hrudník a zda slyšíte dech.',
        category: 'BREATHING',
        callerResponse:
          'Nedýchá! Hrudník se nezvedá, jen před minutou jednou zachroptěl a teď už vůbec nic, začíná mít namodralé rty!',
        revealsBreathing: false,
        quality: 'OPTIMAL',
        isCritical: true,
        unlocksTcpr: true,
        followUpQuestions: ['cpr-tanr-surface', 'cpr-distract-pillow', 'cpr-distract-doors'],
      },
      {
        id: 'cpr-breath-vague',
        text: 'Dýchá?',
        category: 'BREATHING',
        callerResponse:
          'Nezdá se mi, před chvílí divně zachrčel, ale teď už nedýchá vůbec!',
        revealsBreathing: false,
        quality: 'ACCEPTABLE',
        unlocksTcpr: true,
        followUpQuestions: ['cpr-tanr-surface', 'cpr-distract-doors'],
      },
      {
        id: 'cpr-distract-water',
        text: 'Nezkoušela jste mu dát napít vody nebo ho posadit do křesla?',
        category: 'DETAILS',
        callerResponse:
          'Zkusila jsem mu dát skleničku, ale voda mu teče z koutku a dusí se tím! Vždyť je v bezvědomí!',
        quality: 'DANGEROUS',
        qualityPenalty: 20,
        isDistractor: true,
        feedbackMessage: 'Hrubá chyba: Podání tekutin osobě v bezvědomí vede k aspiraci do dýchacích cest a udušení.',
        followUpQuestions: ['cpr-breath-exact'],
      },

      // Fáze 4: Oficiální postup TANR (T-CPR) krok za krokem
      // Krok 1 TANR: Poloha na tvrdé zemi
      {
        id: 'cpr-tanr-surface',
        text: 'Položte manžela na záda na tvrdou podlahu – na zem, ne na gauč ani postel. Máte ho na pevné zemi?',
        category: 'TCPR',
        callerResponse:
          'Ano, leží na zádech na pevné podlaze na koberci, gauč jsem odsunula.',
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['cpr-tanr-headtilt', 'cpr-distract-pillow', 'cpr-distract-doors'],
      },
      {
        id: 'cpr-distract-pillow',
        text: 'Dejte mu pod hlavu velký polštář, ať se mu pohodlněji leží.',
        category: 'TCPR',
        callerResponse:
          'Dala jsem mu polštář, ale hlava se mu ohnula k hrudníku a začal ještě divněji chroptět!',
        quality: 'DANGEROUS',
        qualityPenalty: 15,
        isDistractor: true,
        feedbackMessage: 'Podložení hlavy polštářem ohne krk a zcela uzavře dýchací cesty. Hlava musí být naopak zakloněna!',
        followUpQuestions: ['cpr-tanr-headtilt'],
      },
      {
        id: 'cpr-distract-doors',
        text: 'Běžte hned dolů před dům odemknout vchodové dveře a počkat na záchranku.',
        category: 'DETAILS',
        callerResponse:
          'Ale manžel je tady sám a nedýchá! Mám ho opravdu nechat samotného bez pomoci?!',
        quality: 'DANGEROUS',
        qualityPenalty: 20,
        isDistractor: true,
        feedbackMessage: 'Kritická chyba: Nikdy neposílejte jediného zachránce pryč od pacienta se zástavou oběhu. Každá vteřina bez masáže srdce způsobuje nevratné poškození mozku!',
        followUpQuestions: ['cpr-tanr-surface'],
      },

      // Krok 2 TANR: Uvolnění dýchacích cest - záklon hlavy
      {
        id: 'cpr-tanr-headtilt',
        text: 'Zakloňte mu hlavu dozadu – jednu ruku položte na čelo, dvěma prsty druhé ruky zvedněte bradu nahoru.',
        category: 'TCPR',
        callerResponse:
          'Mám, hlava je mírně zakloněná dozadu a ústa jsou pootevřená.',
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['cpr-tanr-hands', 'cpr-distract-tongue'],
      },
      {
        id: 'cpr-distract-tongue',
        text: 'Strčte mu prsty hluboko do krku a zkuste vytáhnout zapadlý jazyk.',
        category: 'TCPR',
        callerResponse:
          'Snažím se mu sáhnout do krku, ale klouže to a má zaťaté zuby, málem mi skousl prst!',
        quality: 'DANGEROUS',
        qualityPenalty: 15,
        isDistractor: true,
        feedbackMessage: 'Vytahování jazyka prsty je nebezpečný mýtus – jazyk se uvolní výhradně záklonem hlavy a zvednutím brady.',
        followUpQuestions: ['cpr-tanr-hands'],
      },

      // Krok 3 TANR: Obnažení hrudníku a umístění rukou
      {
        id: 'cpr-tanr-hands',
        text: 'Rozepněte nebo roztrhněte mu oděv. Položte spodní část dlaně na střed hrudníku mezi prsní bradavky a druhou ruku propleťte na ni.',
        category: 'TCPR',
        callerResponse:
          'Oděv jsem roztrhla, hrudník má obnažený a ruce mám spojené přesně uprostřed jeho hrudníku!',
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['cpr-tanr-compressions', 'cpr-distract-belly', 'cpr-distract-breaths'],
      },
      {
        id: 'cpr-distract-belly',
        text: 'Přiložte obě ruce na břicho pod žebra a začněte prudce mačkat.',
        category: 'TCPR',
        callerResponse:
          'Tlačím do břicha, ale vytékají mu zvratky z úst a dusí se!',
        quality: 'DANGEROUS',
        qualityPenalty: 20,
        isDistractor: true,
        feedbackMessage: 'Stlačování břicha je neúčinné a způsobuje regurgitaci žaludečního obsahu do plic. Masíruje se výhradně střed hrudníku.',
        followUpQuestions: ['cpr-tanr-hands'],
      },

      // Krok 4 TANR: Zahájení masáže srdce (frekvence a hloubka)
      {
        id: 'cpr-tanr-compressions',
        text: 'Propněte lokty, nakloňte se nad něj celou vahou těla a stlačujte hrudník do hloubky 5 až 6 cm. Počítejte nahlas se mnou v tempu 100 až 120 za minutu: raz, dva, tři, čtyři!',
        category: 'TCPR',
        callerResponse:
          'Raz, dva, tři, čtyři... tlačím z plných sil celou vahou! Slyším křupnutí žeber, je to normální?!',
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['cpr-tanr-ribs-reassure', 'cpr-tanr-continue', 'cpr-distract-breaths'],
      },
      {
        id: 'cpr-distract-breaths',
        text: 'Přerušte stlačování a zkuste mu dát 5 hlubokých vdechů z úst do úst.',
        category: 'TCPR',
        callerResponse:
          'Zkouším dýchat do úst, ale vzduch mi utíká kolem nosu a ztrácíme drahocenný čas bez masáže!',
        quality: 'POOR',
        qualityPenalty: 10,
        isDistractor: true,
        feedbackMessage: 'U laické telefonické resuscitace (TANR) se preferuje nepřerušovaná nepřímá masáž srdce bez umělého dýchání pro udržení perfuzního tlaku.',
        followUpQuestions: ['cpr-tanr-compressions'],
      },

      // Krok 5 TANR: Reassurance a kontinuita masáže až do příjezdu ZZS
      {
        id: 'cpr-tanr-ribs-reassure',
        text: 'Praskání žeber je běžné, nezastavujte se! Pokračujte v rychlém a hlubokém stlačování, zachraňujete mu život. Posádky už k vám jedou s majáky!',
        category: 'TCPR',
        callerResponse:
          'Rozumím! Nepřestávám, tlačím dál: raz, dva, tři, čtyři...!',
        quality: 'OPTIMAL',
        followUpQuestions: ['cpr-tanr-continue'],
      },
      {
        id: 'cpr-tanr-continue',
        text: 'Výborně, držíte skvělé tempo! Nepřerušujte stlačování až do chvíle, kdy vám na rameno sáhne záchranář. Jsem s vámi stále na telefonu.',
        category: 'TCPR',
        callerResponse:
          'Děkuji, vydržím to! Tlačím dál v rytmu: raz, dva, tři, čtyři! Už slyším sirénu pod okny!',
        quality: 'OPTIMAL',
        isCritical: true,
      },
    ],
  },

  // 2. AKUTNÍ INFARKT MYOKARDU (AIM)
  {
    id: 'call-aim-01',
    callerName: 'Pavel Dvořák',
    callerPhone: '+420 604 887 231',
    initialCallerText:
      'Dobrý den, volám kvůli tátovi... Sedí v křesle, hrozně se potí a svírá si hrudník, že mu tam sedí balvan.',
    patientAge: '64 let',
    patientGender: 'MALE',
    location: {
      city: 'Kladno',
      street: 'Dlouhá 1642',
      exactAddress: 'Dlouhá 1642, Kladno - Kročehlavy (přízemí)',
      landmark: 'U nákupního centra Oáza',
      coordinates: [50.1285, 14.1245],
    },
    diagnosis: 'Akutní koronární syndrom / AIM – stenokardie s propagací do paže',
    correctPriority: 'P1',
    recommendedUnits: ['RV', 'RZP'],
    recommendedDepartment: 'Kardiocentrum',
    requiresTcpr: false,
    notesForOperator:
      'Podezření na STEMI / infarkt myokardu. Pacient v ohrožení života, indikace pro urgentní Kardiocentrum. Klíčové je ověřit charakter bolesti a klidový režim.',
    initialAvailableQuestionIds: [
      'aim-loc-exact',
      'aim-loc-city',
      'aim-loc-vague',
      'aim-loc-distract',
    ],
    allQuestions: [
      // Fáze 1: Lokalizace
      {
        id: 'aim-loc-exact',
        text: 'V jakém městě a na jaké přesné adrese se nacházíte?',
        category: 'LOCATION',
        callerResponse:
          'Kladno - Kročehlavy, ulice Dlouhá 1642, je to rodinný dům v přízemí u Oázy.',
        revealsLocation: {
          city: 'Kladno',
          street: 'Dlouhá 1642',
          exactAddress: 'Dlouhá 1642, Kladno - Kročehlavy',
        },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['aim-cons-exact', 'aim-pain-exact', 'aim-bath-distract'],
      },
      {
        id: 'aim-loc-city',
        text: 'V jakém městě nebo čtvrti jste?',
        category: 'LOCATION',
        callerResponse:
          'V Kladně v Kročehlavech na Dlouhé ulici!',
        revealsLocation: { city: 'Kladno', street: 'Dlouhá' },
        quality: 'ACCEPTABLE',
        followUpQuestions: ['aim-loc-house-sub', 'aim-pain-exact'],
      },
      {
        id: 'aim-loc-house-sub',
        text: 'Jaké je číslo popisné domu?',
        category: 'LOCATION',
        callerResponse:
          'Číslo popisné 1642.',
        revealsLocation: { exactAddress: 'Dlouhá 1642, Kladno' },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['aim-pain-exact'],
      },
      {
        id: 'aim-loc-vague',
        text: 'Kde jste?',
        category: 'LOCATION',
        callerResponse:
          'Doma u táty v obýváku, táta tady heká bolestí!',
        quality: 'POOR',
        qualityPenalty: 5,
        followUpQuestions: ['aim-loc-exact'],
      },
      {
        id: 'aim-loc-distract',
        text: 'Jaké je vaše rodné číslo a pojišťovna otce?',
        category: 'DETAILS',
        callerResponse:
          'Já nevím z hlavy jeho pojišťovnu, táta tady kolabuje bolestí a vy řešíte kartičku?!',
        quality: 'POOR',
        qualityPenalty: 10,
        isDistractor: true,
        followUpQuestions: ['aim-loc-exact'],
      },

      // Fáze 2: Stav vědomí a dýchání
      {
        id: 'aim-cons-exact',
        text: 'Je otec při plném vědomí a odpovídá vám?',
        category: 'CONSCIOUSNESS',
        callerResponse:
          'Ano, vnímá, ale mluví přerývaně a je úplně bledý a opocený.',
        revealsConsciousness: true,
        quality: 'OPTIMAL',
        followUpQuestions: ['aim-pain-exact', 'aim-breath-exact'],
      },
      {
        id: 'aim-breath-exact',
        text: 'Dýchá se mu dobře, nebo má pocit dušení?',
        category: 'BREATHING',
        callerResponse:
          'Dýchá zrychleně a těžce, říká, že nemůže popadnout plný dech.',
        revealsBreathing: true,
        quality: 'OPTIMAL',
        followUpQuestions: ['aim-pain-exact'],
      },

      // Fáze 3: Popis bolesti a kardio příznaky
      {
        id: 'aim-pain-exact',
        text: 'Jak přesně otec popisuje tu bolest na hrudi a vystřeluje někam (např. do levé paže, krku či zad)?',
        category: 'DETAILS',
        callerResponse:
          'Říká, že ho to pálí a svírá přímo za hrudní kostí a střílí mu to do celé levé ruky a čelisti! Trvá to už asi 20 minut.',
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['aim-rest-instruction', 'aim-trauma-check'],
      },
      {
        id: 'aim-trauma-check',
        text: 'Upadl někde nebo se uhodil?',
        category: 'TRAUMA',
        callerResponse:
          'Ne, žádný úraz neměl, seděl u televize a najednou ho to chytlo.',
        revealsTrauma: false,
        quality: 'ACCEPTABLE',
      },
      {
        id: 'aim-bath-distract',
        text: 'Nezkoušel si dát horkou vanu nebo si jít lehnout do postele?',
        category: 'DETAILS',
        callerResponse:
          'Do vany ho dávat nebudu, sotva se drží na nohou!',
        quality: 'DANGEROUS',
        qualityPenalty: 15,
        isDistractor: true,
        feedbackMessage: 'Horká koupel při AIM způsobuje masivní vazodilataci a kardiogenní kolaps.',
        followUpQuestions: ['aim-pain-exact'],
      },
      {
        id: 'aim-rest-instruction',
        text: 'Nechte otce v klidu v polosedě, uvolněte mu těsný oděv kolem krku a nenechávejte ho chodit.',
        category: 'DETAILS',
        callerResponse:
          'Rozepnul jsem mu košili, sedí v křesle opřený a nikam nechodí.',
        quality: 'OPTIMAL',
      },
    ],
  },

  // 3. DOPRAVNÍ NEHODA NA D6 (POLYTRAUMA)
  {
    id: 'call-trauma-01',
    callerName: 'Martin Král',
    callerPhone: '+420 777 312 900',
    initialCallerText:
      'Dobrý den! Stala se vážná bouračka na dálnici D6! Dvě auta v sobě, jedno je na střeše ve svodidlech!',
    patientAge: 'cca 35–45 let',
    patientGender: 'MALE',
    location: {
      city: 'D6 (km 31.5)',
      street: 'Dálnice D6 směr Karlovy Vary, km 31,5',
      exactAddress: 'Dálnice D6, km 31,5 směr KV (u sjezdu Nové Strašecí)',
      landmark: 'Sjezd Nové Strašecí, levý jízdní pruh',
      coordinates: [50.1524, 13.9123],
    },
    diagnosis: 'Polytrauma při DN – zaklíněné osoby, bezvědomí, deformace kabiny',
    correctPriority: 'P1',
    recommendedUnits: ['LZS', 'RV', 'RZP'],
    recommendedDepartment: 'Trauma centrum',
    requiresTcpr: false,
    notesForOperator:
      'Kritická událost P1 s nutností vyslání LZS (vrtulník) + RV + RZP na specializované Trauma centrum. Klíčová je přesná orientace na dálnici a stav zraněných.',
    initialAvailableQuestionIds: [
      'trauma-loc-exact',
      'trauma-loc-vague',
      'trauma-loc-city',
      'trauma-photo-distract',
    ],
    allQuestions: [
      // Fáze 1: Lokalizace na dálnici
      {
        id: 'trauma-loc-exact',
        text: 'Na jakém kilometru dálnice D6 se nehoda stala a v jakém směru jízdy (na Prahu nebo na Karlovy Vary)?',
        category: 'LOCATION',
        callerResponse:
          'Je to směr na Karlovy Vary, přesně na 31,5. kilometru, kousek za sjezdem Nové Strašecí!',
        revealsLocation: {
          city: 'D6 (km 31.5)',
          street: 'D6 směr KV, km 31.5',
          exactAddress: 'D6 km 31.5 směr Karlovy Vary (Nové Strašecí)',
          landmark: 'Sjezd Nové Strašecí',
        },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['trauma-victims-count', 'trauma-cons-check', 'trauma-fire-hazard'],
      },
      {
        id: 'trauma-loc-city',
        text: 'U jakého města nebo sjezdu se nacházíte?',
        category: 'LOCATION',
        callerResponse:
          'Jsme u Nového Strašecí na dálnici D6 směr Karlovy Vary.',
        revealsLocation: { city: 'D6 Nové Strašecí' },
        quality: 'ACCEPTABLE',
        followUpQuestions: ['trauma-loc-km-sub', 'trauma-victims-count'],
      },
      {
        id: 'trauma-loc-km-sub',
        text: 'Vidíte na patníku číslo kilometru?',
        category: 'LOCATION',
        callerResponse:
          'Ano, je tu sloupek km 31,5.',
        revealsLocation: { exactAddress: 'D6 km 31,5 směr KV' },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['trauma-victims-count'],
      },
      {
        id: 'trauma-loc-vague',
        text: 'Kde ta nehoda je?',
        category: 'LOCATION',
        callerResponse:
          'Na dálnici u lesa, auta jsou rozbitá!',
        quality: 'POOR',
        qualityPenalty: 5,
        followUpQuestions: ['trauma-loc-exact'],
      },
      {
        id: 'trauma-photo-distract',
        text: 'Kdo nehodu zavinil a jel ten řidič nepřiměřenou rychlostí?',
        category: 'DETAILS',
        callerResponse:
          'Já nevím kdo to zavinil, já jsem svědek co zastavil pomoct, musíte sem poslat záchranku!',
        quality: 'POOR',
        qualityPenalty: 10,
        isDistractor: true,
        followUpQuestions: ['trauma-loc-exact'],
      },

      // Fáze 2: Počet zraněných a zaklínění
      {
        id: 'trauma-victims-count',
        text: 'Kolik lidí je ve vozidlech zraněno a je někdo ve voze zaklíněný nebo v bezvědomí?',
        category: 'TRAUMA',
        callerResponse:
          'V převráceném autě je zaklíněný řidič, visí v pásech a vůbec nereaguje! Z druhého auta vystoupila paní, ta chodí, ale krvácí z hlavy.',
        revealsTrauma: true,
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['trauma-cons-check', 'trauma-fire-hazard'],
      },

      // Fáze 3: Životní funkce zaklíněného
      {
        id: 'trauma-cons-check',
        text: 'Ten zaklíněný řidič – dýchá? Zkuste zjistit, zda se mu hýbe hrudník nebo zda vydává zvuky.',
        category: 'BREATHING',
        callerResponse:
          'Dýchá, slyším chroptění a zvedá se mu bunda, ale je v hlubokém bezvědomí a má těžce deformovanou kabinu kolem nohou!',
        revealsConsciousness: false,
        revealsBreathing: true,
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['trauma-safety-inst'],
      },

      // Fáze 4: Bezpečnost a rizika
      {
        id: 'trauma-fire-hazard',
        text: 'Kouří se z vozidel nebo uniká palivo na vozovku?',
        category: 'DETAILS',
        callerResponse:
          'Z motoru se kouří a na silnici teče benzín, jeden pán už tam běží s hasicím přístrojem.',
        quality: 'ACCEPTABLE',
      },
      {
        id: 'trauma-safety-inst',
        text: 'Dbejte na vlastní bezpečnost, oblečte si reflexní vestu a postavte výstražný trojúhelník za svodidla.',
        category: 'DETAILS',
        callerResponse:
          'Rozumím, máme vesty a stojíme bezpečně za svodidly.',
        quality: 'OPTIMAL',
      },
    ],
  },

  // 4. ANAFYLAKTICKÝ ŠOK (SLANÝ)
  {
    id: 'call-anaphylaxis-01',
    callerName: 'Petra Sýkorová',
    callerPhone: '+420 721 908 112',
    initialCallerText:
      'Pomoc, mého syna bodnul sršeň na zahradě! Začíná mu hrozně otékat krk, sípe a nemůže se nadechnout!',
    patientAge: '16 let',
    patientGender: 'MALE',
    location: {
      city: 'Slaný',
      street: 'Pražská 480',
      exactAddress: 'Pražská 480, Slaný (rodinný dům se zahradou)',
      landmark: 'U kruhového objezdu směrem na Kladno',
      coordinates: [50.2285, 14.0892],
    },
    diagnosis: 'Anafylaktický šok – otok dýchacích cest, stridor, kolaps',
    correctPriority: 'P1',
    recommendedUnits: ['RV', 'RZP'],
    recommendedDepartment: 'JIP',
    requiresTcpr: false,
    notesForOperator:
      'Akutní anafylaxe P1 s rychlou progresí otoku hrtanu. Okamžité vyslání lékaře (RV) spolu s RZP pro podání adrenalinu.',
    initialAvailableQuestionIds: [
      'ana-loc-exact',
      'ana-loc-city',
      'ana-loc-vague',
      'ana-loc-distract',
    ],
    allQuestions: [
      // Fáze 1: Lokalizace
      {
        id: 'ana-loc-exact',
        text: 'V jakém městě jste a jaká je přesná adresa domu?',
        category: 'LOCATION',
        callerResponse:
          'Jsme ve Slaném, ulice Pražská číslo 480! Je to žlutý rodinný dům u kruháče na Kladno.',
        revealsLocation: {
          city: 'Slaný',
          street: 'Pražská 480',
          exactAddress: 'Pražská 480, Slaný',
          landmark: 'U kruhového objezdu na Kladno',
        },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['ana-breath-exact', 'ana-epipen-check', 'ana-milk-distract'],
      },
      {
        id: 'ana-loc-city',
        text: 'V jakém městě se nacházíte?',
        category: 'LOCATION',
        callerResponse:
          'Ve Slaném na Pražské ulici!',
        revealsLocation: { city: 'Slaný', street: 'Pražská' },
        quality: 'ACCEPTABLE',
        followUpQuestions: ['ana-loc-num-sub', 'ana-breath-exact'],
      },
      {
        id: 'ana-loc-num-sub',
        text: 'Jaké je číslo domu?',
        category: 'LOCATION',
        callerResponse:
          'Číslo 480.',
        revealsLocation: { exactAddress: 'Pražská 480, Slaný' },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['ana-breath-exact'],
      },
      {
        id: 'ana-loc-vague',
        text: 'Kde jste na zahradě?',
        category: 'LOCATION',
        callerResponse:
          'Doma u bazénu na zahradě přece, syn tady modrá!',
        quality: 'POOR',
        qualityPenalty: 5,
        followUpQuestions: ['ana-loc-exact'],
      },
      {
        id: 'ana-loc-distract',
        text: 'Viděla jste ten hmyz přesně, byl to určitě sršeň nebo vosa?',
        category: 'DETAILS',
        callerResponse:
          'Byl to obrovský sršeň, ale teď je důležité že se syn dusí!',
        quality: 'POOR',
        qualityPenalty: 5,
        isDistractor: true,
        followUpQuestions: ['ana-breath-exact'],
      },

      // Fáze 2: Dýchání a otok hrtanu
      {
        id: 'ana-breath-exact',
        text: 'Jak syn dýchá? Slyšíte pískot či sípání a otéká mu jazyk nebo obličej?',
        category: 'BREATHING',
        callerResponse:
          'Hlasitě sípe při každém nádechu, otékají mu rty a oční víčka a má po celém těle červené fleky! Sotva mluví.',
        revealsBreathing: true,
        revealsConsciousness: true,
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['ana-epipen-check', 'ana-position-inst'],
      },

      // Fáze 3: Adrenalinový autoinjektor (EpiPen)
      {
        id: 'ana-epipen-check',
        text: 'Je syn alergik a má u sebe předepsané pohotovostní pero s adrenalinem (EpiPen)?',
        category: 'DETAILS',
        callerResponse:
          'Ano, máme tu EpiPen! Mám mu ho píchnout do stehna?',
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['ana-epipen-inst'],
      },
      {
        id: 'ana-epipen-inst',
        text: 'Ano, okamžitě mu přitiskněte pero k vnější straně stehna kolmo přes oděv, stiskněte a držte 10 sekund!',
        category: 'DETAILS',
        callerResponse:
          'Už jsem to udělala, cvaklo to a držím to tam! Říká, že se mu trochu ulevilo, ale stále sípe.',
        quality: 'OPTIMAL',
      },

      // Distraktory
      {
        id: 'ana-milk-distract',
        text: 'Dejte mu vypít sklenici studeného mléka na zklidnění krku.',
        category: 'DETAILS',
        callerResponse:
          'Nemůže polknout ani slinu, dusil by se tím!',
        quality: 'DANGEROUS',
        qualityPenalty: 15,
        isDistractor: true,
        feedbackMessage: 'Při anafylaktickém edému hrtanu je podávání tekutin přísně zakázáno (riziko aspirace).',
        followUpQuestions: ['ana-breath-exact'],
      },
      {
        id: 'ana-position-inst',
        text: 'Posaďte ho do polosedu a chlaďte mu krk zvenčí mokrým kapesníkem.',
        category: 'DETAILS',
        callerResponse:
          'Položila jsem ho do polosedu a dávám obklad na krk.',
        quality: 'OPTIMAL',
      },
    ],
  },

  // 5. ÚRAZ KYČLE U SENIORKY (KLADNO ROZDĚLOV)
  {
    id: 'call-hip-01',
    callerName: 'Marie Veselá',
    callerPhone: '+420 312 245 119',
    initialCallerText:
      'Dobrý den, maminka uklouzla v koupelně na dlažbě a nemůže vstát. Strašně ji bolí pravá noha v třísle.',
    patientAge: '82 let',
    patientGender: 'FEMALE',
    location: {
      city: 'Kladno',
      street: 'Vašíčkova 210',
      exactAddress: 'Vašíčkova 210, Kladno - Rozdělov (2. patro)',
      landmark: 'U kostela sv. Václava v Rozdělově',
      coordinates: [50.1412, 14.0789],
    },
    diagnosis: 'Suspektní fraktura krčku femuru (kyčle) po pádu',
    correctPriority: 'P3',
    recommendedUnits: ['RZP'],
    recommendedDepartment: 'Chirurgie',
    requiresTcpr: false,
    notesForOperator:
      'Standardní úrazová událost P3 bez ohrožení života. Vyžaduje posádku RZP pro šetrnou imobilizaci a analgezii.',
    initialAvailableQuestionIds: [
      'hip-loc-exact',
      'hip-loc-city',
      'hip-loc-vague',
      'hip-stand-distract',
    ],
    allQuestions: [
      // Fáze 1: Lokalizace
      {
        id: 'hip-loc-exact',
        text: 'V jakém městě a na jaké adrese se nacházíte?',
        category: 'LOCATION',
        callerResponse:
          'V Kladně v Rozdělově, ulice Vašíčkova číslo 210, 2. patro.',
        revealsLocation: {
          city: 'Kladno',
          street: 'Vašíčkova 210',
          exactAddress: 'Vašíčkova 210, Kladno - Rozdělov',
        },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['hip-cons-check', 'hip-leg-exam', 'hip-head-trauma'],
      },
      {
        id: 'hip-loc-city',
        text: 'V jakém městě nebo části Kladna jste?',
        category: 'LOCATION',
        callerResponse:
          'V Kladně v Rozdělově.',
        revealsLocation: { city: 'Kladno - Rozdělov' },
        quality: 'ACCEPTABLE',
        followUpQuestions: ['hip-loc-street-sub', 'hip-cons-check'],
      },
      {
        id: 'hip-loc-street-sub',
        text: 'Jaká je přesná ulice a číslo domu?',
        category: 'LOCATION',
        callerResponse:
          'Ulice Vašíčkova 210.',
        revealsLocation: { street: 'Vašíčkova 210' },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['hip-cons-check'],
      },
      {
        id: 'hip-loc-vague',
        text: 'Kde maminka leží?',
        category: 'LOCATION',
        callerResponse:
          'V koupelně na koberci u vany.',
        quality: 'POOR',
        qualityPenalty: 5,
        followUpQuestions: ['hip-loc-exact'],
      },

      // Fáze 2: Stav a vědomí
      {
        id: 'hip-cons-check',
        text: 'Je maminka při plném vědomí, pamatuje si pád a dýchá normálně?',
        category: 'CONSCIOUSNESS',
        callerResponse:
          'Ano, je plně při vědomí, mluví normálně, jen má velké bolesti v noze a je jí zima od podlahy.',
        revealsConsciousness: true,
        revealsBreathing: true,
        quality: 'OPTIMAL',
        followUpQuestions: ['hip-leg-exam', 'hip-head-trauma'],
      },

      // Fáze 3: Vyšetření končetiny a úraz
      {
        id: 'hip-leg-exam',
        text: 'Vypadá zraněná noha nějak nepřirozeně vytočená nebo kratší než druhá?',
        category: 'TRAUMA',
        callerResponse:
          'Ano, má pravou nohu viditelně vytočenou špičkou ven a nemůže s ní vůbec pohnout.',
        revealsTrauma: true,
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['hip-comfort-inst'],
      },
      {
        id: 'hip-head-trauma',
        text: 'Uhodila se maminka při pádu do hlavy nebo zvracela?',
        category: 'TRAUMA',
        callerResponse:
          'Do hlavy se neuhodila, spadla přímo na pravý bok.',
        quality: 'ACCEPTABLE',
      },

      // Distraktory
      {
        id: 'hip-stand-distract',
        text: 'Zkuste maminku chytit pod paže a násilím ji postavit na nohy.',
        category: 'DETAILS',
        callerResponse:
          'To nejde, zkoušela jsem ji nadzvednout a hrozně křičí bolestí, na tu nohu vůbec nemůže došlápnout!',
        quality: 'DANGEROUS',
        qualityPenalty: 15,
        isDistractor: true,
        feedbackMessage: 'Při zlomenině krčku femuru je pokus o vertikalizaci kontraindikován (riziko dislokace a poškození cév).',
        followUpQuestions: ['hip-leg-exam'],
      },
      {
        id: 'hip-comfort-inst',
        text: 'Nemanipulujte s nohou, přikryjte maminku dekou proti prochladnutí a podložte jí hlavu polštářkem.',
        category: 'DETAILS',
        callerResponse:
          'Přikryla jsem ji teplou dekou a čekáme na posádku.',
        quality: 'OPTIMAL',
      },
    ],
  },

  // 6. CÉVNÍ MOZKOVÁ PŘÍHODA (CMP / IKTUS) – NOVÝ PŘÍPAD
  {
    id: 'call-stroke-01',
    callerName: 'Tomáš Benda',
    callerPhone: '+420 608 441 552',
    initialCallerText:
      'Dobrý den, volám kvůli manželce... Najednou jí spadnul koutek pusy, huhlá nesmysly a padá jí pravá ruka ze stolu!',
    patientAge: '52 let',
    patientGender: 'FEMALE',
    location: {
      city: 'Kladno',
      street: 'Na Stráni 812',
      exactAddress: 'Na Stráni 812, Kladno - Ostrovec (1. patro)',
      landmark: 'Nad železniční zastávkou Kladno-Ostrovec',
      coordinates: [50.1552, 14.1021],
    },
    diagnosis: 'Akutní cévní mozková příhoda (CMP / Iktus) – FAST pozitivní, afázie, hemiparéza',
    correctPriority: 'P1',
    recommendedUnits: ['RV', 'RZP'],
    recommendedDepartment: 'Iktové centrum',
    requiresTcpr: false,
    notesForOperator:
      'Kritická iktová příhoda P1. Časový faktor (trombolytické okno do 4,5 h). Nutno provést test FAST a směřovat do Iktového centra.',
    initialAvailableQuestionIds: [
      'stroke-loc-exact',
      'stroke-loc-city',
      'stroke-loc-vague',
      'stroke-sleep-distract',
    ],
    allQuestions: [
      // Fáze 1: Lokalizace
      {
        id: 'stroke-loc-exact',
        text: 'V jakém městě se nacházíte a jaká je vaše přesná adresa včetně čísla domu?',
        category: 'LOCATION',
        callerResponse:
          'Kladno - Ostrovec, ulice Na Stráni číslo 812, v prvním patře rodinného domu.',
        revealsLocation: {
          city: 'Kladno',
          street: 'Na Stráni 812',
          exactAddress: 'Na Stráni 812, Kladno - Ostrovec',
        },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['stroke-fast-face', 'stroke-time-check', 'stroke-coffee-distract'],
      },
      {
        id: 'stroke-loc-city',
        text: 'V jakém městě nebo části Kladna jste?',
        category: 'LOCATION',
        callerResponse:
          'V Kladně na Ostrovci.',
        revealsLocation: { city: 'Kladno - Ostrovec' },
        quality: 'ACCEPTABLE',
        followUpQuestions: ['stroke-loc-street-sub', 'stroke-fast-face'],
      },
      {
        id: 'stroke-loc-street-sub',
        text: 'Jaká je přesná ulice a číslo domu?',
        category: 'LOCATION',
        callerResponse:
          'Ulice Na Stráni číslo 812.',
        revealsLocation: { street: 'Na Stráni 812' },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['stroke-fast-face'],
      },
      {
        id: 'stroke-loc-vague',
        text: 'Kde manželka sedí?',
        category: 'LOCATION',
        callerResponse:
          'V kuchyni u snídaně, zničehonic jí vypadnul hrnek z ruky!',
        quality: 'POOR',
        qualityPenalty: 5,
        followUpQuestions: ['stroke-loc-exact'],
      },

      // Fáze 2: FAST Test (Obličej, Paže, Řeč)
      {
        id: 'stroke-fast-face',
        text: 'Požádejte manželku, aby se usmála nebo ukázala zuby a předpažila obě ruce. Co vidíte?',
        category: 'DETAILS',
        callerResponse:
          'Když se snaží usmát, pravá polovina obličeje se vůbec nepohne a koutek jí visí dolů! Pravou ruku vůbec neudrží nahoře a okamžitě jí bezvládně padá.',
        revealsConsciousness: true,
        revealsBreathing: true,
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['stroke-fast-speech', 'stroke-time-check'],
      },
      {
        id: 'stroke-fast-speech',
        text: 'Rozumí manželka jednoduchým větám a dokáže zopakovat jednoduchou větu?',
        category: 'CONSCIOUSNESS',
        callerResponse:
          'Nerozumí pořádně, snaží se mluvit, ale vychází z ní jen nesrozumitelná slova!',
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['stroke-time-check'],
      },

      // Fáze 3: Čas vzniku příznaků (Iktové okno)
      {
        id: 'stroke-time-check',
        text: 'Kdy přesně tyto příznaky začaly (před kolika minutami byla naposledy zcela v pořádku)?',
        category: 'DETAILS',
        callerResponse:
          'Přesně před 20 minutami, seděli jsme v osm ráno u snídaně a do té doby byla naprosto zdravá!',
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['stroke-calm-inst'],
      },

      // Distraktory
      {
        id: 'stroke-sleep-distract',
        text: 'Ať si jde manželka na hodinku lehnout do postele, třeba je to jen vyčerpání.',
        category: 'DETAILS',
        callerResponse:
          'To se mi nezdá, vždyť má ochrnutou polovinu těla!',
        quality: 'DANGEROUS',
        qualityPenalty: 20,
        isDistractor: true,
        feedbackMessage: 'Kritická chyba: Odklad řešení CMP vede k propásnutí trombolytického okna (4,5 h) a trvalé invaliditě.',
        followUpQuestions: ['stroke-fast-face'],
      },
      {
        id: 'stroke-coffee-distract',
        text: 'Uvařte jí silnou kávu na zvýšení krevního tlaku.',
        category: 'DETAILS',
        callerResponse:
          'Nemůže pít, má ochrnutý koutek a zakašlává se!',
        quality: 'DANGEROUS',
        qualityPenalty: 15,
        isDistractor: true,
        feedbackMessage: 'Pacient s CMP má dysfagii (poruchu polykání) – hrozí aspirace do plic.',
        followUpQuestions: ['stroke-fast-face'],
      },
      {
        id: 'stroke-calm-inst',
        text: 'Udržujte manželku v klidu v polosedě, nedávejte jí jíst ani pít a sledujte její dech.',
        category: 'DETAILS',
        callerResponse:
          'Rozumím, sedí v křesle, hlídám ji a čekáme.',
        quality: 'OPTIMAL',
      },
    ],
  },

  // 7. FEBRILNÍ KŘEČE U DÍTĚTE (STOCHOV) – NOVÝ PŘÍPAD
  {
    id: 'call-pediatric-seizure-01',
    callerName: 'Lucie Malá',
    callerPhone: '+420 739 123 789',
    initialCallerText:
      'Proboha pomozte mi! Můj dvouletý chlapeček má záškuby celého těla, vyvrací oči v sloup a nereaguje na mě!',
    patientAge: '2 roky',
    patientGender: 'CHILD',
    location: {
      city: 'Stochov',
      street: 'Jaroslava Šípka 340',
      exactAddress: 'Jaroslava Šípka 340, Stochov (byt č. 4)',
      landmark: 'Naproti základní škole Stochov',
      coordinates: [50.1489, 13.9621],
    },
    diagnosis: 'Febrilní křeče u batolete – tonicko-klonické záškuby, febrilie 39.8°C',
    correctPriority: 'P1',
    recommendedUnits: ['RV', 'RZP'],
    recommendedDepartment: 'JIP',
    requiresTcpr: false,
    notesForOperator:
      'Akutní křečový stav u dítěte P1. Vyžaduje klidný přístup k matce, zajištění volných dýchacích cest (poloha na boku) a vyslání lékaře.',
    initialAvailableQuestionIds: [
      'peds-loc-exact',
      'peds-loc-city',
      'peds-loc-vague',
      'peds-spoon-distract',
    ],
    allQuestions: [
      // Fáze 1: Lokalizace
      {
        id: 'peds-loc-exact',
        text: 'V jakém městě a na jaké přesné adrese se s dítětem nacházíte?',
        category: 'LOCATION',
        callerResponse:
          'Ve Stochově, ulice Jaroslava Šípka číslo 340, byt číslo 4 naproti škole!',
        revealsLocation: {
          city: 'Stochov',
          street: 'Jaroslava Šípka 340',
          exactAddress: 'Jaroslava Šípka 340, Stochov',
        },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['peds-breath-airway', 'peds-temp-check', 'peds-bath-distract'],
      },
      {
        id: 'peds-loc-city',
        text: 'V jaké obci nebo městě jste?',
        category: 'LOCATION',
        callerResponse:
          'Ve Stochově u školy!',
        revealsLocation: { city: 'Stochov' },
        quality: 'ACCEPTABLE',
        followUpQuestions: ['peds-loc-street-sub', 'peds-breath-airway'],
      },
      {
        id: 'peds-loc-street-sub',
        text: 'Jaká je ulice a číslo domu?',
        category: 'LOCATION',
        callerResponse:
          'Ulice Jaroslava Šípka 340.',
        revealsLocation: { street: 'Jaroslava Šípka 340' },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['peds-breath-airway'],
      },
      {
        id: 'peds-loc-vague',
        text: 'Kde jste?',
        category: 'LOCATION',
        callerResponse:
          'Doma v dětském pokoji, syn tady třese rukama i nohama!',
        quality: 'POOR',
        qualityPenalty: 5,
        followUpQuestions: ['peds-loc-exact'],
      },

      // Fáze 2: Dýchání a dýchací cesty
      {
        id: 'peds-breath-airway',
        text: 'Dýchá chlapeček? Položte ho na bok na měkkou podložku a sledujte, zda má volné dýchací cesty.',
        category: 'BREATHING',
        callerResponse:
          'Dýchá, ale tak trhavě a má trochu pěny u pusinky. Položila jsem ho na bok na koberec.',
        revealsConsciousness: false,
        revealsBreathing: true,
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['peds-temp-check', 'peds-seizure-duration'],
      },

      // Fáze 3: Teplota a průběh křečí
      {
        id: 'peds-temp-check',
        text: 'Měl chlapeček dnes horečku a jakou teplotu jste naměřila?',
        category: 'DETAILS',
        callerResponse:
          'Ano, měl odpoledne 39,8 °C! Dala jsem mu čípek, ale před chvílí začaly ty křeče.',
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['peds-cooling-inst'],
      },
      {
        id: 'peds-seizure-duration',
        text: 'Jak dlouho ty záškuby trvají?',
        category: 'DETAILS',
        callerResponse:
          'Trvá to asi dvě minuty, teď záškuby pomalu ustávají a je jako spící.',
        quality: 'ACCEPTABLE',
      },

      // Distraktory
      {
        id: 'peds-spoon-distract',
        text: 'Strčte mu rychle lžíci nebo prst do úst, aby si nepřekousnul jazyk!',
        category: 'DETAILS',
        callerResponse:
          'Zkusila jsem tam sáhnout, ale má pevně zaťaté zoubky a málem mi prokousnul prst!',
        quality: 'DANGEROUS',
        qualityPenalty: 20,
        isDistractor: true,
        feedbackMessage: 'Nebezpečný mýtus: Vkládání předmětů do úst při křečích láme zuby a způsobuje obstrukci dýchacích cest.',
        followUpQuestions: ['peds-breath-airway'],
      },
      {
        id: 'peds-bath-distract',
        text: 'Dejte dítě do vany se studenou ledovou vodou na rychlé sražení horečky.',
        category: 'DETAILS',
        callerResponse:
          'Do ledové vody? Vždyť by mohl dostat šok!',
        quality: 'DANGEROUS',
        qualityPenalty: 15,
        isDistractor: true,
        feedbackMessage: 'Ledová voda vyvolává periferní vazokonstrikci a třes, což stav zhoršuje. Správné jsou vlažné zábaly trupu.',
        followUpQuestions: ['peds-temp-check'],
      },
      {
        id: 'peds-cooling-inst',
        text: 'Nechte ho ležet na boku, jemně mu otírejte čelo a hrudník vlažnou plenou a nenechávejte ho samotného.',
        category: 'DETAILS',
        callerResponse:
          'Otírám ho vlažným hadříkem, dýchá klidněji a křeče ustaly.',
        quality: 'OPTIMAL',
      },
    ],
  },

  // 8. TĚŽKÝ ASTMATICKÝ ZÁCHVAT (SLANÝ) – NOVÝ PŘÍPAD
  {
    id: 'call-asthma-01',
    callerName: 'Filip Horák',
    callerPhone: '+420 774 558 912',
    initialCallerText:
      'Dobrý den, přítelkyně má těžký astmatický záchvat! Nemůže vůbec popadnout dech, jen sípe a pískají jí plíce!',
    patientAge: '24 let',
    patientGender: 'FEMALE',
    location: {
      city: 'Slaný',
      street: 'Wilsonova 560',
      exactAddress: 'Wilsonova 560, Slaný (byt v podkroví)',
      landmark: 'U městského parku',
      coordinates: [50.2312, 14.0845],
    },
    diagnosis: 'Status asthmaticus – akutní těžká dechová nedostatečnost, bronchospasmus',
    correctPriority: 'P2',
    recommendedUnits: ['RZP', 'RV'],
    recommendedDepartment: 'JIP',
    requiresTcpr: false,
    notesForOperator:
      'Naléhavá dechová tísňová situace P2. Pacientka v ortopnoické poloze, selhání inhalační úlevové léčby.',
    initialAvailableQuestionIds: [
      'asthma-loc-exact',
      'asthma-loc-city',
      'asthma-loc-vague',
      'asthma-bag-distract',
    ],
    allQuestions: [
      // Fáze 1: Lokalizace
      {
        id: 'asthma-loc-exact',
        text: 'V jakém městě a na jaké přesné adrese se nacházíte?',
        category: 'LOCATION',
        callerResponse:
          'Ve Slaném, ulice Wilsonova číslo 560, je to podkrovní byt u městského parku.',
        revealsLocation: {
          city: 'Slaný',
          street: 'Wilsonova 560',
          exactAddress: 'Wilsonova 560, Slaný (podkroví)',
        },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['asthma-breath-status', 'asthma-meds-check', 'asthma-run-distract'],
      },
      {
        id: 'asthma-loc-city',
        text: 'V jakém městě jste?',
        category: 'LOCATION',
        callerResponse:
          'Ve Slaném u parku na Wilsonově ulici.',
        revealsLocation: { city: 'Slaný', street: 'Wilsonova' },
        quality: 'ACCEPTABLE',
        followUpQuestions: ['asthma-loc-num-sub', 'asthma-breath-status'],
      },
      {
        id: 'asthma-loc-num-sub',
        text: 'Jaké je číslo popisné domu?',
        category: 'LOCATION',
        callerResponse:
          'Wilsonova číslo 560.',
        revealsLocation: { exactAddress: 'Wilsonova 560, Slaný' },
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['asthma-breath-status'],
      },
      {
        id: 'asthma-loc-vague',
        text: 'Kde jste?',
        category: 'LOCATION',
        callerResponse:
          'Doma u okna, přítelkyně tady lapá po dechu!',
        quality: 'POOR',
        qualityPenalty: 5,
        followUpQuestions: ['asthma-loc-exact'],
      },

      // Fáze 2: Zhodnocení dechu a stavu
      {
        id: 'asthma-breath-status',
        text: 'Dokáže přítelkyně mluvit v celých větách a má modrající rty nebo nehty?',
        category: 'BREATHING',
        callerResponse:
          'Nedokáže říct ani celou větu, mluví jen po jednotlivých slovech! Sedí předkloněná, opírá se o stůl a slyšitelně píská.',
        revealsConsciousness: true,
        revealsBreathing: true,
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['asthma-meds-check', 'asthma-position-inst'],
      },

      // Fáze 3: Medikace (Ventolin)
      {
        id: 'asthma-meds-check',
        text: 'Použila svůj úlevový inhalační sprej (např. Ventolin / Berodual) a kolik vdechů?',
        category: 'DETAILS',
        callerResponse:
          'Ano, vzala si Ventolin už 4x za sebou, ale vůbec jí to nezabírá a stav se zhoršuje!',
        quality: 'OPTIMAL',
        isCritical: true,
        followUpQuestions: ['asthma-position-inst'],
      },

      // Distraktory
      {
        id: 'asthma-bag-distract',
        text: 'Dejte jí dýchat do igelitového sáčku, ať se uklidní.',
        category: 'DETAILS',
        callerResponse:
          'Do sáčku? Vždyť nemá hyperventilaci, ona má zúžené průdušky a dusí se!',
        quality: 'DANGEROUS',
        qualityPenalty: 20,
        isDistractor: true,
        feedbackMessage: 'Dýchání do sáčku při těžkém astmatu vede k hypoxii a zástavě dechu.',
        followUpQuestions: ['asthma-breath-status'],
      },
      {
        id: 'asthma-run-distract',
        text: 'Ať se jde rychle proběhnout na studený vzduch na balkon.',
        category: 'DETAILS',
        callerResponse:
          'Sotva stojí na nohou, jakýkoliv pohyb ji úplně vyčerpává!',
        quality: 'DANGEROUS',
        qualityPenalty: 15,
        isDistractor: true,
        feedbackMessage: 'Fyzická námaha a chladný vzduch bronchospasmus prudce zhoršují.',
        followUpQuestions: ['asthma-breath-status'],
      },
      {
        id: 'asthma-position-inst',
        text: 'Nechte ji sedět ve vzpřímené poloze opřenou o stůl (ortopnoe), otevřete okno pro čerstvý vzduch a uvolněte oděv.',
        category: 'DETAILS',
        callerResponse:
          'Sedí u stolu opřená o lokty, otevřel jsem okno a čekáme.',
        quality: 'OPTIMAL',
      },
    ],
  },
]
