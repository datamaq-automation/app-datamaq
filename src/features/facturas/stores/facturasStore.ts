import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface FacturaLuz {
  id: string
  periodo: string
  distribuidora: string
  consumoKwh: number
  cosFPMedido: number
  montoTotalArs: number
  tienePenalizacion: boolean
  penalizacionEstimadaArs: number
}

export const useFacturasStore = defineStore('facturas', () => {
  const facturas = ref<FacturaLuz[]>([])
  const cargando = ref(false)

  function registrarFactura(datos: {
    periodo: string
    distribuidora: string
    consumoKwh: number
    cosFPMedido: number
    montoTotalArs: number
  }) {
    const tienePenalizacion = datos.cosFPMedido < 0.95
    const penalizacionEstimadaArs = tienePenalizacion
      ? Math.round(datos.montoTotalArs * (0.95 - datos.cosFPMedido) * 1.5)
      : 0

    const nuevaFactura: FacturaLuz = {
      id: `fac-${Date.now()}`,
      ...datos,
      tienePenalizacion,
      penalizacionEstimadaArs,
    }

    facturas.value.push(nuevaFactura)
  }

  return {
    facturas,
    cargando,
    registrarFactura,
  }
})
