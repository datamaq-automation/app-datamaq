import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useSessionStore } from '@/app/stores/session'
import { TEMA_STORAGE_KEY } from '@/shared/config/constants'

describe('app/stores/session', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('por defecto usa tema oscuro', () => {
    expect(useSessionStore().tema).toBe('oscuro')
    expect(useSessionStore().esOscuro).toBe(true)
  })

  it('alterna tema y persiste', () => {
    const store = useSessionStore()
    store.alternarTema()
    expect(store.tema).toBe('claro')
    expect(store.esOscuro).toBe(false)
    expect(localStorage.getItem(TEMA_STORAGE_KEY)).toBe('claro')
    store.alternarTema()
    expect(store.tema).toBe('oscuro')
  })

  it('lee tema claro persistido', () => {
    localStorage.setItem(TEMA_STORAGE_KEY, 'claro')
    expect(useSessionStore().tema).toBe('claro')
  })
})
