import { describe, expect, it } from 'vitest'
import { TelemetryRingBuffer } from '@/features/telemetria/dominio/TelemetryRingBuffer'

describe('TelemetryRingBuffer - Desacoplado de Reactividad', () => {
  it('almacena puntos en typed arrays y mantiene capacidad fija', () => {
    const buffer = new TelemetryRingBuffer(3)
    expect(buffer.getSize()).toBe(0)

    buffer.push({ timestamp: 1000, pW: 100, qVar: 10, sVa: 101, iPromA: 2, vPromV: 220, fp: 0.98 })
    buffer.push({ timestamp: 2000, pW: 200, qVar: 20, sVa: 202, iPromA: 4, vPromV: 220, fp: 0.98 })
    buffer.push({ timestamp: 3000, pW: 300, qVar: 30, sVa: 303, iPromA: 6, vPromV: 220, fp: 0.98 })

    expect(buffer.getSize()).toBe(3)

    // Al sobrepasar la capacidad, debe descartar el primer elemento
    buffer.push({ timestamp: 4000, pW: 400, qVar: 40, sVa: 404, iPromA: 8, vPromV: 220, fp: 0.98 })
    expect(buffer.getSize()).toBe(3)

    const [ts, p] = buffer.getUPlotData()
    expect(ts[0]).toBe(2000)
    expect(ts[2]).toBe(4000)
    expect(p[0]).toBe(200)
    expect(p[2]).toBe(400)
  })
})
