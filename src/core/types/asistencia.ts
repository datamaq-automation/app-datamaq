import type { z } from 'zod'

import type {
  AvisoConversacionSchema,
  CasoResumenSchema,
  CasoSchema,
  ConversacionSchema,
  DiagnosticoAsistenciaSchema,
  HallazgoSchema,
  InicioAsistenciaSchema,
  MensajeCasoSchema,
  OpcionSchema,
} from '@/core/schemas/asistencia'

export type Hallazgo = z.infer<typeof HallazgoSchema>
export type DiagnosticoAsistencia = z.infer<typeof DiagnosticoAsistenciaSchema>
export type CasoResumen = z.infer<typeof CasoResumenSchema>
export type Caso = z.infer<typeof CasoSchema>

export type Opcion = z.infer<typeof OpcionSchema>
export type Conversacion = z.infer<typeof ConversacionSchema>
export type InicioAsistencia = z.infer<typeof InicioAsistenciaSchema>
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

/** Lo que escribió la persona o la opción que eligió. */
export type ContenidoMensaje = { texto: string } | { valor: string }

/** UUID del mensaje: repetirlo no crea otro. */
export type PedidoMensaje = ContenidoMensaje & { clave_envio: string }
/** Un caso recibe solo texto: las opciones son del asistente. */
export type PedidoMensajeCaso = { texto: string; clave_envio: string }

/** Dónde estaba la persona al escribir. El servidor valida el permiso y decide si lo usa. */
export interface ContextoConversacion {
  planta_id?: string
  dispositivo_id?: string
}

export interface PedidoCaso extends PedidoDiagnostico {
  descripcion: string
  /** UUID del formulario: repetirlo devuelve el mismo caso en vez de crear otro. */
  clave_envio: string
}
