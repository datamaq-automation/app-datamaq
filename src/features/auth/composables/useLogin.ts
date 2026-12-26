import { ref } from 'vue'
import { useRouter } from 'vue-router'

import { ApiError } from '@/core/http/client'
import { LoginRequestSchema } from '@/core/schemas/auth'
import {
  login,
  logout,
  obtenerUsuarioActual,
  restablecerContrasena as restablecerContrasenaService,
  solicitarRecuperacionContrasena as solicitarRecuperacionContrasenaService,
  verificar2FA as verificar2FAService,
} from '@/core/services/auth'
import type { LoginRequest } from '@/core/types/auth'
import { AVISO_ROL_RETIRADO } from '@/features/auth/avisos'
import { cerrarSesionPorRolRetirado } from '@/features/auth/services/cerrarSesionPorRolRetirado'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { MARCA } from '@/shared/config/marca'
import { MARCA_COMERCIAL } from '@/shared/config/marcas'
import { logDebug, logError, logWarn } from '@/shared/utils/logger'
import { rutaInterna } from '@/shared/utils/rutaInterna'

function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Usuario o contraseña incorrectos'
    if (error.status === 403) return 'La cuenta está deshabilitada'
    if (error.status === 422) return 'Datos de entrada inválidos'
    if (error.status === 429) {
      return error.retryAfterSegundos !== undefined
        ? `Demasiados intentos, reintentá en ${error.retryAfterSegundos} segundos`
        : error.message
    }
    return error.message
  }
  return error instanceof Error ? error.message : 'No se pudo iniciar sesión'
}

function metadatosDeError(error: unknown): Record<string, unknown> {
  if (error instanceof ApiError) {
    const metadatos: Record<string, unknown> = { status: error.status, detalle: error.message }
    if (error.codigo !== undefined) metadatos['codigo'] = error.codigo
    if (error.requestId !== undefined) metadatos['request_id'] = error.requestId
    return metadatos
  }
  return { detalle: error instanceof Error ? error.message : String(error) }
}

export function useLogin() {
  const auth = useAuthStore()
  const router = useRouter()
  const cargando = ref(false)
  const error = ref<string | null>(null)

  function resolverDestinoRedireccion(): string {
    return rutaInterna(router.currentRoute?.value?.query?.redirect) ?? '/'
  }

  /**
   * El login (y el 2FA) solo devuelven la cookie y `expira_en`: rol, organización y plan salen de
   * `GET /api/auth/me`. Sin esto el rol queda `null` hasta recargar o entrar a /perfil, y todo lo
   * que depende del rol (p. ej. el selector de planta del superadmin) no se muestra.
   * Devuelve `true` si el backend trajo un rol retirado: el llamador debe cerrar la sesión.
   */
  async function hidratarPerfil(): Promise<boolean> {
    const expiraEnMs = auth.sesion?.expiraEnMs ?? null
    try {
      const me = await obtenerUsuarioActual()
      auth.restaurarSesion(me, expiraEnMs)
      if (me.rolRetirado) {
        logWarn('auth:me:rol_retirado', { usuario: me.usuario })
        return true
      }
      logDebug('auth:me:ok', { usuario: me.usuario, rol: me.rol })
    } catch (e) {
      // Falla el paso posterior al login (GET /me), no el login: el detalle es de /me.
      // La sesión puede seguir válida; solo falta el perfil (rol, organización, plan).
      logWarn('auth:me:fallo', {
        endpoint: 'GET /api/v1/auth/me',
        paso: 'carga_perfil_tras_login',
        ...metadatosDeError(e),
      })
    }
    return false
  }

  /** Rol retirado tras login o 2FA: cierra la sesión y muestra el aviso en el mismo formulario. */
  async function cerrarPorRolRetirado(): Promise<void> {
    await cerrarSesionPorRolRetirado(auth)
    auth.consumirAvisoCierre()
    error.value = AVISO_ROL_RETIRADO
  }

  async function iniciarSesion(credenciales: LoginRequest): Promise<boolean> {
    cargando.value = true
    error.value = null
    try {
      const validas = LoginRequestSchema.parse(credenciales)
      const respuesta = await login(validas)
      if (respuesta.require_2fa || respuesta.requiere_2fa) {
        const mfaToken = respuesta.mfa_token ?? respuesta.pre_auth_token ?? ''
        auth.setMfaPendiente(validas.usuario, mfaToken)
        logDebug('auth:login:requiere_2fa', { usuario: validas.usuario })
        return false
      }
      auth.iniciarSesion(validas.usuario, respuesta)
      logDebug('auth:login:ok', { usuario: validas.usuario })
      if (await hidratarPerfil()) {
        await cerrarPorRolRetirado()
        return false
      }
      if (MARCA.soloCooperativas && !auth.esCooperativa) {
        auth.cerrarSesion()
        await logout().catch(() => {})
        error.value = `Acceso exclusivo para cooperativas y empresas autogestionadas. Podés acceder a tu cuenta comercial en ${MARCA_COMERCIAL.appUrl}.`
        return false
      }
      await router.push(resolverDestinoRedireccion())
      return true
    } catch (e) {
      error.value = mensajeDeError(e)
      logError('auth:login:fallo', metadatosDeError(e))
      return false
    } finally {
      cargando.value = false
    }
  }

  async function verificarCodigo2FA(codigo: string, recordarDispositivo = false): Promise<boolean> {
    if (!auth.mfaPendiente) return false
    cargando.value = true
    error.value = null
    try {
      const respuesta = await verificar2FAService({
        mfa_token: auth.mfaPendiente.mfaToken,
        codigo,
        recordar_dispositivo: recordarDispositivo,
      })
      auth.iniciarSesion(auth.mfaPendiente.usuario, respuesta)
      logDebug('auth:2fa:ok', { usuario: auth.usuario, recordar: recordarDispositivo })
      if (await hidratarPerfil()) {
        await cerrarPorRolRetirado()
        return false
      }
      if (MARCA.soloCooperativas && !auth.esCooperativa) {
        auth.cerrarSesion()
        await logout().catch(() => {})
        error.value = `Acceso exclusivo para cooperativas y empresas autogestionadas. Podés acceder a tu cuenta comercial en ${MARCA_COMERCIAL.appUrl}.`
        return false
      }
      await router.push(resolverDestinoRedireccion())
      return true
    } catch (e) {
      error.value =
        e instanceof ApiError && e.status === 401
          ? 'Código 2FA o de respaldo inválido'
          : mensajeDeError(e)
      logError('auth:2fa:fallo', metadatosDeError(e))
      return false
    } finally {
      cargando.value = false
    }
  }

  async function solicitarRecuperacion(usuario: string): Promise<string | null> {
    cargando.value = true
    error.value = null
    try {
      const res = await solicitarRecuperacionContrasenaService({ usuario })
      return res.mensaje
    } catch (e) {
      error.value = mensajeDeError(e)
      return null
    } finally {
      cargando.value = false
    }
  }

  async function restablecerClave(token: string, nuevaContrasena: string): Promise<boolean> {
    cargando.value = true
    error.value = null
    try {
      await restablecerContrasenaService({ token, nueva_contrasena: nuevaContrasena })
      return true
    } catch (e) {
      error.value = mensajeDeError(e)
      return false
    } finally {
      cargando.value = false
    }
  }

  async function cerrarSesion(): Promise<void> {
    let confirmado = true
    try {
      await logout()
    } catch (e) {
      // El cierre local es incondicional. Con 401 ya no había sesión; con otra falla la cookie puede
      // seguir vigente, y se avisa.
      confirmado = e instanceof ApiError && e.status === 401
      logWarn('auth:logout:fallo', metadatosDeError(e))
    }
    auth.cerrarSesion()
    window.dispatchEvent(new CustomEvent('auth:logout'))
    await router.push(
      confirmado ? '/login' : { path: '/login', query: { aviso: 'cierre_sin_confirmar' } },
    )
  }

  return {
    cargando,
    error,
    iniciarSesion,
    verificarCodigo2FA,
    solicitarRecuperacion,
    restablecerClave,
    cerrarSesion,
  }
}
