<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useLogin } from '@/features/auth/composables/useLogin'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'

const route = useRoute()
const router = useRouter()
const { cargando, error, restablecerClave } = useLogin()

const token = computed(() => (route.query.token as string) || '')
const nuevaContrasena = ref('')
const confirmarContrasena = ref('')
const errorLocal = ref<string | null>(null)
const restablecidoExitoso = ref(false)

async function manejarRestablecer(): Promise<void> {
  errorLocal.value = null

  if (!token.value) {
    errorLocal.value = 'El enlace de recuperación es inválido o no incluye el token.'
    return
  }

  if (nuevaContrasena.value.length < 8) {
    errorLocal.value = 'La nueva contraseña debe tener al menos 8 caracteres.'
    return
  }

  if (nuevaContrasena.value !== confirmarContrasena.value) {
    errorLocal.value = 'Las contraseñas no coinciden.'
    return
  }

  const exito = await restablecerClave(token.value, nuevaContrasena.value)
  if (exito) {
    restablecidoExitoso.value = true
  }
}

function irALogin(): void {
  void router.push('/login')
}
</script>

<template>
  <div class="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4">
    <div class="w-full max-w-md">
      <BaseCard titulo="Restablecer contraseña">
        <!-- Estado exitoso -->
        <div v-if="restablecidoExitoso" class="space-y-4">
          <div
            class="rounded-xl border border-dm-success/30 bg-dm-success/10 p-4 text-sm text-dm-success"
            role="status"
          >
            Contraseña restablecida exitosamente. Ya podés iniciar sesión con tus nuevas
            credenciales.
          </div>
          <BaseButton class="w-full" @click="irALogin"> Iniciar sesión </BaseButton>
        </div>

        <!-- Token ausente -->
        <div v-else-if="!token" class="space-y-4">
          <p class="text-sm text-dm-danger" role="alert">
            El enlace de recuperación es inválido o le falta el token de seguridad.
          </p>
          <BaseButton variante="secundario" class="w-full" @click="irALogin">
            Volver al inicio de sesión
          </BaseButton>
        </div>

        <!-- Formulario de cambio de contraseña -->
        <form v-else class="flex flex-col gap-4" @submit.prevent="manejarRestablecer">
          <p class="text-xs text-dm-text-muted">
            Ingresá tu nueva contraseña. Debe contener un mínimo de 8 caracteres.
          </p>

          <div class="flex flex-col gap-1">
            <label for="nueva-contrasena" class="text-sm font-semibold text-dm-text-muted">
              Nueva contraseña
            </label>
            <input
              id="nueva-contrasena"
              v-model="nuevaContrasena"
              type="password"
              required
              autocomplete="new-password"
              class="rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-1.5 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
            />
          </div>

          <div class="flex flex-col gap-1">
            <label for="confirmar-contrasena" class="text-sm font-semibold text-dm-text-muted">
              Confirmar nueva contraseña
            </label>
            <input
              id="confirmar-contrasena"
              v-model="confirmarContrasena"
              type="password"
              required
              autocomplete="new-password"
              class="rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-1.5 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
            />
          </div>

          <p v-if="errorLocal || error" role="alert" class="text-sm text-dm-danger">
            {{ errorLocal || error }}
          </p>

          <BaseButton tipo="submit" :deshabilitado="cargando">
            {{ cargando ? 'Guardando…' : 'Guardar nueva contraseña' }}
          </BaseButton>

          <BaseButton
            tipo="button"
            variante="secundario"
            :deshabilitado="cargando"
            @click="irALogin"
          >
            Cancelar y volver al login
          </BaseButton>
        </form>
      </BaseCard>
    </div>
  </div>
</template>
