import { afterEach, describe, expect, it, vi } from 'vitest'

describe('shared/config/marca — MARCA resuelto desde import.meta.env.VITE_MARCA', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('sin VITE_MARCA, resuelve a DataMaq', async () => {
    vi.stubEnv('VITE_MARCA', '')
    const { MARCA } = await import('@/shared/config/marca')
    expect(MARCA.nombreCorto).toBe('DataMaq')
  })

  it('VITE_MARCA=politico resuelve a SYNCO', async () => {
    vi.stubEnv('VITE_MARCA', 'politico')
    const { MARCA } = await import('@/shared/config/marca')
    expect(MARCA.nombreCorto).toBe('SYNCO')
    expect(MARCA.sitioUrl).toBe('https://cybersyn.com.ar')
    expect(MARCA.appUrl).toBe('https://app.cybersyn.com.ar')
  })

  it('VITE_MARCA=cybersyn resuelve a SYNCO', async () => {
    vi.stubEnv('VITE_MARCA', 'cybersyn')
    const { MARCA } = await import('@/shared/config/marca')
    expect(MARCA.nombreCorto).toBe('SYNCO')
    expect(MARCA.sitioUrl).toBe('https://cybersyn.com.ar')
    expect(MARCA.appUrl).toBe('https://app.cybersyn.com.ar')
  })
})
