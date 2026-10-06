<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { NodoCriterios } from '@/shared/schemas/nodo'
import { fetchNodoConCriterios } from '@/shared/services/nodosService'
import BaseButton from '@/shared/ui/BaseButton.vue'

interface Props {
  nodoId: string
}

const props = defineProps<Props>()

const nodo = ref<NodoCriterios | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const activeTab = ref<'descripcion' | 'funcion' | 'electrica' | 'medicion' | 'estado'>(
  'descripcion',
)

onMounted(async () => {
  await cargarNodo()
})

async function cargarNodo() {
  loading.value = true
  error.value = null
  try {
    nodo.value = await fetchNodoConCriterios(props.nodoId)
    if (!nodo.value) {
      error.value = 'No se pudieron cargar los criterios del nodo'
    }
  } catch (e) {
    error.value = 'Error al cargar criterios'
  } finally {
    loading.value = false
  }
}

const colorVoltaje = computed(() => {
  if (!nodo.value?.voltaje) return 'text-yellow-600'
  return 'text-green-600'
})

const colorEstado = computed(() => {
  if (!nodo.value?.estado) return 'text-yellow-600'
  if (nodo.value.estado === 'en_servicio') return 'text-green-600'
  if (nodo.value.estado === 'reserva_fria') return 'text-yellow-600'
  return 'text-red-600'
})

const indicadorEstado = computed(() => {
  switch (nodo.value?.estado) {
    case 'en_servicio':
      return '✓'
    case 'reserva_fria':
      return '⚠️'
    case 'fuera_servicio':
      return '✗'
    default:
      return '?'
  }
})
</script>

<template>
  <div class="panel-criterios bg-dm-surface-0 rounded-lg p-6 shadow-sm">
    <h3 class="text-lg font-bold text-dm-text-0 mb-4">Criterios Técnicos</h3>

    <div v-if="loading" class="flex items-center gap-2 text-sm text-dm-text-1">
      <div class="spinner"></div>
      Cargando criterios...
    </div>

    <div v-else-if="error" class="p-3 rounded bg-red-50 text-red-800 text-sm mb-4">
      {{ error }}
      <BaseButton class="mt-2 text-xs" @click="cargarNodo"> Reintentar </BaseButton>
    </div>

    <div v-else-if="nodo" class="space-y-3">
      <!-- Tabs -->
      <div class="flex gap-1 border-b border-dm-border overflow-x-auto">
        <button
          v-for="tab in ['descripcion', 'funcion', 'electrica', 'medicion', 'estado'] as const"
          :key="tab"
          :class="[
            'px-3 py-2 text-xs font-medium whitespace-nowrap',
            activeTab === tab
              ? 'border-b-2 border-dm-primary text-dm-primary'
              : 'text-dm-text-1 hover:text-dm-text-0',
          ]"
          @click="activeTab = tab"
        >
          {{
            tab === 'descripcion'
              ? 'Descripción'
              : tab === 'funcion'
                ? 'Función Técnica'
                : tab === 'electrica'
                  ? 'Especificación Eléctrica'
                  : tab === 'medicion'
                    ? 'Trazabilidad'
                    : 'Estado Operacional'
          }}
        </button>
      </div>

      <!-- Contenido por tab -->
      <div class="mt-4 space-y-2">
        <!-- Descripción -->
        <div v-if="activeTab === 'descripcion'" class="space-y-2">
          <p class="text-sm"><span class="font-medium">Nombre:</span> {{ nodo.nombre }}</p>
          <p class="text-sm"><span class="font-medium">Tipo:</span> {{ nodo.tipo }}</p>
          <p class="text-sm">
            <span class="font-medium">Nivel Tensión:</span> {{ nodo.nivel_tension || '—' }}
          </p>
        </div>

        <!-- Función Técnica -->
        <div v-if="activeTab === 'funcion'" class="space-y-2">
          <p class="text-sm">
            <span class="font-medium">Sector:</span>
            <span :class="nodo.sector ? 'text-green-600' : 'text-yellow-600'">
              {{ nodo.sector || '⚠️ No especificado' }}
            </span>
          </p>
          <p class="text-sm text-dm-text-1">
            {{ nodo.sector || 'Sector sin definir' }}
          </p>
        </div>

        <!-- Especificación Eléctrica -->
        <div v-if="activeTab === 'electrica'" class="space-y-2">
          <p class="text-sm">
            <span class="font-medium">Voltaje:</span>
            <span :class="colorVoltaje">
              {{ nodo.voltaje || '⚠️ No especificado' }}
            </span>
          </p>
          <p class="text-sm">
            <span class="font-medium">Corriente Nominal:</span>
            <span :class="nodo.corriente_nominal ? 'text-green-600' : 'text-yellow-600'">
              {{ nodo.corriente_nominal ? `${nodo.corriente_nominal} A` : '⚠️ No especificado' }}
            </span>
          </p>
          <p class="text-sm">
            <span class="font-medium">Tipo Fase:</span>
            <span :class="nodo.tipo_fase ? 'text-green-600' : 'text-yellow-600'">
              {{ nodo.tipo_fase || '⚠️ No especificado' }}
            </span>
          </p>
        </div>

        <!-- Trazabilidad de Medición -->
        <div v-if="activeTab === 'medicion'" class="space-y-2">
          <p class="text-sm">
            <span class="font-medium">Dispositivo Medidor:</span>
            <span :class="nodo.device_id ? 'text-green-600' : 'text-yellow-600'">
              {{ nodo.device_id || '⚠️ Sin medidor asignado' }}
            </span>
          </p>
          <p class="text-xs text-dm-text-1 mt-2">
            {{ nodo.device_id ? 'Medición 100% configurada' : 'Nodo virtual sin medición directa' }}
          </p>
        </div>

        <!-- Estado Operacional -->
        <div v-if="activeTab === 'estado'" class="space-y-2">
          <p class="text-sm">
            <span class="font-medium">Estado:</span>
            <span :class="colorEstado" class="font-bold">
              {{ indicadorEstado }}
              {{
                nodo.estado === 'en_servicio'
                  ? 'En Servicio'
                  : nodo.estado === 'reserva_fria'
                    ? 'Reserva Fría'
                    : nodo.estado === 'fuera_servicio'
                      ? 'Fuera de Servicio'
                      : 'No especificado'
              }}
            </span>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.spinner {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid #e0e0e0;
  border-top-color: #1976d2;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
