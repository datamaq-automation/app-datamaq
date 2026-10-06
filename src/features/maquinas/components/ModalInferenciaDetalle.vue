<script setup lang="ts">
import { ref } from 'vue'
import type { MaquinaInferida } from '@/shared/schemas/maquina'
import { enviarFeedbackMaquinaInferida } from '@/features/maquinas/services/maquinasInferidaService'
import BaseButton from '@/shared/ui/BaseButton.vue'

interface Props {
  maquina: MaquinaInferida | null
  dispositivoId: string
}

interface Emits {
  (e: 'cerrar'): void
  (e: 'aceptar', maquinaId: string): void
  (e: 'rechazar', maquinaId: string): void
  (e: 'revisar-despues', maquinaId: string): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const guardando = ref(false)
const error = ref<string | null>(null)

async function handleAceptar() {
  if (!props.maquina) return
  try {
    guardando.value = true
    await enviarFeedbackMaquinaInferida(props.dispositivoId, props.maquina.id, 'aceptar')
    emit('aceptar', props.maquina.id)
    emit('cerrar')
  } catch (e) {
    error.value = 'Error al aceptar máquina'
  } finally {
    guardando.value = false
  }
}

async function handleRechazar() {
  if (!props.maquina) return
  try {
    guardando.value = true
    await enviarFeedbackMaquinaInferida(props.dispositivoId, props.maquina.id, 'rechazar')
    emit('rechazar', props.maquina.id)
    emit('cerrar')
  } catch (e) {
    error.value = 'Error al rechazar máquina'
  } finally {
    guardando.value = false
  }
}

function handleRevisarDespues() {
  if (!props.maquina) return
  localStorage.setItem(`revisar-despues-${props.maquina.id}`, JSON.stringify(props.maquina))
  emit('revisar-despues', props.maquina.id)
  emit('cerrar')
}
</script>

<template>
  <div
    v-if="maquina"
    class="modal-overlay fixed inset-0 flex items-center justify-center bg-black/50"
  >
    <div class="modal-content bg-dm-surface-0 rounded-xl p-6 max-w-md w-full mx-4 shadow-lg">
      <h2 class="text-xl font-bold text-dm-text-0 mb-4">Detalles de Máquina Inferida</h2>

      <div class="space-y-3 mb-6">
        <div class="flex justify-between">
          <span class="text-sm text-dm-text-1">Nombre:</span>
          <span class="text-sm font-medium">{{ maquina.nombre }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-sm text-dm-text-1">Tipo:</span>
          <span class="text-sm font-medium">{{ maquina.tipo_maquina }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-sm text-dm-text-1">Confianza:</span>
          <span class="text-sm font-medium">{{ (maquina.confianza * 100).toFixed(0) }}%</span>
        </div>
        <div class="flex justify-between">
          <span class="text-sm text-dm-text-1">Energía/mes:</span>
          <span class="text-sm font-medium">{{ maquina.energia_kwh_mes.toFixed(2) }} kWh</span>
        </div>
        <div class="flex justify-between">
          <span class="text-sm text-dm-text-1">Costo estimado:</span>
          <span class="text-sm font-medium">ARS {{ maquina.costo_estimado_ars.toFixed(2) }}</span>
        </div>
        <div v-if="maquina.patrones_detectados.length > 0" class="mt-3">
          <span class="text-sm text-dm-text-1">Patrones detectados:</span>
          <ul class="mt-1 space-y-1">
            <li v-for="patron in maquina.patrones_detectados" :key="patron" class="text-xs">
              • {{ patron }}
            </li>
          </ul>
        </div>
      </div>

      <div v-if="error" class="mb-4 p-3 rounded bg-dm-danger/10 text-dm-danger text-xs">
        {{ error }}
      </div>

      <div class="flex gap-2">
        <BaseButton
          :deshabilitado="guardando"
          class="flex-1 bg-dm-success text-white"
          @click="handleAceptar"
        >
          ✓ Aceptar
        </BaseButton>
        <BaseButton
          :deshabilitado="guardando"
          class="flex-1 bg-dm-danger text-white"
          @click="handleRechazar"
        >
          ✗ Rechazar
        </BaseButton>
        <BaseButton
          :deshabilitado="guardando"
          class="flex-1 bg-dm-warning text-white"
          @click="handleRevisarDespues"
        >
          🔍 Revisar
        </BaseButton>
      </div>

      <button
        class="w-full mt-3 text-sm text-dm-text-1 hover:text-dm-text-0"
        @click="$emit('cerrar')"
      >
        Cerrar
      </button>
    </div>
  </div>
</template>

<style scoped>
.modal-overlay {
  animation: fadeInOverlay 0.2s ease-in;
}

.modal-content {
  animation: slideUp 0.3s ease-out;
}

@keyframes fadeInOverlay {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slideUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
</style>
