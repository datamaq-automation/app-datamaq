import { defineStore } from 'pinia'

import { TEMA_STORAGE_KEY } from '@/shared/config/constants'

export type Tema = 'claro' | 'oscuro'

/** Clave de persistencia previa al store unificado, usada solo para migrar valores existentes. */
const TEMA_STORAGE_KEY_LEGACY = 'datamaq_theme'

function migrarClaveLegacy(): void {
  try {
    if (localStorage.getItem(TEMA_STORAGE_KEY) !== null) return
    const legado = localStorage.getItem(TEMA_STORAGE_KEY_LEGACY)
    if (legado === 'dark' || legado === 'light') {
      localStorage.setItem(TEMA_STORAGE_KEY, legado === 'dark' ? 'oscuro' : 'claro')
    }
    localStorage.removeItem(TEMA_STORAGE_KEY_LEGACY)
  } catch {
    // ignorar en entornos sin localStorage
  }
}

function leerTema(): Tema {
  migrarClaveLegacy()
  try {
    const guardado = localStorage.getItem(TEMA_STORAGE_KEY)
    if (guardado === 'claro' || guardado === 'oscuro') return guardado
  } catch {
    // ignorar en entornos sin localStorage
  }
  return 'oscuro'
}

function aplicarAtributoDom(tema: Tema): void {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-theme', tema === 'oscuro' ? 'dark' : 'light')
}

export const useThemeStore = defineStore('theme', {
  state: () => ({
    tema: leerTema(),
  }),
  getters: {
    esOscuro: (state) => state.tema === 'oscuro',
  },
  actions: {
    aplicarAlDom(): void {
      aplicarAtributoDom(this.tema)
    },
    alternarTema(): void {
      this.tema = this.tema === 'claro' ? 'oscuro' : 'claro'
      try {
        localStorage.setItem(TEMA_STORAGE_KEY, this.tema)
      } catch {
        // ignorar en entornos sin localStorage
      }
      aplicarAtributoDom(this.tema)
    },
  },
})

// Alias para retrocompatibilidad
export const useSessionStore = useThemeStore
