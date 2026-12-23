import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AppHeaderMovil from '@/app/components/AppHeaderMovil.vue'
import { construirEnlacesNav } from '@/app/navegacionApp'
import CopilotChat from '@/features/copilot/components/CopilotChat.vue'
import FormularioSubidaFactura from '@/features/facturas/components/FormularioSubidaFactura.vue'
import TablaDispositivos from '@/features/telemetria/components/TablaDispositivos.vue'

vi.mock('vue-router', () => ({ useRouter: () => ({ back: vi.fn(), push: vi.fn() }) }))

const DISPOSITIVO = {
  id: 'd1',
  nombre: 'Medidor 1',
  modelo: 'M',
  estado: 'online',
  esta_activo: true,
  visto_por_ultima_vez: null,
  ubicacion_tag: null,
}

describe('navegación', () => {
  it('sin planta en la ruta, Facturas usa la planta activa en vez de ir al inicio', () => {
    const facturas = construirEnlacesNav(null, 'planta-uno').find((e) => e.etiqueta === 'Facturas')
    expect(facturas!.to).toBe('/plantas/planta-uno/facturas')
  })

  it('el menú móvil marca la página actual y su botón mide 48 px', () => {
    const wrapper = mount(AppHeaderMovil, {
      props: {
        abierto: true,
        contextoOrganizacion: null,
        mostrarSelectorPlanta: false,
        plantas: [],
        plantaActiva: null,
        enlacesNav: construirEnlacesNav(null),
        rutaActual: 'dispositivos',
      },
      global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
    })
    const enlace = wrapper.get('[data-test="link-movil-dispositivos"]')
    expect(enlace.attributes('aria-current')).toBe('page')
    expect(
      wrapper.get('[data-test="link-movil-dashboard"]').attributes('aria-current'),
    ).toBeUndefined()
    expect(wrapper.get('[data-test="boton-menu-movil"]').classes()).toContain('h-12')
  })
})

describe('tabla de dispositivos', () => {
  const montar = () =>
    mount(TablaDispositivos, {
      props: { dispositivos: [DISPOSITIVO] as never, seleccionadoId: null },
    })

  it('el medidor se abre con un botón, no solo clickeando la fila', async () => {
    const wrapper = montar()
    await wrapper.get('[data-test="btn-abrir-dispositivo"]').trigger('click')
    expect(wrapper.emitted('seleccionar')).toEqual([['d1']])
  })

  it('traduce el estado y distingue conexión de habilitación', () => {
    const texto = montar().text()
    expect(texto).toContain('En línea')
    expect(texto).toContain('Habilitado')
    expect(texto).not.toMatch(/online/i)
  })

  it('los botones de acción miden al menos 48 px de alto', () => {
    expect(montar().get('[data-test="btn-cargas-dispositivo"]').classes()).toContain('min-h-[48px]')
  })
})

describe('textos', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('el asistente no dice «En línea» mientras está en desarrollo', () => {
    const wrapper = mount(CopilotChat, { global: { stubs: { ModalConectarMcp: true } } })
    expect(wrapper.text()).not.toContain('En línea')
    expect(wrapper.find('h1').exists()).toBe(true)
  })

  it('el aviso de carga de facturas no usa jerga interna', () => {
    expect(mount(FormularioSubidaFactura).text()).not.toMatch(/commit|parseo|GitOps/i)
  })
})
