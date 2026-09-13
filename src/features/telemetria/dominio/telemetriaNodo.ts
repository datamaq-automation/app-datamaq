/**
 * Adapta la telemetría agregada de un nodo unifilar (`NodoResumen*`, ver
 * `core/schemas/plantaUnifilar.ts`) a la forma `LecturaConOrigen` que ya consumen los
 * componentes de gráfico (`PowerChart.vue`), para no duplicar la lógica de escalas, zoom y
 * hover por una magnitud que en el fondo es la misma: potencia en el tiempo.
 *
 * Un nodo agregado no tiene desglose por fase R/S/T (es la suma de dispositivos distintos, no
 * la lectura trifásica de un único medidor) — las fases quedan explícitamente vacías, y
 * `PowerChart` debe montarse con `sinFases` para no ofrecer botones que no significan nada acá.
 *
 * `factor_potencia_total` queda `null` a propósito: `factor_desplazamiento_total` del nodo NO es
 * un factor de potencia real (es cos φ recompuesto de P y Q sumados, sin distorsión armónica) y
 * no debe filtrarse hacia componentes que lo tratarían como si lo fuera.
 */
import type { NodoResumenHistoricoItem } from '@/core/types/plantaUnifilar'
import type { MedicionFase } from '@/core/types/telemetria'
import type { LecturaConOrigen } from '@/features/telemetria/dominio/ventanaTelemetria'

const FASE_NO_APLICA: MedicionFase = {
  voltage_V: null,
  current_A: null,
  net_active_power_W: null,
  net_reactive_power_VAR: null,
  net_apparent_power_VA: null,
  power_factor: null,
}

export function nodoHistoricoALectura(
  item: NodoResumenHistoricoItem,
  nodoId: string,
): LecturaConOrigen {
  return {
    dispositivo_id: nodoId,
    registrado_en: item.momento,
    fase_r: FASE_NO_APLICA,
    fase_s: FASE_NO_APLICA,
    fase_t: FASE_NO_APLICA,
    potencia_activa_total_W: item.potencia_activa_total_w,
    potencia_reactiva_total_VAR: item.potencia_reactiva_total_var,
    potencia_aparente_total_VA: item.potencia_aparente_total_va,
    factor_potencia_total: null,
    analitica: null,
  }
}

export function nodoHistoricoALecturas(
  items: NodoResumenHistoricoItem[],
  nodoId: string,
): LecturaConOrigen[] {
  return items.map((item) => nodoHistoricoALectura(item, nodoId))
}
