import type { Alerta } from '@/core/types/alerta'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { Planta } from '@/core/types/planta'
import { esCritica } from '@/features/telemetria/dominio/alerta'

export interface ResumenPlanta {
  id: string
  nombre: string
  /** Slug, o el id si la planta no tiene: lo que va en la URL. */
  ruta: string
  medidores: number
  enLinea: number
  alarmas: number
  criticas: number
}

/** Estado de cada planta con lo que informa la API, primero las que piden atención. */
export function resumirPlantas(
  plantas: readonly Planta[],
  dispositivos: readonly Dispositivo[],
  alertasAbiertas: readonly Alerta[],
): ResumenPlanta[] {
  return plantas
    .map((planta) => {
      const propios = dispositivos.filter((d) => d.planta_id === planta.id && d.esta_activo)
      const ids = new Set(propios.map((d) => d.id))
      const alarmas = alertasAbiertas.filter((a) => ids.has(a.dispositivo_id))
      return {
        id: planta.id,
        nombre: planta.nombre,
        ruta: planta.slug || planta.id,
        medidores: propios.length,
        enLinea: propios.filter((d) => d.estado.toLowerCase() === 'online').length,
        alarmas: alarmas.length,
        criticas: alarmas.filter((a) => esCritica(a.severidad)).length,
      }
    })
    .sort(
      (a, b) =>
        b.criticas - a.criticas ||
        b.medidores - b.enLinea - (a.medidores - a.enLinea) ||
        b.alarmas - a.alarmas ||
        a.nombre.localeCompare(b.nombre, 'es'),
    )
}
