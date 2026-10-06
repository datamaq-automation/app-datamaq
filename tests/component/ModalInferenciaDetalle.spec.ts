import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import ModalInferenciaDetalle from '@/features/maquinas/components/ModalInferenciaDetalle.vue'
import type { MaquinaInferida } from '@/shared/schemas/maquina'

vi.mock('@/features/maquinas/services/maquinasInferidaService', () => ({
  enviarFeedbackMaquinaInferida: vi.fn(),
}))

describe('ModalInferenciaDetalle.vue', () => {
  const maquina: MaquinaInferida = {
    id: '550e8400-e29b-41d4-a716-446655440004',
    nombre: 'Compresor',
    tipo_maquina: 'Compresor',
    confianza: 0.88,
    patrones_detectados: ['arranque-suave', 'carga-variable'],
    energia_kwh_mes: 850,
    costo_estimado_ars: 3825,
  }

  it('renderiza detalles de la máquina', () => {
    const wrapper = mount(ModalInferenciaDetalle, {
      props: { maquina, dispositivoId: '550e8400-e29b-41d4-a716-446655440020' },
    })
    expect(wrapper.text()).toContain('Compresor')
    expect(wrapper.text()).toContain('88%')
    expect(wrapper.text()).toContain('850')
  })

  it('renderiza los 3 botones de acción', () => {
    const wrapper = mount(ModalInferenciaDetalle, {
      props: { maquina, dispositivoId: '550e8400-e29b-41d4-a716-446655440020' },
    })
    expect(wrapper.text()).toContain('Aceptar')
    expect(wrapper.text()).toContain('Rechazar')
    expect(wrapper.text()).toContain('Revisar')
  })

  it('no renderiza modal cuando maquina es null', () => {
    const wrapper = mount(ModalInferenciaDetalle, {
      props: { maquina: null, dispositivoId: '550e8400-e29b-41d4-a716-446655440020' },
    })
    expect(wrapper.find('.modal-overlay').exists()).toBe(false)
  })

  it('emite cerrar cuando se hace click en botón cerrar', async () => {
    const wrapper = mount(ModalInferenciaDetalle, {
      props: { maquina, dispositivoId: '550e8400-e29b-41d4-a716-446655440020' },
    })
    const botones = wrapper.findAll('button')
    const botónCerrar = botones[botones.length - 1]
    if (botónCerrar) {
      await botónCerrar.trigger('click')
      expect(wrapper.emitted('cerrar')).toBeTruthy()
    }
  })

  it('guarda en localStorage cuando se hace click revisar después', async () => {
    const wrapper = mount(ModalInferenciaDetalle, {
      props: { maquina, dispositivoId: '550e8400-e29b-41d4-a716-446655440020' },
    })
    const botones = wrapper.findAll('button')
    // Botón "🔍 Revisar" es el tercero
    const botónRevisar = botones[2]
    if (botónRevisar) {
      await botónRevisar.trigger('click')
      expect(localStorage.getItem(`revisar-despues-${maquina.id}`)).toBeTruthy()
      expect(wrapper.emitted('revisar-despues')).toBeTruthy()
    }
  })
})
