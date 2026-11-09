/**
 * Utilidad pura y cliente para exportación de telemetría a formato CSV.
 * Compatible con Microsoft Excel en Argentina/Hispanoamérica (separador ;, decimales ,, BOM UTF-8).
 */

export interface LecturaCsvFase {
  voltage_V?: number | null
  current_A?: number | null
}

export interface LecturaCsvEntrada {
  registrado_en: string
  potencia_activa_total_W?: number | null
  potencia_reactiva_total_VAR?: number | null
  factor_potencia_total?: number | null
  voltage_linea_V?: number | null
  fase_r?: LecturaCsvFase | null
  fase_s?: LecturaCsvFase | null
  fase_t?: LecturaCsvFase | null
}

const BOM_UTF8 = '\uFEFF'
const SEPARADOR_COLUMNAS = ';'
const SEPARADOR_LINEAS = '\r\n'

const ENCABEZADOS = [
  'Fecha y Hora',
  'Potencia Activa Total (kW)',
  'Potencia Reactiva Total (kVAr)',
  'Factor de Potencia',
  'Tension Promedio (V)',
  'Corriente Promedio (A)',
]

function escaparCelda(valor: string): string {
  if (
    valor.includes(SEPARADOR_COLUMNAS) ||
    valor.includes('"') ||
    valor.includes('\n') ||
    valor.includes('\r')
  ) {
    return `"${valor.replace(/"/g, '""')}"`
  }
  return valor
}

function formatearNumeroConComa(valor: number | null | undefined, decimales: number = 2): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) {
    return ''
  }
  return valor.toFixed(decimales).replace('.', ',')
}

function formatearFechaHora(iso: string): string {
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) {
    return iso
  }
  const pad = (n: number) => String(n).padStart(2, '0')
  const anio = fecha.getFullYear()
  const mes = pad(fecha.getMonth() + 1)
  const dia = pad(fecha.getDate())
  const horas = pad(fecha.getHours())
  const minutos = pad(fecha.getMinutes())
  const segundos = pad(fecha.getSeconds())

  return `${anio}-${mes}-${dia} ${horas}:${minutos}:${segundos}`
}

function calcularTensionPromedio(lectura: LecturaCsvEntrada): number | null {
  const tensionesFases = [
    lectura.fase_r?.voltage_V,
    lectura.fase_s?.voltage_V,
    lectura.fase_t?.voltage_V,
  ].filter((v): v is number => typeof v === 'number' && !Number.isNaN(v))

  if (tensionesFases.length > 0) {
    const suma = tensionesFases.reduce((acc, curr) => acc + curr, 0)
    return suma / tensionesFases.length
  }

  if (typeof lectura.voltage_linea_V === 'number' && !Number.isNaN(lectura.voltage_linea_V)) {
    return lectura.voltage_linea_V
  }

  return null
}

function calcularCorrientePromedio(lectura: LecturaCsvEntrada): number | null {
  const corrientesFases = [
    lectura.fase_r?.current_A,
    lectura.fase_s?.current_A,
    lectura.fase_t?.current_A,
  ].filter((c): c is number => typeof c === 'number' && !Number.isNaN(c))

  if (corrientesFases.length > 0) {
    const suma = corrientesFases.reduce((acc, curr) => acc + curr, 0)
    return suma / corrientesFases.length
  }

  return null
}

/**
 * Genera la cadena de texto con el contenido CSV completo listo para ser descargado o inspeccionado.
 */
export function generarCsvTelemetria(lecturas: LecturaCsvEntrada[]): string {
  const lineas: string[] = []

  // Encabezado
  lineas.push(ENCABEZADOS.map(escaparCelda).join(SEPARADOR_COLUMNAS))

  // Filas de datos
  for (const l of lecturas) {
    const fechaHora = formatearFechaHora(l.registrado_en)
    const kw =
      typeof l.potencia_activa_total_W === 'number' ? l.potencia_activa_total_W / 1000 : null
    const kvar =
      typeof l.potencia_reactiva_total_VAR === 'number'
        ? l.potencia_reactiva_total_VAR / 1000
        : null
    const fp = l.factor_potencia_total ?? null
    const vProm = calcularTensionPromedio(l)
    const iProm = calcularCorrientePromedio(l)

    const fila = [
      escaparCelda(fechaHora),
      formatearNumeroConComa(kw, 2),
      formatearNumeroConComa(kvar, 2),
      formatearNumeroConComa(fp, 2),
      formatearNumeroConComa(vProm, 2),
      formatearNumeroConComa(iProm, 2),
    ]

    lineas.push(fila.join(SEPARADOR_COLUMNAS))
  }

  return `${BOM_UTF8}${lineas.join(SEPARADOR_LINEAS)}`
}

/**
 * Genera el nombre del archivo sugerido: `telemetria_<nodo_o_dispositivo>_<YYYYMMDD_HHmm>.csv`.
 */
export function generarNombreArchivoCsv(
  identificador?: string | null,
  fecha: Date = new Date(),
): string {
  const crudo = identificador?.trim() || 'general'
  const sanitizado =
    crudo
      .replace(/[^\w-]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '') || 'general'

  const pad = (n: number) => String(n).padStart(2, '0')
  const anio = fecha.getFullYear()
  const mes = pad(fecha.getMonth() + 1)
  const dia = pad(fecha.getDate())
  const hora = pad(fecha.getHours())
  const min = pad(fecha.getMinutes())
  const timestamp = `${anio}${mes}${dia}_${hora}${min}`

  return `telemetria_${sanitizado}_${timestamp}.csv`
}

/**
 * Dispara la descarga de un archivo de texto en el navegador del usuario creando un ancla temporal.
 */
export function descargarCsv(contenido: string, nombreArchivo: string): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return
  }

  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', nombreArchivo)
  link.style.visibility = 'hidden'

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Orquestador principal: valida que existan lecturas, genera el CSV y descarga el archivo.
 * Retorna true si se generó y disparó la descarga, o false si no hay lecturas para exportar.
 */
export function exportarTelemetriaCsv(
  lecturas: LecturaCsvEntrada[],
  opciones?: { identificador?: string | null; fecha?: Date },
): boolean {
  if (!lecturas || lecturas.length === 0) {
    return false
  }

  const contenido = generarCsvTelemetria(lecturas)
  const nombre = generarNombreArchivoCsv(opciones?.identificador, opciones?.fecha)
  descargarCsv(contenido, nombre)
  return true
}
