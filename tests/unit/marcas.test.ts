import { describe, expect, it } from 'vitest'

import { MARCA_COMERCIAL, MARCA_POLITICO, resolverMarca } from '@/shared/config/marcas'

describe('shared/config/marcas — resolverMarca (build-time y runtime comparten esta lógica)', () => {
  it('sin valor (o cualquier valor que no sea "politico"), resuelve a comercial (DataMaq)', () => {
    expect(resolverMarca(undefined)).toEqual(MARCA_COMERCIAL)
    expect(resolverMarca('')).toEqual(MARCA_COMERCIAL)
    expect(resolverMarca('algo-inexistente')).toEqual(MARCA_COMERCIAL)
    expect(MARCA_COMERCIAL.soloCooperativas).toBe(false)
    expect(MARCA_COMERCIAL.appUrl).toBe('https://app.datamaq.com.ar')
  })

  it('"politico" o "cybersyn" resuelve a SYNCO/cybersyn.com.ar con soloCooperativas activo', () => {
    expect(resolverMarca('politico')).toEqual(MARCA_POLITICO)
    expect(resolverMarca('cybersyn')).toEqual(MARCA_POLITICO)
    expect(MARCA_POLITICO.nombreCorto).toBe('SYNCO')
    expect(MARCA_POLITICO.nombreCompleto).toBe('Proyecto SYNCO - Cybersyn - Sinergia Cibernética')
    expect(MARCA_POLITICO.sitioUrl).toBe('https://cybersyn.com.ar')
    expect(MARCA_POLITICO.appUrl).toBe('https://app.cybersyn.com.ar')
    expect(MARCA_POLITICO.soloCooperativas).toBe(true)
  })
})
