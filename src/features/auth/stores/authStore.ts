import { defineStore } from 'pinia'

import type { LoginResponse, MeResponse, RolUsuario, SesionUsuario } from '@/core/types/auth'
import { sesionExpirada } from '@/core/types/auth'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    sesion: null as SesionUsuario | null,
  }),
  getters: {
    estaAutenticado: (state) => state.sesion !== null && !sesionExpirada(state.sesion),
    usuario: (state) => state.sesion?.usuario ?? null,
    rol: (state): RolUsuario | null => state.sesion?.rol ?? null,
  },
  actions: {
    iniciarSesion(usuario: string, respuesta: LoginResponse): void {
      this.sesion = {
        usuario,
        rol: null,
        expiraEnMs: Date.parse(respuesta.expira_en),
      }
    },
    iniciarSesionInvitado(respuesta: LoginResponse): void {
      this.sesion = {
        usuario: 'invitado',
        rol: 'invitado',
        expiraEnMs: Date.parse(respuesta.expira_en),
      }
    },
    cerrarSesion(): void {
      this.sesion = null
    },
    restaurarSesion(me: MeResponse): void {
      this.sesion = { usuario: me.usuario, rol: me.rol, expiraEnMs: null }
    },
  },
})
