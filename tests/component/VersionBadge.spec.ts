import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import VersionBadge from '@/shared/ui/VersionBadge.vue'

describe('VersionBadge', () => {
  it('renderiza la versión pasada por prop', () => {
    const wrapper = mount(VersionBadge, { props: { version: 'abc1234' } })
    expect(wrapper.text()).toContain('build abc1234')
  })

  it('renderiza el fallback dev sin props', () => {
    const wrapper = mount(VersionBadge)
    expect(wrapper.text()).toContain('build dev')
  })

  it('usa fechaBuild como atributo title', () => {
    const wrapper = mount(VersionBadge, {
      props: { version: 'x', fechaBuild: '2026-08-17T00:00:00.000Z' },
    })
    expect(wrapper.find('.version-badge').attributes('title')).toBe('2026-08-17T00:00:00.000Z')
  })

  it('es un elemento fijo (posicionamiento global)', () => {
    const wrapper = mount(VersionBadge)
    expect(wrapper.find('.version-badge').classes()).toContain('fixed')
  })
})
