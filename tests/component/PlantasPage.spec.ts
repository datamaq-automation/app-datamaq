import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/telemetry', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/telemetry')>()),
  listarPlantas: vi.fn(),
  listarDispositivos: vi.fn(),
  listarAlertas: vi.fn(),
}))

import PlantasPage from '@/app/views/PlantasPage.vue'
import { listarAlertas, listarDispositivos, listarPlantas } from '@/core/services/telemetry'
import { alertaValida, dispositivoValido, plantaValida } from '../fixtures'

const medidor = (id: string, planta_id: string, estado: string) => ({
  ...dispositivoValido,
  id,
  planta_id,
  estado,
})

async function montar() {
  const w = mount(PlantasPage, {
    global: { stubs: { RouterLink: { props: ['to'], template: '<a><slot /></a>' } } },
  })
  await flushPromises()
  return w
}

describe('PlantasPage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(listarPlantas).mockResolvedValue([
      { ...plantaValida, id: 'a', nombre: 'Alfa' },
      { ...plantaValida, id: 'b', nombre: 'Beta' },
      { ...plantaValida, id: 'c', nombre: 'Gama' },
    ])
    vi.mocked(listarDispositivos).mockResolvedValue([
      medidor('d1', 'a', 'online'),
      medidor('d2', 'b', 'online'),
      medidor('d3', 'b', 'offline'),
    ])
    vi.mocked(listarAlertas).mockResolvedValue([])
  })

  it('lista las plantas con su estado, primero la que tiene un medidor caído', async () => {
    const filas = (await montar()).findAll('[data-test="fila-planta"]').map((f) => f.text())
    expect(filas[0]).toMatch(/Beta.*1 de 2 medidores en línea.*Sin alarmas/)
    expect(filas[1]).toMatch(/Alfa.*1 de 1 medidores en línea/)
    expect(filas[2]).toMatch(/Gama.*Sin datos de medidores/)
  })

  it('una alarma crítica sube la planta al primer lugar', async () => {
    vi.mocked(listarAlertas).mockResolvedValue([
      {
        id: 1,
        dispositivo_id: 'd1',
        tipo_alerta: 'x',
        severidad: 'alta',
        mensaje: 'm',
        esta_resuelta: false,
        disparada_en: '2026-08-17T22:00:00-03:00',
        resuelta_en: null,
      },
    ])
    expect((await montar()).findAll('[data-test="fila-planta"]')[0]?.text()).toMatch(
      /Alfa.*1 alarma/,
    )
  })

  it('cuenta la alarma de un equipo inactivo y lo aclara, sin sumarlo a los medidores', async () => {
    vi.mocked(listarDispositivos).mockResolvedValue([
      medidor('d1', 'a', 'online'),
      { ...medidor('d9', 'a', 'offline'), esta_activo: false },
    ])
    vi.mocked(listarAlertas).mockResolvedValue([{ ...alertaValida, dispositivo_id: 'd9' }])
    expect((await montar()).findAll('[data-test="fila-planta"]')[0]?.text()).toMatch(
      /Alfa.*1 de 1 medidores en línea.*1 alarma\s*· 1 de equipo inactivo/,
    )
  })

  it('si fallan las alarmas no dice que no hay', async () => {
    vi.mocked(listarAlertas).mockRejectedValue(new Error('500'))
    const w = await montar()
    expect(w.get('[role="alert"]').text()).toContain('No se pudieron cargar')
    expect(w.text()).not.toContain('Sin alarmas')
  })
})
