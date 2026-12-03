import { defineStore } from 'pinia'

import { TEMA_STORAGE_KEY } from '@/shared/config/constants'
import { logWarn } from '@/shared/utils/logger'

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
  } catch (err) {
    // Modo privado o entornos sin localStorage disponible: degradación esperada.
    logWarn('theme:localStorage_no_disponible_migracion', {
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

function leerTema(): Tema {
  migrarClaveLegacy()
  try {
    const guardado = localStorage.getItem(TEMA_STORAGE_KEY)
    if (guardado === 'claro' || guardado === 'oscuro') return guardado
  } catch (err) {
    // Modo privado o entornos sin localStorage disponible: cae a tema oscuro por defecto.
    logWarn('theme:localStorage_no_disponible_lectura', {
      error: err instanceof Error ? err.message : String(err),
    })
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
      } catch (err) {
        // Modo privado o cuota excedida: el cambio se mantiene solo en memoria.
        logWarn('theme:localStorage_no_disponible_escritura', {
          error: err instanceof Error ? err.message : String(err),
        })
      }
      aplicarAtributoDom(this.tema)
    },
  },
})

// Alias para retrocompatibilidad
export const useSessionStore = useThemeStore
