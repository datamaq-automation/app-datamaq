import { describe, expect, it } from 'vitest'
import { useAvisoRedireccion } from '@/shared/composables/useAvisoRedireccion'

describe('useAvisoRedireccion', () => {
  it('empieza sin mensaje', () => {
    const { mensaje } = useAvisoRedireccion()
    expect(mensaje.value).toBeNull()
  })

  it('mostrar/limpiar cambian el mensaje singleton, visible desde cualquier instancia', () => {
    const a = useAvisoRedireccion()
    const b = useAvisoRedireccion()

    a.mostrar('Esta planta no está disponible, te llevamos a tu planta activa')
    expect(b.mensaje.value).toBe('Esta planta no está disponible, te llevamos a tu planta activa')

    b.limpiar()
    expect(a.mensaje.value).toBeNull()
  })
})
