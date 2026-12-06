import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { obtenerResumenProduccion } from '@/core/services/produccionService'
import ProduccionMaquinaCard from '@/features/maquinas/components/ProduccionMaquinaCard.vue'

import { resumenProduccion } from '../produccionFixtures'

vi.mock('@/core/services/produccionService', () => ({ obtenerResumenProduccion: vi.fn() }))

const servicio = vi.mocked(obtenerResumenProduccion)

async function montar() {
  const wrapper = mount(ProduccionMaquinaCard, { props: { maquinaId: 'maq-1' } })
  await flushPromises()
  return wrapper
}

const texto = (w: Awaited<ReturnType<typeof montar>>, id: string) =>
  w.find(`[data-test="${id}"]`).text()

describe('ProduccionMaquinaCard', () => {
  beforeEach(() => {
    servicio.mockReset()
  })

  it('muestra la producción de hoy y el contador del equipo con la unidad declarada', async () => {
    servicio.mockResolvedValue(resumenProduccion())
    const w = await montar()
    expect(texto(w, 'produccion-hoy')).toBe('1.250 bolsas')
    expect(texto(w, 'produccion-total')).toBe('98.400 bolsas')
    expect(w.find('[data-test="produccion-aviso-base"]').exists()).toBe(false)
    expect(w.find('[data-test="produccion-aviso-hora"]').exists()).toBe(false)
  })

  it('sin unidad declarada muestra solo el número', async () => {
    servicio.mockResolvedValue(resumenProduccion({ unidad: null }))
    expect(texto(await montar(), 'produccion-hoy')).toBe('1.250')
  })

  it('distingue sin datos (null) de cero', async () => {
    const base = resumenProduccion()
    servicio.mockResolvedValue({
      ...base,
      hoy: { ...base.hoy!, unidades: 0 },
      total: { unidades: null, leido_en: null },
    })
    const w = await montar()
    expect(texto(w, 'produccion-hoy')).toBe('0 bolsas')
    expect(texto(w, 'produccion-total')).toBe('Sin datos')
  })

  it('con SIN_DATOS y bloques nulos no inventa números', async () => {
    servicio.mockResolvedValue(
      resumenProduccion({ estado: 'SIN_DATOS', hoy: null, total: null, ultima_lectura_en: null }),
    )
    const w = await montar()
    expect(texto(w, 'produccion-hoy')).toBe('Sin datos')
    expect(texto(w, 'produccion-total')).toBe('Sin datos')
  })

  it.each([
    ['el backend no tiene el endpoint', null],
    ['la máquina no tiene equipo contador', resumenProduccion({ estado: 'SIN_EQUIPO' })],
  ])('no muestra el bloque si %s', async (_caso, respuesta) => {
    servicio.mockResolvedValue(respuesta)
    expect((await montar()).find('[data-test="produccion-maquina"]').exists()).toBe(false)
  })

  it('avisa si falla la consulta, sin números', async () => {
    servicio.mockRejectedValue(new Error('falla'))
    const w = await montar()
    expect(w.find('[data-test="produccion-error"]').exists()).toBe(true)
    expect(w.find('[data-test="produccion-hoy"]').exists()).toBe(false)
  })

  it('avisa cuando la base es muy anterior al día y cuando la hora no es confiable', async () => {
    const base = resumenProduccion()
    servicio.mockResolvedValue({
      ...base,
      hora_confiable: false,
      hoy: { ...base.hoy!, base_en: '2026-12-04T20:00:00Z' },
    })
    const w = await montar()
    expect(texto(w, 'produccion-aviso-base')).toContain('4/12, 17:00')
    expect(w.find('[data-test="produccion-aviso-hora"]').exists()).toBe(true)
  })

  it('avisa si «Hoy» cuenta recién desde una lectura posterior al inicio del día', async () => {
    const base = resumenProduccion()
    servicio.mockResolvedValue({
      ...base,
      hoy: { ...base.hoy!, base_en: '2026-12-05T14:00:00Z' },
    })
    expect(texto(await montar(), 'produccion-aviso-base')).toContain('cuenta recién desde')
  })

  it('al cambiar de máquina descarta la respuesta atrasada de la anterior', async () => {
    let resolverVieja: (v: ReturnType<typeof resumenProduccion>) => void = () => {}
    servicio.mockReturnValueOnce(new Promise((r) => (resolverVieja = r)))
    servicio.mockResolvedValueOnce(null)
    const w = mount(ProduccionMaquinaCard, { props: { maquinaId: 'maq-1' } })
    await w.setProps({ maquinaId: 'maq-2' })
    resolverVieja(resumenProduccion())
    await flushPromises()
    expect(servicio).toHaveBeenLastCalledWith('maq-2')
    expect(w.find('[data-test="produccion-maquina"]').exists()).toBe(false)
  })
})
