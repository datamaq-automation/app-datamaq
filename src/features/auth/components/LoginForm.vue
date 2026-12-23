<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { AVISO_CIERRE_SIN_CONFIRMAR, AVISO_ROL_RETIRADO } from '@/features/auth/avisos'
import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { SITIO_URL } from '@/shared/config/constants'
import { MARCA_COMERCIAL } from '@/shared/config/marcas'

const dominioSitio = computed(() => SITIO_URL.replace(/^https?:\/\//, ''))
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'

const route = useRoute()

const auth = useAuthStore()
const usuario = ref('')
const contrasena = ref('')
const codigo2fa = ref('')
const recordarDispositivo = ref(true)
const mostrarContrasena = ref(false)

const mostrarRecuperar = ref(false)
const usuarioRecuperar = ref('')
const mensajeRecuperacion = ref<string | null>(null)

const { cargando, error, iniciarSesion, verificarCodigo2FA, solicitarRecuperacion } = useLogin()

if (route?.query?.bloqueo === 'no_cooperativa') {
  error.value = `Acceso exclusivo para cooperativas y empresas autogestionadas. Podés acceder a tu cuenta comercial en ${MARCA_COMERCIAL.appUrl}.`
}
// Acceso retirado: es una negativa, no una confirmación, así que va por el canal de error (rojo).
if (route?.query?.aviso === 'rol_retirado') {
  error.value = AVISO_ROL_RETIRADO
}
if (route?.query?.aviso === 'cierre_sin_confirmar') {
  error.value = AVISO_CIERRE_SIN_CONFIRMAR
}

// Tras cambiar la contraseña, expirar por inactividad o finalizar la sesión, se muestra aviso explicativo (no es error).
const avisoLogin = ref<string | null>(
  route?.query?.aviso === 'contrasena_cambiada'
    ? 'Cambiaste tu contraseña. Iniciá sesión con la nueva.'
    : route?.query?.motivo === 'inactividad'
      ? 'Tu sesión en la terminal expiró por inactividad. Por seguridad, iniciá sesión nuevamente.'
      : route?.query?.aviso === 'sesion_expirada' ||
          route?.query?.motivo === 'sesion_expirada' ||
          route?.query?.aviso === 'sesion_finalizada'
        ? 'Tu sesión venció. Volvé a iniciar sesión.'
        : null,
)

async function enviar(): Promise<void> {
  await iniciarSesion({ usuario: usuario.value, contrasena: contrasena.value })
}

async function enviar2FA(): Promise<void> {
  if (!codigo2fa.value.trim()) return
  await verificarCodigo2FA(codigo2fa.value.trim(), recordarDispositivo.value)
}

watch(codigo2fa, (nuevo) => {
  const limpio = nuevo.trim()
  if (limpio.length === 6 && /^\d+$/.test(limpio)) {
    void enviar2FA()
  }
})

function volverDe2FA(): void {
  auth.cancelarMfa()
  codigo2fa.value = ''
}

async function enviarRecuperacion(): Promise<void> {
  if (!usuarioRecuperar.value.trim()) return
  const msg = await solicitarRecuperacion(usuarioRecuperar.value.trim())
  if (msg) {
    mensajeRecuperacion.value = msg
  }
}

function cancelarRecuperacion(): void {
  mostrarRecuperar.value = false
  usuarioRecuperar.value = ''
  mensajeRecuperacion.value = null
}

function abrirRecuperar(): void {
  mostrarRecuperar.value = true
  usuarioRecuperar.value = usuario.value
}
</script>

<template>
  <BaseCard :titulo="auth.requiere2FA ? 'Verificación de dos factores' : 'Iniciar sesión'">
    <!-- 1. PASO 2FA (TOTP o código de respaldo) -->
    <form v-if="auth.requiere2FA" class="flex flex-col gap-3" @submit.prevent="enviar2FA">
      <p class="text-xs text-dm-text-muted">
        Ingresá el código de 6 dígitos de tu aplicación autenticadora (Google Authenticator,
        Bitwarden, etc.) o un código de respaldo de 8 caracteres.
      </p>

      <div class="flex flex-col gap-1">
        <label for="codigo2fa" class="text-sm font-semibold text-dm-text-muted"
          >Código de seguridad</label
        >
        <input
          id="codigo2fa"
          v-model="codigo2fa"
          name="codigo2fa"
          type="text"
          required
          autofocus
          autocomplete="one-time-code"
          placeholder="Ej: 123456 o A1B2C3D4"
          class="rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-2 font-mono text-center text-lg tracking-widest text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
        />
      </div>

      <label class="flex items-center gap-2 text-xs text-dm-text-muted cursor-pointer select-none">
        <input
          id="recordar_dispositivo"
          v-model="recordarDispositivo"
          data-test="check-recordar-dispositivo"
          type="checkbox"
          class="rounded border-dm-border-0 bg-dm-surface-1 text-dm-primary focus:ring-dm-primary/50 cursor-pointer"
        />
        <span>Recordar este dispositivo durante 30 días</span>
      </label>

      <p v-if="error" role="alert" class="text-sm text-dm-danger">
        {{ error }}
      </p>

      <BaseButton
        data-test="btn-verificar-2fa"
        tipo="submit"
        :deshabilitado="cargando || !codigo2fa.trim()"
      >
        {{ cargando ? 'Verificando…' : 'Verificar e ingresar' }}
      </BaseButton>

      <BaseButton
        tipo="button"
        variante="secundario"
        :deshabilitado="cargando"
        @click="volverDe2FA"
      >
        Volver al inicio de sesión
      </BaseButton>
    </form>

    <!-- 2. PASO DE LOGIN ESTÁNDAR -->
    <form v-else class="flex flex-col gap-3" @submit.prevent="enviar">
      <div class="flex flex-col gap-1">
        <label for="usuario" class="text-sm font-semibold text-dm-text-muted"
          >Correo electrónico</label
        >
        <input
          id="usuario"
          v-model="usuario"
          name="usuario"
          type="email"
          required
          autocomplete="username"
          :placeholder="`ejemplo@${dominioSitio}`"
          class="rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-1.5 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
        />
      </div>

      <div class="flex flex-col gap-1">
        <div class="flex items-center justify-between">
          <label for="contrasena" class="text-sm font-semibold text-dm-text-muted"
            >Contraseña</label
          >
          <button
            type="button"
            class="text-xs text-dm-primary hover:underline"
            @click="abrirRecuperar"
          >
            ¿Olvidaste tu contraseña?
          </button>
        </div>
        <div class="relative">
          <input
            id="contrasena"
            v-model="contrasena"
            name="contrasena"
            :type="mostrarContrasena ? 'text' : 'password'"
            required
            autocomplete="current-password"
            class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-1.5 pr-10 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
          />
          <button
            type="button"
            class="absolute inset-y-0 right-2 flex items-center text-xs text-dm-text-muted hover:text-dm-text-0"
            :aria-label="mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'"
            @click="mostrarContrasena = !mostrarContrasena"
          >
            {{ mostrarContrasena ? 'Ocultar' : 'Mostrar' }}
          </button>
        </div>
      </div>

      <p
        v-if="avisoLogin"
        data-test="aviso-login"
        class="rounded-xl border border-dm-success/30 bg-dm-success/10 p-3 text-xs text-dm-success"
      >
        {{ avisoLogin }}
      </p>
      <p v-if="error" role="alert" class="text-sm text-dm-danger">
        {{ error }}
      </p>

      <BaseButton tipo="submit" :deshabilitado="cargando">
        {{ cargando ? 'Ingresando…' : 'Ingresar' }}
      </BaseButton>
    </form>

    <!-- Modal / Drawer para recuperación de contraseña -->
    <div
      v-if="mostrarRecuperar"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Recuperar contraseña"
    >
      <div
        class="w-full max-w-md rounded-2xl border border-dm-border-0 bg-dm-surface-0 p-6 shadow-xl space-y-4"
      >
        <h3 class="text-lg font-bold text-dm-text-0">Recuperar contraseña</h3>
        <p class="text-xs text-dm-text-muted">
          Ingresá tu correo electrónico. Si la cuenta existe, recibirás un enlace válido por 15
          minutos para restablecer tu clave.
        </p>

        <div
          v-if="mensajeRecuperacion"
          class="rounded-xl border border-dm-success/30 bg-dm-success/10 p-3 text-xs text-dm-success"
        >
          {{ mensajeRecuperacion }}
        </div>

        <form v-else class="space-y-3" @submit.prevent="enviarRecuperacion">
          <div class="flex flex-col gap-1">
            <label for="usuario-recuperar" class="text-sm font-semibold text-dm-text-muted"
              >Correo electrónico</label
            >
            <input
              id="usuario-recuperar"
              v-model="usuarioRecuperar"
              type="email"
              required
              class="rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-1.5 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
              :placeholder="`tu-correo@${dominioSitio}`"
            />
          </div>

          <p v-if="error" role="alert" class="text-sm text-dm-danger">
            {{ error }}
          </p>

          <div class="flex items-center justify-end gap-2 pt-2">
            <BaseButton tipo="button" variante="secundario" @click="cancelarRecuperacion">
              Cancelar
            </BaseButton>
            <BaseButton tipo="submit" :deshabilitado="cargando || !usuarioRecuperar.trim()">
              {{ cargando ? 'Enviando…' : 'Enviar instrucciones' }}
            </BaseButton>
          </div>
        </form>

        <div v-if="mensajeRecuperacion" class="flex justify-end pt-2">
          <BaseButton tipo="button" @click="cancelarRecuperacion"> Entendido </BaseButton>
        </div>
      </div>
    </div>
  </BaseCard>
</template>
