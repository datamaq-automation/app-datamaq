import { defineStore } from 'pinia'
import type { PuntoProduccionHora, ResumenTurnoProduccion } from '@/core/types/produccion'

// TODO(backend-pendiente): reemplazar por conteo real de pulsos digitales
// (bolsas/manijas/impresiones) y consumo de energía vía WebSocket/HTTP.
// Mientras tanto se simula un turno de 8h con incrementos periódicos.
const VELOCIDAD_TEORICA_BOLSAS_HORA = 1200

function generarSerieInicial(): PuntoProduccionHora[] {
  const horas = ['06:00', '07:00', '08:00', '09:00', '10:00', '11:00']
  let bolsasAcum = 0
  let manijasAcum = 0
  let impresionesAcum = 0

  return horas.map((hora) => {
    bolsasAcum += 980 + Math.round(Math.random() * 120)
    manijasAcum += bolsasAcum > 0 ? Math.round(bolsasAcum * 1.02) - manijasAcum : 0
    impresionesAcum += bolsasAcum > 0 ? Math.round(bolsasAcum * 1.05) - impresionesAcum : 0
    return { hora, bolsas: bolsasAcum, manijas: manijasAcum, impresiones: impresionesAcum }
  })
}

export const useProduccionStore = defineStore('produccion', {
  state: () => ({
    resumen: null as ResumenTurnoProduccion | null,
    simulando: false,
    intervaloId: null as ReturnType<typeof setInterval> | null,
  }),
  getters: {
    calidadPorcentaje: (state): number => {
      const r = state.resumen
      if (!r || r.bolsasTotales === 0) return 0
      const referencia = Math.max(r.manijasTotales, r.impresionesTotales, 1)
      return Math.min(100, Math.max(0, (r.bolsasTotales / referencia) * 100))
    },
    eficienciaPorcentaje: (state): number => {
      const r = state.resumen
      if (!r || r.horasTranscurridas === 0) return 0
      const teorico = r.velocidadTeoricaBolsasHora * r.horasTranscurridas
      if (teorico === 0) return 0
      return Math.min(100, Math.max(0, (r.bolsasTotales / teorico) * 100))
    },
  },
  actions: {
    cargarMock(): void {
      const serieHoraria = generarSerieInicial()
      const ultimo = serieHoraria[serieHoraria.length - 1]
      this.resumen = {
        turno: 'Turno Mañana (06:00–14:00)',
        bolsasTotales: ultimo?.bolsas ?? 0,
        manijasTotales: ultimo?.manijas ?? 0,
        impresionesTotales: ultimo?.impresiones ?? 0,
        consumoEnergiaKwh: 342.7,
        velocidadTeoricaBolsasHora: VELOCIDAD_TEORICA_BOLSAS_HORA,
        horasTranscurridas: serieHoraria.length,
        serieHoraria,
      }
    },
    iniciarSimulacion(): void {
      if (this.simulando) return
      if (!this.resumen) this.cargarMock()
      this.simulando = true

      this.intervaloId = setInterval(() => {
        if (!this.resumen) return
        const incrementoBolsas = Math.round(15 + Math.random() * 10)
        this.resumen.bolsasTotales += incrementoBolsas
        this.resumen.manijasTotales += Math.round(incrementoBolsas * (0.98 + Math.random() * 0.05))
        this.resumen.impresionesTotales += Math.round(
          incrementoBolsas * (1.0 + Math.random() * 0.06),
        )
        this.resumen.consumoEnergiaKwh += 0.35 + Math.random() * 0.15
      }, 3000)
    },
    detenerSimulacion(): void {
      if (this.intervaloId !== null) {
        clearInterval(this.intervaloId)
        this.intervaloId = null
      }
      this.simulando = false
    },
  },
})
