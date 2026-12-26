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
  crearMaquina: vi.fn(),
  actualizarMaquina: vi.fn(),
  obtenerHistograma: vi.fn(),
}))

vi.mock('@/core/services/produccionService', () => ({
  obtenerResumenProduccion: vi.fn().mockResolvedValue(null),
}))

vi.mock('@/core/services/cargasService', () => ({
  listarCargasInferidas: vi.fn().mockResolvedValue([]),
  confirmarFirmaCarga: vi.fn(),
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

  it('no muestra indicadores de consumo sin una fuente de datos reales (#124)', async () => {
    useDispositivosStore().catalogo = [dispositivoValido]

    const wrapper = mount(MaquinasPage)
    await flushPromises()

    const ficha = wrapper.find('[data-test="ficha-maquina"]')
    expect(ficha.exists()).toBe(true)
    expect(wrapper.find('[data-test="card-sec-maquina"]').exists()).toBe(false)
    expect(ficha.text()).not.toMatch(/kWh|0\.125|142\.5/)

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

    const modal = wrapper.findComponent({ name: 'ModalCrearMaquina' })
    expect(modal.props('abierto')).toBe(true)
    expect(modal.get('[role="alert"]').text()).toBe(
      'No se pudo crear la máquina. dispositivo ya asociado',
    )
    expect(wrapper.findComponent({ name: 'ModalCalibrarMaquina' }).props('abierto')).toBe(false)

    // Al volver a abrirlo no queda el error anterior.
    await modal.vm.$emit('cerrar')
    await wrapper.find('[data-test="btn-crear-primera-maquina"]').trigger('click')
    expect(modal.find('[role="alert"]').exists()).toBe(false)
  })

  it('si falla la calibración, el modal sigue abierto y dice por qué', async () => {
    useDispositivosStore().catalogo = [dispositivoValido]
    useAuthStore().restaurarSesion({ usuario: 'superadmin', rol: 'superadmin' })
    const service = await import('@/core/services/maquinasService')
    vi.mocked(service.obtenerHistograma).mockRejectedValue(new Error('sin datos'))
    vi.mocked(service.actualizarMaquina).mockRejectedValueOnce(new Error('Sin conexión.'))

    const wrapper = mount(MaquinasPage)
    await flushPromises()
    const [maquina] = await service.listarMaquinas()
    await wrapper.findComponent({ name: 'SelectorMaquina' }).vm.$emit('calibrar', maquina)
    const modal = wrapper.findComponent({ name: 'ModalCalibrarMaquina' })
    await modal.vm.$emit('guardar', { umbral_marcha_w: 400 })
    await flushPromises()

    expect(modal.props('abierto')).toBe(true)
    expect(modal.get('[role="alert"]').text()).toBe('No se guardó la calibración. Sin conexión.')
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

  it('si no se pudo leer la lista, lo dice y ofrece reintentar en vez de afirmar que no hay máquinas', async () => {
    useDispositivosStore().catalogo = [dispositivoValido]
    useAuthStore().restaurarSesion({ usuario: 'superadmin', rol: 'superadmin' })
    const service = await import('@/core/services/maquinasService')
    vi.mocked(service.listarMaquinas).mockRejectedValueOnce(new Error('Sin conexión.'))

    const wrapper = mount(MaquinasPage)
    await flushPromises()

    const aviso = wrapper.get('[data-test="error-listado-maquinas"]')
    expect(aviso.attributes('role')).toBe('alert')
    expect(aviso.text()).toContain('Sin conexión.')
    expect(wrapper.find('[data-test="estado-vacio-maquinas"]').exists()).toBe(false)
    expect(wrapper.get('#selector-maquina').text()).not.toContain('Sin máquinas')

    await aviso.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="error-listado-maquinas"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="ficha-maquina"]').exists()).toBe(true)
  })

  it('mientras carga la lista no afirma que no hay máquinas', async () => {
    useDispositivosStore().catalogo = [dispositivoValido]
    const service = await import('@/core/services/maquinasService')
    let responder: (lista: never[]) => void = () => {}
    vi.mocked(service.listarMaquinas).mockReturnValueOnce(
      new Promise((resolve) => (responder = resolve)),
    )

    const wrapper = mount(MaquinasPage)
    await flushPromises()
    expect(wrapper.get('#selector-maquina').text()).toBe('Cargando…')
    expect(wrapper.find('[data-test="estado-vacio-maquinas"]').exists()).toBe(false)

    responder([])
    await flushPromises()
    expect(wrapper.get('#selector-maquina').text()).toBe('Sin máquinas')
    expect(wrapper.find('[data-test="estado-vacio-maquinas"]').exists()).toBe(true)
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

  describe('firmas inferidas NILM (#208)', () => {
    /** Carga con firma INFERIDA tal como la devuelve GET /api/v1/cargas. */
    const cargaInferida = {
      id: 'carga-90',
      dispositivo_id: 'dev-1',
      nombre: 'Planta Alfa ~90.7 kW TGBT Arriba',
      categoria: 'FUERZA_MOTRIZ',
      naturaleza_electrica: 'MOTOR',
      patron_operacion: 'CICLICO_TERMOSTATICO',
      potencia_nominal_w: null,
      potencia_esperada_w: null,
      firma: {
        potencia_w: 90700,
        dispersion_w: 1200,
        potencia_reactiva_var: null,
        factor_potencia: null,
        duracion_encendido_s: null,
        duracion_encendido_mad_s: null,
        duracion_apagado_s: null,
        pico_arranque_w: null,
        origen: 'INFERIDA',
        muestras: 40,
        medida_en: null,
        es_resistiva: false,
        esta_completa: true,
      },
      esta_caracterizada: false,
      activa: true,
      creado_en: '2026-11-21T12:00:00Z',
      actualizado_en: '2026-11-21T12:00:00Z',
    }

    const maquinaCreada = {
      id: 'maq-90',
      dispositivo_id: 'dev-1',
      nombre: 'Pulper N° 1',
      umbral_marcha_w: null,
      ventana_persistencia_lecturas: 2,
      ventana_persistencia_segundos: 60,
      esta_calibrada: false,
      creado_en: '2026-11-21T12:00:00Z',
      actualizado_en: '2026-11-21T12:00:00Z',
    }

    async function montarConInferida() {
      const dispositivosStore = useDispositivosStore()
      dispositivosStore.catalogo = [dispositivoValido]
      useAuthStore().restaurarSesion({ usuario: 'superadmin', rol: 'superadmin' })
      const cargas = await import('@/core/services/cargasService')
      vi.mocked(cargas.listarCargasInferidas).mockResolvedValueOnce([cargaInferida as never])
      const wrapper = mount(MaquinasPage)
      await flushPromises()
      return { wrapper, cargas }
    }

    it('muestra la sección con la potencia de la firma y abre el modal con la carga', async () => {
      const { wrapper } = await montarConInferida()

      expect(wrapper.find('[data-test="seccion-maquinas-inferidas"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="potencia-inferida"]').text()).toBe('90.7 kW')

      await wrapper.find('[data-test="btn-revisar-inferida"]').trigger('click')
      await flushPromises()

      const modal = wrapper.findComponent({ name: 'ModalConfirmarMaquinaInferida' })
      expect(modal.props('abierto')).toBe(true)
      expect(modal.props('maquina')).toEqual(cargaInferida)
    })

    it('confirma la firma, crea la máquina y aplica el umbral', async () => {
      const { wrapper, cargas } = await montarConInferida()
      const maquinas = await import('@/core/services/maquinasService')
      vi.mocked(cargas.confirmarFirmaCarga).mockResolvedValueOnce({
        ...cargaInferida,
        firma: { ...cargaInferida.firma, origen: 'CONFIRMADA' },
      } as never)
      vi.mocked(maquinas.crearMaquina).mockResolvedValueOnce(maquinaCreada)
      vi.mocked(maquinas.actualizarMaquina).mockResolvedValueOnce({
        ...maquinaCreada,
        umbral_marcha_w: 75000,
        esta_calibrada: true,
      })

      await wrapper.find('[data-test="btn-revisar-inferida"]').trigger('click')
      await flushPromises()
      const modal = wrapper.findComponent({ name: 'ModalConfirmarMaquinaInferida' })
      await modal.vm.$emit('confirmar', {
        id: 'carga-90',
        nombre: 'Pulper N° 1',
        umbral_marcha_w: 75000,
        ajuste: { potencia_nominal_kw: 90.7 },
      })
      await flushPromises()

      expect(cargas.confirmarFirmaCarga).toHaveBeenCalledWith('carga-90', {
        potencia_nominal_kw: 90.7,
      })
      expect(maquinas.crearMaquina).toHaveBeenCalledWith({
        nombre: 'Pulper N° 1',
        dispositivo_id: 'dev-1',
      })
      expect(maquinas.actualizarMaquina).toHaveBeenCalledWith('maq-90', { umbral_marcha_w: 75000 })
      expect(modal.props('abierto')).toBe(false)
    })

    it('si el backend rechaza la confirmación (409) el modal sigue abierto con el mensaje', async () => {
      const { wrapper, cargas } = await montarConInferida()
      vi.mocked(cargas.confirmarFirmaCarga).mockRejectedValueOnce(
        Object.assign(new Error('conflicto'), { status: 409 }),
      )

      await wrapper.find('[data-test="btn-revisar-inferida"]').trigger('click')
      await flushPromises()
      const modal = wrapper.findComponent({ name: 'ModalConfirmarMaquinaInferida' })
      await modal.vm.$emit('confirmar', { id: 'carga-90', nombre: 'Pulper N° 1' })
      await flushPromises()

      expect(modal.props('abierto')).toBe(true)
      expect(modal.props('errorServidor')).toContain('no se puede confirmar')
    })

    it('si la firma se confirma pero la máquina no se crea, cierra el modal y avisa en la sección', async () => {
      const { wrapper, cargas } = await montarConInferida()
      const maquinas = await import('@/core/services/maquinasService')
      vi.mocked(cargas.confirmarFirmaCarga).mockResolvedValueOnce({
        ...cargaInferida,
        firma: { ...cargaInferida.firma, origen: 'CONFIRMADA' },
      } as never)
      vi.mocked(maquinas.crearMaquina).mockRejectedValueOnce(new Error('dispositivo ya asociado'))

      await wrapper.find('[data-test="btn-revisar-inferida"]').trigger('click')
      await flushPromises()
      const modal = wrapper.findComponent({ name: 'ModalConfirmarMaquinaInferida' })
      await modal.vm.$emit('confirmar', { id: 'carga-90', nombre: 'Pulper N° 1' })
      await flushPromises()

      expect(modal.props('abierto')).toBe(false)
      expect(wrapper.find('[data-test="aviso-inferida"]').text()).toContain(
        'La firma quedó confirmada',
      )
    })
  })
})

describe('app/views/MaquinasPage.vue: control de rol en la confirmación de firmas (#208)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('sin rol de escritura no muestra el botón y explica quién puede confirmar', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    const cargas = await import('@/core/services/cargasService')
    vi.mocked(cargas.listarCargasInferidas).mockResolvedValueOnce([
      {
        id: 'carga-90',
        dispositivo_id: 'dev-1',
        nombre: 'Planta Alfa ~90.7 kW TGBT Arriba',
        categoria: 'FUERZA_MOTRIZ',
        naturaleza_electrica: 'MOTOR',
        patron_operacion: 'CICLICO_TERMOSTATICO',
        potencia_nominal_w: null,
        potencia_esperada_w: null,
        firma: {
          potencia_w: 90700,
          dispersion_w: 1200,
          potencia_reactiva_var: null,
          factor_potencia: null,
          duracion_encendido_s: null,
          duracion_encendido_mad_s: null,
          duracion_apagado_s: null,
          pico_arranque_w: null,
          origen: 'INFERIDA',
          muestras: 40,
          medida_en: null,
          es_resistiva: false,
          esta_completa: true,
        },
        esta_caracterizada: false,
        activa: true,
        creado_en: '2026-11-21T12:00:00Z',
        actualizado_en: '2026-11-21T12:00:00Z',
      } as never,
    ])

    const wrapper = mount(MaquinasPage)
    await flushPromises()

    expect(wrapper.find('[data-test="seccion-maquinas-inferidas"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="btn-revisar-inferida"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="texto-sin-permiso-inferida"]').exists()).toBe(true)
  })
})

async function flushPromises(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}
