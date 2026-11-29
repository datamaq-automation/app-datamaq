import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { Carga } from '@/core/types/cargas'
import ModalConfirmarMaquinaInferida from '@/features/maquinas/components/ModalConfirmarMaquinaInferida.vue'

/** Carga con firma INFERIDA: lo que el modal recibe desde GET /api/v1/cargas (#208). */
const cargaInferidaMock: Carga = {
  id: 'carga-90',
  dispositivo_id: 'dev-tgbt-arriba',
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

function montar(props: Record<string, unknown> = {}) {
  return mount(ModalConfirmarMaquinaInferida, {
    props: { abierto: true, maquina: cargaInferidaMock, puedeEscribir: true, ...props },
  })
}

describe('ModalConfirmarMaquinaInferida.vue', () => {
  it('no se renderiza si abierto es false', () => {
    const wrapper = montar({ abierto: false })

    expect(wrapper.find('[data-test="modal-confirmar-maquina-inferida"]').exists()).toBe(false)
  })

  it('muestra las métricas de la firma y pre-carga el formulario', () => {
    const wrapper = montar()

    expect(wrapper.find('[data-test="modal-confirmar-maquina-inferida"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="info-potencia"]').text()).toBe('90.7 kW')
    expect(wrapper.find('[data-test="info-dispersion"]').text()).toBe('±1.2 kW')
    expect(wrapper.find('[data-test="info-muestras"]').text()).toBe('40')

    const inputNombre = wrapper.find<HTMLInputElement>(
      '[data-test="input-nombre-maquina-inferida"]',
    )
    expect(inputNombre.element.value).toBe('Planta Alfa ~90.7 kW TGBT Arriba')

    const inputUmbral = wrapper.find<HTMLInputElement>('[data-test="input-umbral-marcha-inferida"]')
    // 90700 * 0.75 = 68025
    expect(inputUmbral.element.value).toBe('68025')
  })

  it('emite la confirmación con el id de la carga y sin ajuste si los campos de calibración están vacíos', async () => {
    const wrapper = montar()

    await wrapper.find('[data-test="input-nombre-maquina-inferida"]').setValue('Pulper N° 1')
    await wrapper.find('[data-test="input-umbral-marcha-inferida"]').setValue('75000')
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.emitted('confirmar')![0]).toEqual([
      {
        id: 'carga-90',
        nombre: 'Pulper N° 1',
        umbral_marcha_w: 75000,
        ajuste: undefined,
      },
    ])
  })

  it('envía la potencia nominal y la tolerancia calibradas en kW', async () => {
    const wrapper = montar()

    await wrapper.find('[data-test="input-potencia-nominal-inferida"]').setValue('37')
    await wrapper.find('[data-test="input-tolerancia-inferida"]').setValue('2.5')
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.emitted('confirmar')![0]![0]).toMatchObject({
      ajuste: { potencia_nominal_kw: 37, tolerancia_kw: 2.5 },
    })
  })

  it('valida que el nombre no esté en blanco', async () => {
    const wrapper = montar()

    await wrapper.find('[data-test="input-nombre-maquina-inferida"]').setValue('   ')
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.emitted('confirmar')).toBeFalsy()
    expect(wrapper.find('[data-test="error-validacion"]').text()).toContain(
      'El nombre de la máquina no puede estar vacío.',
    )
  })

  it('no envía si la potencia calibrada no es mayor que cero', async () => {
    const wrapper = montar()

    await wrapper.find('[data-test="input-potencia-nominal-inferida"]').setValue('0')
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.emitted('confirmar')).toBeFalsy()
    expect(wrapper.find('[data-test="error-validacion"]').text()).toContain(
      'La potencia nominal tiene que ser un número mayor que cero',
    )
  })

  it('no envía si la tolerancia supera la potencia (regla del backend, espejo en cliente)', async () => {
    const wrapper = montar()

    await wrapper.find('[data-test="input-potencia-nominal-inferida"]').setValue('10')
    await wrapper.find('[data-test="input-tolerancia-inferida"]').setValue('12')
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.emitted('confirmar')).toBeFalsy()
    expect(wrapper.find('[data-test="error-validacion"]').text()).toContain(
      'La tolerancia no puede superar la potencia nominal.',
    )
  })

  it('muestra el error del servidor sin borrar lo que el operador cargó', async () => {
    const wrapper = montar({
      errorServidor: 'La carga ya no existe o no pertenece a tu organización.',
    })

    await wrapper.find('[data-test="input-nombre-maquina-inferida"]').setValue('Pulper N° 1')

    expect(wrapper.find('[data-test="error-servidor"]').attributes('role')).toBe('alert')
    expect(wrapper.find('[data-test="error-servidor"]').text()).toContain('no pertenece')
    expect(
      wrapper.find<HTMLInputElement>('[data-test="input-nombre-maquina-inferida"]').element.value,
    ).toBe('Pulper N° 1')
  })

  it('sin rol de escritura no muestra el botón de confirmar y explica por qué', () => {
    const wrapper = montar({ puedeEscribir: false })

    expect(wrapper.find('[data-test="btn-confirmar-alta-maquina"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="aviso-sin-permiso-confirmar"]').text()).toContain(
      'Solo un operador o un superadmin',
    )
  })

  it('sin rol de escritura no emite la confirmación aunque se envíe el formulario', async () => {
    const wrapper = montar({ puedeEscribir: false })

    await wrapper.find('[data-test="input-nombre-maquina-inferida"]').setValue('Pulper N° 1')
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.emitted('confirmar')).toBeFalsy()
  })

  it('emite evento cerrar al presionar Cancelar o la X', async () => {
    const wrapper = montar()

    await wrapper.find('[data-test="btn-cancelar-confirmacion"]').trigger('click')
    expect(wrapper.emitted('cerrar')).toBeTruthy()

    await wrapper.find('button[aria-label="Cerrar modal"]').trigger('click')
    expect(wrapper.emitted('cerrar')?.length).toBe(2)
  })
})
