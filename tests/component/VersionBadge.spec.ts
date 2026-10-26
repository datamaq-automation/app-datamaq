import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import VersionBadge from '@/shared/ui/VersionBadge.vue'

describe('VersionBadge', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renderiza la versión pasada por prop cuando no se pasa rama', () => {
    const wrapper = mount(VersionBadge, { props: { version: 'abc1234' } })
    expect(wrapper.text()).toContain('build abc1234')
  })

  it('renderiza rama y commit cuando se pasan ambas props', () => {
    const wrapper = mount(VersionBadge, {
      props: { rama: 'develop', version: '083b7f2' },
    })
    expect(wrapper.text()).toContain('build develop 083b7f2')
  })

  it('cae a solo commit si la rama es "(sin rama)" o vacía', () => {
    const wrapperSinRama = mount(VersionBadge, {
      props: { rama: '(sin rama)', version: 'abc1234' },
    })
    expect(wrapperSinRama.text()).toContain('build abc1234')

    const wrapperVacia = mount(VersionBadge, {
      props: { rama: '   ', version: 'def5678' },
    })
    expect(wrapperVacia.text()).toContain('build def5678')
  })

  it('renderiza el fallback dev sin props', () => {
    const wrapper = mount(VersionBadge)
    expect(wrapper.text()).toContain('build dev')
  })

  it('en DEV consulta /__estado-dev y muestra rama y commit obtenidos', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        rama: 'develop',
        commit: '083b7f2',
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(VersionBadge)
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/__estado-dev')
    expect(wrapper.text()).toContain('build develop 083b7f2')
  })

  it('si la consulta a /__estado-dev falla, cae a los valores de build sin romper la página', async () => {
    vi.stubGlobal('__APP_VERSION__', 'build123')
    vi.stubGlobal('__APP_BRANCH__', 'staging')

    const fetchMock = vi.fn().mockRejectedValue(new Error('Fallo de red'))
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(VersionBadge)
    await flushPromises()

    expect(wrapper.text()).toContain('build staging build123')
  })

  it('cuando import.meta.env.DEV es false, no consulta /__estado-dev y usa los valores de build', async () => {
    const originalDev = import.meta.env.DEV
    try {
      import.meta.env.DEV = false
      vi.stubGlobal('__APP_VERSION__', 'prod789')
      vi.stubGlobal('__APP_BRANCH__', 'main')

      const fetchMock = vi.fn()
      vi.stubGlobal('fetch', fetchMock)

      const wrapper = mount(VersionBadge)
      await flushPromises()

      expect(fetchMock).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('build main prod789')
    } finally {
      import.meta.env.DEV = originalDev
    }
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
