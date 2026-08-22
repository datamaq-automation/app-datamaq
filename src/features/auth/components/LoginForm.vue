<script setup lang="ts">
import { ref } from 'vue'

import { useLogin } from '@/features/auth/composables/useLogin'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'

const usuario = ref('')
const contrasena = ref('')
const { cargando, error, iniciarSesion, entrarComoInvitado } = useLogin()

async function enviar(): Promise<void> {
  await iniciarSesion({ usuario: usuario.value, contrasena: contrasena.value })
}

async function entrarInvitado(): Promise<void> {
  await entrarComoInvitado()
}
</script>

<template>
  <BaseCard titulo="Iniciar sesión">
    <form class="flex flex-col gap-3" @submit.prevent="enviar">
      <div class="flex flex-col gap-1">
        <label for="usuario" class="text-sm font-semibold text-dm-text-muted">Usuario</label>
        <input
          id="usuario"
          v-model="usuario"
          name="usuario"
          type="text"
          required
          autocomplete="username"
          class="rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-1.5 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
        />
      </div>

      <div class="flex flex-col gap-1">
        <label for="contrasena" class="text-sm font-semibold text-dm-text-muted">Contraseña</label>
        <input
          id="contrasena"
          v-model="contrasena"
          name="contrasena"
          type="password"
          required
          autocomplete="current-password"
          class="rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-1.5 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
        />
      </div>

      <p v-if="error" role="alert" class="text-sm text-dm-danger">
        {{ error }}
      </p>

      <BaseButton tipo="submit" :deshabilitado="cargando">
        {{ cargando ? 'Ingresando…' : 'Ingresar' }}
      </BaseButton>

      <BaseButton
        tipo="button"
        variante="secundario"
        :deshabilitado="cargando"
        @click="entrarInvitado"
      >
        Entrar como invitado
      </BaseButton>
    </form>
  </BaseCard>
</template>
