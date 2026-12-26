import type { EstadoCaso, MotivoAsistencia } from '@/core/types/asistencia'
import { formatearMomento } from '@/shared/utils/format'

export interface Motivo {
  id: MotivoAsistencia
  /** Lo que elige el cliente. */
  opcion: string
  /** Cómo se nombra el caso una vez creado. */
  titulo: string
  /** El sistema revisa datos; en el resto solo hay una sugerencia. */
  revisa: boolean
}

export const MOTIVOS: readonly Motivo[] = [
  { id: 'sin_datos', opcion: 'No llegan datos', titulo: 'Sin datos', revisa: true },
  {
    id: 'medicion_dudosa',
    opcion: 'Una medición no parece correcta',
    titulo: 'Medición dudosa',
    revisa: true,
  },
  { id: 'alarma', opcion: 'Tengo una alarma', titulo: 'Alarma', revisa: true },
  {
    id: 'uso_de_la_app',
    opcion: 'No sé cómo hacer algo en la app',
    titulo: 'Uso de la app',
    revisa: false,
  },
  { id: 'otro', opcion: 'Otra cosa', titulo: 'Otro', revisa: false },
]

export const ESTADOS_CASO: readonly { id: EstadoCaso; etiqueta: string }[] = [
  { id: 'abierto', etiqueta: 'Abierto' },
  { id: 'en_curso', etiqueta: 'En curso' },
  { id: 'resuelto', etiqueta: 'Resuelto' },
]

export const LARGO_MAXIMO_DESCRIPCION = 2000
export const LARGO_MAXIMO_MENSAJE = 2000
/** Plazo aprobado por el dueño el 2026-12-23. */
export const PLAZO_RESPUESTA = 'Te respondemos dentro de un día hábil.'

/** Quién escribió, en palabras. DataMaq (superadmin) ve al resto como «Cliente». */
export function nombreAutor(autor: string, esSuperadmin: boolean): string {
  if (autor === 'datamaq') return 'DataMaq'
  if (autor === 'asistente') return 'Asistente automático'
  if (esSuperadmin) return 'Cliente'
  return autor === 'yo' ? 'Vos' : 'Otra persona de tu planta'
}

/** El día va una vez entre los mensajes; en cada uno, solo la hora. Sin fecha (el saludo), nada. */
export function partirMomento(iso: string): { dia: string; hora: string } {
  if (iso === '') return { dia: '', hora: '' }
  const partes = formatearMomento(iso).split(' ')
  return { dia: partes.length > 1 ? partes[0]! : 'Hoy', hora: partes.at(-1)! }
}

export function esMotivo(valor: unknown): valor is MotivoAsistencia {
  return MOTIVOS.some((motivo) => motivo.id === valor)
}

export function tituloMotivo(id: string): string {
  return MOTIVOS.find((motivo) => motivo.id === id)?.titulo ?? 'Otro'
}

export function etiquetaEstado(id: string): string {
  return ESTADOS_CASO.find((estado) => estado.id === id)?.etiqueta ?? id
}

/**
 * El nivel se lee con palabras; el color solo acompaña. `informativo` (un valor medido, sin juzgarlo)
 * y cualquier nivel que la app no conozca se muestran neutros.
 */
export function describirNivel(nivel: string): { etiqueta: string; clase: string } {
  if (nivel === 'ok') return { etiqueta: 'Bien', clase: 'text-dm-success' }
  if (nivel === 'atencion') return { etiqueta: 'Atención', clase: 'text-dm-warning' }
  if (nivel === 'problema') return { etiqueta: 'Problema', clase: 'text-dm-danger' }
  if (nivel === 'sin_dato') return { etiqueta: 'Sin dato', clase: 'text-dm-text-muted' }
  return { etiqueta: 'Dato', clase: 'text-dm-text-muted' }
}

/** `Retry-After` en palabras: el tope de casos es por hora. */
export function textoEspera(segundos: number | undefined): string {
  if (segundos === undefined) return 'Probá de nuevo más tarde.'
  const minutos = Math.max(1, Math.ceil(segundos / 60))
  return `Podés volver a intentar en ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}.`
}
