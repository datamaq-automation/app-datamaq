<script setup lang="ts">
import { ref } from 'vue'

import { useLogin } from '@/features/auth/composables/useLogin'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'

const usuario = ref('')
const contrasena = ref('')
const { cargando, error, iniciarSesion } = useLogin()

async function enviar(): Promise<void> {
  await iniciarSesion({ usuario: usuario.value, contrasena: contrasena.value })
}
</script>

<template>
  <BaseCard titulo="Iniciar sesión">
    <form class="flex flex-col gap-4" @submit.prevent="enviar">
      <div class="flex flex-col gap-1">
        <label for="usuario" class="text-sm font-medium text-slate-700">Usuario</label>
        <input
          id="usuario"
          v-model="usuario"
          name="usuario"
          type="text"
          required
          autocomplete="username"
          class="rounded border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div class="flex flex-col gap-1">
        <label for="contrasena" class="text-sm font-medium text-slate-700">Contraseña</label>
        <input
          id="contrasena"
          v-model="contrasena"
          name="contrasena"
          type="password"
          required
          autocomplete="current-password"
          class="rounded border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <p v-if="error" role="alert" class="text-sm text-red-600">
        {{ error }}
      </p>

      <BaseButton tipo="submit" :deshabilitado="cargando">
        {{ cargando ? 'Ingresando…' : 'Ingresar' }}
      </BaseButton>
    </form>
  </BaseCard>
</template>
