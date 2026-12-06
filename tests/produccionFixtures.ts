import type { ResumenProduccion } from '@/core/schemas/produccion'

export function resumenProduccion(cambios: Partial<ResumenProduccion> = {}): ResumenProduccion {
  return {
    maquina_id: 'maq-1',
    estado: 'OK',
    unidad: 'bolsas',
    zona_horaria: 'America/Argentina/Buenos_Aires',
    total: { unidades: 98400, leido_en: '2026-12-05T15:00:00Z' },
    hoy: {
      unidades: 1250,
      desde: '2026-12-05T03:00:00Z',
      hasta: '2026-12-05T15:00:00Z',
      base_en: '2026-12-05T02:59:30Z',
      lecturas: 1440,
      reinicios: 0,
      retrocesos: 0,
    },
    ultima_lectura_en: '2026-12-05T15:00:00Z',
    hora_confiable: true,
    ...cambios,
  }
}
