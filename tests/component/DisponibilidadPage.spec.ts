import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DisponibilidadPage from '@/app/views/DisponibilidadPage.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { dispositivoValido } from '../fixtures'

vi.mock('@/core/services/telemetry', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/core/services/telemetry')>()
  return { ...mod, listarDispositivos: vi.fn().mockResolvedValue([]) }
})

vi.mock('@/core/services/disponibilidadService', () => ({
  obtenerMetricasOEE: vi.fn().mockResolvedValue({
    maquina_id: 'maq-1',
    periodo_inicio: '2026-08-31T11:15:00Z',
    periodo_fin: '2026-09-07T11:15:00Z',
    tiempo_total_segundos: 604800.0,
    tiempo_marcha_segundos: 423360.0,
    tiempo_parada_programada_segundos: 86400.0,
    tiempo_parada_no_programada_segundos: 95040.0,
    disponibilidad_oee_porcentaje: 88.5,
    mtbf_horas: 46.8,
    mttr_horas: 10.5,
    cantidad_paradas_no_programadas: 4,
    cantidad_paradas_programadas: 2,
    cantidad_ciclos_marcha: 6,
  }),
  listarMaquinas: vi.fn().mockResolvedValue([
    {
      id: 'maq-1',
      dispositivo_id: 'dev-1',
      nombre: 'Formadora de Bolsas 1',
      umbral_marcha_w: 350,
      ventana_persistencia_lecturas: 2,
      ventana_persistencia_segundos: 60,
      esta_calibrada: true,
      creado_en: '2026-08-17T12:00:00Z',
      actualizado_en: '2026-08-17T12:00:00Z',
    },
  ]),
  crearMaquina: vi.fn(),
  actualizarMaquina: vi.fn(),
  obtenerHistograma: vi.fn(),
}))

describe('app/views/DisponibilidadPage.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('orquesta la carga inicial de máquinas y renderiza el panel de métricas OEE', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]

    const wrapper = mount(DisponibilidadPage)
    await flushPromises()

    expect(wrapper.find('#selector-maquina').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MetricasOeePanel' }).exists()).toBe(true)
    expect(wrapper.find('[data-test="estado-vacio-maquinas"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('propaga la selección de máquina desde SelectorMaquina', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.listarMaquinas).mockResolvedValueOnce([
      {
        id: 'maq-1',
        dispositivo_id: 'dev-1',
        nombre: 'Formadora 1',
        umbral_marcha_w: 350,
        ventana_persistencia_lecturas: 2,
        ventana_persistencia_segundos: 60,
        esta_calibrada: true,
        creado_en: '2026-08-17T12:00:00Z',
        actualizado_en: '2026-08-17T12:00:00Z',
      },
      {
        id: 'maq-2',
        dispositivo_id: 'dev-2',
        nombre: 'Formadora 2',
        umbral_marcha_w: 300,
        ventana_persistencia_lecturas: 2,
        ventana_persistencia_segundos: 60,
        esta_calibrada: true,
        creado_en: '2026-08-17T12:00:00Z',
        actualizado_en: '2026-08-17T12:00:00Z',
      },
    ])

    const wrapper = mount(DisponibilidadPage)
    await flushPromises()

    await wrapper.findComponent({ name: 'SelectorMaquina' }).vm.$emit('seleccionar', 'maq-2')
    await flushPromises()

    expect(wrapper.findComponent({ name: 'MetricasOeePanel' }).props('maquinaId')).toBe('maq-2')
  })

  it('mantiene el modal de creación abierto si falla la creación de la máquina', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    useAuthStore().restaurarSesion({ usuario: 'admin', rol: 'admin' })

    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.listarMaquinas).mockResolvedValueOnce([])
    vi.mocked(service.crearMaquina).mockRejectedValueOnce(new Error('dispositivo ya asociado'))

    const wrapper = mount(DisponibilidadPage)
    await flushPromises()

    await wrapper.find('[data-test="btn-crear-primera-maquina"]').trigger('click')
    await wrapper
      .findComponent({ name: 'ModalCrearMaquina' })
      .vm.$emit('crear', { nombre: 'X', dispositivo_id: 'dev-1' })
    await flushPromises()

    expect(wrapper.findComponent({ name: 'ModalCrearMaquina' }).props('abierto')).toBe(true)
    expect(wrapper.findComponent({ name: 'ModalCalibrarMaquina' }).props('abierto')).toBe(false)
  })

  it('mantiene el modal de calibración abierto si falla el guardado', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    useAuthStore().restaurarSesion({ usuario: 'admin', rol: 'admin' })

    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.obtenerHistograma).mockResolvedValueOnce({
      dispositivo_id: 'dev-1',
      dias_analizados: 7,
      cantidad_lecturas: 0,
      bordes_bins_w: [],
      frecuencias: [],
      umbral_sugerido_w: null,
    })
    vi.mocked(service.actualizarMaquina).mockRejectedValueOnce(new Error('umbral inválido'))

    const wrapper = mount(DisponibilidadPage)
    await flushPromises()

    await wrapper.findComponent({ name: 'SelectorMaquina' }).vm.$emit('calibrar', {
      id: 'maq-1',
      dispositivo_id: 'dev-1',
      nombre: 'Formadora de Bolsas 1',
      umbral_marcha_w: 350,
      ventana_persistencia_lecturas: 2,
      ventana_persistencia_segundos: 60,
      esta_calibrada: true,
      creado_en: '2026-08-17T12:00:00Z',
      actualizado_en: '2026-08-17T12:00:00Z',
    })
    await flushPromises()

    await wrapper
      .findComponent({ name: 'ModalCalibrarMaquina' })
      .vm.$emit('guardar', { umbral_marcha_w: 400 })
    await flushPromises()

    expect(wrapper.findComponent({ name: 'ModalCalibrarMaquina' }).props('abierto')).toBe(true)
  })

  it('muestra el estado vacío con CTA de creación cuando no hay máquinas registradas', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]

    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.listarMaquinas).mockResolvedValueOnce([])

    const wrapper = mount(DisponibilidadPage)
    await flushPromises()

    expect(wrapper.find('[data-test="estado-vacio-maquinas"]').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MetricasOeePanel' }).exists()).toBe(false)
  })

  it('crea una máquina desde el modal y abre la calibración automáticamente', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    useAuthStore().restaurarSesion({ usuario: 'admin', rol: 'admin' })

    const service = await import('@/core/services/disponibilidadService')
    vi.mocked(service.listarMaquinas).mockResolvedValueOnce([])
    const nueva = {
      id: 'maq-2',
      dispositivo_id: 'dev-1',
      nombre: 'Nueva Máquina',
      umbral_marcha_w: null,
      ventana_persistencia_lecturas: 2,
      ventana_persistencia_segundos: 60,
      esta_calibrada: false,
      creado_en: '2026-08-17T12:00:00Z',
      actualizado_en: '2026-08-17T12:00:00Z',
    }
    vi.mocked(service.crearMaquina).mockResolvedValueOnce(nueva)
    vi.mocked(service.obtenerHistograma).mockResolvedValueOnce({
      dispositivo_id: 'dev-1',
      dias_analizados: 7,
      cantidad_lecturas: 0,
      bordes_bins_w: [],
      frecuencias: [],
      umbral_sugerido_w: null,
    })

    const wrapper = mount(DisponibilidadPage)
    await flushPromises()

    await wrapper.find('[data-test="btn-crear-primera-maquina"]').trigger('click')
    await wrapper.findComponent({ name: 'ModalCrearMaquina' }).vm.$emit('crear', {
      nombre: 'Nueva Máquina',
      dispositivo_id: 'dev-1',
    })
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(service.crearMaquina).toHaveBeenCalledWith({
      nombre: 'Nueva Máquina',
      dispositivo_id: 'dev-1',
    })
    expect(wrapper.findComponent({ name: 'ModalCalibrarMaquina' }).props('abierto')).toBe(true)
    expect(wrapper.findComponent({ name: 'ModalCalibrarMaquina' }).props('maquina')).toEqual(nueva)
  })

  it('guarda la calibración de una máquina existente y cierra el modal', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    useAuthStore().restaurarSesion({ usuario: 'admin', rol: 'admin' })

    const service = await import('@/core/services/disponibilidadService')
    const calibrada = {
      id: 'maq-1',
      dispositivo_id: 'dev-1',
      nombre: 'Formadora de Bolsas 1',
      umbral_marcha_w: 400,
      ventana_persistencia_lecturas: 2,
      ventana_persistencia_segundos: 60,
      esta_calibrada: true,
      creado_en: '2026-08-17T12:00:00Z',
      actualizado_en: '2026-08-17T12:00:00Z',
    }
    vi.mocked(service.actualizarMaquina).mockResolvedValueOnce(calibrada)
    vi.mocked(service.obtenerHistograma).mockResolvedValueOnce({
      dispositivo_id: 'dev-1',
      dias_analizados: 7,
      cantidad_lecturas: 0,
      bordes_bins_w: [],
      frecuencias: [],
      umbral_sugerido_w: null,
    })

    const wrapper = mount(DisponibilidadPage)
    await flushPromises()

    await wrapper.findComponent({ name: 'SelectorMaquina' }).vm.$emit('calibrar', {
      id: 'maq-1',
      dispositivo_id: 'dev-1',
      nombre: 'Formadora de Bolsas 1',
      umbral_marcha_w: 350,
      ventana_persistencia_lecturas: 2,
      ventana_persistencia_segundos: 60,
      esta_calibrada: true,
      creado_en: '2026-08-17T12:00:00Z',
      actualizado_en: '2026-08-17T12:00:00Z',
    })
    await flushPromises()

    await wrapper
      .findComponent({ name: 'ModalCalibrarMaquina' })
      .vm.$emit('guardar', { umbral_marcha_w: 400 })
    await flushPromises()

    expect(service.actualizarMaquina).toHaveBeenCalledWith('maq-1', { umbral_marcha_w: 400 })
    expect(wrapper.findComponent({ name: 'ModalCalibrarMaquina' }).props('abierto')).toBe(false)
  })

  it('ignora el guardado de calibración si no hay máquina en edición', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    const service = await import('@/core/services/disponibilidadService')

    const wrapper = mount(DisponibilidadPage)
    await flushPromises()

    await wrapper
      .findComponent({ name: 'ModalCalibrarMaquina' })
      .vm.$emit('guardar', { umbral_marcha_w: 400 })
    await flushPromises()

    expect(service.actualizarMaquina).not.toHaveBeenCalled()
  })

  it('carga el catálogo de dispositivos cuando todavía no fue cargado', async () => {
    const wrapper = mount(DisponibilidadPage)
    await flushPromises()

    expect(wrapper.find('#selector-maquina').exists()).toBe(true)
  })

  it('cierra los modales de crear y calibrar máquina al emitir cerrar', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    useAuthStore().restaurarSesion({ usuario: 'admin', rol: 'admin' })

    const wrapper = mount(DisponibilidadPage)
    await flushPromises()

    await wrapper.find('[data-test="btn-nueva-maquina"]').trigger('click')
    await wrapper.findComponent({ name: 'ModalCrearMaquina' }).vm.$emit('cerrar')
    expect(wrapper.findComponent({ name: 'ModalCrearMaquina' }).props('abierto')).toBe(false)

    await wrapper.findComponent({ name: 'SelectorMaquina' }).vm.$emit('calibrar', {
      id: 'maq-1',
      dispositivo_id: 'dev-1',
      nombre: 'Formadora de Bolsas 1',
      umbral_marcha_w: 350,
      ventana_persistencia_lecturas: 2,
      ventana_persistencia_segundos: 60,
      esta_calibrada: true,
      creado_en: '2026-08-17T12:00:00Z',
      actualizado_en: '2026-08-17T12:00:00Z',
    })
    await wrapper.findComponent({ name: 'ModalCalibrarMaquina' }).vm.$emit('cerrar')
    expect(wrapper.findComponent({ name: 'ModalCalibrarMaquina' }).props('abierto')).toBe(false)
  })
})

async function flushPromises(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}
