import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useFacturasStore } from '@/features/facturas/stores/facturasStore'

describe('features/facturas/stores/facturasStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('inicializa con lista vacía de facturas', () => {
    const store = useFacturasStore()
    expect(store.facturas).toEqual([])
    expect(store.cargando).toBe(false)
  })

  it('registrarFactura agrega una nueva factura validada y calcula penalización estimada', () => {
    const store = useFacturasStore()
    const nuevaFactura = {
      periodo: '2026-08',
      distribuidora: 'EDENOR',
      consumoKwh: 12500,
      cosFPMedido: 0.88,
      montoTotalArs: 850000,
    }

    store.registrarFactura(nuevaFactura)
    expect(store.facturas.length).toBe(1)
    expect(store.facturas[0]?.tienePenalizacion).toBe(true)
    expect(store.facturas[0]?.penalizacionEstimadaArs).toBeGreaterThan(0)
  })
})
