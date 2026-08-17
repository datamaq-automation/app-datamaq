import { defineStore } from 'pinia'

import type { SesionUsuario } from '@/core/types/auth'
import { SESION_STORAGE_KEY } from '@/shared/config/constants'

function esSesionUsuario(valor: unknown): valor is SesionUsuario {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return false
  const obj = valor as Record<string, unknown>
  return typeof obj['token'] === 'string' && typeof obj['usuario'] === 'string'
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
    estaAutenticado: (state) => state.sesion !== null,
    usuario: (state) => state.sesion?.usuario ?? null,
  },
  actions: {
    iniciarSesion(usuario: string): void {
      const token = `demo-${usuario}-${Date.now()}`
      this.sesion = { token, usuario }
      localStorage.setItem(SESION_STORAGE_KEY, JSON.stringify(this.sesion))
    },
    cerrarSesion(): void {
      this.sesion = null
      localStorage.removeItem(SESION_STORAGE_KEY)
    },
  },
})
