<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { activar2FA, setup2FA } from '@/core/services/auth'
import type { Setup2FAResponse } from '@/core/types/auth'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { MARCA } from '@/shared/config/marca'
import { logDebug, logError, logInfo, logWarn } from '@/shared/utils/logger'

const props = defineProps<{
  abierto: boolean
}>()

const emit = defineEmits<{
  cerrar: []
  activado: []
}>()

const cargando = ref(false)
const guardando = ref(false)
const error = ref<string | null>(null)
const datosSetup = ref<Setup2FAResponse | null>(null)
const codigoConfirmacion = ref('')
const copiado = ref(false)
const codigosCopiados = ref(false)

/**
 * Valida y sanitiza el SVG del código QR para renderizarlo en `<img src="data:image/svg+xml,...">`.
 * Evita `v-html`: el elemento `<img>` no ejecuta scripts ni carga recursos externos, y la
 * sanitización previa neutraliza tags/atributos peligrosos como defensa en profundidad.
 */
function construirQrDataUri(rawSvg: string | undefined): string | null {
  if (!rawSvg) return null
  const sinPrologo = rawSvg
    .replace(/^\s*<\?xml[\s\S]*?\?>\s*/i, '')
    .replace(/^\s*<!DOCTYPE[\s\S]*?>\s*/i, '')
    .trim()

  if (!/^<svg\b/i.test(sinPrologo) || !/<\/svg>\s*$/i.test(sinPrologo)) {
    logWarn('auth:2fa:qr_svg_invalido')
    return null
  }

  let sanitizado = sinPrologo
    .replace(/<(script|foreignObject|iframe|object|embed)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|foreignObject|iframe|object|embed)\b[^>]*\/?>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(
      /\s+(?:xlink:)?href\s*=\s*(?:"\s*(?:javascript|vbscript|data:text\/html)[^"]*"|'\s*(?:javascript|vbscript|data:text\/html)[^']*')/gi,
      '',
    )

  if (!/<svg\b[^>]*\bxmlns\s*=/i.test(sanitizado)) {
    sanitizado = sanitizado.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"')
  }

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sanitizado)}`
}

const qrDataUri = computed(() => construirQrDataUri(datosSetup.value?.qr_svg))

async function cargarSetup(): Promise<void> {
  cargando.value = true
  error.value = null
  codigoConfirmacion.value = ''
  try {
    logDebug('auth:2fa:setup_iniciado')
    datosSetup.value = await setup2FA()
    logInfo('auth:2fa:setup_exitoso', { tiene_qr: Boolean(datosSetup.value.qr_svg) })
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Error al inicializar 2FA'
    logError('auth:2fa:setup_error', { error: error.value })
  } finally {
    cargando.value = false
  }
}

watch(
  () => props.abierto,
  (abierto) => {
    if (abierto) {
      void cargarSetup()
    } else {
      datosSetup.value = null
      error.value = null
    }
  },
  { immediate: true },
)

async function copiarSecreto(): Promise<void> {
  if (!datosSetup.value) return
  try {
    await navigator.clipboard.writeText(datosSetup.value.secret)
    copiado.value = true
    logDebug('auth:2fa:secreto_copiado')
    setTimeout(() => {
      copiado.value = false
    }, 2000)
  } catch (err) {
    logWarn('auth:2fa:error_copiar_secreto', {
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

async function copiarCodigos(): Promise<void> {
  if (!datosSetup.value) return
  try {
    const texto = datosSetup.value.backup_codes.join('\n')
    await navigator.clipboard.writeText(texto)
    codigosCopiados.value = true
    logDebug('auth:2fa:codigos_copiados', { total: datosSetup.value.backup_codes.length })
    setTimeout(() => {
      codigosCopiados.value = false
    }, 2000)
  } catch (err) {
    logWarn('auth:2fa:error_copiar_codigos', {
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

function descargarCodigos(): void {
  if (!datosSetup.value) return
  try {
    const contenido = `${MARCA.nombreCorto.toUpperCase()} - CÓDIGOS DE RESPALDO 2FA\n\nGuardá estos códigos en un lugar seguro. Cada uno es de un solo uso.\n\n${datosSetup.value.backup_codes.join('\n')}\n`
    const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${MARCA.nombreCorto.toLowerCase()}-codigos-respaldo-2fa.txt`
    a.click()
    URL.revokeObjectURL(url)
    logDebug('auth:2fa:codigos_descargados_txt')
  } catch (err) {
    logWarn('auth:2fa:error_descargar_codigos', {
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

async function manejarActivar(): Promise<void> {
  if (!datosSetup.value || !codigoConfirmacion.value.trim()) return
  guardando.value = true
  error.value = null
  try {
    logInfo('auth:2fa:activar_iniciado')
    await activar2FA({
      secret: datosSetup.value.secret,
      codigo: codigoConfirmacion.value.trim(),
      backup_codes: datosSetup.value.backup_codes,
    })
    logInfo('auth:2fa:activar_exitoso')
    emit('activado')
    emit('cerrar')
  } catch (e) {
    error.value =
      e instanceof Error ? e.message : 'Código incorrecto. Verificá la hora de tu dispositivo.'
    logError('auth:2fa:activar_error', { error: error.value })
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div
    v-if="abierto"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    role="dialog"
    aria-modal="true"
    aria-label="Configurar autenticación de dos factores"
  >
    <div
      class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-dm-border-0 bg-dm-surface-0 p-6 shadow-2xl space-y-5"
    >
      <div class="flex items-center justify-between border-b border-dm-border-0/50 pb-3">
        <h3 class="text-lg font-bold text-dm-text-0">Configurar Autenticador (2FA)</h3>
        <button
          type="button"
          class="rounded-lg p-1 text-dm-text-muted hover:bg-dm-surface-1 hover:text-dm-text-0"
          @click="emit('cerrar')"
        >
          ✕
        </button>
      </div>

      <div v-if="cargando" class="py-12 text-center text-sm text-dm-text-muted">
        Generando clave segura y código QR…
      </div>

      <div v-else-if="datosSetup" class="space-y-4">
        <!-- Paso 1: Escanear QR -->
        <div class="space-y-2">
          <p class="text-xs font-semibold text-dm-text-0 uppercase tracking-wide">
            1. Escaneá este código QR
          </p>
          <p class="text-xs text-dm-text-muted">
            Abrí Google Authenticator, Bitwarden, 1Password o tu aplicación preferida y apuntá la
            cámara al código.
          </p>
          <div class="flex items-center justify-center rounded-xl bg-white p-4 shadow-inner">
            <img
              v-if="qrDataUri"
              :src="qrDataUri"
              alt="Código QR para configurar autenticación de dos factores"
              data-test="qr-2fa-img"
              class="max-h-56 w-auto"
            />
          </div>
        </div>

        <!-- Clave manual alternativa -->
        <div class="rounded-xl border border-dm-border-0/70 bg-dm-surface-1/40 p-3 space-y-1.5">
          <div class="flex items-center justify-between">
            <span class="text-xs text-dm-text-muted">¿No podés escanear? Clave manual:</span>
            <button
              type="button"
              data-test="btn-copiar-clave"
              class="text-xs font-semibold text-dm-primary hover:underline cursor-pointer"
              @click="copiarSecreto"
            >
              {{ copiado ? '¡Copiada!' : 'Copiar clave' }}
            </button>
          </div>
          <div class="font-mono text-xs font-semibold text-dm-text-0 select-all break-all">
            {{ datosSetup.secret }}
          </div>
        </div>

        <!-- Paso 2: Códigos de Respaldo -->
        <div class="space-y-2 pt-2">
          <div class="flex items-center justify-between">
            <p class="text-xs font-semibold text-dm-text-0 uppercase tracking-wide">
              2. Códigos de recuperación
            </p>
            <div class="flex items-center gap-2">
              <button
                type="button"
                data-test="btn-copiar-codigos"
                class="text-xs text-dm-primary hover:underline cursor-pointer"
                @click="copiarCodigos"
              >
                {{ codigosCopiados ? '¡Copiados!' : 'Copiar' }}
              </button>
              <button
                type="button"
                data-test="btn-descargar-codigos"
                class="text-xs text-dm-primary hover:underline cursor-pointer"
                @click="descargarCodigos"
              >
                Descargar TXT
              </button>
            </div>
          </div>
          <p class="text-xs text-dm-text-muted">
            Guardá estos códigos en un lugar seguro. Si perdés acceso a tu teléfono, podrás usarlos
            para entrar.
          </p>
          <div
            class="grid grid-cols-2 gap-2 rounded-xl bg-dm-surface-1/60 p-3 font-mono text-xs text-dm-text-0"
          >
            <div
              v-for="c in datosSetup.backup_codes"
              :key="c"
              class="p-1 text-center bg-dm-surface-0/60 rounded"
            >
              {{ c }}
            </div>
          </div>
        </div>

        <!-- Paso 3: Confirmación -->
        <div class="space-y-2 pt-2">
          <p class="text-xs font-semibold text-dm-text-0 uppercase tracking-wide">
            3. Verificá el código generado
          </p>
          <div class="flex gap-2">
            <input
              v-model="codigoConfirmacion"
              type="text"
              maxlength="8"
              placeholder="000000"
              class="flex-1 rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-2 font-mono text-center text-base tracking-widest text-dm-text-0 outline-none focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
              @keydown.enter.prevent="manejarActivar"
            />
            <BaseButton
              :deshabilitado="guardando || codigoConfirmacion.trim().length < 6"
              @click="manejarActivar"
            >
              {{ guardando ? 'Activando…' : 'Activar 2FA' }}
            </BaseButton>
          </div>
        </div>

        <p v-if="error" role="alert" class="text-xs text-dm-danger">
          {{ error }}
        </p>
      </div>

      <div class="flex justify-end pt-3 border-t border-dm-border-0/50">
        <BaseButton data-test="btn-cerrar-modal" variante="secundario" @click="emit('cerrar')">
          Cerrar
        </BaseButton>
      </div>
    </div>
  </div>
</template>
