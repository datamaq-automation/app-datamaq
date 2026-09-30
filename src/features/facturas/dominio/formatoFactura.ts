const GUION = '—'

/** Energía reactiva con la misma forma que `formatearEnergia` (kWh/MWh), en kVArh/MVArh. */
export function formatearEnergiaReactiva(kvarh: number | null): string {
  if (kvarh === null) return GUION
  if (kvarh >= 1_000)
    return `${(kvarh / 1_000).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MVArh`
  return `${kvarh.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kVArh`
}
