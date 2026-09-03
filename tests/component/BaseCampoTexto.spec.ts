import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import BaseCampoTexto from '@/shared/ui/BaseCampoTexto.vue'

describe('shared/ui/BaseCampoTexto', () => {
  it('renderiza etiqueta, placeholder y data-test', () => {
    const wrapper = mount(BaseCampoTexto, {
      props: {
        id: 'input-x',
        etiqueta: 'Campo X',
        placeholder: 'ej. valor',
        dataTest: 'input-x',
        modelValue: '',
      },
    })
    expect(wrapper.text()).toContain('Campo X')
    expect(wrapper.find('label').attributes('for')).toBe('input-x')
    expect(wrapper.get('input').attributes('placeholder')).toBe('ej. valor')
    expect(wrapper.get('input').attributes('data-test')).toBe('input-x')
    expect(wrapper.get('input').attributes('required')).toBeUndefined()
  })

  it('marca el input como requerido cuando se pide', () => {
    const wrapper = mount(BaseCampoTexto, {
      props: { id: 'input-y', etiqueta: 'Campo Y', requerido: true, modelValue: '' },
    })
    expect(wrapper.get('input').attributes('required')).toBeDefined()
  })

  it('emite update:modelValue al escribir (v-model)', async () => {
    const wrapper = mount(BaseCampoTexto, {
      props: { id: 'input-z', etiqueta: 'Campo Z', modelValue: '' },
    })
    await wrapper.get('input').setValue('nuevo valor')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['nuevo valor'])
  })
})
