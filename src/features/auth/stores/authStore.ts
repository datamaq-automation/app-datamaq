import { defineStore } from 'pinia'

import { resetearControlSesion } from '@/core/http/client'
import { purgarSesion } from '@/core/services/purgaSesion'
import type { LoginResponse, MeResponse, RolUsuario, SesionUsuario } from '@/core/types/auth'
import { sesionExpirada } from '@/core/types/auth'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    sesion: null as SesionUsuario | null,
    mfaPendiente: null as { usuario: string; mfaToken: string } | null,
    /** Aviso pendiente de mostrar en /login al cerrar la sesión (en memoria, nunca persistido). */
    avisoCierre: null as 'rol_retirado' | 'sesion_expirada' | null,
  }),
  getters: {
    estaAutenticado: (state) => state.sesion !== null && !sesionExpirada(state.sesion),
    usuario: (state) => state.sesion?.usuario ?? null,
    rol: (state): RolUsuario | null => state.sesion?.rol ?? null,
    requiere2FA: (state): boolean => state.mfaPendiente !== null,
    puedeEscribir: (state): boolean =>
      state.sesion !== null &&
      state.sesion.rol !== null &&
      ['superadmin', 'admin', 'operador'].includes(state.sesion.rol),
    esAdmin: (state): boolean => state.sesion?.rol === 'superadmin',
    esSuperAdmin: (state): boolean => state.sesion?.rol === 'superadmin',
    totpHabilitado: (state): boolean => Boolean(state.sesion?.totpHabilitado),
    organizationId: (state): number | string | null => state.sesion?.organizationId ?? null,
    organizacionNombre: (state): string | null => state.sesion?.organizacionNombre ?? null,
    /** Free por defecto: una sesión sin dato de plan aún (sin /me) se trata como free, nunca
     * como PRO — el enforcement real vive en el backend, esto es solo UX. */
    modoFree: (state): boolean => state.sesion?.modoFree ?? true,
    planNombre: (state): string | null => state.sesion?.planNombre ?? null,
    retentionDays: (state): number => state.sesion?.retentionDays ?? 7,
    notificacionesHabilitadas: (state): boolean => state.sesion?.notificacionesHabilitadas ?? false,
    esCooperativa: (state): boolean => state.sesion?.esCooperativa ?? false,
    contextoOrganizacion: (state): string | null => {
      if (state.sesion?.organizacionNombre) return state.sesion.organizacionNombre
      if (state.sesion?.organizationId !== undefined && state.sesion?.organizationId !== null) {
        return `Organización #${state.sesion.organizationId}`
      }
      return null
    },
  },
  actions: {
    iniciarSesion(usuario: string, respuesta: LoginResponse): void {
      resetearControlSesion()
      this.mfaPendiente = null
      const expiraEnMs = respuesta.expira_en ? Date.parse(respuesta.expira_en) : null
      this.sesion = {
        usuario,
        rol: null,
        expiraEnMs,
        totpHabilitado: false,
      }
    },
    setMfaPendiente(usuario: string, mfaToken: string): void {
      this.mfaPendiente = { usuario, mfaToken }
    },
    cancelarMfa(): void {
      this.mfaPendiente = null
    },
    cerrarSesion(): void {
      this.sesion = null
      this.mfaPendiente = null
      purgarSesion()
    },
    marcarAvisoCierre(aviso: 'rol_retirado' | 'sesion_expirada' = 'rol_retirado'): void {
      this.avisoCierre = aviso
    },
    /** Devuelve el aviso pendiente y lo limpia: se muestra una sola vez en /login. */
    consumirAvisoCierre(): 'rol_retirado' | 'sesion_expirada' | null {
      const aviso = this.avisoCierre
      this.avisoCierre = null
      return aviso
    },
    setTotpHabilitado(habilitado: boolean): void {
      if (this.sesion) {
        this.sesion.totpHabilitado = habilitado
      }
    },
    /** `expiraEnMs` solo se conoce tras un login (lo devuelve `expira_en`); `/me` no lo trae. */
    restaurarSesion(me: MeResponse, expiraEnMs: number | null = null): void {
      // Un rol retirado nunca deja una sesión utilizable: se limpia y queda el aviso para /login.
      if (me.rolRetirado) {
        this.sesion = null
        this.avisoCierre = 'rol_retirado'
        return
      }
      resetearControlSesion()
      this.sesion = {
        usuario: me.usuario,
        rol: me.rol,
        expiraEnMs,
        totpHabilitado: me.totp_enabled ?? false,
        organizationId: me.organization_id ?? null,
        organizacionNombre: me.organizacion_nombre ?? null,
        planNombre: me.plan_nombre ?? null,
        modoFree: me.modo_free ?? true,
        retentionDays: me.retention_days ?? 7,
        notificacionesHabilitadas: me.notificaciones_habilitadas ?? false,
        esCooperativa: me.es_cooperativa ?? false,
      }
    },
  },
})
