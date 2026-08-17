import { defineStore } from 'pinia'

import type { LoginResponse, SesionUsuario } from '@/core/types/auth'
import { sesionExpirada } from '@/core/types/auth'
import { SESION_STORAGE_KEY } from '@/shared/config/constants'

function esSesionUsuario(valor: unknown): valor is SesionUsuario {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return false
  const obj = valor as Record<string, unknown>
  return (
    typeof obj['token'] === 'string' &&
    typeof obj['usuario'] === 'string' &&
    typeof obj['expiraEnMs'] === 'number'
  )
}

function leerSesion(): SesionUsuario | null {
  const crudo = localStorage.getItem(SESION_STORAGE_KEY)
  if (!crudo) return null
  try {
    const parsed: unknown = JSON.parse(crudo)
    return esSesionUsuario(parsed) ? parsed : null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    sesion: leerSesion(),
  }),
  getters: {
    estaAutenticado: (state) => state.sesion !== null && !sesionExpirada(state.sesion),
    usuario: (state) => state.sesion?.usuario ?? null,
  },
  actions: {
    iniciarSesion(usuario: string, respuesta: LoginResponse): void {
      const sesion: SesionUsuario = {
        token: respuesta.token,
        usuario,
        expiraEnMs: Date.parse(respuesta.expira_en),
      }
      this.sesion = sesion
      localStorage.setItem(SESION_STORAGE_KEY, JSON.stringify(sesion))
    },
    cerrarSesion(): void {
      this.sesion = null
      localStorage.removeItem(SESION_STORAGE_KEY)
    },
  },
})
