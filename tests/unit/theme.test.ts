import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useThemeStore } from '@/app/stores/theme'
import { TEMA_STORAGE_KEY } from '@/shared/config/constants'

describe('app/stores/theme', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
  })

  it('por defecto usa tema oscuro', () => {
    expect(useThemeStore().tema).toBe('oscuro')
    expect(useThemeStore().esOscuro).toBe(true)
  })

  it('alterna tema y persiste', () => {
    const store = useThemeStore()
    store.alternarTema()
    expect(store.tema).toBe('claro')
    expect(store.esOscuro).toBe(false)
    expect(localStorage.getItem(TEMA_STORAGE_KEY)).toBe('claro')
    store.alternarTema()
    expect(store.tema).toBe('oscuro')
  })

  it('lee tema claro persistido', () => {
    localStorage.setItem(TEMA_STORAGE_KEY, 'claro')
    expect(useThemeStore().tema).toBe('claro')
  })

  it('migra la clave de storage previa al store unificado', () => {
    localStorage.setItem('datamaq_theme', 'light')
    expect(useThemeStore().tema).toBe('claro')
    expect(localStorage.getItem('datamaq_theme')).toBeNull()
    expect(localStorage.getItem(TEMA_STORAGE_KEY)).toBe('claro')
  })

  it('no migra si ya existe la clave nueva', () => {
    localStorage.setItem(TEMA_STORAGE_KEY, 'oscuro')
    localStorage.setItem('datamaq_theme', 'light')
    expect(useThemeStore().tema).toBe('oscuro')
  })

  it('aplica el atributo data-theme al DOM', () => {
    const store = useThemeStore()
    store.aplicarAlDom()
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    store.alternarTema()
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })
})
