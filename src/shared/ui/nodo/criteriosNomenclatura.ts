import type { NodoUnifilar } from '@/core/types/plantaUnifilar'

// Mapeo de los 5 criterios de nomenclatura (ISO 50001 / ISA-95) a los campos que ya trae el
// catálogo unifilar. Si un campo no tiene dato va NO_ESPECIFICADO: no se inventa nada.
// Contrato: specs/criterios-nomenclatura-ui.md (repo padre) (sección "Corrección del padre").

export const NO_ESPECIFICADO = 'No especificado'

export type IdCriterio = 'funcion' | 'electrica' | 'trazabilidad' | 'estado' | 'sector'

export interface FilaCriterio {
  etiqueta: string
  valor: string
}

export interface CriterioNomenclatura {
  id: IdCriterio
  titulo: string
  icono: string
  filas: FilaCriterio[]
}

type MetadatosPlaca = NodoUnifilar['metadatos_placa']

const TIPO_NODO: Record<NodoUnifilar['tipo'], string> = {
  acometida: 'Acometida',
  transformador: 'Transformador',
  tgbt: 'Tablero general de baja tensión (TGBT)',
  seccional: 'Tablero seccional',
  carga: 'Carga',
}

const CATEGORIA_USO: Record<string, string> = {
  FUERZA_MOTRIZ: 'Fuerza motriz',
  CALOR_PROCESO: 'Calor de proceso',
  ILUMINACION: 'Iluminación',
  RESERVA: 'Reserva',
}

function texto(valor: string | null | undefined): string {
  return valor && valor.trim() !== '' ? valor : NO_ESPECIFICADO
}

function numero(valor: number | null | undefined, unidad: string): string {
  return valor == null ? NO_ESPECIFICADO : `${valor} ${unidad}`
}

/** Lee un campo de `metadatos_placa` (tipado `unknown`) solo si es número o texto no vacío. */
function dato(metadatos: MetadatosPlaca, clave: string, unidad: string): string {
  const valor = metadatos?.[clave]
  if ((typeof valor !== 'number' && typeof valor !== 'string') || `${valor}`.trim() === '') {
    return NO_ESPECIFICADO
  }
  return unidad ? `${valor} ${unidad}` : `${valor}`
}

function categoriaDeUso(categoria: string | null | undefined): string {
  if (!categoria || !Object.hasOwn(CATEGORIA_USO, categoria)) return NO_ESPECIFICADO
  return CATEGORIA_USO[categoria]!
}

/** Los 5 criterios del panel, en el orden de la spec. Siempre devuelve los 5. */
export function construirCriterios(nodo: NodoUnifilar): CriterioNomenclatura[] {
  const placa = nodo.metadatos_placa
  const interruptor = nodo.interruptor_cabecera

  const naturaleza = nodo.es_pasante
    ? 'Pasante'
    : nodo.es_virtual
      ? 'Virtual (calculado)'
      : 'Físico'

  const medicion = nodo.device_id
    ? 'Medido'
    : nodo.es_virtual
      ? 'Virtual (calculado)'
      : NO_ESPECIFICADO

  return [
    {
      id: 'funcion',
      titulo: 'Función técnica',
      icono: '⚙️',
      filas: [
        { etiqueta: 'Tipo', valor: TIPO_NODO[nodo.tipo] },
        { etiqueta: 'Nombre', valor: nodo.nombre },
        { etiqueta: 'Naturaleza', valor: naturaleza },
        { etiqueta: 'Uso significativo', valor: nodo.uso_significativo ? 'Sí' : 'No' },
      ],
    },
    {
      id: 'electrica',
      titulo: 'Especificación eléctrica',
      icono: '⚡',
      filas: [
        { etiqueta: 'Nivel de tensión', valor: texto(nodo.nivel_tension) },
        { etiqueta: 'Tensión nominal', valor: numero(nodo.tension_nominal_V, 'V') },
        { etiqueta: 'Potencia nominal', valor: numero(nodo.potencia_nominal_kw, 'kW') },
        { etiqueta: 'Potencia de placa', valor: dato(placa, 'potencia_nominal_kva', 'kVA') },
        { etiqueta: 'Relación de tensión', valor: dato(placa, 'relacion_tension_kv', 'kV') },
        { etiqueta: 'Grupo de conexión', valor: dato(placa, 'grupo_conexion', '') },
        { etiqueta: 'Tensión de cortocircuito', valor: dato(placa, 'vsc_porcentaje', '%') },
        { etiqueta: 'Corriente nominal (In)', valor: numero(interruptor?.in_a, 'A') },
        { etiqueta: 'Poder de corte (Icu)', valor: numero(interruptor?.icu_ka, 'kA') },
        { etiqueta: 'Corriente de cortocircuito (Icw)', valor: dato(placa, 'icw_ka', 'kA') },
      ],
    },
    {
      id: 'trazabilidad',
      titulo: 'Trazabilidad de medición',
      icono: '📊',
      filas: [
        { etiqueta: 'Medición', valor: medicion },
        { etiqueta: 'Dispositivo medidor', valor: texto(nodo.device_id) },
        { etiqueta: 'Fuente de dato', valor: texto(nodo.fuente_dato) },
        { etiqueta: 'Notas metrológicas', valor: texto(nodo.notas_metrologicas) },
      ],
    },
    {
      id: 'estado',
      titulo: 'Estado operacional',
      icono: '✅',
      filas: [{ etiqueta: 'Interruptor de cabecera', valor: texto(interruptor?.estado) }],
    },
    {
      id: 'sector',
      titulo: 'Sector / uso',
      icono: '🏭',
      filas: [{ etiqueta: 'Categoría de uso', valor: categoriaDeUso(nodo.categoria_uso) }],
    },
  ]
}
