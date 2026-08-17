import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import BaseBadge from '@/shared/ui/BaseBadge.vue'

describe('shared/ui/BaseBadge', () => {
  it('renderiza etiqueta con variante por defecto', () => {
    const wrapper = mount(BaseBadge, { props: { etiqueta: 'Activo' } })
    expect(wrapper.text()).toBe('Activo')
    expect(wrapper.classes()).toContain('bg-slate-100')
  })

  it('aplica variante peligro', () => {
    const wrapper = mount(BaseBadge, { props: { etiqueta: 'Crítico', variante: 'peligro' } })
    expect(wrapper.classes()).toContain('bg-red-100')
  })
})
