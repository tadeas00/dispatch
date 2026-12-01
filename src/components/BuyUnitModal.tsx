import React, { useState } from 'react'
import {
  X,
  Truck,
  Plus,
  Trash2,
  DollarSign,
  CheckCircle2,
  AlertTriangle,
  Building2,
} from 'lucide-react'
import { useDispatchStore } from '../store/dispatchStore'
import { VEHICLE_PRICES, VehicleStatus } from '../types/dispatch'

export const BuyUnitModal: React.FC = () => {
  const buyUnitModalBaseId = useDispatchStore((state) => state.buyUnitModalBaseId)
  const closeBuyUnitModal = useDispatchStore((state) => state.closeBuyUnitModal)
  const bases = useDispatchStore((state) => state.bases)
  const units = useDispatchStore((state) => state.units)
  const budget = useDispatchStore((state) => state.budget)
  const buyUnit = useDispatchStore((state) => state.buyUnit)
  const sellUnit = useDispatchStore((state) => state.sellUnit)

  const [notification, setNotification] = useState<{
    message: string
    isSuccess: boolean
  } | null>(null)

  if (!buyUnitModalBaseId) return null

  const targetBase = bases.find((b) => b.id === buyUnitModalBaseId)
  if (!targetBase) return null

  const baseUnits = units.filter(
    (u) => u.homeBaseId === targetBase.id || u.homeBase === targetBase.name,
  )

  const rzpUnits = baseUnits.filter((u) => u.type === 'RZP')
  const rvUnits = baseUnits.filter((u) => u.type === 'RV')

  const rzpCount = rzpUnits.length
  const rvCount = rvUnits.length

  const maxRzp = targetBase.maxSlots.RZP
  const maxRv = targetBase.maxSlots.RV

  const canBuyRzp = rzpCount < maxRzp && budget >= VEHICLE_PRICES.RZP
  const canBuyRv = rvCount < maxRv && budget >= VEHICLE_PRICES.RV

  const handleBuy = (type: 'RZP' | 'RV') => {
    const res = buyUnit(targetBase.id, type)
    setNotification({
      message: res.message,
      isSuccess: res.success,
    })
    setTimeout(() => {
      setNotification(null)
    }, 4000)
  }

  const handleSell = (unitId: string) => {
    const res = sellUnit(unitId)
    setNotification({
      message: res.message,
      isSuccess: res.success,
    })
    setTimeout(() => {
      setNotification(null)
    }, 4000)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl flex flex-col shadow-2xl overflow-hidden text-slate-100">
        {/* Horní záhlaví modálu */}
        <div className="p-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-600/20 border border-purple-500/40 text-purple-400">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">
                Správa vozového parku: {targetBase.name}
              </h2>
              <p className="text-xs text-slate-400">
                {targetBase.district} • {targetBase.address}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Zobrazení rozpočtu */}
            <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-xl border border-emerald-500/40">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <div className="text-right">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Rozpočet</div>
                <div className="text-xs font-mono font-bold text-emerald-300">
                  {budget.toLocaleString('cs-CZ')} Kč
                </div>
              </div>
            </div>

            <button
              onClick={closeBuyUnitModal}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer border border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Notifikace */}
        {notification && (
          <div
            className={`p-3 text-xs font-bold border-b flex items-center justify-between animate-in slide-in-from-top duration-200 ${
              notification.isSuccess
                ? 'bg-emerald-950/90 border-emerald-600 text-emerald-200'
                : 'bg-red-950/90 border-red-600 text-red-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.isSuccess ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              )}
              <span>{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-xs underline cursor-pointer text-slate-300 hover:text-white"
            >
              Zavřít
            </button>
          </div>
        )}

        <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Sekce: Nákup nového vozidla do volného slotu */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <span>🛒</span>
              <span>Dokoupit novou posádku k základně</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Karta RZP */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-blue-300 flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-blue-400" />
                      Sanitní vůz RZP
                    </span>
                    <span
                      className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                        rzpCount >= maxRzp
                          ? 'bg-red-950 text-red-400 border border-red-800'
                          : 'bg-blue-950 text-blue-300 border border-blue-800'
                      }`}
                    >
                      {rzpCount} / {maxRzp} slotů
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Rychlá zdravotnická pomoc (Záchranář + Řidič). Zajišťuje ošetření a transport pacienta.
                  </p>
                  <div className="text-xs font-mono text-amber-300 font-bold">
                    Cena: {VEHICLE_PRICES.RZP.toLocaleString('cs-CZ')} Kč
                  </div>
                </div>

                <button
                  onClick={() => handleBuy('RZP')}
                  disabled={!canBuyRzp}
                  className={`w-full py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    canBuyRzp
                      ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-900/40 active:scale-95'
                      : 'bg-slate-800 text-slate-500 border border-slate-700/60 cursor-not-allowed opacity-60'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {rzpCount >= maxRzp
                      ? 'Kapacita RZP naplněna'
                      : budget < VEHICLE_PRICES.RZP
                        ? 'Nedostatek financí'
                        : `Koupit RZP (${VEHICLE_PRICES.RZP.toLocaleString('cs-CZ')} Kč)`}
                  </span>
                </button>
              </div>

              {/* Karta RV */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-purple-300 flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-purple-400" />
                      Lékařský vůz Rendez-Vous (RV)
                    </span>
                    <span
                      className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                        rvCount >= maxRv
                          ? 'bg-red-950 text-red-400 border border-red-800'
                          : 'bg-purple-950 text-purple-300 border border-purple-800'
                      }`}
                    >
                      {rvCount} / {maxRv} slotů
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Osobní vůz lékaře ZZS. Rychlý dojezd k závažným stavům (P1), intubace, medikace. Netransportuje.
                  </p>
                  <div className="text-xs font-mono text-amber-300 font-bold">
                    Cena: {VEHICLE_PRICES.RV.toLocaleString('cs-CZ')} Kč
                  </div>
                </div>

                <button
                  onClick={() => handleBuy('RV')}
                  disabled={!canBuyRv}
                  className={`w-full py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    canBuyRv
                      ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-900/40 active:scale-95'
                      : 'bg-slate-800 text-slate-500 border border-slate-700/60 cursor-not-allowed opacity-60'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {rvCount >= maxRv
                      ? 'Kapacita RV naplněna'
                      : budget < VEHICLE_PRICES.RV
                        ? 'Nedostatek financí'
                        : `Koupit RV (${VEHICLE_PRICES.RV.toLocaleString('cs-CZ')} Kč)`}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Sekce: Seznam aktuálních vozidel na základně */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
              <span>Aktuální posádky na základně ({baseUnits.length})</span>
              <span className="text-[11px] text-slate-400 font-normal">
                Celková kapacita: {maxRzp + maxRv} vozidel
              </span>
            </h3>

            {baseUnits.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800 text-center text-xs text-slate-400">
                Na této základně nejsou žádná vozidla.
              </div>
            ) : (
              <div className="space-y-1.5">
                {baseUnits.map((unit) => {
                  const isAvailable = unit.status === VehicleStatus.STATUS_5
                  const refund = Math.round(VEHICLE_PRICES[unit.type] * 0.6)

                  return (
                    <div
                      key={unit.id}
                      className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] border ${
                            unit.type === 'RV'
                              ? 'bg-purple-950 text-purple-300 border-purple-700'
                              : 'bg-blue-950 text-blue-300 border-blue-700'
                          }`}
                        >
                          {unit.type}
                        </span>
                        <div>
                          <div className="font-bold text-white">{unit.name}</div>
                          <div className="text-[11px] text-slate-400">
                            Stav: <span className="font-mono text-cyan-300">{unit.status}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isAvailable && (
                          <button
                            onClick={() => handleSell(unit.id)}
                            title={`Vyřadit vozidlo a získat zpět 60 % (${refund.toLocaleString('cs-CZ')} Kč)`}
                            className="px-2.5 py-1 rounded-lg bg-red-950/80 hover:bg-red-900 border border-red-700/80 text-red-300 text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Odprodat (+{refund.toLocaleString('cs-CZ')} Kč)</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Spodní lišta */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-end">
          <button
            onClick={closeBuyUnitModal}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer border border-slate-700"
          >
            Hotovo
          </button>
        </div>
      </div>
    </div>
  )
}
