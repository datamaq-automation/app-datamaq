import { describe, expect, it } from 'vitest'

import { serieMensualContinua } from '@/core/dominio/serieMensual'

describe('core/dominio/serieMensualContinua', () => {
  it('lista vacía devuelve serie vacía (T1)', () => {
    expect(serieMensualContinua([])).toEqual([])
  })

  it('rellena el mes faltante con dato null y ordena ascendente (T2)', () => {
    const marzo = { periodo: '2024-03', valor: 3 }
    const enero = { periodo: '2024-01', valor: 1 }
    expect(serieMensualContinua([marzo, enero])).toEqual([
      { periodo: '2024-01', dato: enero },
      { periodo: '2024-02', dato: null },
      { periodo: '2024-03', dato: marzo },
    ])
  })

  it('cruza el cambio de año sin meses espurios (T3)', () => {
    const serie = serieMensualContinua([{ periodo: '2024-01' }, { periodo: '2023-12' }])
    expect(serie.map((s) => s.periodo)).toEqual(['2023-12', '2024-01'])
  })

  it('un solo período devuelve un elemento con su dato (T4)', () => {
    const unico = { periodo: '2024-11' }
    expect(serieMensualContinua([unico])).toEqual([{ periodo: '2024-11', dato: unico }])
  })

  it('no muta la entrada', () => {
    const entrada = [{ periodo: '2024-03' }, { periodo: '2024-01' }]
    serieMensualContinua(entrada)
    expect(entrada.map((e) => e.periodo)).toEqual(['2024-03', '2024-01'])
  })
})
