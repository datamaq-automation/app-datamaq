import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BadgeMaquinaInferida from '@/features/maquinas/components/BadgeMaquinaInferida.vue'

describe('BadgeMaquinaInferida.vue', () => {
  it('renderiza con valores por defecto (confianza alta y texto por defecto)', () => {
    const wrapper = mount(BadgeMaquinaInferida)

    expect(wrapper.find('[data-test="badge-maquina-inferida"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Nueva máquina detectada por telemetría')
    expect(wrapper.text()).toContain('Confianza alta')
    expect(wrapper.classes()).toContain('text-dm-success')
  })

  it('aplica estilos y etiqueta correctos para confianza media', () => {
    const wrapper = mount(BadgeMaquinaInferida, {
      props: {
        confianza: 'media',
        texto: 'Firma NILM detectada',
      },
    })

    expect(wrapper.text()).toContain('Firma NILM detectada')
    expect(wrapper.text()).toContain('Confianza media')
    expect(wrapper.classes()).toContain('text-dm-warning')
  })

  it('aplica estilos para confianza baja', () => {
    const wrapper = mount(BadgeMaquinaInferida, {
      props: {
        confianza: 'baja',
      },
    })

    expect(wrapper.text()).toContain('Confianza baja')
    expect(wrapper.classes()).toContain('text-dm-text-muted')
  })

  it('oculta el nivel de confianza si mostrarNivel es false', () => {
    const wrapper = mount(BadgeMaquinaInferida, {
      props: {
        mostrarNivel: false,
      },
    })

    expect(wrapper.find('[data-test="badge-confianza"]').exists()).toBe(false)
  })
})
