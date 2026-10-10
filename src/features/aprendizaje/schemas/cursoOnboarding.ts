import { z } from 'zod'

// Nombres de ruta con pantalla real hoy (ver `docs/parametros-url.md` y `src/app/router/index.ts`).
export const RUTAS_CON_PANTALLA = ['planta', 'facturas', 'maquinas-planta'] as const

export const EnlacePantallaSchema = z.object({
  etiqueta: z.string().min(1),
  ruta: z.enum(RUTAS_CON_PANTALLA),
})

export const EjemploSchema = z.object({
  rotulo: z.literal('Ejemplo ilustrativo'),
  texto: z.string().min(1),
})

export const ModuloCursoSchema = z.object({
  id: z.enum(['C1', 'C2', 'C3', 'C4', 'C5', 'C6']),
  titulo: z.string().min(1),
  concepto: z.string().min(1),
  analogia: z.string().min(1),
  renglonFactura: z.string().min(1),
  ejemplo: EjemploSchema.nullable(),
  // Pantalla donde el cliente ve el concepto. `null` cuando no hay pantalla (D6).
  dondeLoVes: EnlacePantallaSchema.nullable(),
  notaSinPantalla: z.string().nullable(),
  tarea: z.string().min(1),
})

export const CursoOnboardingSchema = z
  .object({
    titulo: z.string().min(1),
    introduccion: z.string().min(1),
    modulos: z.array(ModuloCursoSchema).length(6),
  })
  .refine((curso) => curso.modulos.map((m) => m.id).join() === 'C1,C2,C3,C4,C5,C6', {
    message: 'Los módulos deben estar en orden C1–C6',
  })
  .refine(
    (curso) => curso.modulos.every((m) => m.dondeLoVes !== null || m.notaSinPantalla !== null),
    {
      message: 'Un módulo sin pantalla debe explicarlo en notaSinPantalla',
    },
  )

export type EnlacePantalla = z.infer<typeof EnlacePantallaSchema>
export type ModuloCurso = z.infer<typeof ModuloCursoSchema>
export type CursoOnboarding = z.infer<typeof CursoOnboardingSchema>
