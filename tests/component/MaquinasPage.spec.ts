import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MaquinasPage from '@/app/views/MaquinasPage.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { dispositivoValido } from '../fixtures'

vi.mock('@/core/services/telemetry', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/core/services/telemetry')>()
  return { ...mod, listarDispositivos: vi.fn().mockResolvedValue([]) }
})

vi.mock('@/core/services/maquinasService', () => ({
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
  listarMaquinasInferidas: vi.fn().mockResolvedValue([]),
  crearMaquina: vi.fn(),
  actualizarMaquina: vi.fn(),
  obtenerHistograma: vi.fn(),
}))

describe('app/views/MaquinasPage.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('orquesta la carga inicial de máquinas y muestra la ficha de la máquina seleccionada', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]

    const wrapper = mount(MaquinasPage)
    await flushPromises()

    expect(wrapper.find('#selector-maquina').exists()).toBe(true)
    expect(wrapper.find('[data-test="ficha-maquina"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="estado-vacio-maquinas"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('propaga la selección de máquina desde SelectorMaquina', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    const service = await import('@/core/services/maquinasService')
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

    const wrapper = mount(MaquinasPage)
    await flushPromises()

    await wrapper.findComponent({ name: 'SelectorMaquina' }).vm.$emit('seleccionar', 'maq-2')
    await flushPromises()

    expect(wrapper.find('[data-test="ficha-maquina"]').text()).toContain('Formadora 2')
  })

  it('mantiene el modal de creación abierto si falla la creación de la máquina', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    useAuthStore().restaurarSesion({ usuario: 'superadmin', rol: 'superadmin' })

    const service = await import('@/core/services/maquinasService')
    vi.mocked(service.listarMaquinas).mockResolvedValueOnce([])
    vi.mocked(service.crearMaquina).mockRejectedValueOnce(new Error('dispositivo ya asociado'))

    const wrapper = mount(MaquinasPage)
    await flushPromises()

    await wrapper.find('[data-test="btn-crear-primera-maquina"]').trigger('click')
    await wrapper
      .findComponent({ name: 'ModalCrearMaquina' })
      .vm.$emit('crear', { nombre: 'X', dispositivo_id: 'dev-1' })
    await flushPromises()

    expect(wrapper.findComponent({ name: 'ModalCrearMaquina' }).props('abierto')).toBe(true)
    expect(wrapper.findComponent({ name: 'ModalCalibrarMaquina' }).props('abierto')).toBe(false)
  })

  it('muestra el estado vacío con CTA de creación cuando no hay máquinas registradas', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]

    const service = await import('@/core/services/maquinasService')
    vi.mocked(service.listarMaquinas).mockResolvedValueOnce([])

    const wrapper = mount(MaquinasPage)
    await flushPromises()

    expect(wrapper.find('[data-test="estado-vacio-maquinas"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="ficha-maquina"]').exists()).toBe(false)
  })

  it('crea una máquina desde el modal y abre la calibración automáticamente', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    useAuthStore().restaurarSesion({ usuario: 'superadmin', rol: 'superadmin' })

    const service = await import('@/core/services/maquinasService')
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

    const wrapper = mount(MaquinasPage)
    await flushPromises()

    await wrapper.find('[data-test="btn-crear-primera-maquina"]').trigger('click')
    await wrapper.findComponent({ name: 'ModalCrearMaquina' }).vm.$emit('crear', {
      nombre: 'Nueva Máquina',
      dispositivo_id: 'dev-1',
    })
    await flushPromises()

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
    useAuthStore().restaurarSesion({ usuario: 'superadmin', rol: 'superadmin' })

    const service = await import('@/core/services/maquinasService')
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

    const wrapper = mount(MaquinasPage)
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

  it('cierra los modales de crear y calibrar máquina al emitir cerrar', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    useAuthStore().restaurarSesion({ usuario: 'superadmin', rol: 'superadmin' })

    const wrapper = mount(MaquinasPage)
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

  it('muestra sección de máquinas inferidas NILM y permite confirmarlas', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    useAuthStore().restaurarSesion({ usuario: 'superadmin', rol: 'superadmin' })

    const service = await import('@/core/services/maquinasService')
    const inferidaMock = {
      id: 'inf-90',
      dispositivo_id: 'dev-1',
      nombre: 'UPP ~90.7 kW TGBT Arriba',
      potencia_w: 90700,
      dispersion_w: 1200,
      origen: 'INFERIDA' as const,
      confianza: 'alta' as const,
      muestras: 40,
    }
    vi.mocked(service.listarMaquinasInferidas).mockResolvedValueOnce([inferidaMock])

    const wrapper = mount(MaquinasPage)
    await flushPromises()

    expect(wrapper.find('[data-test="seccion-maquinas-inferidas"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="potencia-inferida"]').text()).toBe('90.7 kW')

    // Click en "Revisar y Confirmar"
    await wrapper.find('[data-test="btn-revisar-inferida"]').trigger('click')
    await flushPromises()

    const modalConfirmar = wrapper.findComponent({ name: 'ModalConfirmarMaquinaInferida' })
    expect(modalConfirmar.props('abierto')).toBe(true)
    expect(modalConfirmar.props('maquina')).toEqual(inferidaMock)

    // Confirmación exitosa
    const confirmada = {
      id: 'inf-90',
      dispositivo_id: 'dev-1',
      nombre: 'Pulper N° 1',
      umbral_marcha_w: 75000,
      ventana_persistencia_lecturas: 2,
      ventana_persistencia_segundos: 60,
      esta_calibrada: true,
      creado_en: '2026-11-21T12:00:00Z',
      actualizado_en: '2026-11-21T12:00:00Z',
    }
    vi.mocked(service.actualizarMaquina).mockResolvedValueOnce(confirmada)

    await modalConfirmar.vm.$emit('confirmar', {
      id: 'inf-90',
      nombre: 'Pulper N° 1',
      umbral_marcha_w: 75000,
    })
    await flushPromises()

    expect(service.actualizarMaquina).toHaveBeenCalledWith('inf-90', {
      nombre: 'Pulper N° 1',
      umbral_marcha_w: 75000,
    })
    expect(modalConfirmar.props('abierto')).toBe(false)
  })
})

async function flushPromises(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}
