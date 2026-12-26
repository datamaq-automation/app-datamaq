<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { ALCANCE_PERMISO_MCP, textoAceptacionPorRol } from '@/core/constants/aceptacionMcp'
import { ApiError } from '@/core/http/client'
import { OAuthConsentRequestSchema } from '@/core/schemas/oauth'
import { obtenerUsuarioActual } from '@/core/services/auth'
import { obtenerConsentInfo, procesarConsentimiento } from '@/core/services/oauth'
import {
  MENSAJE_REDIRECCION_INSEGURA,
  validarUrlRedireccion,
} from '@/core/services/redireccionOAuth'
import type { OAuthConsentInfoResponse, OAuthConsentRequest } from '@/core/types/oauth'
import { MARCA } from '@/shared/config/marca'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { logError, logInfo, logWarn } from '@/shared/utils/logger'
import BaseIcono from '@/shared/ui/BaseIcono.vue'

const route = useRoute()
const router = useRouter()

const redirectUri = computed(() => (route.query.redirect_uri as string) || '')
const state = computed(() => (route.query.state as string) || null)
const codeChallenge = computed(() => (route.query.code_challenge as string) || '')
const codeChallengeMethod = computed(() => (route.query.code_challenge_method as string) || 'S256')
const scope = computed(() => (route.query.scope as string) || 'read:telemetria')

const esClaudeRedirect = computed(() => {
  const uri = redirectUri.value
  if (!uri) return false
  try {
    const url = new URL(uri)
    const host = url.hostname.toLowerCase()
    return (
      host === 'claude.ai' ||
      host.endsWith('.claude.ai') ||
      host === 'claude.com' ||
      host.endsWith('.claude.com')
    )
  } catch (err) {
    // No loguear err.message ni la URI cruda: new URL() incluye el input completo en el mensaje.
    logWarn('oauth:consent:redirect_uri_invalida', {
      error: err instanceof Error ? err.name : 'URLParseError',
    })
    return uri.includes('claude.ai') || uri.includes('claude.com')
  }
})

const clientId = computed(() => {
  const cid = (route.query.client_id as string) || ''
  if (cid.trim()) return cid.trim()
  if (esClaudeRedirect.value) return 'claude-ai'
  return ''
})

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

function volverAlPanel(): void {
  void router.push('/')
}

// El rol solo elige el texto de aceptación. No es un control de seguridad: el acceso lo decide el backend.
// Se lee de core (no de authStore) porque features/oauth no puede importar de features/auth.
const rolSesion = ref<string | null>(null)
const textoAceptacion = computed(() => textoAceptacionPorRol(rolSesion.value))

async function cargarRolSesion(): Promise<void> {
  try {
    const me = await obtenerUsuarioActual()
    if (me.rolRetirado) {
      // La cuenta ya no tiene acceso: la sesión se cierra en features/auth (listener de main.ts).
      window.dispatchEvent(new CustomEvent('auth:rol-retirado'))
      return
    }
    rolSesion.value = me.rol ?? null
  } catch (err) {
    // Sin rol disponible se muestra el texto del cliente, que es el caso por defecto.
    logWarn('oauth:consent:error_cargar_rol_sesion', {
      error: err instanceof Error ? err.message : String(err),
    })
    rolSesion.value = null
  }
}

onMounted(() => {
  void cargarConsentInfo()
  void cargarRolSesion()
})

const ETIQUETAS_CAMPO: Readonly<Record<string, string>> = {
  client_id: 'el identificador de la aplicación (client_id) no es válido',
  redirect_uri: 'la dirección de retorno (redirect_uri) no es válida',
  code_challenge: 'el código de verificación (code_challenge) falta o está incompleto',
  code_challenge_method: 'el método de verificación (code_challenge_method) debe ser S256',
  scope: 'los permisos (scope) superan el largo permitido',
  state: 'el state supera el largo permitido',
}

/**
 * Motivo por el que la solicitud no puede enviarse, o null si cumple los límites del backend.
 * Usa el mismo schema que procesarConsentimiento, así los límites viven en un solo lugar.
 */
function errorValidacionConsentimiento(
  payload: OAuthConsentRequest,
): { campo: string; mensaje: string } | null {
  const resultado = OAuthConsentRequestSchema.safeParse(payload)
  if (resultado.success) return null
  const campo = String(resultado.error.issues[0]?.path[0] ?? '')
  const etiqueta = ETIQUETAS_CAMPO[campo] ?? `el campo ${campo} no es válido`
  return {
    campo,
    mensaje: `La solicitud de autorización no es válida: ${etiqueta}. Volvé a iniciar la conexión desde tu conector o aplicación.`,
  }
}

/**
 * Único punto de navegación hacia redirect_url (#139). Si la URL no es http(s) ni un esquema
 * nativo configurado, no navega: muestra un error genérico sin repetir la URL.
 */
function navegarARedireccion(url: string): boolean {
  const resultado = validarUrlRedireccion(url)
  if (!resultado.ok) {
    logError('oauth:consent:redireccion_rechazada', { motivo: resultado.motivo })
    error.value = MENSAJE_REDIRECCION_INSEGURA
    procesando.value = false
    return false
  }
  window.location.href = url
  return true
}

async function autorizar(): Promise<void> {
  if (!parametrosValidos.value || procesando.value) return
  const solicitud: OAuthConsentRequest = {
    client_id: clientId.value,
    redirect_uri: redirectUri.value,
    code_challenge: codeChallenge.value,
    code_challenge_method: codeChallengeMethod.value,
    scope: scope.value,
    state: state.value,
    aprobado: true,
  }
  const invalida = errorValidacionConsentimiento(solicitud)
  if (invalida) {
    error.value = invalida.mensaje
    logError('oauth:consent:validacion_invalida', { campo: invalida.campo })
    return
  }
  procesando.value = true
  error.value = null
  try {
    logInfo('oauth:consent:autorizando', { clientId: clientId.value })
    const res = await procesarConsentimiento(solicitud)
    navegarARedireccion(res.redirect_url)
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : 'No se pudo procesar la autorización. Reintentá.'
    logError('oauth:consent:autorizar_error', {
      error: error.value,
      campos: err instanceof ApiError ? err.detalles : undefined,
    })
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
    navegarARedireccion(res.redirect_url)
  } catch (err) {
    logError('oauth:consent:cancelar_error', {
      error: err instanceof Error ? err.message : String(err),
    })
    // Fallback seguro según RFC 6749 si la API falla durante la cancelación
    const sep = redirectUri.value.includes('?') ? '&' : '?'
    let fallback = `${redirectUri.value}${sep}error=access_denied&error_description=El+usuario+cancelo+la+autorizacion`
    if (state.value) fallback += `&state=${encodeURIComponent(state.value)}`
    navegarARedireccion(fallback)
  }
}
</script>

<template>
  <div
    class="flex min-h-screen items-center justify-center bg-dm-bg-0 p-4 py-8 text-dm-text-0 sm:p-6"
  >
    <div class="w-full max-w-lg">
      <!-- Marca institucional DataMaq en cabecera -->
      <div class="mb-6 text-center">
        <h1 class="text-2xl font-bold tracking-tight text-dm-text-0 sm:text-3xl">
          {{ MARCA.nombreCorto }}
        </h1>
        <p class="mt-1 text-xs text-dm-text-muted">Autorización de acceso a tus datos</p>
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

      <!-- Estado cuando faltan parámetros obligatorios (Mensaje contextual amigable) -->
      <BaseCard v-else-if="!parametrosValidos">
        <div class="space-y-4 py-2" data-test="mensaje-ayuda-oauth">
          <div class="flex items-center gap-3 text-dm-primary">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-dm-primary/15"
            >
              <svg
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
            <div>
              <h2 class="text-base font-semibold text-dm-text-0">Conexión de Aplicaciones</h2>
              <p class="text-xs text-dm-text-muted">Conexión segura</p>
            </div>
          </div>

          <p class="text-sm text-dm-text-muted leading-relaxed">
            Esta pantalla permite vincular aplicaciones externas y conectores MCP a tu cuenta de
            DataMaq. Para iniciar la conexión de forma segura, hazlo desde la configuración de tu
            conector o aplicación, o desde tu perfil.
          </p>

          <div class="pt-2 border-t border-dm-text-0/10">
            <BaseButton
              variante="secundario"
              class="w-full text-xs"
              data-test="btn-volver-panel"
              @click="volverAlPanel"
            >
              Volver al Panel Principal
            </BaseButton>
          </div>
        </div>
      </BaseCard>

      <!-- Estado de error al consultar la API -->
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
          <div class="flex flex-col sm:flex-row gap-2 pt-2 border-t border-dm-text-0/10">
            <BaseButton
              variante="secundario"
              class="w-full sm:w-1/2 text-xs"
              data-test="btn-volver-panel"
              @click="volverAlPanel"
            >
              Volver al Panel Principal
            </BaseButton>
            <BaseButton
              variante="primario"
              class="w-full sm:w-1/2 text-xs"
              @click="cargarConsentInfo"
            >
              Reintentar
            </BaseButton>
          </div>
        </div>
      </BaseCard>

      <!-- Tarjeta principal de consentimiento -->
      <BaseCard v-else>
        <div class="space-y-6">
          <!-- Logo DataMaq prominente y aplicación solicitante -->
          <div
            class="flex items-center justify-between border-b border-dm-text-0/10 pb-4"
            data-test="cabecera-branding"
          >
            <div class="flex items-center gap-2.5">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-dm-primary/15 text-dm-primary"
              >
                <svg
                  class="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke-width="2"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
                  />
                </svg>
              </div>
              <div>
                <span class="text-base font-bold text-dm-text-0">{{ MARCA.nombreCorto }}</span>
                <span class="block text-[11px] text-dm-text-muted">Servicio Conectado</span>
              </div>
            </div>

            <div class="flex items-center text-dm-text-muted/40">
              <svg
                class="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke-width="2"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5"
                />
              </svg>
            </div>

            <div class="flex items-center gap-2.5 text-right">
              <div>
                <span class="text-base font-bold text-dm-text-0 truncate max-w-[140px] block">
                  {{ consentInfo?.client_name ?? 'Conector externo' }}
                </span>
                <span class="block text-[11px] text-dm-text-muted">Conector Externo</span>
              </div>
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-dm-surface-1 border border-dm-border-0/50 shadow-inner"
              >
                <svg
                  v-if="
                    consentInfo?.client_icon === 'anthropic' ||
                    consentInfo?.client_id.includes('claude')
                  "
                  class="h-6 w-6 text-dm-primary"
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
                  class="h-5 w-5 text-dm-primary"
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
            </div>
          </div>

          <div>
            <h2 class="text-lg font-bold text-dm-text-0">
              Conectar con {{ consentInfo?.client_name ?? 'Conector externo' }}
            </h2>
            <p class="text-xs text-dm-text-muted mt-1">
              Esta aplicación solicita vincularse a tu cuenta para acceder a la telemetría en tiempo
              real.
            </p>
          </div>

          <!-- Planta y Organización asociada -->
          <div
            class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-3.5 space-y-2"
            data-test="contexto-planta"
          >
            <div class="flex items-center justify-between text-xs">
              <span class="text-dm-text-muted">Planta autorizada:</span>
              <BaseBadge
                v-if="consentInfo?.planta_activa_nombre"
                :etiqueta="consentInfo.planta_activa_nombre"
                variante="info"
                data-test="badge-planta-autorizada"
              />
              <span v-else data-test="sin-planta" class="font-semibold text-dm-text-0">
                Sin planta asignada
              </span>
            </div>
            <p v-if="consentInfo?.planta_activa_nombre" class="text-[11px] text-dm-text-muted">
              La conexión solo tendrá visibilidad de los medidores y analíticas pertenecientes a
              esta planta (<strong class="text-dm-text-0">{{
                consentInfo.planta_activa_nombre
              }}</strong
              >).
            </p>
            <div
              class="rounded-lg border border-dm-primary/20 bg-dm-primary/10 p-2.5 text-xs text-dm-primary"
              data-test="aviso-solo-lectura-bonificada"
            >
              <div class="flex items-center gap-1.5 font-bold">
                <BaseIcono nombre="candado" />
                <span>Conexión Segura de Solo Lectura</span>
              </div>
              <p class="text-[11px] text-dm-text-0/90 mt-1 leading-relaxed">
                Lectura de potencias, curvas de demanda y diagnóstico tarifario. Telemetría e IA
                100% bonificadas de cortesía con tu servicio DataMaq.
              </p>
            </div>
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

          <!-- Aviso de seguridad obligatorio -->
          <div
            class="flex items-start gap-3 rounded-xl border border-dm-border-0/40 bg-dm-surface-1/40 p-3 text-xs text-dm-text-muted"
            data-test="aviso-seguridad"
          >
            <svg
              class="h-4 w-4 shrink-0 text-dm-primary mt-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke-width="1.75"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
              />
            </svg>
            <p>
              DataMaq nunca comparte tus contraseñas con aplicaciones externas. Puedes revocar este
              permiso en cualquier momento desde tu perfil.
            </p>
          </div>

          <!-- Mensaje de error en procesamiento si ocurre -->
          <div
            v-if="error"
            class="rounded-xl border border-dm-danger/30 bg-dm-danger/10 p-3 text-xs text-dm-danger"
          >
            {{ error }}
          </div>

          <!-- Datos que recibe la IA: texto de aceptación según rol (Issue #52) -->
          <div
            class="space-y-2 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-3.5"
            data-test="aceptacion-datos-mcp"
          >
            <h3 class="text-xs font-semibold uppercase tracking-wider text-dm-text-muted">
              Datos que recibe la IA
            </h3>
            <p class="text-xs text-dm-text-0" data-test="texto-aceptacion-consent">
              {{ textoAceptacion }}
            </p>
            <p class="text-[11px] text-dm-text-muted" data-test="alcance-permiso-consent">
              {{ ALCANCE_PERMISO_MCP }}
            </p>
          </div>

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
  </div>
</template>
