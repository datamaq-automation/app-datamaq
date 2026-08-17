import { describe, expect, it } from 'vitest'

import { useApi } from '@/core/composables/useApi'

describe('core/composables/useApi', () => {
  it('expone datos, cargando y error en éxito', async () => {
    const { datos, cargando, error, ejecutar } = useApi(async () => 42)
    const promesa = ejecutar()
    expect(cargando.value).toBe(true)
    await expect(promesa).resolves.toBe(42)
    expect(datos.value).toBe(42)
    expect(error.value).toBeNull()
    expect(cargando.value).toBe(false)
  })

  it('captura error y devuelve null', async () => {
    const { datos, error, ejecutar } = useApi(async () => {
      throw new Error('boom')
    })
    await expect(ejecutar()).resolves.toBeNull()
    expect(datos.value).toBeNull()
    expect(error.value).toBe('boom')
  })

  it('maneja error no-Error', async () => {
    const { error, ejecutar } = useApi(async () => {
      throw 'texto'
    })
    await ejecutar()
    expect(error.value).toBe('Error desconocido')
  })

  it('permite re-ejecutar limpiando error previo', async () => {
    let debeFallar = true
    const { datos, error, ejecutar } = useApi(async () => {
      if (debeFallar) throw new Error('primero')
      return 'ok'
    })
    await ejecutar()
    expect(error.value).toBe('primero')
    debeFallar = false
    await ejecutar()
    expect(error.value).toBeNull()
    expect(datos.value).toBe('ok')
  })
})
