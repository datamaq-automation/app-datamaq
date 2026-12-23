import { z } from 'zod'

// `motivo`, `estado` y `nivel` quedan como texto: un valor nuevo del backend no debe voltear la
// pantalla. Las etiquetas están en `features/asistencia/dominio/asistencia.ts`.

export const HallazgoSchema = z.object({
  codigo: z.string(),
  nivel: z.string(),
  texto: z.string(),
  dispositivo_id: z.string().nullable(),
  dispositivo_nombre: z.string().nullable(),
  medido_en: z.string().nullable(),
})

export const DiagnosticoAsistenciaSchema = z.object({
  hallazgos: z.array(HallazgoSchema),
  sugerencia: z.string(),
  evaluado_en: z.string(),
})

// Conversación (#325). Los valores por defecto dejan la pantalla como antes con un backend que todavía
// no la tiene.
export const MensajeCasoSchema = z.object({
  id: z.string(),
  autor: z.string(),
  texto: z.string(),
  creado_en: z.string(),
  entrega: z.string().default('entregado'),
})

export const CasoResumenSchema = z.object({
  id: z.string(),
  planta_id: z.string(),
  planta_nombre: z.string(),
  dispositivo_id: z.string().nullable(),
  dispositivo_nombre: z.string().nullable(),
  motivo: z.string(),
  estado: z.string(),
  creado_en: z.string(),
  actualizado_en: z.string(),
  creado_por_mi: z.boolean(),
  /** Respuestas de DataMaq que este usuario no leyó. */
  respuestas_sin_leer: z.number().default(0),
})

export const CasoSchema = CasoResumenSchema.extend({
  descripcion: z.string(),
  diagnostico: DiagnosticoAsistenciaSchema,
  /** Solo lo recibe el superadmin. */
  creado_por: z.string().nullable(),
  /** Del más viejo al más nuevo, sin repetir la descripción. */
  mensajes: z.array(MensajeCasoSchema).default([]),
  puede_escribir: z.boolean().default(false),
})

/** Aviso por `/ws/live` de que una conversación cambió. No trae el texto: se busca por REST. */
export const AvisoConversacionSchema = z.object({
  conversacion_id: z.string(),
  caso_id: z.string().nullable(),
})
