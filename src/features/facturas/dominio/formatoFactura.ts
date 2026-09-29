const GUION = '—'

/** Energía reactiva con la misma forma que `formatearEnergia` (kWh/MWh), en kVArh/MVArh. */
export function formatearEnergiaReactiva(kvarh: number | null): string {
  if (kvarh === null) return GUION
  if (kvarh >= 1_000) return `${(kvarh / 1_000).toFixed(2)} MVArh`
  return `${kvarh.toFixed(2)} kVArh`
}
