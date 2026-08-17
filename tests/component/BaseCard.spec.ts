import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import BaseCard from '@/shared/ui/BaseCard.vue'

describe('shared/ui/BaseCard', () => {
  it('renderiza slot sin título', () => {
    const wrapper = mount(BaseCard, { slots: { default: '<p>Contenido</p>' } })
    expect(wrapper.text()).toContain('Contenido')
    expect(wrapper.find('h2').exists()).toBe(false)
  })

  it('renderiza título cuando se provee', () => {
    const wrapper = mount(BaseCard, {
      props: { titulo: 'Resumen' },
      slots: { default: '<p>Contenido</p>' },
    })
    expect(wrapper.find('h2').text()).toBe('Resumen')
  })
})
