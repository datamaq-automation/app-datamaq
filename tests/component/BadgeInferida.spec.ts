import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import BadgeInferida from '@/features/maquinas/components/BadgeInferida.vue'
import type { MaquinaInferida } from '@/shared/schemas/maquina'

describe('BadgeInferida.vue', () => {
  const maquinaAlta: MaquinaInferida = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    nombre: 'Motor Alta Confianza',
    tipo_maquina: 'Motor',
    confianza: 0.92,
    patrones_detectados: ['pico-arranque'],
    energia_kwh_mes: 1250,
    costo_estimado_ars: 5625,
  }

  const maquinaMedia: MaquinaInferida = {
    ...maquinaAlta,
    confianza: 0.78,
  }

  const maquinaBaja: MaquinaInferida = {
    ...maquinaAlta,
    confianza: 0.65,
  }

  it('renderiza badge con confianza alta', () => {
    const wrapper = mount(BadgeInferida, { props: { maquina: maquinaAlta } })
    expect(wrapper.text()).toContain('🤖')
    expect(wrapper.text()).toContain('Alta')
    expect(wrapper.text()).toContain('92%')
  })

  it('renderiza badge con confianza media', () => {
    const wrapper = mount(BadgeInferida, { props: { maquina: maquinaMedia } })
    expect(wrapper.text()).toContain('Media')
    expect(wrapper.text()).toContain('78%')
  })

  it('renderiza badge con confianza baja', () => {
    const wrapper = mount(BadgeInferida, { props: { maquina: maquinaBaja } })
    expect(wrapper.text()).toContain('Baja')
    expect(wrapper.text()).toContain('65%')
  })

  it('emite evento detalles cuando se hace click', async () => {
    const onDetalles = vi.fn()
    const wrapper = mount(BadgeInferida, { props: { maquina: maquinaAlta, onDetalles } })
    await wrapper.find('button').trigger('click')
    expect(onDetalles).toHaveBeenCalled()
  })
})
