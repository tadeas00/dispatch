import React, { useState, useMemo } from 'react'
import {
  X,
  Building2,
  Search,
  CheckCircle2,
  DollarSign,
  Truck,
  MapPin,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { useDispatchStore } from '../store/dispatchStore'
import { mockBases } from '../data/basesData'
import type { Base } from '../types/dispatch'

export const BuyBaseModal: React.FC = () => {
  const isBuyBaseModalOpen = useDispatchStore((state) => state.isBuyBaseModalOpen)
  const setBuyBaseModalOpen = useDispatchStore((state) => state.setBuyBaseModalOpen)
  const ownedBases = useDispatchStore((state) => state.bases)
  const budget = useDispatchStore((state) => state.budget)
  const buyBase = useDispatchStore((state) => state.buyBase)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDistrict, setSelectedDistrict] = useState<string>('ALL')
  const [purchaseStatus, setPurchaseStatus] = useState<{
    message: string
    isSuccess: boolean
  } | null>(null)

  // Unikátní seznam okresů
  const districts = useMemo(() => {
    const list = Array.from(
      new Set(mockBases.map((b) => b.district).filter(Boolean) as string[]),
    )
    return ['ALL', ...list]
  }, [])

  // Filtrovaný seznam základen
  const filteredBases = useMemo(() => {
    return mockBases.filter((b) => {
      const matchesSearch =
        b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (b.address && b.address.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (b.district && b.district.toLowerCase().includes(searchQuery.toLowerCase()))

      const matchesDistrict =
        selectedDistrict === 'ALL' || b.district === selectedDistrict

      return matchesSearch && matchesDistrict
    })
  }, [searchQuery, selectedDistrict])

  if (!isBuyBaseModalOpen) return null

  const handleBuy = (base: Base) => {
    const result = buyBase(base.id)
    setPurchaseStatus({
      message: result.message,
      isSuccess: result.success,
    })
    setTimeout(() => {
      setPurchaseStatus(null)
    }, 4000)
  }

  const ownedCount = ownedBases.length
  const totalCount = mockBases.length

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-5xl h-[88vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        {/* Horní záhlaví modálu */}
        <div className="p-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-400">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Katalog výjezdových základen ZZS
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-700/60 font-mono font-bold">
                  Vlastněno: {ownedCount} / {totalCount}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Rozšiřte pokrytí Středočeského kraje a zkraťte dojezdové časy posádek k tísňovým výjezdům.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Zobrazení rozpočtu */}
            <div className="flex items-center gap-2 bg-slate-900 px-3.5 py-1.5 rounded-xl border border-emerald-500/40 shadow-inner">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <div className="text-right">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Váš rozpočet</div>
                <div className="text-sm font-mono font-black text-emerald-300">
                  {budget.toLocaleString('cs-CZ')} Kč
                </div>
              </div>
            </div>

            <button
              onClick={() => setBuyBaseModalOpen(false)}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer border border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Notifikace o nákupu */}
        {purchaseStatus && (
          <div
            className={`p-3 text-xs font-bold border-b flex items-center justify-between animate-in slide-in-from-top duration-200 ${
              purchaseStatus.isSuccess
                ? 'bg-emerald-950/90 border-emerald-600 text-emerald-200'
                : 'bg-red-950/90 border-red-600 text-red-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {purchaseStatus.isSuccess ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
              )}
              <span>{purchaseStatus.message}</span>
            </div>
            <button
              onClick={() => setPurchaseStatus(null)}
              className="text-xs underline cursor-pointer text-slate-300 hover:text-white"
            >
              Zavřít
            </button>
          </div>
        )}

        {/* Ovládací lišta: Hledání a filtry okresů */}
        <div className="p-3 bg-slate-950/50 border-b border-slate-800 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Hledat základnu, město nebo adresu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Filtr okresů */}
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
              Okres:
            </span>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d === 'ALL' ? 'Všechny okresy a rajóny' : d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Seznam základen - grid karet */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredBases.map((base) => {
            const isOwned = ownedBases.some((b) => b.id === base.id)
            const canAfford = budget >= base.price

            return (
              <div
                key={base.id}
                className={`flex flex-col justify-between p-3.5 rounded-xl border transition-all ${
                  isOwned
                    ? 'bg-emerald-950/20 border-emerald-500/40 shadow-sm shadow-emerald-950/50'
                    : canAfford
                      ? 'bg-slate-950/70 border-slate-800 hover:border-blue-500/60 hover:bg-slate-950'
                      : 'bg-slate-950/40 border-slate-800/60 opacity-80'
                }`}
              >
                <div className="space-y-2">
                  {/* Horní řádek karty */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
                        {base.district || 'Středočeský kraj'}
                      </span>
                      <h3 className="text-sm font-bold text-white mt-1 leading-snug">
                        {base.name}
                      </h3>
                    </div>

                    {isOwned ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-900/60 border border-emerald-500 text-emerald-300 shrink-0">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        Vlastněno
                      </span>
                    ) : (
                      <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-lg bg-slate-800 text-amber-300 border border-slate-700 shrink-0">
                        {base.price.toLocaleString('cs-CZ')} Kč
                      </span>
                    )}
                  </div>

                  {/* Adresa */}
                  {base.address && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{base.address}</span>
                    </div>
                  )}

                  {/* Popis základny */}
                  {base.description && (
                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                      {base.description}
                    </p>
                  )}

                  {/* Kapacita parkovacích stání (Sloty) */}
                  <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                      <span>Parkovací kapacita (Sloty)</span>
                      <span className="font-mono text-cyan-400">
                        {base.maxSlots.RZP + base.maxSlots.RV + (base.maxSlots.LZS || 0)} stání
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      {base.maxSlots.RZP > 0 && (
                        <div className="flex items-center gap-1 text-blue-300">
                          <Truck className="w-3 h-3 text-blue-400" />
                          <span className="font-semibold">{base.maxSlots.RZP}x</span>
                          <span className="text-[10px] text-slate-400 font-mono">RZP</span>
                        </div>
                      )}
                      {base.maxSlots.RV > 0 && (
                        <div className="flex items-center gap-1 text-purple-300">
                          <Truck className="w-3 h-3 text-purple-400" />
                          <span className="font-semibold">{base.maxSlots.RV}x</span>
                          <span className="text-[10px] text-slate-400 font-mono">RV (Lékař)</span>
                        </div>
                      )}
                      {base.maxSlots.LZS && base.maxSlots.LZS > 0 && (
                        <div className="flex items-center gap-1 text-amber-300">
                          <span className="font-semibold">{base.maxSlots.LZS}x</span>
                          <span className="text-[10px] text-slate-400 font-mono">LZS Vrtulník</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Spodní tlačítko akce */}
                <div className="pt-3 mt-2 border-t border-slate-800/80">
                  {isOwned ? (
                    <div className="text-center py-1.5 text-xs text-emerald-400 font-medium">
                      Základna je v provozu
                    </div>
                  ) : (
                    <button
                      onClick={() => handleBuy(base)}
                      disabled={!canAfford}
                      className={`w-full py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        canAfford
                          ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/40 active:scale-95'
                          : 'bg-slate-800 text-slate-500 border border-slate-700/60 cursor-not-allowed opacity-60'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {canAfford
                          ? `Koupit základnu (${base.price.toLocaleString('cs-CZ')} Kč)`
                          : `Nedostatek financí (${base.price.toLocaleString('cs-CZ')} Kč)`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Spodní lišta modálu s nápovědou */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span>💡</span>
            <span>
              Po zakoupení nové výjezdové základny obdržíte ihned výchozí posádku <strong>1x RZP</strong> a začnou se generovat výjezdy v jejím spádovém rajónu.
            </span>
          </div>
          <button
            onClick={() => setBuyBaseModalOpen(false)}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer border border-slate-700"
          >
            Zavřít katalog
          </button>
        </div>
      </div>
    </div>
  )
}
