import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/core/http/client'
import {
  actualizarDispositivo,
  calibrarDispositivo,
  listarDispositivos,
  listarPlantas,
} from '@/core/services/telemetry'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import DispositivosView from '@/features/telemetria/views/DispositivosView.vue'
import { dispositivoValido, plantaValida } from '../fixtures'

vi.mock('@/core/services/telemetry', () => ({
  actualizarDispositivo: vi.fn(),
  calibrarDispositivo: vi.fn(),
  listarDispositivos: vi.fn(),
  listarPlantas: vi.fn(),
}))

const pushMock = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}))

const listarMock = vi.mocked(listarDispositivos)
const plantasMock = vi.mocked(listarPlantas)
const actualizarMock = vi.mocked(actualizarDispositivo)
const calibrarMock = vi.mocked(calibrarDispositivo)

describe('features/telemetria/views/DispositivosView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    listarMock.mockReset()
    plantasMock.mockReset()
    actualizarMock.mockReset()
    calibrarMock.mockReset()
    pushMock.mockReset()
  })

  it('carga plantas y dispositivos y renderiza el catálogo', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([dispositivoValido])
    const wrapper = mount(DispositivosView)
    await flushPromises()
    expect(plantasMock).toHaveBeenCalledTimes(1)
    expect(listarMock).toHaveBeenCalledWith(undefined)
    expect(wrapper.text()).toContain(dispositivoValido.nombre)
    expect(wrapper.text()).toContain(plantaValida.nombre)
  })

  it('filtra por planta al cambiar el selector', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([dispositivoValido])
    const wrapper = mount(DispositivosView)
    await flushPromises()
    listarMock.mockClear()
    await wrapper.find('#filtro-planta').setValue('planta-1')
    expect(listarMock).toHaveBeenCalledWith('planta-1')
  })

  it('fija la selección y navega al dashboard al elegir un dispositivo', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([{ ...dispositivoValido, planta_id: 'planta-1' }])
    const wrapper = mount(DispositivosView)
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    expect(useDispositivosStore().seleccionadoId).toBe('dev-1')
    expect(pushMock).toHaveBeenCalledWith({
      name: 'dashboard-dispositivo',
      params: { plantaId: 'planta-1', dispositivoId: 'dev-1' },
    })
  })

  it('fija la selección y navega a cargas al elegir "Ver cargas"', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([{ ...dispositivoValido, planta_id: 'planta-1' }])
    const wrapper = mount(DispositivosView)
    await flushPromises()
    await wrapper.find('[data-test="btn-cargas-dispositivo"]').trigger('click')
    expect(useDispositivosStore().seleccionadoId).toBe('dev-1')
    expect(pushMock).toHaveBeenCalledWith({
      name: 'cargas-dispositivo-analisis',
      params: { plantaId: 'planta-1', dispositivoId: 'dev-1' },
    })
  })

  it('muestra un mensaje de error cuando el store falla al cargar', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockRejectedValue(new Error('Fallo de red'))
    const wrapper = mount(DispositivosView)
    await flushPromises()
    const alerta = wrapper.find('[role="alert"]')
    expect(alerta.exists()).toBe(true)
    expect(alerta.text()).toContain('Fallo de red')
  })

  it('abre modal de configuracion al hacer clic en Configurar y guarda los cambios', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([dispositivoValido])
    actualizarMock.mockResolvedValue({ ...dispositivoValido, nombre: 'Medidor Renombrado' })
    const wrapper = mount(DispositivosView, { props: { puedeEscribir: true } })
    await flushPromises()

    const botonConfig = wrapper.find('[data-test="btn-configurar-dispositivo"]')
    await botonConfig.trigger('click')

    expect(wrapper.find('[data-test="modal-configuracion-dispositivo"]').exists()).toBe(true)

    await wrapper.find('[data-test="input-nombre-medidor"]').setValue('Medidor Renombrado')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[data-test="mensaje-exito-configuracion"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="mensaje-exito-configuracion"]').text()).toContain(
      'Medidor Renombrado',
    )
    expect(wrapper.find('[data-test="modal-configuracion-dispositivo"]').exists()).toBe(false)
  })

  it.each([
    [new ApiError('x', 403), 'No tenés permiso para hacer este cambio. No se guardó nada'],
    [new ApiError('Ocurrió un error en el servidor', 500), 'No se pudo guardar. Ocurrió un error'],
  ])('si el servidor rechaza el cambio, lo dice y no pierde lo cargado (%#)', async (e, texto) => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([dispositivoValido])
    actualizarMock.mockRejectedValue(e)
    const wrapper = mount(DispositivosView)
    await flushPromises()
    await wrapper.find('[data-test="btn-configurar-dispositivo"]').trigger('click')
    await wrapper.find('[data-test="input-nombre-medidor"]').setValue('Medidor Renombrado')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[data-test="error-guardar-configuracion"]').text()).toContain(texto)
    expect(wrapper.findAll('[role="alert"]')).toHaveLength(1)
    expect(wrapper.find('[data-test="mensaje-exito-configuracion"]').exists()).toBe(false)
    const nombre = wrapper.get<HTMLInputElement>('[data-test="input-nombre-medidor"]')
    expect(nombre.element.value).toBe('Medidor Renombrado')
    expect(useDispositivosStore().catalogo[0]?.nombre).toBe(dispositivoValido.nombre)
  })

  async function abrirCalibracion() {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([{ ...dispositivoValido, invertido: false, orden_fases: null }])
    const wrapper = mount(DispositivosView, { props: { puedeCalibrar: true } })
    await flushPromises()
    await wrapper.get('[data-test="btn-configurar-dispositivo"]').trigger('click')
    const seccion = wrapper.get('[data-test="calibracion-ti"]')
    return { wrapper, seccion }
  }

  it('la calibración pide un cambio y un motivo, y confirma con el valor anterior y el nuevo', async () => {
    calibrarMock.mockResolvedValue({ invertido: true, orden_fases: ['R', 'T', 'S'] })
    const { wrapper, seccion } = await abrirCalibracion()
    await wrapper.get('[data-test="input-nombre-medidor"]').setValue('Sin guardar todavía')

    await seccion.get('form').trigger('submit')
    expect(seccion.get('[role="alert"]').text()).toContain('No cambiaste')
    await seccion.get('#checkbox-invertido').setValue(true)
    await seccion.get('[data-test="select-orden-fases"]').setValue('R-T-S')
    await seccion.get('[data-test="motivo-calibracion"]').setValue(' x ')
    await seccion.get('form').trigger('submit')
    expect(seccion.get('[role="alert"]').text()).toContain('Escribí el motivo')
    await seccion.get('[data-test="motivo-calibracion"]').setValue(' TI al revés ')
    await seccion.get('form').trigger('submit')

    const confirmar = seccion.get('[data-test="confirmar-calibracion"]').text()
    expect(confirmar).toContain('Antes: Sin invertir. Ahora: Invertido (180°).')
    expect(confirmar).toContain('Antes: Sin definir. Ahora: R-T-S.')
    expect(calibrarMock).not.toHaveBeenCalled()

    await seccion.get('[data-test="btn-confirmar-calibracion"]').trigger('click')
    await flushPromises()
    expect(calibrarMock).toHaveBeenCalledTimes(1)
    expect(calibrarMock).toHaveBeenCalledWith('dev-1', {
      motivo: 'TI al revés',
      invertido: true,
      orden_fases: 'R-T-S',
    })
    expect(actualizarMock).not.toHaveBeenCalled()
    expect(seccion.get('[role="status"]').text()).toBe('Calibración guardada.')
    expect(useDispositivosStore().catalogo[0]).toMatchObject({
      invertido: true,
      orden_fases: ['R', 'T', 'S'],
    })
    // Lo que se estaba escribiendo en el otro formulario sigue ahí.
    const nombre = wrapper.get<HTMLInputElement>('[data-test="input-nombre-medidor"]')
    expect(nombre.element.value).toBe('Sin guardar todavía')
  })

  it.each([
    [new ApiError('x', 403), 'No tenés permiso'],
    [new ApiError('Datos de entrada inválidos', 422), 'Datos de entrada inválidos'],
  ])('si la calibración se rechaza, dice por qué y conserva lo cargado (%#)', async (e, texto) => {
    calibrarMock.mockRejectedValue(e)
    const { wrapper, seccion } = await abrirCalibracion()
    await seccion.get('#checkbox-invertido').setValue(true)
    await seccion.get('[data-test="motivo-calibracion"]').setValue('TI al revés')
    await seccion.get('form').trigger('submit')
    await seccion.get('[data-test="btn-confirmar-calibracion"]').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('[role="alert"]')).toHaveLength(1)
    expect(seccion.get('[data-test="error-calibracion"]').text()).toContain(texto)
    expect(seccion.find('[data-test="calibracion-guardada"]').exists()).toBe(false)
    expect(useDispositivosStore().catalogo[0]?.invertido).toBe(false)

    await seccion.get('[data-test="btn-volver-calibracion"]').trigger('click')
    expect(seccion.get<HTMLInputElement>('#checkbox-invertido').element.checked).toBe(true)
    const motivo = seccion.get<HTMLTextAreaElement>('[data-test="motivo-calibracion"]')
    expect(motivo.element.value).toBe('TI al revés')
  })

  it('no muestra el botón Configurar cuando puedeEscribir es false (solo lectura)', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([dispositivoValido])
    const wrapper = mount(DispositivosView, { props: { puedeEscribir: false } })
    await flushPromises()

    expect(wrapper.find('[data-test="btn-configurar-dispositivo"]').exists()).toBe(false)
  })

  it('un medidor sin planta navega a la entrada con ?dispositivo=, que resuelve la planta', async () => {
    plantasMock.mockResolvedValue([plantaValida])
    listarMock.mockResolvedValue([{ ...dispositivoValido, planta_id: null }])
    const wrapper = mount(DispositivosView)
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    expect(pushMock).toHaveBeenCalledWith({ path: '/', query: { dispositivo: 'dev-1' } })
  })
})
