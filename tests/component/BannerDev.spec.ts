import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import BannerDev from '@/shared/ui/BannerDev.vue'

describe('BannerDev.vue — Banner de desarrollo para rama y commit de git', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renderiza la rama y commit cuando fetch responde satisfactoriamente en DEV', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        rama: 'feat/issue-76-banner-rama-dev',
        commit: '4d1f2d9',
        sucio: false,
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(BannerDev)
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/__estado-dev')
    const banner = wrapper.find('[data-test="banner-dev"]')
    expect(banner.exists()).toBe(true)
    expect(wrapper.find('[data-test="banner-dev-rama"]').text()).toBe(
      'feat/issue-76-banner-rama-dev',
    )
    expect(wrapper.find('[data-test="banner-dev-commit"]').text()).toBe('4d1f2d9')
    expect(wrapper.find('[data-test="banner-dev-sucio"]').exists()).toBe(false)
  })

  it('muestra el badge de cambios sin commitear cuando sucio es true', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        rama: 'develop',
        commit: 'abc1234',
        sucio: true,
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(BannerDev)
    await flushPromises()

    expect(wrapper.find('[data-test="banner-dev-sucio"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="banner-dev-sucio"]').text()).toContain(
      'con cambios sin commitear',
    )
  })

  it('no muestra el banner ni rompe la interfaz si fetch falla por error de red', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network error'))
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(BannerDev)
    await flushPromises()

    expect(wrapper.find('[data-test="banner-dev"]').exists()).toBe(false)
  })

  it('no muestra el banner si la respuesta HTTP no es ok (ej: 404 o 500)', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
    })
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(BannerDev)
    await flushPromises()

    expect(wrapper.find('[data-test="banner-dev"]').exists()).toBe(false)
  })

  it('no muestra el banner si el payload no contiene los tipos esperados', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        rama: null,
        commit: 12345,
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(BannerDev)
    await flushPromises()

    expect(wrapper.find('[data-test="banner-dev"]').exists()).toBe(false)
  })

  it('no renderiza nada ni consulta el endpoint cuando import.meta.env.DEV es false', async () => {
    const originalDev = import.meta.env.DEV
    try {
      import.meta.env.DEV = false
      const fetchMock = vi.fn()
      vi.stubGlobal('fetch', fetchMock)

      const wrapper = mount(BannerDev)
      await flushPromises()

      expect(fetchMock).not.toHaveBeenCalled()
      expect(wrapper.find('[data-test="banner-dev"]').exists()).toBe(false)
    } finally {
      import.meta.env.DEV = originalDev
    }
  })
})
