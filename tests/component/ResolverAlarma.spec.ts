import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/telemetry', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/telemetry')>()),
  listarAlertas: vi.fn(),
  resolverAlerta: vi.fn(),
}))

import { listarAlertas, resolverAlerta } from '@/core/services/telemetry'
import AlarmasActivas from '@/features/telemetria/components/AlarmasActivas.vue'
import { alertaValida } from '../fixtures'

const alarma = (id: number) => ({
  ...alertaValida,
  id,
  dispositivo_id: 'd1',
  mensaje: `Alarma ${id}`,
  esta_resuelta: false,
  resuelta_en: null,
})

async function montar(puedeResolver?: boolean) {
  const w = mount(AlarmasActivas, {
    props: { dispositivosIds: ['d1'], ...(puedeResolver !== undefined && { puedeResolver }) },
    global: { stubs: { RouterLink: RouterLinkStub } },
    attachTo: document.body,
  })
  await flushPromises()
  return w
}
type Lista = Awaited<ReturnType<typeof montar>>
const enFoco = () => document.activeElement?.getAttribute('data-test')
const preguntar = async (w: Lista) => {
  await w.get('[data-test="resolver-alarma"]').trigger('click')
  await flushPromises()
}

describe('resolver una alarma desde el Dashboard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    document.body.innerHTML = ''
    vi.mocked(resolverAlerta).mockReset()
    vi.mocked(listarAlertas)
      .mockReset()
      .mockResolvedValue([alarma(1), alarma(2)])
  })

  it('sin permiso de escritura no ofrece el botón', async () => {
    expect((await montar()).find('[data-test="resolver-alarma"]').exists()).toBe(false)
    expect((await montar(false)).find('[data-test="resolver-alarma"]').exists()).toBe(false)
    expect((await montar(true)).findAll('[data-test="resolver-alarma"]')).toHaveLength(2)
  })

  it('pregunta en la fila, con el foco en «No», y cancelar no resuelve', async () => {
    const w = await montar(true)
    await preguntar(w)
    expect(w.findAll('[data-test="confirmar-resolver"]')).toHaveLength(1)
    expect(w.text()).toContain('¿Resolver para toda la planta?')
    expect(enFoco()).toBe('resolver-no')
    await w.get('[data-test="resolver-no"]').trigger('click')
    await flushPromises()
    expect(enFoco()).toBe('resolver-alarma')

    await preguntar(w)
    await w.get('[data-test="confirmar-resolver"]').trigger('keydown', { key: 'Escape' })
    expect(w.find('[data-test="confirmar-resolver"]').exists()).toBe(false)
    expect(resolverAlerta).not.toHaveBeenCalled()
  })

  it('con «Sí» la resuelve una sola vez, avisa y deja el foco en la lista', async () => {
    let responder = (_: ReturnType<typeof alarma>) => {}
    vi.mocked(resolverAlerta).mockReturnValue(new Promise((ok) => (responder = ok as never)))
    const w = await montar(true)
    await preguntar(w)
    const si = w.get('[data-test="resolver-si"]')
    void si.trigger('click')
    void si.trigger('click')
    await flushPromises()
    expect(si.text()).toBe('Resolviendo…')
    expect(si.attributes('disabled')).toBeDefined()
    expect(resolverAlerta).toHaveBeenCalledOnce()
    expect(resolverAlerta).toHaveBeenCalledWith(1)

    responder({ ...alarma(1), esta_resuelta: true })
    await flushPromises()
    expect(w.text()).not.toContain('Alarma 1')
    expect(w.text()).toContain('Alarma 2')
    expect(w.get('[role="status"]').text()).toBe('Alarma resuelta.')
    expect(enFoco()).toBe('alarmas-activas')
  })

  it('si falla lo dice en la fila, la alarma sigue y se puede reintentar', async () => {
    vi.mocked(resolverAlerta).mockRejectedValueOnce(new Error('Sin conexión.'))
    const w = await montar(true)
    await preguntar(w)
    await w.get('[data-test="resolver-si"]').trigger('click')
    await flushPromises()
    expect(w.get('[role="alert"]').text()).toBe('No se pudo resolver. Sin conexión.')
    expect(w.text()).toContain('Alarma 1')
    expect(enFoco()).toBe('resolver-si')

    vi.mocked(resolverAlerta).mockResolvedValueOnce({ ...alarma(1), esta_resuelta: true })
    await w.get('[data-test="resolver-si"]').trigger('click')
    await flushPromises()
    expect(w.text()).not.toContain('Alarma 1')
  })
})
