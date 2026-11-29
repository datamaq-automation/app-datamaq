import { describe, expect, it } from 'vitest'

import { resolverRutaLegada } from '@/app/router/rutasLegadas'

const catalogo = [
  { id: 'd1', planta_id: 'p1' },
  { id: 'd2', planta_id: 'p2' },
  { id: 'd3', planta_id: null },
]
const ctx = { catalogo, plantaActivaId: 'p1' }

describe('resolverRutaLegada', () => {
  it('?dispositivo= va a la planta real del medidor y conserva la query de vista (T1)', () => {
    expect(
      resolverRutaLegada('dashboard', { dispositivo: 'd2', periodo: '8h', conta: 'x' }, ctx),
    ).toEqual({
      name: 'dashboard-dispositivo',
      params: { plantaId: 'p2', dispositivoId: 'd2' },
      query: { periodo: '8h', conta: 'x' },
    })
  })

  it('el alias ?dispositivos= funciona igual que ?dispositivo= (T1)', () => {
    expect(resolverRutaLegada('dashboard', { dispositivos: 'd1' }, ctx)).toEqual({
      name: 'dashboard-dispositivo',
      params: { plantaId: 'p1', dispositivoId: 'd1' },
      query: {},
    })
  })

  it('?nodo= gana sobre ?dispositivo= y usa la planta activa (T2)', () => {
    expect(
      resolverRutaLegada(
        'dashboard',
        { nodo: 'n1', dispositivo: 'd2', visualizacion: 'texto' },
        ctx,
      ),
    ).toEqual({
      name: 'dashboard-nodo',
      params: { plantaId: 'p1', nodoId: 'n1' },
      query: { visualizacion: 'texto' },
    })
  })

  it('/ sin selección va a la planta activa (T3)', () => {
    expect(resolverRutaLegada('dashboard', {}, ctx)).toEqual({
      name: 'planta',
      params: { plantaId: 'p1' },
      query: {},
    })
  })

  it('/cargas con y sin dispositivo (T3)', () => {
    expect(resolverRutaLegada('cargas', { dispositivo: 'd2' }, ctx)).toEqual({
      name: 'cargas-dispositivo-analisis',
      params: { plantaId: 'p2', dispositivoId: 'd2' },
      query: {},
    })
    expect(resolverRutaLegada('cargas', {}, ctx)).toEqual({
      name: 'cargas-planta-analisis',
      params: { plantaId: 'p1' },
      query: {},
    })
    // Legacy alias /analisis-cargas también debería funcionar
    expect(resolverRutaLegada('analisis-cargas', {}, ctx)).toEqual({
      name: 'cargas-planta-analisis',
      params: { plantaId: 'p1' },
      query: {},
    })
  })

  it('/unifilar conserva ?nodo= en la query (T3)', () => {
    expect(resolverRutaLegada('unifilar', { nodo: 'n1' }, ctx)).toEqual({
      name: 'unifilar',
      params: { plantaId: 'p1' },
      query: { nodo: 'n1' },
    })
  })

  it('un dispositivo fuera del catálogo o sin planta se trata como "sin selección" (T4)', () => {
    const destino = { name: 'planta', params: { plantaId: 'p1' }, query: {} }
    expect(resolverRutaLegada('dashboard', { dispositivo: 'nadie' }, ctx)).toEqual(destino)
    expect(resolverRutaLegada('dashboard', { dispositivo: 'd3' }, ctx)).toEqual(destino)
  })

  it('sin planta activa no redirige a una ruta rota (T4)', () => {
    const sinPlanta = { catalogo: [], plantaActivaId: null }
    expect(resolverRutaLegada('dashboard', {}, sinPlanta)).toBeNull()
    expect(resolverRutaLegada('dashboard', { nodo: 'n1' }, sinPlanta)).toBeNull()
    expect(resolverRutaLegada('unifilar', {}, sinPlanta)).toBeNull()
  })

  it('un medidor con planta resuelve aunque no haya planta activa', () => {
    expect(
      resolverRutaLegada('dashboard', { dispositivo: 'd2' }, { catalogo, plantaActivaId: null }),
    ).toEqual({
      name: 'dashboard-dispositivo',
      params: { plantaId: 'p2', dispositivoId: 'd2' },
      query: {},
    })
  })

  it('valores repetidos (array) en la query se ignoran', () => {
    expect(resolverRutaLegada('dashboard', { dispositivo: ['d1', 'd2'] }, ctx)).toEqual({
      name: 'planta',
      params: { plantaId: 'p1' },
      query: {},
    })
  })

  it('usa el slug de la planta cuando el catálogo de plantas ya resolvió (slugs-legibles-en-url T8)', () => {
    const ctxConSlug = {
      ...ctx,
      slugDePlanta: (id: string) => (id === 'p1' ? 'planta-alfa-norte' : null),
    }
    expect(resolverRutaLegada('dashboard', {}, ctxConSlug)).toEqual({
      name: 'planta',
      params: { plantaId: 'planta-alfa-norte' },
      query: {},
    })
    expect(resolverRutaLegada('dashboard', { dispositivo: 'd2' }, ctxConSlug)).toEqual({
      name: 'dashboard-dispositivo',
      params: { plantaId: 'p2', dispositivoId: 'd2' },
      query: {},
    })
  })

  it('sin slugDePlanta o sin resolver cae al UUID (slugs-legibles-en-url T6)', () => {
    expect(resolverRutaLegada('dashboard', {}, ctx)).toEqual({
      name: 'planta',
      params: { plantaId: 'p1' },
      query: {},
    })
  })
})
