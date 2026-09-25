/**
 * Deriva el árbol real de la topología unifilar a partir de la lista plana de `NodoUnifilar`
 * (el backend no expone la jerarquía anidada: la publica plana con `parent_id`, ver
 * `core/schemas/plantaUnifilar.ts`) y le cuelga los dispositivos por `nodo_unifilar_id`.
 *
 * Vive acá y no dentro de un componente porque es lógica de dominio, no de presentación: mientras
 * estuvo embebida en `SelectorJerarquicoDispositivo.vue` no se pudo testear en aislamiento, y así
 * pasó desapercibido que la UI solo agrupaba por el `nodo_unifilar_id` directo de cada dispositivo
 * —nunca subía por `parent_id`—, dejando los nodos intermedios (transformador, acometida) fuera
 * del árbol y por lo tanto imposibles de seleccionar, aunque el backend sí calcula su agregado.
 */
import type { Dispositivo } from '@/core/types/dispositivo'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'

export interface NodoArbol {
  nodo: NodoUnifilar
  hijos: NodoArbol[]
  /** Dispositivos que cuelgan directamente de este nodo (no incluye los de sus hijos). */
  dispositivos: Dispositivo[]
}

export interface ArbolUnifilar {
  raices: NodoArbol[]
  /**
   * Dispositivos sin nodo resoluble: `nodo_unifilar_id` nulo, o apuntando a un nodo que no está
   * en esta jerarquía (caso real con cuentas multi-planta, donde el catálogo trae equipos de
   * plantas cuya jerarquía no es la cargada).
   */
  huerfanos: Dispositivo[]
}

/**
 * Construye el árbol. Es tolerante a datos inconsistentes a propósito: el backend expone
 * `topologia_valida` justamente porque un árbol inválido es posible, así que un padre colgante no
 * hace desaparecer al nodo (se trata como raíz) y un ciclo no cuelga el render (guarda de
 * visitados). Los hijos salen ordenados por `NodoUnifilar.orden`.
 */
export function construirArbolUnifilar(
  nodos: NodoUnifilar[],
  dispositivos: Dispositivo[],
): ArbolUnifilar {
  const idsConocidos = new Set(nodos.map((n) => n.id))

  const dispositivosPorNodo = new Map<string, Dispositivo[]>()
  const huerfanos: Dispositivo[] = []
  for (const dispositivo of dispositivos) {
    const nodoId = dispositivo.nodo_unifilar_id
    if (!nodoId || !idsConocidos.has(nodoId)) {
      huerfanos.push(dispositivo)
      continue
    }
    const lista = dispositivosPorNodo.get(nodoId) ?? []
    lista.push(dispositivo)
    dispositivosPorNodo.set(nodoId, lista)
  }

  const hijosPorPadre = new Map<string, NodoUnifilar[]>()
  const nodosRaiz: NodoUnifilar[] = []
  for (const nodo of nodos) {
    const padreId = nodo.parent_id
    if (!padreId || !idsConocidos.has(padreId)) {
      nodosRaiz.push(nodo)
      continue
    }
    const hermanos = hijosPorPadre.get(padreId) ?? []
    hermanos.push(nodo)
    hijosPorPadre.set(padreId, hermanos)
  }

  const visitados = new Set<string>()

  function construirRama(nodo: NodoUnifilar): NodoArbol {
    visitados.add(nodo.id)
    const hijos = (hijosPorPadre.get(nodo.id) ?? [])
      .filter((hijo) => !visitados.has(hijo.id))
      .sort((a, b) => a.orden - b.orden)
      .map(construirRama)
    return { nodo, hijos, dispositivos: dispositivosPorNodo.get(nodo.id) ?? [] }
  }

  const raices = nodosRaiz.sort((a, b) => a.orden - b.orden).map(construirRama)

  // Un ciclo puro (A→B→A) no tiene raíz, así que ninguno de sus nodos se alcanza desde arriba.
  // Antes que perderlos en silencio, el primero en `orden` se promueve a raíz; la guarda de
  // visitados corta la recursión al cerrarse el ciclo.
  for (const nodo of [...nodos].sort((a, b) => a.orden - b.orden)) {
    if (!visitados.has(nodo.id)) raices.push(construirRama(nodo))
  }

  return { raices, huerfanos }
}

/** True si el nodo de la rama, alguno de sus descendientes o alguno de sus dispositivos está seleccionado. */
export function ramaContieneSeleccion(
  rama: NodoArbol,
  dispositivoId: string | null,
  nodoId: string | null,
): boolean {
  if (nodoId && rama.nodo.id === nodoId) return true
  if (dispositivoId && rama.dispositivos.some((d) => d.id === dispositivoId)) return true
  return rama.hijos.some((hijo) => ramaContieneSeleccion(hijo, dispositivoId, nodoId))
}

/** Busca el nodo de MT más cercano a la acometida en el árbol unifilar. */
export function obtenerNodoMTCercaAcometida(arbol: ArbolUnifilar): NodoUnifilar | null {
  let nodoMT: NodoUnifilar | null = null

  function buscar(rama: NodoArbol): void {
    // Primera vez que encontramos un MT, es el más cercano a la acometida
    if (!nodoMT && rama.nodo.nivel_tension === 'MT') {
      nodoMT = rama.nodo
      return
    }
    // Si ya encontramos MT, no buscar más (es el más cercano)
    if (nodoMT) return
    // Seguir buscando en los hijos
    for (const hijo of rama.hijos) {
      buscar(hijo)
      if (nodoMT) return
    }
  }

  for (const raiz of arbol.raices) {
    buscar(raiz)
    if (nodoMT) return nodoMT
  }

  return nodoMT
}
