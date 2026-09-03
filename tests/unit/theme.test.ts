import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useThemeStore } from '@/app/stores/theme'
import { TEMA_STORAGE_KEY } from '@/shared/config/constants'

describe('app/stores/theme', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('por defecto usa tema claro', () => {
    expect(useThemeStore().tema).toBe('claro')
    expect(useThemeStore().esOscuro).toBe(false)
  })

  it('alterna tema y persiste', () => {
    const store = useThemeStore()
    store.alternarTema()
    expect(store.tema).toBe('oscuro')
    expect(store.esOscuro).toBe(true)
    expect(localStorage.getItem(TEMA_STORAGE_KEY)).toBe('oscuro')
    store.alternarTema()
    expect(store.tema).toBe('claro')
  })

  it('lee tema oscuro persistido', () => {
    localStorage.setItem(TEMA_STORAGE_KEY, 'oscuro')
    expect(useThemeStore().tema).toBe('oscuro')
  })
})
