export type EstadoInterruptor = 'cerrado' | 'abierto' | 'trip' | 'desconocido'

export type ModoVisualizacionUnifilar = 'potencia' | 'calidad' | 'esquematico' | 'layout'

export interface DatoNodo {
  etiqueta: string
  valor: string
}

export type TipoNodoDetalle = 'acometida' | 'transformador' | 'tgbt' | 'seccional' | 'carga'

export interface NodoDetalleDTO {
  tipo: TipoNodoDetalle
  titulo: string
  subtitulo: string
  datos: DatoNodo[]
}
