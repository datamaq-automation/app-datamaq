<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import { obtenerConsentInfo, procesarConsentimiento } from '@/core/services/oauth'
import type { OAuthConsentInfoResponse } from '@/core/types/oauth'
import { MARCA } from '@/shared/config/marca'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { logError, logInfo } from '@/shared/utils/logger'

const route = useRoute()

const clientId = computed(() => (route.query.client_id as string) || '')
const redirectUri = computed(() => (route.query.redirect_uri as string) || '')
const state = computed(() => (route.query.state as string) || null)
const codeChallenge = computed(() => (route.query.code_challenge as string) || '')
const codeChallengeMethod = computed(() => (route.query.code_challenge_method as string) || 'S256')
const scope = computed(() => (route.query.scope as string) || 'read:telemetria')

const cargando = ref(true)
const procesando = ref(false)
const error = ref<string | null>(null)
const consentInfo = ref<OAuthConsentInfoResponse | null>(null)

const parametrosValidos = computed(
  () => Boolean(clientId.value) && Boolean(redirectUri.value) && Boolean(codeChallenge.value),
)

async function cargarConsentInfo(): Promise<void> {
  if (!parametrosValidos.value) {
    cargando.value = false
    error.value =
      'Parámetros de autorización incompletos (se requieren client_id, redirect_uri y code_challenge).'
    return
  }

  cargando.value = true
  error.value = null
  try {
    const res = await obtenerConsentInfo(clientId.value, scope.value)
    consentInfo.value = res
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : 'No se pudo obtener la información de la aplicación solicitante.'
    error.value = msg
    logError('oauth:consent_info:error', { error: msg, clientId: clientId.value })
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  void cargarConsentInfo()
})

async function autorizar(): Promise<void> {
  if (!parametrosValidos.value || procesando.value) return
  procesando.value = true
  error.value = null
  try {
    logInfo('oauth:consent:autorizando', { clientId: clientId.value })
    const res = await procesarConsentimiento({
      client_id: clientId.value,
      redirect_uri: redirectUri.value,
      code_challenge: codeChallenge.value,
      code_challenge_method: codeChallengeMethod.value,
      scope: scope.value,
      state: state.value,
      aprobado: true,
    })
    window.location.href = res.redirect_url
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : 'No se pudo procesar la autorización. Reintentá.'
    logError('oauth:consent:autorizar_error', { error: error.value })
    procesando.value = false
  }
}

async function cancelar(): Promise<void> {
  if (!parametrosValidos.value || procesando.value) return
  procesando.value = true
  error.value = null
  try {
    logInfo('oauth:consent:cancelando', { clientId: clientId.value })
    const res = await procesarConsentimiento({
      client_id: clientId.value,
      redirect_uri: redirectUri.value,
      code_challenge: codeChallenge.value,
      code_challenge_method: codeChallengeMethod.value,
      scope: scope.value,
      state: state.value,
      aprobado: false,
    })
    window.location.href = res.redirect_url
  } catch (err) {
    logError('oauth:consent:cancelar_error', {
      error: err instanceof Error ? err.message : String(err),
    })
    // Fallback seguro según RFC 6749 si la API falla durante la cancelación
    const sep = redirectUri.value.includes('?') ? '&' : '?'
    let fallback = `${redirectUri.value}${sep}error=access_denied&error_description=El+usuario+cancelo+la+autorizacion`
    if (state.value) fallback += `&state=${encodeURIComponent(state.value)}`
    window.location.href = fallback
  }
}
</script>

<template>
  <main
    class="flex min-h-screen items-center justify-center bg-dm-bg-0 p-4 py-8 text-dm-text-0 sm:p-6"
  >
    <div class="w-full max-w-lg">
      <!-- Marca institucional DataMaq -->
      <div class="mb-6 text-center">
        <h1 class="text-2xl font-bold tracking-tight text-dm-text-0 sm:text-3xl">
          {{ MARCA.nombreCorto }}
        </h1>
        <p class="mt-1 text-xs text-dm-text-muted">Servidor de Autorización OAuth 2.0 / MCP</p>
      </div>

      <!-- Estado de carga inicial -->
      <BaseCard v-if="cargando">
        <div class="flex flex-col items-center justify-center py-12 text-center" role="status">
          <div
            class="h-8 w-8 animate-spin rounded-full border-2 border-dm-primary border-t-transparent mb-4"
          />
          <p class="text-sm text-dm-text-muted">Cargando solicitud de autorización...</p>
        </div>
      </BaseCard>

      <!-- Estado de error -->
      <BaseCard v-else-if="error && !consentInfo">
        <div class="space-y-4 py-2">
          <div class="flex items-center gap-3 text-dm-danger">
            <svg
              class="h-6 w-6 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke-width="1.5"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
            <h2 class="text-base font-semibold">Error de Autorización</h2>
          </div>
          <p class="text-sm text-dm-text-muted" data-test="error-consent-info">{{ error }}</p>
          <div class="pt-2">
            <BaseButton variante="secundario" class="w-full text-xs" @click="cargarConsentInfo">
              Reintentar
            </BaseButton>
          </div>
        </div>
      </BaseCard>

      <!-- Tarjeta principal de consentimiento -->
      <BaseCard v-else>
        <div class="space-y-6">
          <!-- Cabecera de la aplicación solicitante -->
          <div class="flex items-start gap-4">
            <div
              class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-dm-surface-1 border border-dm-border-0/50 shadow-inner"
            >
              <!-- Icono de Anthropic / Claude o Asistente -->
              <svg
                v-if="
                  consentInfo?.client_icon === 'anthropic' ||
                  consentInfo?.client_id.includes('claude')
                "
                class="h-7 w-7 text-dm-primary"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M17.47 4.5H6.53C5.41 4.5 4.5 5.41 4.5 6.53v10.94c0 1.12.91 2.03 2.03 2.03h10.94c1.12 0 2.03-.91 2.03-2.03V6.53c0-1.12-.91-2.03-2.03-2.03zm-3.05 10.97l-2.42-4.18-2.42 4.18H7.31l3.52-6.07V7.12h2.34v2.28l3.52 6.07h-2.27z"
                />
              </svg>
              <svg
                v-else
                class="h-6 w-6 text-dm-primary"
                fill="none"
                viewBox="0 0 24 24"
                stroke-width="1.5"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"
                />
              </svg>
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <h2 class="text-lg font-bold text-dm-text-0 truncate">
                  Conectar con {{ consentInfo?.client_name ?? 'Claude (Anthropic)' }}
                </h2>
              </div>
              <p class="text-xs text-dm-text-muted mt-0.5">
                Esta aplicación solicita vincularse a tu cuenta mediante OAuth 2.0 PKCE.
              </p>
            </div>
          </div>

          <!-- Planta y Organización asociada -->
          <div
            class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-3.5 space-y-1"
            data-test="contexto-planta"
          >
            <div class="flex items-center justify-between text-xs">
              <span class="text-dm-text-muted">Planta asociada:</span>
              <BaseBadge
                :etiqueta="consentInfo?.planta_activa_nombre ?? 'Planta Principal'"
                variante="info"
              />
            </div>
            <p class="text-[11px] text-dm-text-muted/80 pt-1">
              La conexión solo tendrá visibilidad de los medidores y analíticas pertenecientes a
              esta planta.
            </p>
          </div>

          <!-- Lista detallada de permisos (scopes) -->
          <div class="space-y-3">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-dm-text-muted">
              Permisos solicitados
            </h3>
            <ul class="space-y-2.5">
              <li
                v-for="s in consentInfo?.scopes"
                :key="s.scope"
                class="flex items-start gap-3 rounded-lg bg-dm-surface-1/20 p-2.5 text-xs border border-dm-border-0/20"
              >
                <div class="mt-0.5 shrink-0 rounded-full bg-dm-success/15 p-1 text-dm-success">
                  <svg
                    class="h-3.5 w-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke-width="2.5"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M4.5 12.75l6 6 9-13.5"
                    />
                  </svg>
                </div>
                <div>
                  <span class="font-semibold text-dm-text-0">{{ s.scope }}</span>
                  <p class="text-dm-text-muted mt-0.5">{{ s.descripcion }}</p>
                </div>
              </li>
            </ul>
          </div>

          <!-- Mensaje de aviso y error en procesamiento si ocurre -->
          <div
            v-if="error"
            class="rounded-xl border border-dm-danger/30 bg-dm-danger/10 p-3 text-xs text-dm-danger"
          >
            {{ error }}
          </div>

          <p class="text-[11px] text-dm-text-muted text-center">
            Podés revocar esta autorización en cualquier momento desde tu Perfil de usuario.
          </p>

          <!-- Botones de Acción -->
          <div class="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <BaseButton
              variante="secundario"
              class="w-full sm:w-1/2 text-xs"
              :deshabilitado="procesando"
              data-test="btn-cancelar"
              @click="cancelar"
            >
              Cancelar
            </BaseButton>

            <BaseButton
              variante="primario"
              class="w-full sm:w-1/2 text-xs font-semibold"
              :deshabilitado="procesando"
              data-test="btn-autorizar"
              @click="autorizar"
            >
              <span v-if="procesando" class="flex items-center gap-2">
                <span
                  class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-dm-bg-0 border-t-transparent"
                />
                Procesando...
              </span>
              <span v-else>Autorizar Conexión</span>
            </BaseButton>
          </div>
        </div>
      </BaseCard>
    </div>
  </main>
</template>
