<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

import { obtenerUsuarioActual } from '@/core/services/auth'
import ModalDesactivar2FA from '@/features/auth/components/ModalDesactivar2FA.vue'
import ModalSetup2FA from '@/features/auth/components/ModalSetup2FA.vue'
import PerfilIntegracionesCard from '@/features/perfil/components/PerfilIntegracionesCard.vue'
import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { CONTACTO_PRIVACIDAD_EMAIL, LEGAL_URL, SITIO_URL } from '@/shared/config/constants'
import { logDebug, logError, logInfo, logWarn } from '@/shared/utils/logger'

const auth = useAuthStore()
const { cerrarSesion } = useLogin()

const modalSetupAbierto = ref(false)
const modalDesactivarAbierto = ref(false)
const cargandoPerfil = ref(false)

const totpHabilitado = computed(() => auth.totpHabilitado)
// Misma bandera que la ruta en app/router: sin ruta registrada no hay enlace.
const cambioContrasenaHabilitado = computed(
  () => import.meta.env.VITE_FEATURE_CAMBIO_CONTRASENA === 'true',
)
const dominioSitio = computed(() => SITIO_URL.replace(/^https?:\/\//, ''))

async function cargarEstadoPerfil(): Promise<void> {
  cargandoPerfil.value = true
  try {
    logDebug('auth:perfil:cargar_iniciado', { usuario: auth.usuario })
    const me = await obtenerUsuarioActual()
    auth.restaurarSesion(me)
    if (me.rolRetirado) {
      // Rol retirado: cierre de sesión y el guard lleva a /login con el aviso.
      await cerrarSesion()
      return
    }
    logDebug('auth:perfil:estado_cargado', {
      usuario: me.usuario,
      rol: me.rol,
      totp_enabled: me.totp_enabled,
    })
  } catch (err) {
    logError('auth:perfil:error_cargar_estado', {
      error: err instanceof Error ? err.message : String(err),
    })
  } finally {
    cargandoPerfil.value = false
  }
}

onMounted(() => {
  void cargarEstadoPerfil()
})

function abrirModalSetup(): void {
  try {
    logDebug('auth:2fa:abrir_modal_setup')
    modalSetupAbierto.value = true
  } catch (err) {
    logError('auth:2fa:error_abrir_modal_setup', {
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

function abrirModalDesactivar(): void {
  try {
    logDebug('auth:2fa:abrir_modal_desactivar')
    modalDesactivarAbierto.value = true
  } catch (err) {
    logError('auth:2fa:error_abrir_modal_desactivar', {
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

async function on2FAActivado(): Promise<void> {
  try {
    auth.setTotpHabilitado(true)
    logInfo('auth:2fa:activado_local', { usuario: auth.usuario })
    await cargarEstadoPerfil()
  } catch (err) {
    logWarn('auth:2fa:error_on_activado', {
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

async function on2FADesactivado(): Promise<void> {
  try {
    auth.setTotpHabilitado(false)
    logInfo('auth:2fa:desactivado_local', { usuario: auth.usuario })
    await cargarEstadoPerfil()
  } catch (err) {
    logWarn('auth:2fa:error_on_desactivado', {
      error: err instanceof Error ? err.message : String(err),
    })
  }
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
      <div class="mt-5 border-t border-dm-text-0/10 pt-4 space-y-3">
        <RouterLink
          v-if="cambioContrasenaHabilitado"
          to="/perfil/cambiar-contrasena"
          data-test="enlace-cambiar-contrasena"
          class="block text-sm font-semibold text-dm-primary underline hover:text-dm-text-0"
        >
          Cambiar contraseña
        </RouterLink>
        <BaseButton variante="secundario" class="w-full sm:w-auto" @click="cerrarSesion">
          Salir
        </BaseButton>
      </div>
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
              @click="abrirModalSetup"
            >
              Configurar 2FA
            </BaseButton>
            <BaseButton
              v-else
              data-test="btn-desactivar-2fa"
              variante="secundario"
              class="text-xs text-dm-danger"
              @click="abrirModalDesactivar"
            >
              Desactivar 2FA
            </BaseButton>
          </div>
        </div>
      </div>
    </BaseCard>

    <!-- Conexiones Activas / Integraciones OAuth 2.0 y Servidor MCP -->
    <PerfilIntegracionesCard :rol="auth.rol" />

    <!-- Privacidad y Protección de Datos (Ley 25.326 / ISO 27001) -->
    <BaseCard titulo="Privacidad y Protección de Datos (Ley 25.326)" data-test="card-privacidad">
      <div class="space-y-3 text-xs text-dm-text-muted">
        <p>
          Los datos de tu cuenta y credenciales son tratados con fines estrictamente operativos,
          seguridad de acceso y prestación del servicio de telemetría industrial bajo los estándares
          de la Ley 25.326 de Protección de Datos Personales y el marco ISO/IEC 27001.
        </p>
        <p>
          Para ejercer tus derechos de Acceso, Rectificación, Actualización o Supresión (ARCO),
          puedes escribir a nuestro canal formal:
          <a
            :href="`mailto:${CONTACTO_PRIVACIDAD_EMAIL}`"
            data-test="enlace-contacto-arco"
            class="font-semibold text-dm-primary underline hover:text-dm-text-0 ml-1"
          >
            {{ CONTACTO_PRIVACIDAD_EMAIL }} </a
          >.
        </p>
        <p class="pt-1">
          Consulta nuestros
          <a
            :href="LEGAL_URL"
            target="_blank"
            rel="noopener noreferrer"
            data-test="enlace-legal-institucional"
            class="text-dm-text-0 underline hover:text-dm-primary"
          >
            Términos y Condiciones y Política de Privacidad institucional
          </a>
          en {{ dominioSitio }}.
        </p>
      </div>
    </BaseCard>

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
