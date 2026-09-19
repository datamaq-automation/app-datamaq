<script setup lang="ts">
import { computed, ref } from 'vue'

import type { Dispositivo } from '@/core/types/dispositivo'
import type { AreaPlanta } from '@/core/types/plantaAreas'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'

const props = withDefaults(
  defineProps<{
    dispositivos: Dispositivo[]
    seleccionadoId: string | null
    areas: AreaPlanta[]
    nodos: NodoUnifilar[]
    /** Nodo agregado seleccionado (telemetría por nodo), si el usuario eligió uno en vez de un dispositivo. */
    nodoSeleccionadoId?: string | null
    /** La jerarquía (zonas + alimentadores) está resolviéndose. */
    cargando?: boolean
    /** Error de carga de la jerarquía; tiene prioridad sobre `cargando`. */
    error?: string | null
    /** La organización del usuario aún no tiene ninguna planta configurada en backend. */
    sinPlantasConfiguradas?: boolean
    /**
     * El host atiende `seleccionar-nodo`. Sin esta declaración los chips de total agregado no se
     * renderizan: un control que el host no puede atender no debe existir (H-9 de la auditoría).
     */
    permiteNodoAgregado?: boolean
  }>(),
  {
    nodoSeleccionadoId: null,
    cargando: false,
    error: null,
    sinPlantasConfiguradas: false,
    permiteNodoAgregado: false,
  },
)

const emit = defineEmits<{
  (e: 'seleccionar', id: string): void
  /** El usuario eligió ver la telemetría agregada de un nodo (suma de sus dispositivos), no un dispositivo puntual. */
  (e: 'seleccionar-nodo', nodoId: string): void
  /** El usuario pidió reintentar la carga de la jerarquía tras un error. */
  (e: 'reintentar'): void
}>()

const SIN_ASIGNAR = '__sin_asignar__'

interface AreaConDispositivos {
  id: string
  nombre: string
  dispositivos: Dispositivo[]
  lineasCount?: number
}

interface AlimentadorConDispositivos {
  id: string
  nombre: string
  tipo: string
  nivelTension: 'MT' | 'BT' | null
  dispositivos: Dispositivo[]
}

/**
 * Icono provisional por `NodoUnifilar.tipo` — vocabulario cerrado de 5 valores confirmado por
 * backend (`acometida`/`transformador`/`tgbt`/`seccional`/`carga`, validado por Pydantic, sin
 * "banco de capacitores" hoy). Placeholder de emoji hasta que se decida un sistema de íconos real
 * (ver duda en la spec del rediseño) — no representa una convención normativa (IEC 60617), es
 * solo distinción visual rápida.
 */
function iconoTipoNodo(tipo: string): string {
  switch (tipo) {
    case 'acometida':
      return '🔺'
    case 'transformador':
      return '⚡'
    case 'tgbt':
      return '🔌'
    case 'seccional':
      return '➡️'
    default:
      return '📍'
  }
}

function dispositivosDeArea(areaId: string): Dispositivo[] {
  if (areaId === SIN_ASIGNAR) {
    const idsConocidos = new Set(props.areas.map((a) => a.area_id))
    return props.dispositivos.filter((d) => !d.area_id || !idsConocidos.has(d.area_id))
  }
  return props.dispositivos.filter((d) => d.area_id === areaId)
}

const areasConDispositivos = computed<AreaConDispositivos[]>(() => {
  const resultado: AreaConDispositivos[] = props.areas.map((a) => ({
    id: a.area_id,
    nombre: a.nombre,
    dispositivos: dispositivosDeArea(a.area_id),
    lineasCount: a.lineas_count || a.lineas?.length || 0,
  }))
  const sinAsignar = dispositivosDeArea(SIN_ASIGNAR)
  if (sinAsignar.length > 0) {
    resultado.push({
      id: SIN_ASIGNAR,
      nombre: 'Sin zona asignada',
      dispositivos: sinAsignar,
      lineasCount: 0,
    })
  }
  return resultado
})

function nombreNodo(nodoId: string): string {
  return props.nodos.find((n) => n.id === nodoId)?.nombre ?? nodoId
}

function tipoNodo(nodoId: string): string {
  return props.nodos.find((n) => n.id === nodoId)?.tipo ?? 'desconocido'
}

function nivelTensionNodo(nodoId: string): 'MT' | 'BT' | null {
  return props.nodos.find((n) => n.id === nodoId)?.nivel_tension ?? null
}

/**
 * Un `Dispositivo.nodo_unifilar_id` puede apuntar a un nodo que no pertenece a la jerarquía
 * cargada (ej. equipo de otra planta agrupado igual en "Sin zona asignada") — ahí `tipoNodo`/
 * `nivelTensionNodo` caen a su fallback y pedir `/resumen` de ese id 404ea contra el backend.
 * "Σ Ver total agregado" solo tiene sentido ofrecerlo para un nodo que sí existe acá.
 */
function existeNodoReal(nodoId: string): boolean {
  return props.nodos.some((n) => n.id === nodoId)
}

/** Pluralización del conteo de equipos: "1 dispositivo" / "N dispositivos". */
function etiquetaDispositivos(cantidad: number): string {
  return `${cantidad} ${cantidad === 1 ? 'dispositivo' : 'dispositivos'}`
}

/** Id estable del subárbol de una zona, para el `aria-controls` del botón que lo expande. */
function idSubarbolArea(areaId: string): string {
  return `arbol-area-${areaId}`
}

function alimentadoresDeArea(area: AreaConDispositivos): AlimentadorConDispositivos[] {
  const grupos = new Map<string, Dispositivo[]>()
  for (const d of area.dispositivos) {
    const clave = d.nodo_unifilar_id ?? SIN_ASIGNAR
    const lista = grupos.get(clave) ?? []
    lista.push(d)
    grupos.set(clave, lista)
  }
  return Array.from(grupos.entries()).map(([nodoId, dispositivos]) => ({
    id: nodoId,
    nombre: nodoId === SIN_ASIGNAR ? 'Sin alimentador asignado' : nombreNodo(nodoId),
    tipo: nodoId === SIN_ASIGNAR ? 'desconocido' : tipoNodo(nodoId),
    nivelTension: nodoId === SIN_ASIGNAR ? null : nivelTensionNodo(nodoId),
    dispositivos,
  }))
}

/** True si el dispositivo o el nodo agregado seleccionados actualmente caen dentro de esta área. */
function areaContieneSeleccion(area: AreaConDispositivos): boolean {
  if (area.dispositivos.some((d) => d.id === props.seleccionadoId)) return true
  if (!props.nodoSeleccionadoId) return false
  return alimentadoresDeArea(area).some((al) => al.id === props.nodoSeleccionadoId)
}

/** True si el dispositivo o el nodo agregado seleccionados actualmente caen dentro de este alimentador. */
function alimentadorContieneSeleccion(alimentador: AlimentadorConDispositivos): boolean {
  if (alimentador.id === props.nodoSeleccionadoId) return true
  return alimentador.dispositivos.some((d) => d.id === props.seleccionadoId)
}

// --- Drill-down (mobile): un nivel a la vez, con breadcrumb para volver ---
const areaActual = ref<AreaConDispositivos | null>(null)
const alimentadorActual = ref<AlimentadorConDispositivos | null>(null)

const alimentadoresDeAreaActual = computed<AlimentadorConDispositivos[]>(() =>
  areaActual.value ? alimentadoresDeArea(areaActual.value) : [],
)

/**
 * Alimentador que la miga de pan debe mostrar: el elegido explícitamente, o —cuando el área
 * tiene un solo alimentador y `nivelActual` se lo salteó (ver más abajo)— ese único alimentador,
 * para no ocultar un paso de la jerarquía que en los hechos sí se recorrió.
 */
const alimentadorEfectivo = computed<AlimentadorConDispositivos | null>(
  () =>
    alimentadorActual.value ??
    (alimentadoresDeAreaActual.value.length === 1 ? alimentadoresDeAreaActual.value[0]! : null),
)

const nivelActual = computed<'areas' | 'alimentadores' | 'dispositivos'>(() => {
  if (alimentadorActual.value) return 'dispositivos'
  if (areaActual.value) {
    return alimentadoresDeAreaActual.value.length === 1 ? 'dispositivos' : 'alimentadores'
  }
  return 'areas'
})

const dispositivosNivelActual = computed<Dispositivo[]>(() => {
  if (alimentadorActual.value) return alimentadorActual.value.dispositivos
  if (areaActual.value && alimentadoresDeAreaActual.value.length === 1) {
    return alimentadoresDeAreaActual.value[0]?.dispositivos ?? []
  }
  return []
})

function irAArea(area: AreaConDispositivos): void {
  areaActual.value = area
  alimentadorActual.value = null
}

function irAAlimentador(alimentador: AlimentadorConDispositivos): void {
  alimentadorActual.value = alimentador
}

function volver(): void {
  if (alimentadorActual.value) {
    alimentadorActual.value = null
  } else {
    areaActual.value = null
  }
}

function elegirDispositivo(d: Dispositivo): void {
  emit('seleccionar', d.id)
}

function elegirNodo(nodoId: string): void {
  emit('seleccionar-nodo', nodoId)
}

// --- Árbol (desktop): todo visible, con expand/collapse por área ---
const areasExpandidas = ref(new Set<string>())

function alternarArea(areaId: string): void {
  const set = areasExpandidas.value
  if (set.has(areaId)) set.delete(areaId)
  else set.add(areaId)
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <h2 class="text-sm font-semibold text-dm-text-muted">Qué estás viendo</h2>

    <!-- Estado vacío asistido: la organización aún no tiene plantas dadas de alta -->
    <div
      v-if="sinPlantasConfiguradas"
      data-test="sin-plantas-configuradas"
      class="flex flex-col items-center justify-center gap-2 rounded-xl border border-dm-border bg-dm-surface-1/40 px-4 py-6 text-center"
    >
      <span class="text-2xl" aria-hidden="true">🏭</span>
      <p class="text-xs font-semibold text-dm-text-0">
        Tu organización aún no tiene plantas configuradas
      </p>
      <p class="max-w-xs text-xs text-dm-text-muted">
        Aún no se ha dado de alta ninguna planta de telemetría para tu cuenta. Comunicate con el
        administrador de DataMaq para vincular tus medidores y comenzar el monitoreo.
      </p>
    </div>

    <!-- Error de carga: tiene prioridad sobre el estado de carga (el error explica por qué no hay datos) -->
    <div
      v-else-if="error"
      data-test="error-jerarquia"
      role="alert"
      class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-3 py-2 text-xs text-dm-danger"
    >
      <span class="flex items-center gap-1.5">
        <span aria-hidden="true">⚠️</span>
        <span>{{ error }}</span>
      </span>
      <button
        type="button"
        data-test="btn-reintentar-jerarquia"
        class="touch-manipulation cursor-pointer rounded-lg border border-dm-danger/40 bg-dm-danger/20 px-2.5 py-1 text-xs font-semibold text-dm-danger transition hover:bg-dm-danger/30 active:scale-95"
        @click="emit('reintentar')"
      >
        Reintentar
      </button>
    </div>

    <!-- Carga de la jerarquía: la tarjeta ya no se ve vacía mientras se resuelven las zonas -->
    <div
      v-else-if="cargando"
      data-test="cargando-jerarquia"
      role="status"
      class="flex flex-col gap-2"
    >
      <span class="sr-only">Cargando zonas y alimentadores…</span>
      <div
        v-for="fila in 3"
        :key="fila"
        aria-hidden="true"
        class="h-9 animate-pulse rounded-xl bg-dm-surface-1/60"
      />
    </div>

    <!-- Sin equipos en el catálogo -->
    <p
      v-else-if="dispositivos.length === 0"
      data-test="sin-dispositivos"
      class="text-sm text-dm-text-muted"
    >
      No hay equipos disponibles para esta planta.
    </p>

    <template v-else>
      <!-- Drill-down: mobile y tablet -->
      <div class="flex flex-col gap-2 lg:hidden">
        <nav
          v-if="areaActual"
          class="flex items-center gap-1 text-xs text-dm-text-muted"
          aria-label="Miga de pan"
        >
          <button type="button" class="touch-manipulation underline" @click="volver">
            {{ alimentadorEfectivo ? areaActual.nombre : 'Zonas' }}
          </button>
          <span aria-hidden="true">›</span>
          <span class="text-dm-text-0">{{
            alimentadorEfectivo ? alimentadorEfectivo.nombre : areaActual.nombre
          }}</span>
        </nav>

        <div v-if="nivelActual === 'areas'" class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            v-for="area in areasConDispositivos"
            :key="area.id"
            type="button"
            data-test="btn-area"
            class="touch-manipulation rounded-xl border px-3 py-3 text-left text-sm transition active:scale-95"
            :class="
              areaContieneSeleccion(area)
                ? 'border-dm-primary bg-dm-primary/10 text-dm-text-0'
                : 'border-dm-text-0/10 bg-dm-surface-1/40 text-dm-text-0 hover:border-dm-primary/40 hover:bg-dm-surface-1/60'
            "
            :aria-current="areaContieneSeleccion(area) ? 'true' : undefined"
            @click="irAArea(area)"
          >
            <span class="flex items-center gap-1 font-semibold">
              <span v-if="areaContieneSeleccion(area)" aria-hidden="true">✓</span>
              <span>{{ area.nombre }}</span>
            </span>
            <span class="block text-xs text-dm-text-muted">
              {{ etiquetaDispositivos(area.dispositivos.length) }}
            </span>
          </button>
        </div>

        <div v-else-if="nivelActual === 'alimentadores'" class="grid grid-cols-2 gap-2">
          <div
            v-for="alimentador in alimentadoresDeAreaActual"
            :key="alimentador.id"
            class="flex flex-col overflow-hidden rounded-xl border"
            :class="
              alimentadorContieneSeleccion(alimentador)
                ? 'border-dm-primary bg-dm-primary/10'
                : 'border-dm-text-0/10 bg-dm-surface-1/40'
            "
          >
            <button
              type="button"
              data-test="btn-alimentador"
              class="touch-manipulation px-3 py-3 text-left text-sm text-dm-text-0 transition hover:bg-dm-surface-1/60 active:scale-95"
              :aria-current="alimentadorContieneSeleccion(alimentador) ? 'true' : undefined"
              @click="irAAlimentador(alimentador)"
            >
              <span class="flex items-center gap-1 font-semibold">
                <span v-if="alimentadorContieneSeleccion(alimentador)" aria-hidden="true">✓</span>
                <span aria-hidden="true">{{ iconoTipoNodo(alimentador.tipo) }}</span>
                <span>{{ alimentador.nombre }}</span>
                <span
                  v-if="alimentador.nivelTension"
                  class="rounded px-1 py-0.5 text-[10px] font-bold leading-none"
                  :class="
                    alimentador.nivelTension === 'MT'
                      ? 'bg-dm-warning/20 text-dm-warning'
                      : 'bg-dm-text-0/10 text-dm-text-muted'
                  "
                  >{{ alimentador.nivelTension }}</span
                >
              </span>
              <span class="block text-xs text-dm-text-muted">
                {{ etiquetaDispositivos(alimentador.dispositivos.length) }}
              </span>
            </button>
            <button
              v-if="
                permiteNodoAgregado &&
                alimentador.id !== SIN_ASIGNAR &&
                existeNodoReal(alimentador.id)
              "
              type="button"
              data-test="btn-drilldown-nodo-total"
              title="Ver la telemetría agregada de este alimentador (suma de sus dispositivos)"
              class="touch-manipulation border-t px-3 py-1.5 text-left text-[11px] font-semibold transition active:scale-95"
              :class="
                alimentador.id === nodoSeleccionadoId
                  ? 'border-dm-primary/40 bg-dm-primary/20 text-dm-text-0'
                  : 'border-dm-text-0/10 text-dm-text-muted hover:bg-dm-surface-1/60 hover:text-dm-text-0'
              "
              :aria-current="alimentador.id === nodoSeleccionadoId ? 'true' : undefined"
              @click="elegirNodo(alimentador.id)"
            >
              Σ Ver total agregado
            </button>
          </div>
        </div>

        <div v-else class="flex flex-col gap-1">
          <p v-if="dispositivosNivelActual.length === 0" class="text-sm text-dm-text-muted">
            Sin dispositivos asignados.
          </p>
          <button
            v-for="d in dispositivosNivelActual"
            :key="d.id"
            type="button"
            data-test="btn-dispositivo"
            class="touch-manipulation rounded-xl border px-3 py-2.5 text-left text-sm transition active:scale-95"
            :class="
              d.id === seleccionadoId
                ? 'border-dm-primary bg-dm-primary/10 text-dm-text-0'
                : 'border-dm-text-0/10 bg-dm-surface-1/40 text-dm-text-0 hover:border-dm-primary/40'
            "
            :aria-current="d.id === seleccionadoId ? 'true' : undefined"
            @click="elegirDispositivo(d)"
          >
            <span class="flex items-center gap-1">
              <span v-if="d.id === seleccionadoId" aria-hidden="true">✓</span>
              <span>{{ d.nombre }}</span>
            </span>
          </button>
        </div>
      </div>

      <!-- Árbol: desktop -->
      <div class="hidden flex-col gap-1 lg:flex">
        <div v-for="area in areasConDispositivos" :key="area.id">
          <button
            type="button"
            data-test="btn-arbol-area"
            class="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-semibold text-dm-text-0 hover:bg-dm-surface-2"
            :aria-expanded="areasExpandidas.has(area.id) ? 'true' : 'false'"
            :aria-controls="idSubarbolArea(area.id)"
            @click="alternarArea(area.id)"
          >
            <span aria-hidden="true">{{ areasExpandidas.has(area.id) ? '▾' : '▸' }}</span>
            <span>{{ area.nombre }}</span>
          </button>
          <div
            v-if="areasExpandidas.has(area.id)"
            :id="idSubarbolArea(area.id)"
            class="ml-4 flex flex-col gap-0.5"
          >
            <div
              v-for="alimentador in alimentadoresDeArea(area)"
              :key="alimentador.id"
              class="flex flex-col gap-0.5"
            >
              <div class="flex items-center gap-1.5 px-2 py-1">
                <span aria-hidden="true">{{ iconoTipoNodo(alimentador.tipo) }}</span>
                <span class="truncate text-xs font-medium text-dm-text-muted">{{
                  alimentador.nombre
                }}</span>
                <span
                  v-if="alimentador.nivelTension"
                  class="shrink-0 rounded px-1 py-0.5 text-[10px] font-bold leading-none"
                  :class="
                    alimentador.nivelTension === 'MT'
                      ? 'bg-dm-warning/20 text-dm-warning'
                      : 'bg-dm-text-0/10 text-dm-text-muted'
                  "
                  >{{ alimentador.nivelTension }}</span
                >
                <button
                  v-if="
                    permiteNodoAgregado &&
                    alimentador.id !== SIN_ASIGNAR &&
                    existeNodoReal(alimentador.id)
                  "
                  type="button"
                  data-test="btn-arbol-nodo-total"
                  title="Ver la telemetría agregada de este alimentador (suma de sus dispositivos)"
                  class="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold transition"
                  :class="
                    alimentador.id === nodoSeleccionadoId
                      ? 'bg-dm-primary/20 text-dm-text-0'
                      : 'text-dm-text-muted hover:bg-dm-surface-2 hover:text-dm-text-0'
                  "
                  :aria-current="alimentador.id === nodoSeleccionadoId ? 'true' : undefined"
                  @click="elegirNodo(alimentador.id)"
                >
                  Σ Ver total agregado
                </button>
              </div>
              <button
                v-for="d in alimentador.dispositivos"
                :key="d.id"
                type="button"
                data-test="btn-arbol-dispositivo"
                class="ml-3 truncate rounded-lg px-2 py-1 text-left text-sm"
                :class="
                  d.id === seleccionadoId
                    ? 'bg-dm-primary/10 text-dm-text-0'
                    : 'text-dm-text-muted hover:bg-dm-surface-2 hover:text-dm-text-0'
                "
                :aria-current="d.id === seleccionadoId ? 'true' : undefined"
                @click="elegirDispositivo(d)"
              >
                <span class="flex items-center gap-1">
                  <span v-if="d.id === seleccionadoId" aria-hidden="true">✓</span>
                  <span>{{ d.nombre }}</span>
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
