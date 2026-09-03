import { defineStore } from 'pinia'

import { TEMA_STORAGE_KEY } from '@/shared/config/constants'

export type Tema = 'claro' | 'oscuro'

function leerTema(): Tema {
  return localStorage.getItem(TEMA_STORAGE_KEY) === 'oscuro' ? 'oscuro' : 'claro'
}

export const useThemeStore = defineStore('theme', {
  state: () => ({
    tema: leerTema(),
  }),
  getters: {
    esOscuro: (state) => state.tema === 'oscuro',
  },
  actions: {
    alternarTema(): void {
      this.tema = this.tema === 'claro' ? 'oscuro' : 'claro'
      localStorage.setItem(TEMA_STORAGE_KEY, this.tema)
    },
  },
})

// Alias para retrocompatibilidad
export const useSessionStore = useThemeStore
