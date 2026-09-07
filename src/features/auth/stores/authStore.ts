import { defineStore } from 'pinia'

import type { LoginResponse, MeResponse, RolUsuario, SesionUsuario } from '@/core/types/auth'
import { sesionExpirada } from '@/core/types/auth'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    sesion: null as SesionUsuario | null,
    mfaPendiente: null as { usuario: string; mfaToken: string } | null,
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
    esAdmin: (state): boolean =>
      state.sesion !== null &&
      state.sesion.rol !== null &&
      ['superadmin', 'admin'].includes(state.sesion.rol),
    esSuperAdmin: (state): boolean => state.sesion?.rol === 'superadmin',
    esInvitado: (state): boolean => state.sesion?.rol === 'invitado',
  },
  actions: {
    iniciarSesion(usuario: string, respuesta: LoginResponse): void {
      this.mfaPendiente = null
      const expiraEnMs = respuesta.expira_en ? Date.parse(respuesta.expira_en) : null
      this.sesion = {
        usuario,
        rol: null,
        expiraEnMs,
      }
    },
    iniciarSesionInvitado(respuesta: LoginResponse): void {
      this.mfaPendiente = null
      const expiraEnMs = respuesta.expira_en ? Date.parse(respuesta.expira_en) : null
      this.sesion = {
        usuario: 'invitado',
        rol: 'invitado',
        expiraEnMs,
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
    },
    restaurarSesion(me: MeResponse): void {
      this.sesion = { usuario: me.usuario, rol: me.rol, expiraEnMs: null }
    },
  },
})
