<script setup lang="ts">
import { computed, ref } from 'vue'

import type { CargaCreate } from '@/core/types/cargas'
import BandejaIntervalos from '@/features/analisis-cargas/components/BandejaIntervalos.vue'
import CargasDonutChart from '@/features/analisis-cargas/components/CargasDonutChart.vue'
import CatalogoCargas from '@/features/analisis-cargas/components/CatalogoCargas.vue'
import ModalCrearCarga from '@/features/analisis-cargas/components/ModalCrearCarga.vue'
import { useCargasStore } from '@/features/analisis-cargas/stores/cargas'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import BaseIcono from '@/shared/ui/BaseIcono.vue'

const props = withDefaults(
  defineProps<{
    deviceId?: string | null
    puedeEscribir?: boolean
  }>(),
  {
    deviceId: null,
    puedeEscribir: true,
  },
)

const store = useCargasStore()

type TabActiva = 'desglose' | 'bandeja' | 'catalogo'
const tabActiva = ref<TabActiva>('desglose')
const modalCrearAbierto = ref(false)
const errorCrear = ref<string | null>(null)

const pestana = (tab: TabActiva) => ({
  id: `pestana-${tab}`,
  role: 'tab',
  'aria-selected': tabActiva.value === tab,
  'aria-controls': `panel-${tab}`,
})
const panel = (tab: TabActiva) => ({
  id: `panel-${tab}`,
  role: 'tabpanel',
  'aria-labelledby': `pestana-${tab}`,
})

const diasSeleccionados = computed({
  get: () => store.diasAnalisis,
  set: (val: number) => {
    store.diasAnalisis = val
    if (idDispositivoActivo.value) {
      void store.cargarTodo(idDispositivoActivo.value, val)
    }
  },
})

const idDispositivoActivo = computed(() => props.deviceId ?? store.deviceId)

async function manejarAnalizar(): Promise<void> {
  if (!idDispositivoActivo.value) return
  await store.ejecutarAnalisis(idDispositivoActivo.value, store.diasAnalisis)
}

async function manejarInicializarPresets(): Promise<void> {
  if (!idDispositivoActivo.value) return
  await store.inicializarPresetsCatalogo(idDispositivoActivo.value)
  await store.cargarAtribucion(idDispositivoActivo.value, store.diasAnalisis)
}

function abrirModalCrear(): void {
  errorCrear.value = null
  modalCrearAbierto.value = true
}

async function manejarCrearCarga(payload: CargaCreate): Promise<void> {
  errorCrear.value = null
  try {
    await store.crearCarga(payload)
    modalCrearAbierto.value = false
  } catch {
    // Va dentro del modal: el aviso de la pantalla queda tapado por él. El store ya registró el error.
    errorCrear.value = `No se guardó el aparato. ${store.error ?? 'Probá de nuevo.'}`
    store.limpiarError()
  }
}

async function manejarToggleActiva(cargaId: string, activa: boolean): Promise<void> {
  await store.actualizarCarga(cargaId, { activa })
}

async function manejarConfirmarIntervalo(
  intervaloId: number,
  cargaId: string,
  notas?: string,
): Promise<void> {
  await store.corregirIntervalo(intervaloId, cargaId, notas)
}
</script>

<template>
  <div class="cargas-view mx-auto max-w-7xl p-4 sm:p-6 space-y-6">
    <!-- Cabecera y Selector de Ventana -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold text-dm-text-0">Desglose de consumo</h1>
        <p class="text-xs sm:text-sm text-dm-text-muted mt-0.5">
          Qué aparatos explican el consumo medido.
        </p>
      </div>

      <!-- Selector de días y disparo de análisis -->
      <div class="flex items-center gap-2">
        <select
          v-model="diasSeleccionados"
          class="rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-xs sm:text-sm text-dm-text-0 outline-none"
          aria-label="Ventana de análisis en días"
        >
          <option :value="7">Últimos 7 días</option>
          <option :value="14">Últimos 14 días</option>
          <option :value="30">Últimos 30 días</option>
        </select>

        <BaseButton
          data-test="btn-analizar-periodo"
          variante="primario"
          :deshabilitado="store.analizando || !idDispositivoActivo || !puedeEscribir"
          class="py-2 text-xs sm:text-sm"
          @click="manejarAnalizar"
        >
          {{ store.analizando ? 'Analizando...' : 'Analizar consumo' }}
        </BaseButton>
      </div>
    </div>

    <slot name="selector" />

    <!-- Error Banner si ocurre -->
    <div
      v-if="store.error"
      class="rounded-xl border border-dm-danger/30 bg-dm-danger/10 p-3 text-xs text-dm-danger flex items-center justify-between"
      role="alert"
    >
      <span>{{ store.error }}</span>
      <button
        type="button"
        class="text-dm-danger font-semibold hover:underline"
        @click="store.limpiarError()"
      >
        Descartar
      </button>
    </div>

    <!-- Navegación por pestañas -->
    <div class="border-b border-dm-border-0">
      <div
        role="tablist"
        class="flex gap-4 overflow-x-auto text-sm font-medium sm:gap-6"
        aria-label="Secciones del desglose de consumo"
      >
        <button
          type="button"
          class="shrink-0 min-h-[48px] border-b-2 transition-colors cursor-pointer"
          :class="
            tabActiva === 'desglose'
              ? 'border-dm-accent text-dm-accent font-semibold'
              : 'border-transparent text-dm-text-muted hover:text-dm-text-0'
          "
          v-bind="pestana('desglose')"
          @click="tabActiva = 'desglose'"
        >
          Desglose de Consumo
        </button>

        <button
          type="button"
          class="shrink-0 min-h-[48px] border-b-2 transition-colors cursor-pointer flex items-center gap-2"
          :class="
            tabActiva === 'bandeja'
              ? 'border-dm-accent text-dm-accent font-semibold'
              : 'border-transparent text-dm-text-muted hover:text-dm-text-0'
          "
          v-bind="pestana('bandeja')"
          @click="tabActiva = 'bandeja'"
        >
          <span>Bandeja de Eventos</span>
          <BaseBadge
            v-if="store.intervalosPendientes.length > 0"
            :etiqueta="String(store.intervalosPendientes.length)"
            variante="info"
          />
        </button>

        <button
          type="button"
          class="shrink-0 min-h-[48px] border-b-2 transition-colors cursor-pointer flex items-center gap-2"
          :class="
            tabActiva === 'catalogo'
              ? 'border-dm-accent text-dm-accent font-semibold'
              : 'border-transparent text-dm-text-muted hover:text-dm-text-0'
          "
          v-bind="pestana('catalogo')"
          @click="tabActiva = 'catalogo'"
        >
          <span>Catálogo de Aparatos</span>
          <span class="text-xs text-dm-text-muted">({{ store.cargas.length }})</span>
        </button>
      </div>
    </div>

    <!-- Contenido de Pestañas -->

    <!-- 1. Pestaña Desglose de Consumo -->
    <div v-if="tabActiva === 'desglose'" v-bind="panel('desglose')" class="space-y-6">
      <!-- Advertencia o calidad de análisis -->
      <div
        v-if="store.atribucion?.advertencia"
        class="rounded-xl border border-dm-warning/30 bg-dm-warning/10 p-3 text-xs text-dm-warning"
      >
        <BaseIcono nombre="alerta" /> {{ store.atribucion.advertencia }}
      </div>

      <!-- KPIs de Balance Energético -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <BaseCard titulo="Energía Total Medida">
          <div class="text-2xl font-bold font-mono text-dm-text-0">
            {{
              store.atribucion?.energia_total_kwh !== null &&
              store.atribucion?.energia_total_kwh !== undefined
                ? `${store.atribucion.energia_total_kwh.toFixed(1)} kWh`
                : '-'
            }}
          </div>
          <p class="text-xs text-dm-text-muted mt-1">
            Contador real acumulado en {{ store.diasAnalisis }} días.
          </p>
        </BaseCard>

        <BaseCard titulo="Energía Atribuida">
          <div class="text-2xl font-bold font-mono text-dm-success">
            {{
              store.atribucion ? `${store.atribucion.energia_atribuida_kwh.toFixed(1)} kWh` : '-'
            }}
          </div>
          <p class="text-xs text-dm-text-muted mt-1">
            Explicada por {{ store.aparatosAtribuidos }}
            {{ store.aparatosAtribuidos === 1 ? 'aparato' : 'aparatos' }} del catálogo.
          </p>
        </BaseCard>

        <BaseCard titulo="Consumo no atribuido">
          <div class="text-2xl font-bold font-mono text-dm-text-0">
            {{
              store.atribucion?.residual_kwh !== null &&
              store.atribucion?.residual_kwh !== undefined
                ? `${store.atribucion.residual_kwh.toFixed(1)} kWh`
                : '-'
            }}
            <span class="text-sm font-normal text-dm-text-muted">
              ({{ store.porcentajeResidual.toFixed(1) }}%)
            </span>
          </div>
          <p class="text-xs text-dm-text-muted mt-1">Todavía no se sabe qué aparato lo produjo.</p>
        </BaseCard>
      </div>

      <!-- Gráfico Donut de Desglose -->
      <BaseCard titulo="Distribución de Energía por Aparato">
        <CargasDonutChart
          :items="store.itemsAtribucion"
          :residual-kwh="store.atribucion?.residual_kwh ?? null"
          :residual-porcentaje="store.atribucion?.residual_porcentaje ?? null"
          :total-kwh="store.atribucion?.energia_total_kwh ?? null"
        />
      </BaseCard>
    </div>

    <!-- 2. Pestaña Bandeja de Eventos -->
    <div v-else-if="tabActiva === 'bandeja'" v-bind="panel('bandeja')" class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-base font-semibold text-dm-text-0">Eventos de Consumo Detectados</h2>
          <p class="text-xs text-dm-text-muted">
            Intervalos identificados por escalones de potencia que aguardan confirmación o
            imputación.
          </p>
        </div>
      </div>

      <BandejaIntervalos
        :intervalos="store.intervalosPendientes"
        :cargas="store.cargas"
        :guardando="store.guardando"
        :puede-escribir="puedeEscribir"
        @confirmar="manejarConfirmarIntervalo"
      />
    </div>

    <!-- 3. Pestaña Catálogo de Aparatos -->
    <div v-else-if="tabActiva === 'catalogo'" v-bind="panel('catalogo')">
      <CatalogoCargas
        :cargas="store.cargas"
        :cargando="store.cargando"
        :puede-escribir="puedeEscribir"
        @inicializar-presets="manejarInicializarPresets"
        @abrir-modal-crear="abrirModalCrear"
        @toggle-activa="manejarToggleActiva"
      />
    </div>

    <!-- Modal para registrar nueva carga -->
    <ModalCrearCarga
      :abierto="modalCrearAbierto"
      :device-id="idDispositivoActivo ?? ''"
      :guardando="store.guardando"
      :error-servidor="errorCrear"
      @cerrar="modalCrearAbierto = false"
      @crear="manejarCrearCarga"
    />
  </div>
</template>
