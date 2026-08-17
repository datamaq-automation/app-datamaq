import { defineStore } from 'pinia'

import type { LoginResponse, SesionUsuario } from '@/core/types/auth'
import { sesionExpirada } from '@/core/types/auth'
import { USUARIO_STORAGE_KEY } from '@/shared/config/constants'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    sesion: null as SesionUsuario | null,
  }),
  getters: {
    estaAutenticado: (state) => state.sesion !== null && !sesionExpirada(state.sesion),
    usuario: (state) => state.sesion?.usuario ?? null,
  },
  actions: {
    iniciarSesion(usuario: string, respuesta: LoginResponse): void {
      this.sesion = {
        usuario,
        expiraEnMs: Date.parse(respuesta.expira_en),
      }
      sessionStorage.setItem(USUARIO_STORAGE_KEY, usuario)
    },
    cerrarSesion(): void {
      this.sesion = null
      sessionStorage.removeItem(USUARIO_STORAGE_KEY)
    },
    restaurarSesion(usuario: string): void {
      this.sesion = { usuario, expiraEnMs: null }
    },
  },
})
