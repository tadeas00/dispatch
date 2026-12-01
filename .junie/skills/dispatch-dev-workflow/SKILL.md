# Dispatch Dev Workflow (ZZS 155 Dispatch Game)

Tento skill definuje standardní operační postupy, architektonické konvence, doménová pravidla a verifikační postupy pro vývoj simulátoru operačního střediska Zdravotnické záchranné služby (Linka 155).

---

## 1. Doménová pravidla ZZS (Operační řízení a medicínské postupy)

Pro maximalizaci přežití pacientů, systémovou efektivitu a věrnost reálnému provozu ZZS v ČR je nutné striktně dodržovat tyto standardy:

### A. Výjezdová stanoviště a typy posádek
- **RZP (Rychlá zdravotnická pomoc):** Řidič-záchranář + zdravotnický záchranář. Standard pro většinu primárních tísňových výzev.
- **RV (Rendez-vous):** Lékař + řidič-záchranář v malém zásahovém vozidle. Spolupracuje s posádkou RZP v setkávacím systému.
- **RLP (Rychlá lékařská pomoc):** Velká sanitka s lékařem a záchranáři (klasický velký výjezdový vůz).
- **LZS (Letecká záchranná služba):** Vrtulník (např. Kryštof 01) pro polytraumata, těžko přístupný terén a rychlé sekundární transporty do superspecializovaných center.

### B. Statusy posádek (radioprovoz ZZS)
- `STATUS_1`: Výjezd ze základny / z rajónu k události.
- `STATUS_2`: Příjezd na místo události (zahájení zásahu/ošetření).
- `STATUS_3`: Odjezd z místa do cílového zdravotnického zařízení.
- `STATUS_4`: Příjezd do nemocnice a předání pacienta na příjmu.
- `STATUS_5`: Posádka volná na základně nebo v rajónu, plně připravena k dalšímu výjezdu.
- `STATUS_6`: Mimo službu (technická závada, dekontaminace, přestávka).
- `STATUS_7`: Návrat na domovskou základnu.

### C. Směrování do nemocnic a specializovaná centra
- **Diferenciace oddělení:** Nemocnice mají oddělené kapacity:
  - `Urgentní příjem` (všeobecný příjem)
  - `Iktové centrum` (akutní cévní mozkové příhody – CMP / trombolýza / trombektomie)
  - `Kardiocentrum` (akutní koronární syndrom / AIM / PCI)
  - `Trauma centrum` (těžká polytraumata)
  - `JIP` / `ARO` / `Chirurgie` / `Interna`
- **Reálná certifikace center:** Pacient s podezřením na CMP nesmí být směrován do nemocnice bez certifikovaného Iktového centra (např. do Nemocnice Slaný nelze směrovat CMP; musí směřovat na Kladno, do Motola, ÚVN či Na Homolku).
- **Kapacitní management & STOP STAV:** Pokud je oddělení na 100 % kapacity (STOP STAV), systém musí hráče varovat a blokovat nevhodný transport, s doporučením alternativních zařízení podle dojezdového času (ETA) a vzdálenosti.

### D. Tísňové hovory a protokol TANR (T-CPR)
Při zpracování tísňové linky 155 musí dialogový strom striktně dodržovat sekvenční priority:
1. **Lokalizace na prvním místě:** Město, ulice, číslo popisné/orientační, patro, byt, orientační body.
2. **Identifikace vitálních funkcí:** Stav vědomí a kvalita dýchání (detekce lapavého dýchání / gasping = zástava oběhu).
3. **Oficiální algoritmus TANR (Telefonicky asistovaná neodkladná resuscitace):**
   - *Krok 1 (Poloha):* Položení na záda na tvrdou zem/podlahu (nikdy gauč/postel).
   - *Krok 2 (Dýchací cesty):* Mírný záklon hlavy a zvednutí brady (nikdy podkládání polštářem, nikdy vytahování jazyka prsty).
   - *Krok 3 (Pozice rukou):* Obnažení hrudníku, přiložení paty dlaně na střed hrudníku mezi prsní bradavky.
   - *Krok 4 (Komprese):* Hloubka 5–6 cm, tempo 100–120/min, propnuté lokty (spuštění metronomu).
   - *Krok 5 (Kontinuita & Reassurance):* Uklidnění při praskání žeber, nepřerušovaná masáž až do fyzického příchodu záchranářů.
4. **Eliminace distractorů:** Tvrdá penalizace za zbytečnou anamnézu u zástavy, podávání tekutin v bezvědomí, stlačování břicha nebo posílání jediného zachránce odemykat vchod.

---

## 2. Architektura kódu a struktura projektu

### A. Modulární datová vrstva (`src/data/`)
Data nesmí být monolitická. Jsou rozdělena do specializovaných souborů a reexportována přes `src/data/index.ts`:
- `basesData.ts`: Výjezdové základny s reálnými adresami a GPS souřadnicemi.
- `unitsData.ts`: Vozidla a posádky navázané na mateřské základny s výchozím `STATUS_5`.
- `callScenarios.ts`: Scénáře tísňových hovorů s větvenými stromy, validačními flagy a TANR instrukcemi.
- `mockData.ts`: Nemocnice s odděleními a incidenty (události).

### B. Stavový management (`src/store/dispatchStore.ts`)
- Globální stav je spravován přes Zustand.
- Všechny akce (přesuny, změny statusů, obsazenost lůžek, průběh hovoru) musí být deterministické a udržovat konzistenci entit.

### C. Testovací & Admin centrum (`src/components/AdminCenterModal.tsx`)
- Pro ladění a testování simulace slouží dedikovaný Admin panel.
- Zde je soustředěna simulace přetížení nemocnic (STOP STAV), manuální změny statusů vozidel, okamžitá teleportace a spouštění tísňových událostí.
- Běžné hráčské rozhraní nesmí obsahovat testovací ovládací prvky určené pro administraci.

---

## 3. Vývojový cyklus a zásady implementace

1. **Analýza požadavku:** Ověř medicínskou a operační správnost navrhované změny.
2. **Izolace a modularita:** Upravuj pouze dotčené komponenty/moduly, nevytvářej duplicitní datové struktury.
3. **Předcházení regresím:** Při úpravách typů (`src/types/dispatch.ts`) aktualizuj všechny napojené komponenty a store.
4. **Verifikace:**
   - Vždy spusť statickou analýzu: `npm run lint`
   - Vždy ověř TypeScript typy a Vite bundle: `npm run build`
   - Kód nesmí obsahovat varování ani typové chyby.
