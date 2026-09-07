<script setup lang="ts">
import { ref } from 'vue'

import ModalDesactivar2FA from '@/features/auth/components/ModalDesactivar2FA.vue'
import ModalSetup2FA from '@/features/auth/components/ModalSetup2FA.vue'
import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'

const auth = useAuthStore()
const { cerrarSesion } = useLogin()

const modalSetupAbierto = ref(false)
const modalDesactivarAbierto = ref(false)
const totpHabilitado = ref(false)

function on2FAActivado(): void {
  totpHabilitado.value = true
}

function on2FADesactivado(): void {
  totpHabilitado.value = false
}
</script>

<template>
  <main class="mx-auto max-w-3xl px-3 py-6 sm:px-4 sm:py-8 space-y-6">
    <h1 class="text-2xl font-bold text-dm-text-0 sm:text-3xl">Mi cuenta</h1>

    <!-- Datos de la cuenta -->
    <BaseCard titulo="Datos de la cuenta">
      <dl class="space-y-3">
        <div>
          <dt class="text-sm text-dm-text-muted">Usuario</dt>
          <dd class="text-lg font-semibold text-dm-text-0">{{ auth.usuario ?? '—' }}</dd>
        </div>
        <div>
          <dt class="text-sm text-dm-text-muted">Rol</dt>
          <dd class="text-lg font-semibold text-dm-text-0">{{ auth.rol ?? '—' }}</dd>
        </div>
      </dl>
    </BaseCard>

    <!-- Seguridad y 2FA -->
    <BaseCard titulo="Seguridad y Autenticación de Dos Factores (2FA)">
      <div class="space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-sm font-semibold text-dm-text-0"
                >Autenticador TOTP (Google / Bitwarden)</span
              >
              <BaseBadge
                :etiqueta="totpHabilitado ? 'Habilitado' : 'Desactivado'"
                :variante="totpHabilitado ? 'exito' : 'neutro'"
              />
            </div>
            <p class="text-xs text-dm-text-muted mt-1">
              Agrega una capa adicional de protección exigiendo un código temporal de 6 dígitos cada
              vez que inicies sesión.
            </p>
          </div>

          <div>
            <BaseButton
              v-if="!totpHabilitado"
              data-test="btn-configurar-2fa"
              variante="primario"
              class="text-xs"
              @click="modalSetupAbierto = true"
            >
              Configurar 2FA
            </BaseButton>
            <BaseButton
              v-else
              data-test="btn-desactivar-2fa"
              variante="secundario"
              class="text-xs text-dm-danger"
              @click="modalDesactivarAbierto = true"
            >
              Desactivar 2FA
            </BaseButton>
          </div>
        </div>
      </div>
    </BaseCard>

    <div>
      <BaseButton variante="secundario" class="w-full sm:w-auto" @click="cerrarSesion">
        Salir
      </BaseButton>
    </div>

    <!-- Modales de 2FA -->
    <ModalSetup2FA
      :abierto="modalSetupAbierto"
      @cerrar="modalSetupAbierto = false"
      @activado="on2FAActivado"
    />

    <ModalDesactivar2FA
      :abierto="modalDesactivarAbierto"
      @cerrar="modalDesactivarAbierto = false"
      @desactivado="on2FADesactivado"
    />
  </main>
</template>
