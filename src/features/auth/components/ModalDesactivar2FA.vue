<script setup lang="ts">
import { ref, watch } from 'vue'

import { desactivar2FA } from '@/core/services/auth'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { logError, logInfo } from '@/shared/utils/logger'

const props = defineProps<{
  abierto: boolean
}>()

const emit = defineEmits<{
  cerrar: []
  desactivado: []
}>()

const contrasena = ref('')
const codigo = ref('')
const cargando = ref(false)
const error = ref<string | null>(null)

watch(
  () => props.abierto,
  (abierto) => {
    if (!abierto) {
      contrasena.value = ''
      codigo.value = ''
      error.value = null
    }
  },
)

async function manejarDesactivar(): Promise<void> {
  if (!contrasena.value || !codigo.value) return
  cargando.value = true
  error.value = null
  try {
    logInfo('auth:2fa:desactivar_iniciado')
    await desactivar2FA({
      contrasena: contrasena.value,
      codigo: codigo.value.trim(),
    })
    logInfo('auth:2fa:desactivar_exitoso')
    emit('desactivado')
    emit('cerrar')
  } catch (e) {
    error.value =
      e instanceof Error ? e.message : 'No se pudo desactivar 2FA. Verificá contraseña y código.'
    logError('auth:2fa:desactivar_error', { error: error.value })
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <div
    v-if="abierto"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    role="dialog"
    aria-modal="true"
    aria-label="Desactivar autenticación de dos factores"
  >
    <div
      class="w-full max-w-md rounded-2xl border border-dm-border-0 bg-dm-surface-0 p-6 shadow-2xl space-y-4"
    >
      <div class="flex items-center justify-between border-b border-dm-border-0/50 pb-3">
        <h3 class="text-lg font-bold text-dm-danger">Desactivar 2FA</h3>
        <button
          type="button"
          class="rounded-lg p-1 text-dm-text-muted hover:bg-dm-surface-1 hover:text-dm-text-0"
          @click="emit('cerrar')"
        >
          ✕
        </button>
      </div>

      <p class="text-xs text-dm-text-muted">
        Por seguridad, confirmá tu contraseña actual y un código TOTP de tu aplicación para remover
        el segundo factor.
      </p>

      <form class="space-y-3" @submit.prevent="manejarDesactivar">
        <div class="flex flex-col gap-1">
          <label for="desactivar-contrasena" class="text-sm font-semibold text-dm-text-muted">
            Contraseña actual
          </label>
          <input
            id="desactivar-contrasena"
            v-model="contrasena"
            type="password"
            required
            class="rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-1.5 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
          />
        </div>

        <div class="flex flex-col gap-1">
          <label for="desactivar-codigo" class="text-sm font-semibold text-dm-text-muted">
            Código 2FA actual
          </label>
          <input
            id="desactivar-codigo"
            v-model="codigo"
            type="text"
            required
            maxlength="12"
            placeholder="Ej: 123456"
            class="rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-1.5 font-mono text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
          />
        </div>

        <p v-if="error" role="alert" class="text-xs text-dm-danger">
          {{ error }}
        </p>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-dm-border-0/50">
          <BaseButton tipo="button" variante="secundario" @click="emit('cerrar')">
            Cancelar
          </BaseButton>
          <BaseButton tipo="submit" :deshabilitado="cargando || !contrasena || !codigo">
            {{ cargando ? 'Desactivando…' : 'Desactivar 2FA' }}
          </BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>
