import type { z } from 'zod'

import type {
  AvisoConversacionSchema,
  CasoResumenSchema,
  CasoSchema,
  DiagnosticoAsistenciaSchema,
  HallazgoSchema,
  MensajeCasoSchema,
} from '@/core/schemas/asistencia'

export type Hallazgo = z.infer<typeof HallazgoSchema>
export type DiagnosticoAsistencia = z.infer<typeof DiagnosticoAsistenciaSchema>
export type CasoResumen = z.infer<typeof CasoResumenSchema>
export type Caso = z.infer<typeof CasoSchema>

export type AvisoConversacion = z.infer<typeof AvisoConversacionSchema>
export type MensajeCaso = z.infer<typeof MensajeCasoSchema>

export type MotivoAsistencia = 'sin_datos' | 'medicion_dudosa' | 'alarma' | 'uso_de_la_app' | 'otro'
export type EstadoCaso = 'abierto' | 'en_curso' | 'resuelto'

export interface PedidoDiagnostico {
  planta_id: string
  motivo: MotivoAsistencia
  /** Sin equipo se revisan todos los de la planta. */
  dispositivo_id?: string
}

export interface PedidoMensaje {
  texto: string
  /** UUID del mensaje: repetirlo no crea otro. */
  clave_envio: string
}

export interface PedidoCaso extends PedidoDiagnostico {
  descripcion: string
  /** UUID del formulario: repetirlo devuelve el mismo caso en vez de crear otro. */
  clave_envio: string
}
