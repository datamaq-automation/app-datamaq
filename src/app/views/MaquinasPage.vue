<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { Carga, ConfirmarFirmaRequest } from '@/core/types/cargas'
import type { Maquina } from '@/core/types/maquina'
import { useAuthStore } from '@/features/auth/stores/authStore'
import {
  ModalCalibrarMaquina,
  ModalConfirmarMaquinaInferida,
  ModalCrearMaquina,
  ProduccionMaquinaCard,
  SelectorMaquina,
  useMaquinasStore,
} from '@/features/maquinas'
import { mensajeErrorConfirmacionFirma } from '@/features/maquinas/errorConfirmacionFirma'
import { ErrorMaquinaNoCreada } from '@/features/maquinas/stores/maquinas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { logWarn } from '@/shared/utils/logger'

const auth = useAuthStore()
const dispositivos = useDispositivosStore()
const maquinas = useMaquinasStore()

const maquinaSeleccionadaId = ref<string | null>(null)
const mostrarModalCrear = ref(false)
const mostrarModalCalibrar = ref(false)
const maquinaEnCalibracion = ref<Maquina | null>(null)
const errorCrear = ref<string | null>(null)
const errorCalibrar = ref<string | null>(null)
const mostrarModalConfirmarInferida = ref(false)
const maquinaInferidaSeleccionada = ref<Carga | null>(null)
const errorConfirmacionInferida = ref<string | null>(null)
const avisoInferida = ref<string | null>(null)

onMounted(async () => {
  await Promise.all([
    dispositivos.catalogo.length === 0 ? dispositivos.cargarCatalogo() : Promise.resolve(),
    maquinas.listarMaquinas(),
    maquinas.listarMaquinasInferidas(),
  ])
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

const maquinaSeleccionada = computed<Maquina | null>(() => {
  return maquinas.maquinas.find((m) => m.id === maquinaSeleccionadaId.value) ?? null
})

const dispositivoAsociado = computed(() => {
  if (!maquinaSeleccionada.value) return null
  return (
    dispositivos.catalogo.find((d) => d.id === maquinaSeleccionada.value?.dispositivo_id) ?? null
  )
})

function seleccionarMaquina(id: string): void {
  maquinaSeleccionadaId.value = id
}

function motivoDe(err: unknown): string {
  return err instanceof Error ? err.message : 'Probá de nuevo.'
}

function abrirModalCrear(): void {
  errorCrear.value = null
  mostrarModalCrear.value = true
}

async function crearMaquina(payload: { nombre: string; dispositivo_id: string }): Promise<void> {
  errorCrear.value = null
  try {
    const nueva = await maquinas.crearMaquina(payload)
    mostrarModalCrear.value = false
    maquinaSeleccionadaId.value = nueva.id
    maquinaEnCalibracion.value = nueva
    errorCalibrar.value = null
    mostrarModalCalibrar.value = true
  } catch (err) {
    // El modal sigue abierto, con el motivo y lo que se cargó.
    errorCrear.value = `No se pudo crear la máquina. ${motivoDe(err)}`
    logWarn('maquinas:vista:crear_fallo', {
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

function abrirCalibracion(maquina: Maquina): void {
  maquinaEnCalibracion.value = maquina
  errorCalibrar.value = null
  mostrarModalCalibrar.value = true
}

async function guardarCalibracion(payload: { umbral_marcha_w?: number }): Promise<void> {
  if (!maquinaEnCalibracion.value) return
  errorCalibrar.value = null
  try {
    await maquinas.actualizarMaquina(maquinaEnCalibracion.value.id, payload)
    mostrarModalCalibrar.value = false
    maquinaEnCalibracion.value = null
  } catch (err) {
    // El modal sigue abierto, con el motivo y lo que se cargó.
    errorCalibrar.value = `No se guardó la calibración. ${motivoDe(err)}`
    logWarn('maquinas:vista:calibrar_fallo', {
      maquinaId: maquinaEnCalibracion.value?.id,
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

function abrirConfirmacionInferida(inferida: Carga): void {
  maquinaInferidaSeleccionada.value = inferida
  errorConfirmacionInferida.value = null
  mostrarModalConfirmarInferida.value = true
}

function potenciaInferidaKw(inferida: Carga): string {
  return ((inferida.firma?.potencia_w ?? 0) / 1000).toFixed(1)
}

function dispersionInferidaKw(inferida: Carga): string {
  return ((inferida.firma?.dispersion_w ?? 0) / 1000).toFixed(1)
}

/**
 * Confirma la firma (y da de alta la máquina). Si la firma se confirmó pero la máquina no, el
 * modal se cierra y el aviso queda en la sección: la firma ya no está pendiente.
 */
async function confirmarMaquinaInferida(payload: {
  id: string
  nombre: string
  umbral_marcha_w?: number
  ajuste?: ConfirmarFirmaRequest
}): Promise<void> {
  errorConfirmacionInferida.value = null
  avisoInferida.value = null
  try {
    const confirmada = await maquinas.confirmarMaquinaInferida(payload.id, {
      nombre: payload.nombre,
      umbral_marcha_w: payload.umbral_marcha_w,
      ajuste: payload.ajuste,
    })
    mostrarModalConfirmarInferida.value = false
    maquinaInferidaSeleccionada.value = null
    maquinaSeleccionadaId.value = confirmada.id
  } catch (e) {
    if (e instanceof ErrorMaquinaNoCreada) {
      mostrarModalConfirmarInferida.value = false
      maquinaInferidaSeleccionada.value = null
      avisoInferida.value = e.message
    } else {
      // El modal sigue abierto con lo que cargó el operador.
      errorConfirmacionInferida.value = mensajeErrorConfirmacionFirma(e)
    }
  }
}
</script>

<template>
  <div class="maquinas-page flex-1 overflow-y-auto">
    <div class="mx-auto max-w-7xl px-4 pt-4 pb-8 sm:px-6">
      <h1 class="mb-4 text-xl font-bold text-dm-text-0 sm:text-2xl">Máquinas registradas</h1>
      <div class="mb-4 max-w-xs">
        <SelectorMaquina
          :maquinas="maquinas.maquinas"
          :seleccionado-id="maquinaSeleccionadaId"
          :puede-escribir="auth.puedeEscribir"
          :sin-datos="maquinas.errorListado !== null"
          :cargando="maquinas.cargando"
          @seleccionar="seleccionarMaquina"
          @crear="abrirModalCrear"
          @calibrar="abrirCalibracion"
        />
      </div>

      <div class="flex flex-col gap-5">
        <!-- Aviso fuera de la sección: tras confirmar, la sección se oculta si ya no quedan pendientes -->
        <p
          v-if="avisoInferida"
          role="alert"
          data-test="aviso-inferida"
          class="rounded-lg border border-dm-error/40 bg-dm-error/5 p-3 text-xs text-dm-error font-medium"
        >
          {{ avisoInferida }}
        </p>

        <!-- Banner / Bloque de Propuestas NILM de Máquinas Inferidas -->
        <section
          v-if="maquinas.tieneMaquinasInferidas"
          data-test="seccion-maquinas-inferidas"
          class="rounded-2xl border border-dm-warning/30 bg-dm-warning/5 p-4 sm:p-5"
        >
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
            <div class="flex items-center gap-2">
              <div>
                <h2 class="text-sm font-bold text-dm-text-0">Máquinas detectadas en el consumo</h2>
                <p class="text-xs text-dm-text-muted">
                  Firmas detectadas por telemetría pendientes de homologación en planta
                </p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <div
              v-for="inf in maquinas.maquinasInferidas"
              :key="inf.id"
              data-test="card-maquina-inferida"
              class="flex flex-col justify-between rounded-xl border border-dm-border-0 bg-dm-surface-0 p-3.5 shadow-xs"
            >
              <div>
                <div class="flex items-start justify-between gap-2">
                  <span
                    class="font-semibold text-xs text-dm-text-0 line-clamp-1"
                    :title="inf.nombre"
                  >
                    {{ inf.nombre }}
                  </span>
                </div>

                <div class="mt-2.5 flex items-baseline gap-2">
                  <span class="text-lg font-bold text-dm-text-0" data-test="potencia-inferida">
                    {{ potenciaInferidaKw(inf) }} kW
                  </span>
                  <span class="text-[11px] text-dm-text-muted">
                    ±{{ dispersionInferidaKw(inf) }} kW ({{ inf.firma?.muestras ?? 0 }} muestras)
                  </span>
                </div>
              </div>

              <div class="mt-3 pt-2.5 border-t border-dm-border-0 flex items-center justify-end">
                <BaseButton
                  v-if="auth.puedeEscribir"
                  tipo="button"
                  variante="primario"
                  data-test="btn-revisar-inferida"
                  class="py-1 px-3 text-xs"
                  @click="abrirConfirmacionInferida(inf)"
                >
                  Revisar y Confirmar
                </BaseButton>
                <p
                  v-else
                  class="text-[11px] text-dm-text-muted"
                  data-test="texto-sin-permiso-inferida"
                >
                  Solo un operador o un superadmin puede confirmar esta firma.
                </p>
              </div>
            </div>
          </div>
        </section>

        <div
          v-if="maquinas.errorListado"
          role="alert"
          data-test="error-listado-maquinas"
          class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dm-error/40 bg-dm-error/5 p-3 text-xs font-medium text-dm-error"
        >
          <p>No se pudieron cargar las máquinas. {{ maquinas.errorListado }}</p>
          <BaseButton
            tipo="button"
            variante="secundario"
            class="py-1 text-xs"
            @click="maquinas.listarMaquinas()"
          >
            Reintentar
          </BaseButton>
        </div>

        <!-- Estado vacío: sin máquinas registradas -->
        <div
          v-if="!maquinas.cargando && !maquinas.errorListado && !maquinas.tieneMaquinas"
          data-test="estado-vacio-maquinas"
          class="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/60 p-10 text-center"
        >
          <p class="text-sm font-semibold text-dm-text-0">Todavía no hay máquinas registradas</p>
          <p class="max-w-sm text-xs text-dm-text-muted">
            Creá una máquina y asociala a un medidor de energía para vincular su proceso productivo
            con el consumo eléctrico correspondiente.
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

        <!-- Ficha de la máquina seleccionada: proceso productivo -->
        <section
          v-else-if="maquinaSeleccionada"
          data-test="ficha-maquina"
          class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg backdrop-blur sm:p-5"
        >
          <h2 class="mb-3 text-sm font-bold text-dm-text-0">{{ maquinaSeleccionada.nombre }}</h2>
          <dl class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-xs text-dm-text-muted">Medidor de energía asociado</dt>
              <dd class="font-semibold text-dm-text-0">
                {{ dispositivoAsociado?.nombre ?? 'Sin asociar' }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-dm-text-muted">Umbral de marcha</dt>
              <dd class="font-semibold text-dm-text-0">
                {{
                  maquinaSeleccionada.umbral_marcha_w !== null
                    ? `${maquinaSeleccionada.umbral_marcha_w} W`
                    : 'Sin calibrar'
                }}
              </dd>
            </div>
          </dl>

          <!-- Producción contada por el equipo de la máquina (#120) -->
          <ProduccionMaquinaCard :maquina-id="maquinaSeleccionada.id" />
        </section>
      </div>
    </div>

    <ModalCrearMaquina
      :abierto="mostrarModalCrear"
      :dispositivos-disponibles="dispositivosDisponibles"
      :guardando="maquinas.guardando"
      :error-servidor="errorCrear"
      @cerrar="mostrarModalCrear = false"
      @crear="crearMaquina"
    />

    <ModalCalibrarMaquina
      :abierto="mostrarModalCalibrar"
      :maquina="maquinaEnCalibracion"
      :guardando="maquinas.guardando"
      :error-servidor="errorCalibrar"
      @cerrar="mostrarModalCalibrar = false"
      @guardar="guardarCalibracion"
    />

    <ModalConfirmarMaquinaInferida
      :abierto="mostrarModalConfirmarInferida"
      :maquina="maquinaInferidaSeleccionada"
      :guardando="maquinas.guardando"
      :error-servidor="errorConfirmacionInferida"
      :puede-escribir="auth.puedeEscribir"
      @cerrar="mostrarModalConfirmarInferida = false"
      @confirmar="confirmarMaquinaInferida"
    />
  </div>
</template>
