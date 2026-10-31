// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { UserConfig } from 'vite'
import configFactory from '../../vite.config'

describe('vite.config server configuration', () => {
  it('incluye app-dev1.datamaq.com.ar en server.allowedHosts', async () => {
    const config =
      typeof configFactory === 'function'
        ? await configFactory({ mode: 'development', command: 'serve' })
        : (configFactory as UserConfig)

    expect(config.server?.allowedHosts).toBeDefined()
    expect(config.server?.allowedHosts).toContain('app-dev1.datamaq.com.ar')
  })
})
