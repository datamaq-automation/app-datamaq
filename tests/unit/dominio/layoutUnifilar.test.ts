import { describe, expect, it } from 'vitest'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { construirArbolUnifilar } from '@/features/telemetria/dominio/arbolUnifilar'
import { calcularLayoutUnifilar } from '@/features/unifilar/dominio/layoutUnifilar'
import { dispositivoValido } from '../../fixtures'

function crearNodo(
  id: string,
  parent_id: string | null,
  tipo: NodoUnifilar['tipo'],
  orden = 0,
  device_id: string | null = null,
  extras: Partial<NodoUnifilar> = {},
): NodoUnifilar {
  return {
    id,
    parent_id,
    nombre: `Nodo ${id}`,
    tipo,
    device_id,
    es_virtual: device_id === null,
    orden,
    ...extras,
  }
}

function crearDispositivo(id: string, nodo_unifilar_id: string): Dispositivo {
  return {
    ...dispositivoValido,
    id,
    nombre: `Medidor ${id}`,
    nodo_unifilar_id,
  }
}

describe('calcularLayoutUnifilar (Dominio Auto-Layout 2D)', () => {
  it('retorna layout vacío con viewBox por defecto si el árbol no tiene nodos', () => {
    const arbol = construirArbolUnifilar([], [])
    const layout = calcularLayoutUnifilar(arbol)

    expect(layout.nodos).toEqual([])
    expect(layout.enlaces).toEqual([])
    expect(layout.viewBox.ancho).toBeGreaterThan(0)
    expect(layout.viewBox.alto).toBeGreaterThan(0)
  })

  it('posiciona correctamente una instalación simple de 1 nodo (Acometida)', () => {
    const nodos = [crearNodo('acometida', null, 'acometida', 0, 'dev-1')]
    const dispositivos = [crearDispositivo('dev-1', 'acometida')]
    const arbol = construirArbolUnifilar(nodos, dispositivos)

    const layout = calcularLayoutUnifilar(arbol)

    expect(layout.nodos).toHaveLength(1)
    const nodoAcometida = layout.nodos[0]!
    expect(nodoAcometida.id).toBe('acometida')
    expect(nodoAcometida.tipo).toBe('acometida')
    expect(nodoAcometida.posicion.x).toBeGreaterThan(0)
    expect(nodoAcometida.posicion.y).toBeGreaterThan(0)
    expect(layout.enlaces).toHaveLength(0)
  })

  it('calcula niveles verticales (Y) crecientes según jerarquía (Acometida -> Trafo -> TGBT -> Carga)', () => {
    const nodos = [
      crearNodo('acometida', null, 'acometida', 0),
      crearNodo('trafo-1', 'acometida', 'transformador', 1),
      crearNodo('tgbt-1', 'trafo-1', 'tgbt', 2),
      crearNodo('carga-1', 'tgbt-1', 'carga', 3, 'dev-carga'),
    ]
    const dispositivos = [crearDispositivo('dev-carga', 'carga-1')]
    const arbol = construirArbolUnifilar(nodos, dispositivos)

    const layout = calcularLayoutUnifilar(arbol)

    expect(layout.nodos).toHaveLength(4)
    const posAcometida = layout.nodos.find((n) => n.id === 'acometida')!.posicion
    const posTrafo = layout.nodos.find((n) => n.id === 'trafo-1')!.posicion
    const posTgbt = layout.nodos.find((n) => n.id === 'tgbt-1')!.posicion
    const posCarga = layout.nodos.find((n) => n.id === 'carga-1')!.posicion

    // Los niveles de tensión y jerarquía deben descender en Y (top-down)
    expect(posAcometida.y).toBeLessThan(posTrafo.y)
    expect(posTrafo.y).toBeLessThan(posTgbt.y)
    expect(posTgbt.y).toBeLessThan(posCarga.y)
  })

  it('distribuye ramas hermanas en coordenadas X distintas y centradas respecto al padre', () => {
    // Topología multi-trafo tipo Planta Beta (Acometida -> 2 Trafos -> 2 TGBTs)
    const nodos = [
      crearNodo('acometida', null, 'acometida', 0),
      crearNodo('trafo-1', 'acometida', 'transformador', 1),
      crearNodo('trafo-2', 'acometida', 'transformador', 2),
      crearNodo('tgbt-1', 'trafo-1', 'tgbt', 1),
      crearNodo('tgbt-2', 'trafo-2', 'tgbt', 2),
    ]
    const arbol = construirArbolUnifilar(nodos, [])
    const layout = calcularLayoutUnifilar(arbol)

    const nTrafo1 = layout.nodos.find((n) => n.id === 'trafo-1')!
    const nTrafo2 = layout.nodos.find((n) => n.id === 'trafo-2')!
    const nAcometida = layout.nodos.find((n) => n.id === 'acometida')!

    // Trafos deben estar separados horizontalmente
    expect(nTrafo1.posicion.x).toBeLessThan(nTrafo2.posicion.x)
    // Acometida debe quedar centrada entre ambas ramas
    const centroTrafos = (nTrafo1.posicion.x + nTrafo2.posicion.x) / 2
    expect(nAcometida.posicion.x).toBeCloseTo(centroTrafos, 0)
  })

  it('genera enlaces ortogonales con path SVG válido para conectar padre e hijo', () => {
    const nodos = [
      crearNodo('acometida', null, 'acometida', 0),
      crearNodo('trafo-1', 'acometida', 'transformador', 1),
      crearNodo('trafo-2', 'acometida', 'transformador', 2),
    ]
    const arbol = construirArbolUnifilar(nodos, [])
    const layout = calcularLayoutUnifilar(arbol)

    expect(layout.enlaces).toHaveLength(2)
    const enlace1 = layout.enlaces.find(
      (e) => e.origenId === 'acometida' && e.destinoId === 'trafo-1',
    )!
    expect(enlace1).toBeDefined()
    expect(enlace1.pathD).toMatch(/^M \d+(\.\d+)? \d+(\.\d+)?/)
    expect(enlace1.pathD).toContain('L')
  })

  it('calcula la barra colectora de un TGBT con ancho proporcional a sus alimentadores', () => {
    const nodos = [
      crearNodo('tgbt-1', null, 'tgbt', 0),
      crearNodo('alim-1', 'tgbt-1', 'seccional', 1),
      crearNodo('alim-2', 'tgbt-1', 'seccional', 2),
      crearNodo('alim-3', 'tgbt-1', 'seccional', 3),
    ]
    const arbol = construirArbolUnifilar(nodos, [])
    const layout = calcularLayoutUnifilar(arbol)

    const nTgbt = layout.nodos.find((n) => n.id === 'tgbt-1')!
    expect(nTgbt.barra).toBeDefined()
    expect(nTgbt.barra!.xFin).toBeGreaterThan(nTgbt.barra!.xInicio)

    const alim1 = layout.nodos.find((n) => n.id === 'alim-1')!
    const alim3 = layout.nodos.find((n) => n.id === 'alim-3')!
    // La barra debe contener a los alimentadores extremos
    expect(nTgbt.barra!.xInicio).toBeLessThanOrEqual(alim1.posicion.x)
    expect(nTgbt.barra!.xFin).toBeGreaterThanOrEqual(alim3.posicion.x)
  })

  it('respeta las coordenadas fijas del backend si están presentes (estrategia híbrida)', () => {
    const nodos = [
      crearNodo('acometida', null, 'acometida', 0, null, {
        coordenadas: { x: 250, y: 50, ancho: 300, orientacion: 'horizontal' },
      }),
      crearNodo('trafo-1', 'acometida', 'transformador', 1, null, {
        es_pasante: true,
        coordenadas: { x: 150, y: 150, ancho: null, orientacion: null },
      }),
      crearNodo('tgbt-1', 'trafo-1', 'tgbt', 1, 'dev-1', {
        coordenadas: { x: 150, y: 260, ancho: 160, orientacion: 'horizontal' },
      }),
    ]
    const arbol = construirArbolUnifilar(nodos, [])
    const layout = calcularLayoutUnifilar(arbol)

    const nAcometida = layout.nodos.find((n) => n.id === 'acometida')!
    expect(nAcometida.posicion.x).toBe(250)
    expect(nAcometida.posicion.y).toBe(50)
    expect(nAcometida.dimensiones.ancho).toBe(300)
    expect(nAcometida.barra).toBeDefined()
    expect(nAcometida.barra!.xInicio).toBe(100)
    expect(nAcometida.barra!.xFin).toBe(400)

    const nTrafo = layout.nodos.find((n) => n.id === 'trafo-1')!
    expect(nTrafo.posicion.x).toBe(150)
    expect(nTrafo.posicion.y).toBe(150)
    expect(nTrafo.es_pasante).toBe(true)

    const nTgbt = layout.nodos.find((n) => n.id === 'tgbt-1')!
    expect(nTgbt.posicion.x).toBe(150)
    expect(nTgbt.posicion.y).toBe(260)
  })

  it('preserva metadatos_placa e interruptor_cabecera en NodoLayout2D', () => {
    const nodos = [
      crearNodo('tgbt-1', null, 'tgbt', 0, 'dev-1', {
        metadatos_placa: { corriente_barra_a: 1600 },
        interruptor_cabecera: { tag: 'Q0-USINA', tipo: 'ACB', in_a: 1600, estado: 'cerrado' },
      }),
    ]
    const arbol = construirArbolUnifilar(nodos, [])
    const layout = calcularLayoutUnifilar(arbol)

    const nTgbt = layout.nodos.find((n) => n.id === 'tgbt-1')!
    expect(nTgbt.metadatos_placa).toEqual({ corriente_barra_a: 1600 })
    expect(nTgbt.interruptor_cabecera?.tag).toBe('Q0-USINA')
  })
})
