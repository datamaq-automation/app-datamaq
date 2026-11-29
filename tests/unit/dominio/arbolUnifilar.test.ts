import { describe, expect, it } from 'vitest'

import type { Dispositivo } from '@/core/types/dispositivo'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import {
  construirArbolUnifilar,
  ramaContieneSeleccion,
} from '@/features/telemetria/dominio/arbolUnifilar'
import { dispositivoValido } from '../../fixtures'

function nodo(
  id: string,
  parent_id: string | null,
  tipo: NodoUnifilar['tipo'],
  orden = 0,
): NodoUnifilar {
  return {
    id,
    parent_id,
    nombre: id,
    tipo,
    nivel_tension: 'BT',
    device_id: null,
    es_virtual: parent_id === null || tipo === 'transformador',
    orden,
  }
}

function dispositivo(id: string, nodo_unifilar_id: string | null): Dispositivo {
  return { ...dispositivoValido, id, nombre: id, nodo_unifilar_id }
}

/** Topología real de la planta Planta Alfa que destapó el bug: los trafos son virtuales, sin medidor. */
const topologiaPlantaAlfa: NodoUnifilar[] = [
  nodo('acometida', null, 'acometida', 0),
  nodo('trafo-arriba', 'acometida', 'transformador', 1),
  nodo('trafo-abajo', 'acometida', 'transformador', 2),
  nodo('tgbt-arriba', 'trafo-arriba', 'tgbt', 1),
  nodo('tgbt-abajo', 'trafo-abajo', 'tgbt', 1),
]
const medidoresPlantaAlfa: Dispositivo[] = [
  dispositivo('dev-arriba', 'tgbt-arriba'),
  dispositivo('dev-abajo', 'tgbt-abajo'),
]

describe('features/telemetria/dominio/arbolUnifilar', () => {
  describe('construirArbolUnifilar', () => {
    it('incluye los nodos intermedios aunque ningún dispositivo los referencie directamente', () => {
      // Regresión: la UI agrupaba solo por el nodo_unifilar_id directo de cada dispositivo, así que
      // acometida y transformadores (sin medidor propio) nunca aparecían y no se podían seleccionar.
      const { raices } = construirArbolUnifilar(topologiaPlantaAlfa, medidoresPlantaAlfa)

      expect(raices).toHaveLength(1)
      const acometida = raices[0]!
      expect(acometida.nodo.id).toBe('acometida')
      expect(acometida.dispositivos).toEqual([])
      expect(acometida.hijos.map((h) => h.nodo.id)).toEqual(['trafo-arriba', 'trafo-abajo'])
      expect(acometida.hijos[0]!.dispositivos).toEqual([])
      expect(acometida.hijos[0]!.hijos[0]!.nodo.id).toBe('tgbt-arriba')
    })

    it('cuelga cada dispositivo de su nodo por nodo_unifilar_id', () => {
      const { raices, huerfanos } = construirArbolUnifilar(topologiaPlantaAlfa, medidoresPlantaAlfa)

      const tgbtArriba = raices[0]!.hijos[0]!.hijos[0]!
      const tgbtAbajo = raices[0]!.hijos[1]!.hijos[0]!
      expect(tgbtArriba.dispositivos.map((d) => d.id)).toEqual(['dev-arriba'])
      expect(tgbtAbajo.dispositivos.map((d) => d.id)).toEqual(['dev-abajo'])
      expect(huerfanos).toEqual([])
    })

    it('ordena raíces y hermanos por `orden`, no por el orden de llegada', () => {
      const desordenados = [
        nodo('c', 'raiz', 'carga', 3),
        nodo('a', 'raiz', 'carga', 1),
        nodo('raiz', null, 'acometida', 0),
        nodo('b', 'raiz', 'carga', 2),
      ]

      const { raices } = construirArbolUnifilar(desordenados, [])

      expect(raices[0]!.hijos.map((h) => h.nodo.id)).toEqual(['a', 'b', 'c'])
    })

    it('manda a huérfanos los dispositivos con nodo nulo o de otra jerarquía', () => {
      const otros = [
        dispositivo('sin-nodo', null),
        dispositivo('de-otra-planta', 'nodo-de-otra-planta'),
      ]

      const { raices, huerfanos } = construirArbolUnifilar(topologiaPlantaAlfa, [
        ...medidoresPlantaAlfa,
        ...otros,
      ])

      expect(huerfanos.map((d) => d.id)).toEqual(['sin-nodo', 'de-otra-planta'])
      const todosEnArbol = raices.flatMap((r) => [
        ...r.dispositivos,
        ...r.hijos.flatMap((h) => [...h.dispositivos, ...h.hijos.flatMap((n) => n.dispositivos)]),
      ])
      expect(todosEnArbol.map((d) => d.id)).not.toContain('sin-nodo')
      expect(todosEnArbol.map((d) => d.id)).not.toContain('de-otra-planta')
    })

    it('trata como raíz a un nodo cuyo padre no está en la lista, en vez de perderlo', () => {
      const conPadreColgante = [
        nodo('raiz', null, 'acometida', 0),
        nodo('huerfano-de-padre', 'padre-inexistente', 'tgbt', 5),
      ]

      const { raices } = construirArbolUnifilar(conPadreColgante, [])

      expect(raices.map((r) => r.nodo.id)).toEqual(['raiz', 'huerfano-de-padre'])
    })

    it('no cuelga ni pierde nodos ante un ciclo en parent_id', () => {
      const ciclo = [nodo('a', 'b', 'tgbt', 1), nodo('b', 'a', 'tgbt', 2)]

      const { raices } = construirArbolUnifilar(ciclo, [])

      // Sin raíz legítima, el primero en `orden` se promueve; el otro queda como su hijo y la
      // guarda de visitados corta la recursión antes de volver a `a`.
      expect(raices).toHaveLength(1)
      expect(raices[0]!.nodo.id).toBe('a')
      expect(raices[0]!.hijos.map((h) => h.nodo.id)).toEqual(['b'])
      expect(raices[0]!.hijos[0]!.hijos).toEqual([])
    })

    it('devuelve árbol vacío y todos los dispositivos como huérfanos si no hay nodos', () => {
      const { raices, huerfanos } = construirArbolUnifilar([], medidoresPlantaAlfa)

      expect(raices).toEqual([])
      expect(huerfanos).toHaveLength(2)
    })
  })

  describe('ramaContieneSeleccion', () => {
    const acometida = construirArbolUnifilar(topologiaPlantaAlfa, medidoresPlantaAlfa).raices[0]!

    it('detecta un dispositivo seleccionado en cualquier profundidad', () => {
      expect(ramaContieneSeleccion(acometida, 'dev-abajo', null)).toBe(true)
      expect(ramaContieneSeleccion(acometida.hijos[0]!, 'dev-abajo', null)).toBe(false)
    })

    it('detecta un nodo seleccionado, sea la propia rama o un descendiente', () => {
      expect(ramaContieneSeleccion(acometida, null, 'acometida')).toBe(true)
      expect(ramaContieneSeleccion(acometida, null, 'tgbt-arriba')).toBe(true)
      expect(ramaContieneSeleccion(acometida.hijos[1]!, null, 'tgbt-arriba')).toBe(false)
    })

    it('sin selección devuelve false', () => {
      expect(ramaContieneSeleccion(acometida, null, null)).toBe(false)
    })
  })
})
