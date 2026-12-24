import { defineStore } from 'pinia'

import {
  actualizarDispositivo,
  calibrarDispositivo,
  listarDispositivos,
  listarPlantas,
} from '@/core/services/telemetry'
import type { CalibracionMedidor, CambioCalibracion, Dispositivo } from '@/core/types/dispositivo'
import type { Planta } from '@/core/types/planta'
import { logDebug, logError, logInfo, logWarn } from '@/shared/utils/logger'

const REGEX_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Distingue un UUID (id interno de planta) de un slug legible en la URL. */
export function esUuid(valor: string): boolean {
  return REGEX_UUID.test(valor)
}

export const useDispositivosStore = defineStore('dispositivos', {
  state: () => ({
    catalogo: [] as Dispositivo[],
    /**
     * Planta con la que se pidió el catálogo (`null` = toda la organización). Las vistas con
     * `:plantaId` no reconcilian la selección contra un catálogo de otra planta.
     */
    plantaCatalogo: null as string | null,
    plantas: [] as Planta[],
    /**
     * `cargarPlantas()` ya terminó (con o sin error). El guard del router espera al catálogo solo
     * una vez para resolver un slug en la URL (`specs/done/slug-planta-entrada-en-frio.md`).
     */
    plantasCargadas: false,
    seleccionadoId: null as string | null,
    cargando: false,
    error: null as string | null,
  }),
  getters: {
    seleccionado: (state): Dispositivo | null =>
      state.catalogo.find((d) => d.id === state.seleccionadoId) ?? null,
    /** Dado de baja según el catálogo cargado. Si el equipo no está ahí, no se afirma nada. */
    esInactivo:
      (state) =>
      (id: string): boolean =>
        state.catalogo.find((d) => d.id === id)?.esta_activo === false,
    /**
     * Resuelve `:plantaId` de la ruta (slug o UUID, `specs/done/slugs-legibles-en-url.md`) a la planta
     * real usando el catálogo ya cargado. El slug es único por organización, no global: si el
     * catálogo trae plantas de más de una organización (superadmin, `SelectorPlanta.vue`) y dos
     * comparten slug, se toma la primera y se loguea — caso extremo que no bloquea la resolución.
     */
    plantaPorSlugOId:
      (state) =>
      (valor: string): Planta | null => {
        if (esUuid(valor)) return state.plantas.find((p) => p.id === valor) ?? null
        const coincidencias = state.plantas.filter((p) => p.slug === valor)
        if (coincidencias.length > 1) {
          logWarn('plantas:slug_ambiguo', { slug: valor, cantidad: coincidencias.length })
        }
        return coincidencias[0] ?? null
      },
  },
  actions: {
    async cargarCatalogo(plantaId?: string): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.catalogo = await listarDispositivos(plantaId)
        this.plantaCatalogo = plantaId ?? null
        const seleccionadoValido = this.catalogo.some((d) => d.id === this.seleccionadoId)
        if (!seleccionadoValido) {
          this.seleccionadoId = this.catalogo[0]?.id ?? null
        }
        logDebug('dispositivos:catalogo_cargado', {
          total: this.catalogo.length,
          dispositivos: this.catalogo.map((d) => ({
            id: d.id,
            uid: d.device_uid,
            nombre: d.nombre,
          })),
        })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar dispositivos'
        logError('dispositivos:error_cargar_catalogo', { error: this.error })
      } finally {
        this.cargando = false
      }
    },
    seleccionar(id: string): void {
      this.seleccionadoId = id
    },
    deseleccionarSiInvalido(deviceId: string): void {
      if (this.seleccionadoId === deviceId) {
        this.seleccionadoId = null
        logInfo('dispositivos:deseleccionado_invalido', { id: deviceId })
      }
    },
    async cargarPlantas(organizacionId?: string): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.plantas = await listarPlantas(organizacionId)
        logDebug('dispositivos:plantas_cargadas', { cantidad: this.plantas.length })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar plantas'
        logError('dispositivos:error_cargar_plantas', { error: this.error })
      } finally {
        this.cargando = false
        this.plantasCargadas = true
      }
    },
    async actualizarConfiguracion(id: string, cambios: Partial<Dispositivo>): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        const actualizado = await actualizarDispositivo(id, cambios)
        const index = this.catalogo.findIndex((d) => d.id === id)
        if (index !== -1) {
          // Esta respuesta no trae la calibración guardada en la base: se conserva la que ya teníamos.
          const { invertido, orden_fases } = this.catalogo[index]!
          this.catalogo[index] = { ...actualizado, invertido, orden_fases }
        }
        logDebug('dispositivos:configuracion_actualizada', { id, cambios })
      } catch (e) {
        // No va a `this.error`: lo muestra el formulario, que sigue abierto.
        logError('dispositivos:error_actualizar_configuracion', {
          id,
          error: e instanceof Error ? e.message : String(e),
        })
        throw e
      } finally {
        this.cargando = false
      }
    },
    /** Inversión y orden de fases, con motivo (queda auditado). Devuelve lo que confirmó el servidor. */
    async calibrar(id: string, cambio: CambioCalibracion): Promise<CalibracionMedidor> {
      try {
        const calibracion = await calibrarDispositivo(id, cambio)
        this.catalogo = this.catalogo.map((d) => (d.id === id ? { ...d, ...calibracion } : d))
        return calibracion
      } catch (e) {
        logError('dispositivos:error_calibrar', {
          id,
          error: e instanceof Error ? e.message : String(e),
        })
        throw e
      }
    },
  },
})
