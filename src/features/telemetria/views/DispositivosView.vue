<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { ApiError } from '@/core/http/client'
import type { CambioCalibracion, Dispositivo } from '@/core/types/dispositivo'
import DeviceSettingsModal from '@/features/telemetria/components/DeviceSettingsModal.vue'
import TablaDispositivos from '@/features/telemetria/components/TablaDispositivos.vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

const props = withDefaults(
  defineProps<{
    puedeEscribir?: boolean
    puedeCalibrar?: boolean
  }>(),
  { puedeEscribir: true, puedeCalibrar: false },
)

const dispositivos = useDispositivosStore()
const router = useRouter()
const plantaSeleccionadaId = ref('')
const dispositivoAEditar = ref<Dispositivo | null>(null)
const modalAbierto = ref(false)
const guardando = ref(false)
const mensajeExito = ref<string | null>(null)
const errorGuardado = ref<string | null>(null)
const errorCalibracion = ref<string | null>(null)
const calibracionGuardada = ref(false)

function alCambiarPlanta(evento: Event): void {
  const objetivo = evento.target as HTMLSelectElement
  plantaSeleccionadaId.value = objetivo.value
  void dispositivos.cargarCatalogo(objetivo.value || undefined)
}

/**
 * Ruta del medidor en su propia planta (el selector de esta vista solo filtra la tabla). Sin
 * `planta_id` se usa la entrada vieja con `?dispositivo=`, que resuelve la planta.
 */
function rutaDelDispositivo(id: string, destino: 'dashboard' | 'cargas') {
  const plantaId = dispositivos.catalogo.find((d) => d.id === id)?.planta_id
  if (!plantaId) {
    return { path: destino === 'cargas' ? '/cargas' : '/', query: { dispositivo: id } }
  }
  return {
    name: destino === 'cargas' ? 'cargas-dispositivo-analisis' : 'dashboard-dispositivo',
    params: { plantaId, dispositivoId: id },
  }
}
function abrirDispositivo(id: string): void {
  dispositivos.seleccionar(id)
  void router.push(rutaDelDispositivo(id, 'dashboard'))
}
function abrirCargas(id: string): void {
  dispositivos.seleccionar(id)
  void router.push(rutaDelDispositivo(id, 'cargas'))
}

function abrirConfiguracion(dispositivo: Dispositivo): void {
  if (!props.puedeEscribir) return
  dispositivoAEditar.value = dispositivo
  modalAbierto.value = true
  mensajeExito.value = null
  errorGuardado.value = null
  limpiarAvisosCalibracion()
}

function limpiarAvisosCalibracion(): void {
  errorCalibracion.value = null
  calibracionGuardada.value = false
}

function cerrarConfiguracion(): void {
  modalAbierto.value = false
  dispositivoAEditar.value = null
}

function motivoDelError(err: unknown): string {
  if (err instanceof ApiError && err.status === 403) {
    return 'No tenés permiso para hacer este cambio. No se guardó nada; lo que escribiste sigue en el formulario.'
  }
  return `No se pudo guardar. ${err instanceof Error ? err.message : 'Probá de nuevo.'}`
}

async function alGuardarConfiguracion(cambios: Partial<Dispositivo>): Promise<void> {
  if (!dispositivoAEditar.value || !props.puedeEscribir) return
  guardando.value = true
  errorGuardado.value = null
  try {
    await dispositivos.actualizarConfiguracion(dispositivoAEditar.value.id, cambios)
    mensajeExito.value = `Configuración de "${cambios.nombre ?? dispositivoAEditar.value.nombre}" guardada correctamente.`
    cerrarConfiguracion()
  } catch (err) {
    errorGuardado.value = motivoDelError(err)
  } finally {
    guardando.value = false
  }
}

async function alCalibrar(cambio: CambioCalibracion): Promise<void> {
  const dispositivo = dispositivoAEditar.value
  if (!dispositivo || !props.puedeCalibrar || guardando.value) return
  guardando.value = true
  limpiarAvisosCalibracion()
  try {
    // El formulario sigue abierto: puede haber otros cambios sin guardar.
    const calibracion = await dispositivos.calibrar(dispositivo.id, cambio)
    if (dispositivoAEditar.value?.id !== dispositivo.id) return
    dispositivoAEditar.value = { ...dispositivoAEditar.value, ...calibracion }
    calibracionGuardada.value = true
  } catch (err) {
    errorCalibracion.value = motivoDelError(err)
  } finally {
    guardando.value = false
  }
}

onMounted(() => {
  void dispositivos.cargarPlantas()
  void dispositivos.cargarCatalogo()
})
</script>

<template>
  <div class="p-3 sm:p-4">
    <h1 class="mb-3 text-lg font-semibold text-dm-text-0 sm:mb-4 sm:text-xl">Mis dispositivos</h1>

    <p
      v-if="mensajeExito"
      role="status"
      data-test="mensaje-exito-configuracion"
      class="mb-4 rounded-xl border border-dm-success/30 bg-dm-success/10 px-4 py-3 text-sm text-dm-success"
    >
      {{ mensajeExito }}
    </p>

    <p
      v-if="dispositivos.error"
      role="alert"
      class="mb-4 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
    >
      {{ dispositivos.error }}
    </p>

    <div class="mb-4 flex flex-col gap-2">
      <label for="filtro-planta" class="text-sm font-semibold text-dm-text-muted">Planta</label>
      <select
        id="filtro-planta"
        :value="plantaSeleccionadaId"
        class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50 sm:w-auto"
        @change="alCambiarPlanta"
      >
        <option value="">Todas las plantas</option>
        <option v-for="planta in dispositivos.plantas" :key="planta.id" :value="planta.id">
          {{ planta.nombre }}
        </option>
      </select>
    </div>

    <TablaDispositivos
      :dispositivos="dispositivos.catalogo"
      :seleccionado-id="dispositivos.seleccionadoId"
      :puede-escribir="puedeEscribir"
      @seleccionar="abrirDispositivo"
      @configurar="abrirConfiguracion"
      @cargas="abrirCargas"
    />

    <!-- Modal de Configuración Electrotécnica -->
    <DeviceSettingsModal
      :abierto="modalAbierto"
      :dispositivo="dispositivoAEditar"
      :guardando="guardando"
      :puede-calibrar="puedeCalibrar"
      :error-guardado="errorGuardado"
      :error-calibracion="errorCalibracion"
      :calibracion-guardada="calibracionGuardada"
      @cerrar="cerrarConfiguracion"
      @guardar="alGuardarConfiguracion"
      @calibrar="alCalibrar"
      @editar-calibracion="limpiarAvisosCalibracion"
    />
  </div>
</template>
