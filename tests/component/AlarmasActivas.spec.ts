import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/telemetry', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/telemetry')>()),
  listarAlertas: vi.fn(),
}))

import { listarAlertas } from '@/core/services/telemetry'
import type { Alerta } from '@/core/types/alerta'
import AlarmasActivas from '@/features/telemetria/components/AlarmasActivas.vue'

const listar = vi.mocked(listarAlertas)
const alerta = (id: number, severidad: string, dispositivo = 'd1'): Alerta => ({
  id,
  dispositivo_id: dispositivo,
  tipo_alerta: 'factor_potencia',
  severidad,
  mensaje: `Alarma ${id}`,
  esta_resuelta: false,
  disparada_en: '2026-08-17T22:00:00-03:00',
  resuelta_en: null,
})

async function montar() {
  const w = mount(AlarmasActivas, { props: { dispositivosIds: ['d1'] } })
  await flushPromises()
  return w
}

describe('AlarmasActivas', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    listar.mockReset()
  })

  it('pide las alarmas que ya estaban activas al abrir la pantalla', async () => {
    listar.mockResolvedValue([alerta(1, 'media')])
    const w = await montar()
    expect(listar).toHaveBeenCalledWith({ deviceId: undefined, soloAbiertas: true })
    expect(w.text()).toContain('Alarma 1')
  })

  it('muestra primero las críticas, hasta tres, y dice cuántas faltan', async () => {
    listar.mockResolvedValue([
      alerta(1, 'media'),
      alerta(2, 'media'),
      alerta(3, 'media'),
      alerta(4, 'alta'),
    ])
    const filas = (await montar()).findAll('li')
    expect(filas).toHaveLength(4)
    expect(filas[0]?.text()).toContain('Alarma 4')
    expect(filas[3]?.text()).toContain('y 1 más')
  })

  it('no muestra alarmas de otra planta', async () => {
    listar.mockResolvedValue([alerta(1, 'alta', 'otro')])
    expect((await montar()).text()).toBe('Sin alarmas activas')
  })

  it('si la carga falla lo dice, en vez de afirmar que no hay alarmas', async () => {
    listar.mockRejectedValue(new Error('500'))
    const w = await montar()
    expect(w.get('[role="alert"]').text()).toContain('No se pudieron cargar')
    expect(w.text()).not.toContain('Sin alarmas')
  })
})
