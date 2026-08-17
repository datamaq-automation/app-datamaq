import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useAuthStore } from '@/features/auth/stores/authStore'
import { SESION_STORAGE_KEY } from '@/shared/config/constants'

describe('features/auth/stores/authStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('inicia sesión y persiste en localStorage', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador')
    expect(store.estaAutenticado).toBe(true)
    expect(store.usuario).toBe('operador')
    const crudo = localStorage.getItem(SESION_STORAGE_KEY)
    expect(crudo).toBeTruthy()
    expect(JSON.parse(crudo as string).usuario).toBe('operador')
  })

  it('cierra sesión y limpia localStorage', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador')
    store.cerrarSesion()
    expect(store.estaAutenticado).toBe(false)
    expect(store.usuario).toBeNull()
    expect(localStorage.getItem(SESION_STORAGE_KEY)).toBeNull()
  })

  it('ignora sesión corrupta en localStorage', () => {
    localStorage.setItem(SESION_STORAGE_KEY, 'no-es-json')
    const store = useAuthStore()
    expect(store.estaAutenticado).toBe(false)
  })

  it('ignora sesión con forma inválida', () => {
    localStorage.setItem(SESION_STORAGE_KEY, JSON.stringify({ usuario: 'sin-token' }))
    const store = useAuthStore()
    expect(store.estaAutenticado).toBe(false)
  })
})
