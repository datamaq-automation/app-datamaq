import { shallowMount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { estado, seleccionarDispositivoMock, resolverMock } = vi.hoisted(() => ({
  estado: {
    dispositivos: {
      catalogo: [] as unknown[],
      seleccionadoId: null as string | null,
      error: null as string | null,
    },
    telemetria: {
      conectado: false,
      ultima: null as { instantanea: unknown; energia: unknown } | null,
      instantaneas: [] as unknown[],
      energias: [] as unknown[],
    },
    alertas: { items: [] as unknown[], resolver: null as unknown as () => Promise<void> },
  },
  seleccionarDispositivoMock: vi.fn(),
  resolverMock: vi.fn(),
}))

vi.mock('@/features/telemetria/composables/useTelemetryDashboard', () => ({
  useTelemetryDashboard: () => ({
    dispositivos: estado.dispositivos,
    telemetria: estado.telemetria,
    alertas: estado.alertas,
    seleccionarDispositivo: seleccionarDispositivoMock,
    dispositivoSeleccionado: null,
    cargarDispositivos: vi.fn(),
    cargarHistorico: vi.fn(),
    conectarEnVivo: vi.fn(),
  }),
}))

import DashboardView from '@/features/telemetria/views/DashboardView.vue'
import AlertsPanel from '@/features/telemetria/components/AlertsPanel.vue'

describe('features/telemetria/views/DashboardView', () => {
  beforeEach(() => {
    estado.dispositivos.error = null
    estado.dispositivos.catalogo = []
    estado.dispositivos.seleccionadoId = null
    estado.telemetria.conectado = false
    estado.telemetria.ultima = null
    estado.telemetria.instantaneas = []
    estado.telemetria.energias = []
    estado.alertas.items = []
    estado.alertas.resolver = resolverMock
    seleccionarDispositivoMock.mockReset()
    resolverMock.mockReset()
  })

  it('muestra estado Desconectado por defecto', () => {
    const wrapper = shallowMount(DashboardView)
    expect(wrapper.text()).toContain('Desconectado')
  })

  it('muestra En vivo cuando el websocket está conectado', () => {
    estado.telemetria.conectado = true
    const wrapper = shallowMount(DashboardView)
    expect(wrapper.text()).toContain('En vivo')
  })

  it('muestra el error de dispositivos', () => {
    estado.dispositivos.error = 'fallo de red'
    const wrapper = shallowMount(DashboardView)
    expect(wrapper.get('[role="alert"]').text()).toContain('fallo de red')
  })

  it('resuelve alerta a través del panel', () => {
    const wrapper = shallowMount(DashboardView)
    wrapper.findComponent(AlertsPanel).vm.$emit('resolver', 7)
    expect(resolverMock).toHaveBeenCalledWith(7)
  })
})
