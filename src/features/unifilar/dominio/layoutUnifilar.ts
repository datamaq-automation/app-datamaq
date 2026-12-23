import type { Dispositivo } from '@/core/types/dispositivo'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import type { ArbolUnifilar, NodoArbol } from '@/core/dominio/arbolUnifilar'

export interface Posicion2D {
  x: number
  y: number
}

export interface Dimensiones2D {
  ancho: number
  alto: number
}

export interface BarraColectoraLayout {
  xInicio: number
  xFin: number
  y: number
}

export interface NodoLayout2D {
  id: string
  nombre: string
  tipo: NodoUnifilar['tipo']
  nivel_tension?: 'MT' | 'BT'
  posicion: Posicion2D
  dimensiones: Dimensiones2D
  es_virtual: boolean
  device_id: string | null
  dispositivos: Dispositivo[]
  barra?: BarraColectoraLayout
  es_pasante?: boolean
  coordenadas?: NodoUnifilar['coordenadas']
  metadatos_placa?: NodoUnifilar['metadatos_placa']
  interruptor_cabecera?: NodoUnifilar['interruptor_cabecera']
  tension_nominal_V?: number | null
}

export interface EnlaceLayout2D {
  id: string
  origenId: string
  destinoId: string
  origen: Posicion2D
  destino: Posicion2D
  pathD: string
}

export interface ViewBox2D {
  xMin: number
  yMin: number
  ancho: number
  alto: number
}

export interface LayoutUnifilar2D {
  viewBox: ViewBox2D
  nodos: NodoLayout2D[]
  enlaces: EnlaceLayout2D[]
}

export interface OpcionesLayout {
  espaciadoHorizontalMinimo?: number
  espaciadoVerticalNivel?: number
  paddingCanvas?: number
}

const DIMENSIONES_TIPO: Record<NodoUnifilar['tipo'], Dimensiones2D> = {
  acometida: { ancho: 80, alto: 50 },
  transformador: { ancho: 70, alto: 60 },
  tgbt: { ancho: 100, alto: 45 },
  seccional: { ancho: 80, alto: 45 },
  carga: { ancho: 80, alto: 50 },
}

const ANCHO_CARACTER = 6.6
const MAX_CARACTERES = 26

/** Nombre que entra en la caja del nodo; el completo queda en el `title` y en la etiqueta accesible. */
export function recortarEtiqueta(nombre: string): string {
  return nombre.length > MAX_CARACTERES ? `${nombre.slice(0, MAX_CARACTERES - 1)}…` : nombre
}

/** Ancho real de lo que se dibuja: el símbolo de cada tipo y, si es más largo, su nombre. */
function dimensionesNodo(nodo: NodoUnifilar): Dimensiones2D {
  const base = DIMENSIONES_TIPO[nodo.tipo] ?? { ancho: 80, alto: 50 }
  const anchoTexto = Math.ceil(recortarEtiqueta(nodo.nombre).length * ANCHO_CARACTER) + 16
  return { ...base, ancho: Math.max(base.ancho, anchoTexto) }
}

const NIVEL_BASE_Y: Record<NodoUnifilar['tipo'], number> = {
  acometida: 60,
  transformador: 180,
  tgbt: 300,
  seccional: 420,
  carga: 530,
}

interface NodoConMetricas {
  arbolNodo: NodoArbol
  anchoSubarbol: number
  x: number
  y: number
  dimensiones: Dimensiones2D
  hijos: NodoConMetricas[]
  barra?: BarraColectoraLayout
}

/**
 * Calcula recursivamente el ancho mínimo requerido por cada subárbol.
 */
function calcularAnchosSubarbol(
  nodo: NodoArbol,
  espacioHorizontal: number,
): { nodoConMetricas: NodoConMetricas; anchoTotal: number } {
  const dimensiones = dimensionesNodo(nodo.nodo)

  if (nodo.hijos.length === 0) {
    const anchoLeaf = Math.max(dimensiones.ancho + 40, espacioHorizontal)
    return {
      nodoConMetricas: {
        arbolNodo: nodo,
        anchoSubarbol: anchoLeaf,
        x: 0,
        y: 0,
        dimensiones,
        hijos: [],
      },
      anchoTotal: anchoLeaf,
    }
  }

  const hijosConMetricas: NodoConMetricas[] = []
  let anchoAcumuladoHijos = 0

  for (const hijo of nodo.hijos) {
    const { nodoConMetricas: hijoM, anchoTotal: anchoH } = calcularAnchosSubarbol(
      hijo,
      espacioHorizontal,
    )
    hijosConMetricas.push(hijoM)
    anchoAcumuladoHijos += anchoH
  }

  const anchoSubarbol = Math.max(dimensiones.ancho + 40, anchoAcumuladoHijos)

  return {
    nodoConMetricas: {
      arbolNodo: nodo,
      anchoSubarbol,
      x: 0,
      y: 0,
      dimensiones,
      hijos: hijosConMetricas,
    },
    anchoTotal: anchoSubarbol,
  }
}

/**
 * Asigna coordenadas espaciales X, Y a cada nodo de forma jerárquica y determinística.
 */
function posicionarNodos(
  nodo: NodoConMetricas,
  startX: number,
  parentY: number | null,
  deltaY: number,
): void {
  const coordsBackend = nodo.arbolNodo.nodo.coordenadas

  if (coordsBackend != null) {
    nodo.x = coordsBackend.x
    nodo.y = coordsBackend.y
    if (coordsBackend.ancho != null) {
      nodo.dimensiones = { ...nodo.dimensiones, ancho: coordsBackend.ancho }
    }
    if (coordsBackend.orientacion === 'horizontal' && coordsBackend.ancho != null) {
      const semiAncho = Math.round(nodo.dimensiones.ancho / 2)
      nodo.barra = {
        xInicio: nodo.x - semiAncho,
        xFin: nodo.x + semiAncho,
        y: nodo.y,
      }
    }
  } else {
    // Asignar Y respetando el nivel electrotécnico base y manteniendo descenso estricto
    const tipo = nodo.arbolNodo.nodo.tipo
    const ySugerido = NIVEL_BASE_Y[tipo] ?? (parentY !== null ? parentY + deltaY : 60)
    nodo.y = parentY !== null ? Math.max(ySugerido, parentY + deltaY) : ySugerido
  }

  if (nodo.hijos.length === 0) {
    if (coordsBackend == null) {
      nodo.x = Math.round(startX + nodo.anchoSubarbol / 2)
    }
    return
  }

  let cursorX = startX
  for (const hijo of nodo.hijos) {
    posicionarNodos(hijo, cursorX, nodo.y, deltaY)
    cursorX += hijo.anchoSubarbol
  }

  if (coordsBackend == null) {
    // Centrar el padre horizontalmente respecto a sus hijos extremos
    const primerHijo = nodo.hijos[0]!
    const ultimoHijo = nodo.hijos[nodo.hijos.length - 1]!
    nodo.x = Math.round((primerHijo.x + ultimoHijo.x) / 2)
  }

  // Si no tiene barra explícita y es un TGBT o tiene múltiples hijos, calcular barra colectora horizontal
  if (!nodo.barra && (nodo.arbolNodo.nodo.tipo === 'tgbt' || nodo.hijos.length > 1)) {
    const primerHijo = nodo.hijos[0]!
    const ultimoHijo = nodo.hijos[nodo.hijos.length - 1]!
    const barraPadding = 25
    const xInicio = Math.min(primerHijo.x - barraPadding, nodo.x - barraPadding)
    const xFin = Math.max(ultimoHijo.x + barraPadding, nodo.x + barraPadding)
    nodo.barra = {
      xInicio,
      xFin,
      y: nodo.y + Math.round(nodo.dimensiones.alto / 2) + 18,
    }
  }
}

/**
 * Recopila todos los nodos planos posicionados a partir del árbol con métricas.
 */
function aplanarNodos(
  nodo: NodoConMetricas,
  listaPlana: NodoLayout2D[],
  enlaces: EnlaceLayout2D[],
): void {
  const layoutNodo: NodoLayout2D = {
    id: nodo.arbolNodo.nodo.id,
    nombre: nodo.arbolNodo.nodo.nombre,
    tipo: nodo.arbolNodo.nodo.tipo,
    nivel_tension: nodo.arbolNodo.nodo.nivel_tension,
    posicion: { x: nodo.x, y: nodo.y },
    dimensiones: nodo.dimensiones,
    es_virtual: nodo.arbolNodo.nodo.es_virtual,
    device_id: nodo.arbolNodo.nodo.device_id,
    dispositivos: nodo.arbolNodo.dispositivos,
    barra: nodo.barra,
    es_pasante: nodo.arbolNodo.nodo.es_pasante,
    coordenadas: nodo.arbolNodo.nodo.coordenadas,
    metadatos_placa: nodo.arbolNodo.nodo.metadatos_placa,
    interruptor_cabecera: nodo.arbolNodo.nodo.interruptor_cabecera,
    tension_nominal_V: nodo.arbolNodo.nodo.tension_nominal_V,
  }

  listaPlana.push(layoutNodo)

  for (const hijo of nodo.hijos) {
    // Origen del enlace: si el padre tiene barra, el cable sale de la barra en la X del hijo
    let origenX = hijo.x
    let origenY = nodo.y + Math.round(nodo.dimensiones.alto / 2)

    if (nodo.barra && hijo.y > nodo.barra.y) {
      origenX = hijo.x
      origenY = nodo.barra.y
    } else {
      origenX = nodo.x
    }

    const destinoX = hijo.x
    const destinoY = hijo.y - Math.round(hijo.dimensiones.alto / 2)

    let pathD = ''
    if (origenX === destinoX) {
      pathD = `M ${origenX} ${origenY} L ${destinoX} ${destinoY}`
    } else {
      const yMid = Math.round((origenY + destinoY) / 2)
      pathD = `M ${origenX} ${origenY} L ${origenX} ${yMid} L ${destinoX} ${yMid} L ${destinoX} ${destinoY}`
    }

    enlaces.push({
      id: `${nodo.arbolNodo.nodo.id}->${hijo.arbolNodo.nodo.id}`,
      origenId: nodo.arbolNodo.nodo.id,
      destinoId: hijo.arbolNodo.nodo.id,
      origen: { x: origenX, y: origenY },
      destino: { x: destinoX, y: destinoY },
      pathD,
    })

    aplanarNodos(hijo, listaPlana, enlaces)
  }
}

/**
 * Motor de Auto-Layout 2D para Diagramas Unifilares Industriales.
 *
 * Transforma un `ArbolUnifilar` en coordenadas vectoriales determinísticas listas
 * para ser renderizadas en un lienzo SVG o Canvas, respetando la jerarquía electrotécnica.
 */
export function calcularLayoutUnifilar(
  arbol: ArbolUnifilar,
  opciones?: OpcionesLayout,
): LayoutUnifilar2D {
  const espaciadoHorizontal = opciones?.espaciadoHorizontalMinimo ?? 140
  const deltaY = opciones?.espaciadoVerticalNivel ?? 120
  const padding = opciones?.paddingCanvas ?? 60

  if (!arbol.raices || arbol.raices.length === 0) {
    return {
      viewBox: { xMin: 0, yMin: 0, ancho: 800, alto: 500 },
      nodos: [],
      enlaces: [],
    }
  }

  const raicesConMetricas: NodoConMetricas[] = []

  for (const raiz of arbol.raices) {
    const { nodoConMetricas } = calcularAnchosSubarbol(raiz, espaciadoHorizontal)
    raicesConMetricas.push(nodoConMetricas)
  }

  let cursorRaizX = padding
  for (const raizM of raicesConMetricas) {
    posicionarNodos(raizM, cursorRaizX, null, deltaY)
    cursorRaizX += raizM.anchoSubarbol
  }

  const nodos: NodoLayout2D[] = []
  const enlaces: EnlaceLayout2D[] = []

  for (const raizM of raicesConMetricas) {
    aplanarNodos(raizM, nodos, enlaces)
  }

  // Calcular límites de la caja envolvente (Bounding Box)
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity

  for (const nodo of nodos) {
    const medioAncho = Math.round(nodo.dimensiones.ancho / 2)
    const medioAlto = Math.round(nodo.dimensiones.alto / 2)

    minX = Math.min(minX, nodo.posicion.x - medioAncho)
    maxX = Math.max(maxX, nodo.posicion.x + medioAncho)
    minY = Math.min(minY, nodo.posicion.y - medioAlto)
    maxY = Math.max(maxY, nodo.posicion.y + medioAlto)

    if (nodo.barra) {
      minX = Math.min(minX, nodo.barra.xInicio)
      maxX = Math.max(maxX, nodo.barra.xFin)
      maxY = Math.max(maxY, nodo.barra.y + 10)
    }
  }

  const xMin = Math.max(0, Math.floor(minX - padding))
  const yMin = Math.max(0, Math.floor(minY - padding / 2))
  const anchoCalculado = Math.ceil(maxX - xMin + padding)
  const altoCalculado = Math.ceil(maxY - yMin + padding)

  return {
    viewBox: {
      xMin,
      yMin,
      ancho: Math.max(800, anchoCalculado),
      alto: Math.max(500, altoCalculado),
    },
    nodos,
    enlaces,
  }
}
