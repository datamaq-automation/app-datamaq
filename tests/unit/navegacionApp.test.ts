import { describe, expect, it } from 'vitest'

import { construirEnlacesNav, esEnlaceNavActivo } from '@/app/navegacionApp'

describe('app/navegacionApp', () => {
  it('construirEnlacesNav preserva la planta activa en rutas con planta y codifica el slug', () => {
    const enlaces = construirEnlacesNav('planta alfa')
    expect(enlaces.find((e) => e.etiqueta === 'Dashboard')?.to).toBe('/plantas/planta%20alfa')
    expect(enlaces.find((e) => e.etiqueta === 'Máquinas Registradas')?.to).toBe(
      '/plantas/planta%20alfa/maquinas',
    )
    expect(enlaces.find((e) => e.etiqueta === 'Desglose de Consumo')?.to).toBe(
      '/plantas/planta%20alfa/analisis-cargas',
    )
    expect(enlaces.find((e) => e.etiqueta === 'Dispositivos')?.to).toBe('/dispositivos')
  })

  it('construirEnlacesNav usa rutas raíz cuando no hay planta en la ruta', () => {
    const enlaces = construirEnlacesNav(null)
    expect(enlaces.find((e) => e.etiqueta === 'Dashboard')?.to).toBe('/')
    expect(enlaces.find((e) => e.etiqueta === 'Unifilar')?.to).toBe('/unifilar')
    expect(enlaces.find((e) => e.etiqueta === 'Facturas')?.to).toBe('/')
  })

  it('esEnlaceNavActivo valida nombres de ruta string contra enlace.rutas', () => {
    const enlaces = construirEnlacesNav(null)
    const dashboard = enlaces[0]!
    expect(esEnlaceNavActivo('dashboard-nodo', dashboard)).toBe(true)
    expect(esEnlaceNavActivo('dispositivos', dashboard)).toBe(false)
    expect(esEnlaceNavActivo(undefined, dashboard)).toBe(false)
  })
})
