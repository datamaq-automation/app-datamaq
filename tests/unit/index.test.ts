import { describe, expect, it } from 'vitest'

import { useAuthStore, useLogin } from '@/features/auth'
import {
  useAlertasStore,
  useDispositivosStore,
  useTelemetriaStore,
  useTelemetryDashboard,
} from '@/features/telemetria'

describe('barrels públicos de features', () => {
  it('exportan los símbolos de auth', () => {
    expect(typeof useLogin).toBe('function')
    expect(typeof useAuthStore).toBe('function')
  })

  it('exportan los símbolos de telemetría', () => {
    expect(typeof useTelemetryDashboard).toBe('function')
    expect(typeof useAlertasStore).toBe('function')
    expect(typeof useDispositivosStore).toBe('function')
    expect(typeof useTelemetriaStore).toBe('function')
  })
})
