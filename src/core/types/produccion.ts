export interface PuntoProduccionHora {
  hora: string
  bolsas: number
  manijas: number
  impresiones: number
}

export interface ResumenTurnoProduccion {
  turno: string
  bolsasTotales: number
  manijasTotales: number
  impresionesTotales: number
  consumoEnergiaKwh: number
  velocidadTeoricaBolsasHora: number
  horasTranscurridas: number
  serieHoraria: PuntoProduccionHora[]
}
