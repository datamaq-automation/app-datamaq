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
export const OpcionSchema = z.object({ titulo: z.string(), valor: z.string() })

export const SinLeerSchema = z.object({ casos: z.number() })

export const MensajeCasoSchema = z.object({
  id: z.string(),
  autor: z.string(),
  texto: z.string(),
  creado_en: z.string(),
  entrega: z.string().default('entregado'),
  /** Lo que ofrece el asistente para contestar sin escribir. */
  opciones: z.array(OpcionSchema).default([]),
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
  /** Con `asistente`, la descripción ya está entre los mensajes. */
  origen: z.string().default('formulario'),
  descripcion: z.string(),
  diagnostico: DiagnosticoAsistenciaSchema,
  /** Solo lo recibe el superadmin. */
  creado_por: z.string().nullable(),
  /** Del más viejo al más nuevo, sin repetir la descripción. */
  mensajes: z.array(MensajeCasoSchema).default([]),
  puede_escribir: z.boolean().default(false),
})

/** Charla con el asistente. Con `caso_id`, ya la atiende una persona y sigue en ese caso. */
export const ConversacionSchema = z.object({
  id: z.string(),
  atiende: z.string(),
  mensajes: z.array(MensajeCasoSchema),
  puede_escribir: z.boolean(),
  caso_id: z.string().nullable(),
})

/** Saludo del asistente antes de escribirle. Textos y opciones son del servidor. */
export const InicioAsistenciaSchema = z.object({
  disponible: z.boolean(),
  texto: z.string().default(''),
  opciones: z.array(OpcionSchema).default([]),
  /** La que esta persona dejó sin terminar. */
  conversacion: ConversacionSchema.nullable().default(null),
})

/** Aviso por `/ws/live` de que una conversación cambió. No trae el texto: se busca por REST. */
export const AvisoConversacionSchema = z.object({
  conversacion_id: z.string(),
  caso_id: z.string().nullable(),
})
