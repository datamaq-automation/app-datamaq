import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/telemetry', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/telemetry')>()),
  resolverAlerta: vi.fn(),
}))

import AppBuzonNotificaciones from '@/app/components/AppBuzonNotificaciones.vue'
import { resolverAlerta } from '@/core/services/telemetry'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { alertaValida, dispositivoValido } from '../fixtures'

const alarma = (id: number, resuelta = false) => ({
  ...alertaValida,
  id,
  dispositivo_id: 'd1',
  mensaje: `Alarma ${id}`,
  esta_resuelta: resuelta,
  disparada_en: '2025-12-14T17:25:00Z',
  resuelta_en: resuelta ? '2025-12-15T17:25:00Z' : null,
})
const ids = Array.from({ length: 8 }, (_, i) => i + 1)

async function abrir() {
  const w = mount(AppBuzonNotificaciones)
  await w.get('[data-test="boton-notificaciones"]').trigger('click')
  return w
}

describe('AppBuzonNotificaciones', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(resolverAlerta).mockReset()
  })

  it('en una alarma de TI pide no abrir el tablero, una sola vez', async () => {
    const base = { ...alertaValida, tipo_alerta: 'TI_INVERTIDO', esta_resuelta: false }
    const aviso =
      'Si se repite, avisanos. No abras el tablero: eso lo hace solo personal electricista habilitado.'
    for (const mensaje of ['Posible inversión.', `Posible inversión. ${aviso}`]) {
      useAlertasStore().items = [{ ...base, mensaje }]
      const w = await abrir()
      expect(w.text().split(aviso)).toHaveLength(2)
      // Se lee entero: cortado, el aviso no llega.
      expect(w.find('.truncate').exists()).toBe(false)
    }
  })

  it('dice la severidad en español, igual que el Dashboard', async () => {
    useAlertasStore().items = [
      { ...alarma(1), severidad: 'CRITICAL' },
      { ...alarma(2), severidad: 'WARNING' },
    ]
    const filas = (await abrir()).findAll('[data-test="notificacion"]').map((f) => f.text())
    expect(filas[0]).toContain('Crítica')
    expect(filas[1]).toContain('Aviso')
    expect(filas.join()).not.toMatch(/CRITICAL|WARNING/)
  })

  it('lista todas las abiertas, con su fecha', async () => {
    useAlertasStore().items = ids.map((id) => alarma(id))
    const w = await abrir()
    for (const id of ids) expect(w.text()).toContain(`Alarma ${id}`)
    expect(w.text()).toContain('14/12/2025 14:25')
  })

  it('las resueltas siguen con un máximo de seis, con la fecha en que se resolvieron', async () => {
    useAlertasStore().items = ids.map((id) => alarma(id, true))
    const w = await abrir()
    const historial = w.findAll('button').find((b) => b.text().startsWith('Historial'))
    await historial?.trigger('click')
    expect(w.text()).toContain('Alarma 6')
    expect(w.text()).not.toContain('Alarma 7')
    expect(w.text()).toContain('15/12/2025 14:25')
  })

  it('aclara que el equipo está inactivo; si no conoce el equipo, no lo afirma', async () => {
    useAlertasStore().items = [alarma(1)]
    expect((await abrir()).text()).not.toContain('equipo inactivo')
    useDispositivosStore().catalogo = [{ ...dispositivoValido, id: 'd1', esta_activo: false }]
    expect((await abrir()).text()).toContain('equipo inactivo')
  })

  it('el botón dice «Resolver», que es lo que hace', async () => {
    useAlertasStore().items = [alarma(1)]
    vi.mocked(resolverAlerta).mockResolvedValue(alarma(1, true))
    const w = await abrir()
    const boton = w.get('[data-test="boton-resolver"]')
    expect(boton.text()).toBe('Resolver')
    expect(boton.attributes('title')).toBe('Resolver')
    await boton.trigger('click')
    await flushPromises()
    expect(resolverAlerta).toHaveBeenCalledWith(1)
    expect(w.text()).toContain('No hay notificaciones pendientes')
  })

  it('si no se pudo resolver, lo dice en esa alarma y la deja abierta', async () => {
    useAlertasStore().items = [alarma(1), alarma(2)]
    vi.mocked(resolverAlerta).mockRejectedValueOnce(new Error('Sin conexión.'))
    const w = await abrir()
    await w.findAll('[data-test="boton-resolver"]')[1]!.trigger('click')
    await flushPromises()
    const filas = w.findAll('[data-test="notificacion"]')
    expect(filas).toHaveLength(2)
    expect(filas[0]!.find('[role="alert"]').exists()).toBe(false)
    expect(filas[1]!.get('[role="alert"]').text()).toBe('No se pudo resolver. Sin conexión.')
  })
})
