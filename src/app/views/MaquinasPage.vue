<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { Maquina, MaquinaInferida } from '@/core/types/maquina'
import { useAuthStore } from '@/features/auth/stores/authStore'
import {
  BadgeMaquinaInferida,
  ModalCalibrarMaquina,
  ModalConfirmarMaquinaInferida,
  ModalCrearMaquina,
  SelectorMaquina,
  useMaquinasStore,
} from '@/features/maquinas'
import SecMaquinaCard from '@/features/maquinas/components/SecMaquinaCard.vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import BaseButton from '@/shared/ui/BaseButton.vue'

const auth = useAuthStore()
const dispositivos = useDispositivosStore()
const maquinas = useMaquinasStore()

const maquinaSeleccionadaId = ref<string | null>(null)
const mostrarModalCrear = ref(false)
const mostrarModalCalibrar = ref(false)
const maquinaEnCalibracion = ref<Maquina | null>(null)
const mostrarModalConfirmarInferida = ref(false)
const maquinaInferidaSeleccionada = ref<MaquinaInferida | null>(null)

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

function abrirConfirmacionInferida(inferida: MaquinaInferida): void {
  maquinaInferidaSeleccionada.value = inferida
  mostrarModalConfirmarInferida.value = true
}

async function confirmarMaquinaInferida(payload: {
  id: string
  nombre: string
  umbral_marcha_w?: number
}): Promise<void> {
  try {
    const confirmada = await maquinas.confirmarMaquinaInferida(payload.id, {
      nombre: payload.nombre,
      umbral_marcha_w: payload.umbral_marcha_w,
    })
    mostrarModalConfirmarInferida.value = false
    maquinaInferidaSeleccionada.value = null
    maquinaSeleccionadaId.value = confirmada.id
  } catch {
    // El error queda reflejado en maquinas.error
  }
}
</script>

<template>
  <div class="maquinas-page flex-1 overflow-y-auto">
    <div class="mx-auto max-w-7xl px-4 pt-4 pb-8 sm:px-6">
      <div class="mb-4 max-w-xs">
        <SelectorMaquina
          :maquinas="maquinas.maquinas"
          :seleccionado-id="maquinaSeleccionadaId"
          :puede-escribir="auth.puedeEscribir"
          @seleccionar="seleccionarMaquina"
          @crear="abrirModalCrear"
          @calibrar="abrirCalibracion"
        />
      </div>

      <div class="flex flex-col gap-5">
        <!-- Banner / Bloque de Propuestas NILM de Máquinas Inferidas -->
        <section
          v-if="maquinas.tieneMaquinasInferidas"
          data-test="seccion-maquinas-inferidas"
          class="rounded-2xl border border-dm-warning/30 bg-dm-warning/5 p-4 sm:p-5"
        >
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
            <div class="flex items-center gap-2">
              <span class="text-lg" aria-hidden="true">⚡</span>
              <div>
                <h3 class="text-sm font-bold text-dm-text-0">
                  Máquinas propuestas por Machine Learning (NILM)
                </h3>
                <p class="text-xs text-dm-text-muted">
                  Firmas detectadas por telemetría pendientes de homologación en planta
                </p>
              </div>
            </div>
            <BadgeMaquinaInferida
              v-if="maquinas.maquinasInferidas[0]"
              :confianza="maquinas.maquinasInferidas[0].confianza"
              data-test="banner-badge-maquina-inferida"
            />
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
                  <BadgeMaquinaInferida
                    :confianza="inf.confianza"
                    :texto="inf.confianza === 'alta' ? 'Alta confianza' : 'Media confianza'"
                    :mostrar-nivel="false"
                  />
                </div>

                <div class="mt-2.5 flex items-baseline gap-2">
                  <span class="text-lg font-bold text-dm-text-0" data-test="potencia-inferida">
                    {{ (inf.potencia_w / 1000).toFixed(1) }} kW
                  </span>
                  <span class="text-[11px] text-dm-text-muted">
                    ±{{ (inf.dispersion_w / 1000).toFixed(1) }} kW ({{ inf.muestras }} ciclos)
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
              </div>
            </div>
          </div>
        </section>

        <!-- Estado vacío: sin máquinas registradas -->
        <div
          v-if="!maquinas.cargando && !maquinas.tieneMaquinas"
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

        <!-- Ficha de la máquina seleccionada: proceso productivo + consumo energético -->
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

          <!-- Indicador de Desempeño Energético (ISO 50006) -->
          <div class="mt-4 border-t border-dm-text-0/10 pt-4">
            <SecMaquinaCard
              :maquina-nombre="maquinaSeleccionada.nombre"
              :sec="0.125"
              unidad-medida="m"
              modo-medicion="DEDICADA_SECCIONAL"
              :energia-total-kwh="142.5"
              :energia-productiva-kwh="128.2"
              :energia-no-productiva-kwh="14.3"
              :ratio-desperdicio-pct="10.0"
              regimen-motor="CARGA_PARCIAL"
            />
          </div>
        </section>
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

    <ModalConfirmarMaquinaInferida
      :abierto="mostrarModalConfirmarInferida"
      :maquina="maquinaInferidaSeleccionada"
      :guardando="maquinas.guardando"
      @cerrar="mostrarModalConfirmarInferida = false"
      @confirmar="confirmarMaquinaInferida"
    />
  </div>
</template>
