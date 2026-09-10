<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { Maquina } from '@/core/types/maquina'
import { useAuthStore } from '@/features/auth/stores/authStore'
import {
  KpiCardsProduccion,
  MetricasOeePanel,
  ModalCalibrarMaquina,
  ModalCrearMaquina,
  SelectorMaquina,
  TendenciaProduccionChart,
  useMaquinasStore,
  useProduccionStore,
} from '@/features/disponibilidad'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import BaseButton from '@/shared/ui/BaseButton.vue'

const auth = useAuthStore()
const dispositivos = useDispositivosStore()
const maquinas = useMaquinasStore()
const produccion = useProduccionStore()

const maquinaSeleccionadaId = ref<string | null>(null)
const mostrarModalCrear = ref(false)
const mostrarModalCalibrar = ref(false)
const maquinaEnCalibracion = ref<Maquina | null>(null)

onMounted(async () => {
  await Promise.all([
    dispositivos.catalogo.length === 0 ? dispositivos.cargarCatalogo() : Promise.resolve(),
    maquinas.listarMaquinas(),
  ])
  produccion.iniciarSimulacion()
})

onUnmounted(() => {
  produccion.detenerSimulacion()
})

watch(
  () => maquinas.maquinas,
  (lista) => {
    if (maquinaSeleccionadaId.value === null && lista.length > 0) {
      maquinaSeleccionadaId.value = lista[0]?.id ?? null
    }
  },
  { immediate: true },
)

const dispositivosDisponibles = computed(() => {
  const asociados = new Set(maquinas.maquinas.map((m) => m.dispositivo_id))
  return dispositivos.catalogo.filter((d) => !asociados.has(d.id))
})

function seleccionarMaquina(id: string): void {
  maquinaSeleccionadaId.value = id
}

function abrirModalCrear(): void {
  mostrarModalCrear.value = true
}

async function crearMaquina(payload: { nombre: string; dispositivo_id: string }): Promise<void> {
  try {
    const nueva = await maquinas.crearMaquina(payload)
    mostrarModalCrear.value = false
    maquinaSeleccionadaId.value = nueva.id
    maquinaEnCalibracion.value = nueva
    mostrarModalCalibrar.value = true
  } catch {
    // El error queda reflejado en maquinas.error; el modal permanece abierto para reintentar.
  }
}

function abrirCalibracion(maquina: Maquina): void {
  maquinaEnCalibracion.value = maquina
  mostrarModalCalibrar.value = true
}

async function guardarCalibracion(payload: { umbral_marcha_w?: number }): Promise<void> {
  if (!maquinaEnCalibracion.value) return
  try {
    await maquinas.actualizarMaquina(maquinaEnCalibracion.value.id, payload)
    mostrarModalCalibrar.value = false
    maquinaEnCalibracion.value = null
  } catch {
    // El error queda reflejado en maquinas.error; el modal permanece abierto para reintentar.
  }
}
</script>

<template>
  <div class="disponibilidad-page flex-1 overflow-y-auto">
    <div class="mx-auto max-w-7xl px-4 pt-4 pb-8 sm:px-6">
      <div class="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="max-w-xs">
          <SelectorMaquina
            :maquinas="maquinas.maquinas"
            :seleccionado-id="maquinaSeleccionadaId"
            :puede-escribir="auth.puedeEscribir"
            @seleccionar="seleccionarMaquina"
            @crear="abrirModalCrear"
            @calibrar="abrirCalibracion"
          />
        </div>
        <div class="text-xs text-dm-text-muted">
          Calidad / OEE — Producción, Consumo y Disponibilidad (TPM)
        </div>
      </div>

      <div class="flex flex-col gap-5">
        <!-- Tarjetas KPI de Producción, Energía, Calidad y Eficiencia -->
        <section v-if="produccion.resumen" data-test="seccion-kpis-produccion">
          <h2 class="mb-2 text-sm font-bold text-dm-text-0">
            {{ produccion.resumen.turno }}
          </h2>
          <KpiCardsProduccion
            :resumen="produccion.resumen"
            :calidad-porcentaje="produccion.calidadPorcentaje"
            :eficiencia-porcentaje="produccion.eficienciaPorcentaje"
          />
        </section>

        <!-- Gráfico de Tendencia de Producción por Hora -->
        <section
          v-if="produccion.resumen"
          data-test="seccion-tendencia-produccion"
          class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg backdrop-blur sm:p-5"
        >
          <h2 class="mb-1 text-sm font-bold text-dm-text-0">Tendencia de Producción por Hora</h2>
          <p class="mb-2 text-xs text-dm-text-muted">
            Bolsas, manijas e impresiones — conteo de pulsos digitales
          </p>
          <TendenciaProduccionChart :serie-horaria="produccion.resumen.serieHoraria" />
        </section>

        <!-- Estado vacío: sin máquinas registradas -->
        <div
          v-if="!maquinas.cargando && !maquinas.tieneMaquinas"
          data-test="estado-vacio-maquinas"
          class="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/60 p-10 text-center"
        >
          <p class="text-sm font-semibold text-dm-text-0">Todavía no hay máquinas registradas</p>
          <p class="max-w-sm text-xs text-dm-text-muted">
            Creá una máquina y asociala a un medidor de energía para empezar a ver Disponibilidad y
            OEE.
          </p>
          <BaseButton
            v-if="auth.puedeEscribir"
            tipo="button"
            variante="primario"
            data-test="btn-crear-primera-maquina"
            class="py-2 text-xs"
            @click="abrirModalCrear"
          >
            Crear tu primera máquina
          </BaseButton>
        </div>

        <!-- Disponibilidad, MTBF/MTTR y Desglose de Tiempos de Máquina -->
        <MetricasOeePanel v-else-if="maquinaSeleccionadaId" :maquina-id="maquinaSeleccionadaId" />
      </div>
    </div>

    <ModalCrearMaquina
      :abierto="mostrarModalCrear"
      :dispositivos-disponibles="dispositivosDisponibles"
      :guardando="maquinas.guardando"
      @cerrar="mostrarModalCrear = false"
      @crear="crearMaquina"
    />

    <ModalCalibrarMaquina
      :abierto="mostrarModalCalibrar"
      :maquina="maquinaEnCalibracion"
      :guardando="maquinas.guardando"
      @cerrar="mostrarModalCalibrar = false"
      @guardar="guardarCalibracion"
    />
  </div>
</template>
