import { describe, expect, it } from 'vitest'

import { enrutarMensajeTelemetria } from '@/features/telemetria/dominio/enrutadorTelemetria'
import { alertaValida, lecturaInstantanea } from '../../fixtures'

describe('features/telemetria/dominio/enrutadorTelemetria', () => {
  const dispositivoActivo = { id: 'dev-01', device_uid: '00:11:22:33:44:55' }

  it('enruta un mensaje de lectura instantanea para el dispositivo activo', () => {
    const mensaje = {
      topic: 'telemetria/dev-01/inst',
      data: {
        ...lecturaInstantanea,
        dispositivo_id: 'dev-01',
      },
      received_at: '2026-08-17T12:00:00Z',
    }

    const resultado = enrutarMensajeTelemetria(mensaje, dispositivoActivo)
    expect(resultado.tipo).toBe('instantanea')
    if (resultado.tipo === 'instantanea') {
      expect(resultado.lectura.dispositivo_id).toBe('dev-01')
    }
  })

  it('ignora la instantanea si pertenece a otro dispositivo no seleccionado', () => {
    const mensaje = {
      topic: 'telemetria/dev-99/inst',
      data: {
        ...lecturaInstantanea,
        dispositivo_id: 'dev-99',
      },
      received_at: '2026-08-17T12:00:00Z',
    }

    const resultado = enrutarMensajeTelemetria(mensaje, dispositivoActivo)
    expect(resultado.tipo).toBe('ignorado')
    if (resultado.tipo === 'ignorado') {
      expect(resultado.razon).toBe('dispositivo_inactivo')
    }
  })

  it('enruta un mensaje de alerta válido', () => {
    const mensaje = {
      topic: 'telemetria/dev-01/alertas',
      data: alertaValida,
      received_at: '2026-08-17T12:00:00Z',
    }

    const resultado = enrutarMensajeTelemetria(mensaje, dispositivoActivo)
    expect(resultado.tipo).toBe('alerta')
    if (resultado.tipo === 'alerta') {
      expect(resultado.alerta.id).toBe(alertaValida.id)
    }
  })

  // `monitorear_salud_dispositivos.py` de telemetry: el equipo va al final del tópico.
  it.each([false, true])(
    'enruta el corte de comunicación aunque sea de otro medidor (resuelta: %s)',
    (resuelta) => {
      const corte = {
        ...alertaValida,
        dispositivo_id: 'dev-99',
        tipo_alerta: 'PÉRDIDA_COMUNICACIÓN',
        severidad: 'CRITICAL',
        categoria: 'CONECTIVIDAD',
        mensaje: 'Medidor sin comunicación desde las 14:40 del 23/12',
        esta_resuelta: resuelta,
        resuelta_en: resuelta ? '2026-12-23T18:10:00Z' : null,
      }

      const resultado = enrutarMensajeTelemetria(
        {
          topic: 'telemetria/alertas/AABBCCDD0001',
          data: corte,
          received_at: '2026-12-23T18:10:00Z',
        },
        dispositivoActivo,
      )

      expect(resultado).toMatchObject({ tipo: 'alerta', alerta: corte })
    },
  )

  it('ignora subtópicos desconocidos', () => {
    const mensaje = {
      topic: 'telemetria/dev-01/desconocido',
      data: {},
      received_at: '2026-08-17T12:00:00Z',
    }

    const resultado = enrutarMensajeTelemetria(mensaje, dispositivoActivo)
    expect(resultado.tipo).toBe('ignorado')
    if (resultado.tipo === 'ignorado') {
      expect(resultado.razon).toBe('subtopico_no_procesado')
    }
  })
})
