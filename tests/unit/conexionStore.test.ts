import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useConexionStore } from '@/features/telemetria/stores/conexion'

describe('features/telemetria/stores/conexion', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('inicia en estado desconectado', () => {
    const store = useConexionStore()
    expect(store.estadoConexion).toBe('desconectado')
    expect(store.desconectado).toBe(true)
    expect(store.conectando).toBe(false)
    expect(store.conectado).toBe(false)
  })

  it('permite transicionar entre estados de conexión', () => {
    const store = useConexionStore()

    store.fijarEstadoConexion('conectando')
    expect(store.estadoConexion).toBe('conectando')
    expect(store.conectando).toBe(true)
    expect(store.conectado).toBe(false)

    store.fijarEstadoConexion('conectado')
    expect(store.estadoConexion).toBe('conectado')
    expect(store.conectado).toBe(true)
    expect(store.desconectado).toBe(false)

    store.fijarEstadoConexion('desconectado')
    expect(store.estadoConexion).toBe('desconectado')
    expect(store.desconectado).toBe(true)
    expect(store.conectado).toBe(false)
  })
})
