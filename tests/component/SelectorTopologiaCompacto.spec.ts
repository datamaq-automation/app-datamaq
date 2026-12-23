import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import SelectorTopologiaCompacto from '@/features/telemetria/components/SelectorTopologiaCompacto.vue'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { dispositivoValido } from '../fixtures'

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {} }),
  useRouter: () => ({ push: vi.fn() }),
}))

const nodos: NodoUnifilar[] = [
  {
    id: 'tgbt',
    parent_id: null,
    nombre: 'TGBT Arriba',
    tipo: 'tgbt',
    nivel_tension: 'BT',
    device_id: 'dev-1',
    es_virtual: false,
    orden: 0,
  },
]
const dispositivos = [
  { ...dispositivoValido, id: 'dev-1', nombre: 'Medidor Arriba', nodo_unifilar_id: 'tgbt' },
]

function montar(props: Record<string, unknown> = {}) {
  return mount(SelectorTopologiaCompacto, {
    props: { dispositivos, nodos, seleccionadoId: 'dev-1', permiteNodoAgregado: true, ...props },
  })
}

describe('features/telemetria/components/SelectorTopologiaCompacto', () => {
  it('arranca en una línea con lo que se está viendo y la topología cerrada', () => {
    const wrapper = montar()
    const boton = wrapper.get('[data-test="btn-abrir-topologia"]')

    expect(boton.text()).toContain('TGBT Arriba › Medidor Arriba')
    expect(boton.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[data-test="panel-topologia"]').exists()).toBe(false)
  })

  it('dice que es la suma del nodo cuando hay un nodo elegido', () => {
    const texto = montar({ seleccionadoId: null, nodoSeleccionadoId: 'tgbt' })
      .get('[data-test="btn-abrir-topologia"]')
      .text()
    expect(texto).toContain('TGBT Arriba')
    expect(texto).toContain('total')
  })

  it('al elegir un equipo avisa al host y cierra el panel', async () => {
    const wrapper = montar()
    await wrapper.get('[data-test="btn-abrir-topologia"]').trigger('click')
    await wrapper.get('[data-test="btn-arbol-dispositivo"]').trigger('click')

    expect(wrapper.emitted('seleccionar')?.[0]).toEqual(['dev-1'])
    expect(wrapper.find('[data-test="panel-topologia"]').exists()).toBe(false)
  })

  it('un nodo elegido también cierra el panel', async () => {
    const wrapper = montar()
    await wrapper.get('[data-test="btn-abrir-topologia"]').trigger('click')
    wrapper
      .getComponent({ name: 'SelectorJerarquicoDispositivo' })
      .vm.$emit('seleccionar-nodo', 'tgbt')
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('seleccionar-nodo')?.[0]).toEqual(['tgbt'])
    expect(wrapper.find('[data-test="panel-topologia"]').exists()).toBe(false)
  })

  it('Escape cierra el panel', async () => {
    const wrapper = montar()
    await wrapper.get('[data-test="btn-abrir-topologia"]').trigger('click')
    await wrapper.get('[data-test="btn-abrir-topologia"]').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[data-test="panel-topologia"]').exists()).toBe(false)
  })

  it.each([
    [{ error: 'Sin conexión' }, 'error-jerarquia'],
    [{ sinPlantasConfiguradas: true }, 'sin-plantas-configuradas'],
  ])('un problema de carga se ve sin abrir nada: %o', async (props, dataTest) => {
    const wrapper = montar(props)
    expect(wrapper.find(`[data-test="${dataTest}"]`).exists()).toBe(true)
  })

  it('reintenta la carga cuando falla', async () => {
    const wrapper = montar({ error: 'Sin conexión' })
    await wrapper.get('[data-test="btn-reintentar-jerarquia"]').trigger('click')
    expect(wrapper.emitted('reintentar')).toHaveLength(1)
  })
})
