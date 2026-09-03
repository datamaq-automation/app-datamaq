/**
 * Tests de caracterización de `stores/unifilar.ts`.
 *
 * Fijan el comportamiento ACTUAL del store antes de refactorizarlo (extraer la fixture de
 * planta, mover los cálculos electrotécnicos a la capa de dominio y sacar la construcción de
 * texto de presentación). No documentan el comportamiento deseado, sino el vigente: si alguno
 * falla durante el refactor, es una regresión.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { useUnifilarStore } from '@/features/telemetria/stores/unifilar'
import { dispositivoValido, lecturaInstantanea, telemetriaLatest } from '../fixtures'

function prepararDispositivoSeleccionado(): void {
  const dispositivos = useDispositivosStore()
  dispositivos.catalogo = [dispositivoValido]
  dispositivos.seleccionadoId = dispositivoValido.id
}

function prepararTelemetria(potenciaW: number | null, reactivaVar: number | null): void {
  const telemetria = useTelemetriaStore()
  telemetria.ultima = {
    ...telemetriaLatest,
    instantanea: {
      ...lecturaInstantanea,
      potencia_activa_total_W: potenciaW,
      potencia_reactiva_total_VAR: reactivaVar,
    },
  }
}

describe('features/telemetria/stores/unifilar (caracterización)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  describe('topología semilla', () => {
    it('arranca con la planta y los 4 alimentadores hardcodeados', () => {
      const store = useUnifilarStore()
      expect(store.topologia.nombre_planta).toBe('Planta Industrial Garín')
      expect(store.topologia.trafo.potencia_kVA).toBe(1000)
      expect(store.topologia.tgbt.corriente_barra_A).toBe(1600)
      expect(store.topologia.alimentadores).toHaveLength(4)
      expect(store.topologia.alimentadores.map((a) => a.tag)).toEqual(['Q01', 'Q02', 'Q03', 'Q04'])
    })

    it('modo de visualización por defecto es potencia y no hay nodo seleccionado', () => {
      const store = useUnifilarStore()
      expect(store.modoVisualizacion).toBe('potencia')
      expect(store.nodoSeleccionadoId).toBeNull()
      expect(store.nodoSeleccionado).toBeNull()
    })
  })

  describe('asociación dispositivo ↔ alimentador', () => {
    it('sin dispositivo seleccionado, ningún alimentador queda asociado', () => {
      const store = useUnifilarStore()
      expect(store.alimentadoresConTelemetria.every((a) => a.dispositivo_asociado === null)).toBe(
        true,
      )
      expect(store.alimentadoresConTelemetria.every((a) => a.telemetria_en_vivo === null)).toBe(
        true,
      )
    })

    it('con dispositivo seleccionado, se asocia por defecto SOLO al primer alimentador', () => {
      prepararDispositivoSeleccionado()
      prepararTelemetria(1000, 100)
      const store = useUnifilarStore()

      const [primero, segundo] = store.alimentadoresConTelemetria
      expect(primero?.dispositivo_asociado?.id).toBe(dispositivoValido.id)
      expect(primero?.telemetria_en_vivo).not.toBeNull()
      expect(segundo?.dispositivo_asociado).toBeNull()
      expect(segundo?.telemetria_en_vivo).toBeNull()
    })

    it('si un alimentador tiene device_uid coincidente, se asocia por uid además del índice 0', () => {
      prepararDispositivoSeleccionado()
      prepararTelemetria(1000, 100)
      const store = useUnifilarStore()
      store.asociarDispositivoAlimentador('alim-03', dispositivoValido.device_uid)

      const tercero = store.alimentadoresConTelemetria.find((a) => a.id === 'alim-03')
      expect(tercero?.dispositivo_asociado?.id).toBe(dispositivoValido.id)
    })
  })

  describe('agregación de potencia de planta', () => {
    it('suma la potencia de los alimentadores asociados con interruptor cerrado', () => {
      prepararDispositivoSeleccionado()
      prepararTelemetria(8000, 6000)
      const store = useUnifilarStore()

      expect(store.potenciaActivaTotalPlantaW).toBe(8000)
      expect(store.potenciaReactivaTotalPlantaVAR).toBe(6000)
    })

    it('excluye del total los alimentadores con interruptor abierto', () => {
      prepararDispositivoSeleccionado()
      prepararTelemetria(8000, 6000)
      const store = useUnifilarStore()
      store.alternarEstadoInterruptorAlimentador('alim-01')

      expect(store.potenciaActivaTotalPlantaW).toBe(0)
      expect(store.potenciaReactivaTotalPlantaVAR).toBe(0)
    })

    it('trata como 0 la potencia nula de un alimentador asociado', () => {
      prepararDispositivoSeleccionado()
      prepararTelemetria(null, null)
      const store = useUnifilarStore()

      expect(store.potenciaActivaTotalPlantaW).toBe(0)
      expect(store.potenciaReactivaTotalPlantaVAR).toBe(0)
    })

    it('calcula la potencia aparente como raíz de P² + Q² (triángulo 6-8-10)', () => {
      prepararDispositivoSeleccionado()
      prepararTelemetria(8000, 6000)
      const store = useUnifilarStore()

      expect(store.potenciaAparenteTotalPlantaVA).toBeCloseTo(10000, 6)
    })
  })

  describe('carga de trafo y de barra', () => {
    it('carga del trafo = S(kVA) / potencia nominal (kVA) × 100', () => {
      prepararDispositivoSeleccionado()
      prepararTelemetria(8000, 6000) // S = 10 kVA sobre un trafo de 1000 kVA
      const store = useUnifilarStore()

      expect(store.cargaTrafoPorcentaje).toBeCloseTo(1.0, 6)
    })

    it('carga de barra = S / (√3 · V) sobre la corriente nominal de barra', () => {
      prepararDispositivoSeleccionado()
      prepararTelemetria(8000, 6000) // S = 10 000 VA
      const store = useUnifilarStore()

      const esperado = (10000 / (Math.sqrt(3) * 380) / 1600) * 100
      expect(store.cargaBarraPorcentaje).toBeCloseTo(esperado, 6)
    })

    it('devuelve 0 si la potencia nominal del trafo no es válida', () => {
      const store = useUnifilarStore()
      store.topologia.trafo.potencia_kVA = 0
      expect(store.cargaTrafoPorcentaje).toBe(0)
    })

    it('devuelve 0 si la corriente de barra no es válida', () => {
      const store = useUnifilarStore()
      store.topologia.tgbt.corriente_barra_A = 0
      expect(store.cargaBarraPorcentaje).toBe(0)
    })
  })

  describe('payload de nodoSeleccionado (contrato con el drawer de detalle)', () => {
    it('acometida devuelve tipo, título, subtítulo y 4 datos fijos', () => {
      const store = useUnifilarStore()
      store.seleccionarNodo('acometida')

      expect(store.nodoSeleccionado?.tipo).toBe('acometida')
      expect(store.nodoSeleccionado?.titulo).toBe('Acometida Media Tensión (13.2 kV)')
      expect(store.nodoSeleccionado?.datos).toHaveLength(4)
    })

    it('trafo sin demanda muestra solo los 5 datos de placa', () => {
      const store = useUnifilarStore()
      store.seleccionarNodo('trafo')

      expect(store.nodoSeleccionado?.tipo).toBe('transformador')
      expect(store.nodoSeleccionado?.titulo).toBe('Transformador Principal TR-01')
      expect(store.nodoSeleccionado?.datos).toHaveLength(5)
    })

    it('trafo con demanda agrega carga estimada y demanda aparente', () => {
      prepararDispositivoSeleccionado()
      prepararTelemetria(8000, 6000)
      const store = useUnifilarStore()
      store.seleccionarNodo('trafo')

      const datos = store.nodoSeleccionado?.datos ?? []
      expect(datos).toHaveLength(7)
      expect(datos.find((d) => d.etiqueta === 'Carga Estimada Trafo')?.valor).toBe('1.0%')
      expect(datos.find((d) => d.etiqueta === 'Demanda Aparente Total')?.valor).toBe('10.0 kVA')
    })

    it('tgbt sin demanda muestra solo los 4 datos de placa', () => {
      const store = useUnifilarStore()
      store.seleccionarNodo('tgbt')

      expect(store.nodoSeleccionado?.tipo).toBe('tgbt')
      expect(store.nodoSeleccionado?.datos).toHaveLength(4)
    })

    it('tgbt con demanda agrega demanda activa y carga de barra', () => {
      prepararDispositivoSeleccionado()
      prepararTelemetria(8000, 6000)
      const store = useUnifilarStore()
      store.seleccionarNodo('tgbt')

      const datos = store.nodoSeleccionado?.datos ?? []
      expect(datos).toHaveLength(6)
      expect(datos.find((d) => d.etiqueta === 'Demanda Activa Total')?.valor).toBe('8.0 kW')
    })

    it('capacitor devuelve su placa y el estado de maniobra en texto', () => {
      const store = useUnifilarStore()
      store.seleccionarNodo('capacitor')

      expect(store.nodoSeleccionado?.tipo).toBe('capacitor')
      expect(store.nodoSeleccionado?.titulo).toBe('Banco de Capacitores Q-CAP')
      expect(
        store.nodoSeleccionado?.datos.find((d) => d.etiqueta === 'Estado Maniobra')?.valor,
      ).toBe('Conectado / En Servicio')
    })

    it('alimentador devuelve tipo seccional con el alimentador embebido y 5 datos', () => {
      const store = useUnifilarStore()
      store.seleccionarNodo('alim-02')

      const nodo = store.nodoSeleccionado
      expect(nodo?.tipo).toBe('seccional')
      expect(nodo?.titulo).toBe('Q02 — TS-COMP (Sala de Compresores)')
      expect(nodo?.subtitulo).toBe('Tablero Seccional Compresores')
      expect(nodo?.datos).toHaveLength(5)
      expect(nodo && 'alimentador' in nodo ? nodo.alimentador?.id : null).toBe('alim-02')
    })

    it('un id desconocido devuelve null', () => {
      const store = useUnifilarStore()
      store.seleccionarNodo('inexistente')
      expect(store.nodoSeleccionado).toBeNull()
    })
  })

  describe('acciones', () => {
    it('seleccionarNodo(null) limpia la selección', () => {
      const store = useUnifilarStore()
      store.seleccionarNodo('trafo')
      store.seleccionarNodo(null)
      expect(store.nodoSeleccionadoId).toBeNull()
      expect(store.nodoSeleccionado).toBeNull()
    })

    it('setModoVisualizacion cambia el modo', () => {
      const store = useUnifilarStore()
      store.setModoVisualizacion('calidad')
      expect(store.modoVisualizacion).toBe('calidad')
    })

    it('alternarEstadoInterruptorAlimentador conmuta cerrado ↔ abierto', () => {
      const store = useUnifilarStore()
      store.alternarEstadoInterruptorAlimentador('alim-01')
      expect(store.topologia.alimentadores[0]?.estado_interruptor).toBe('abierto')
      store.alternarEstadoInterruptorAlimentador('alim-01')
      expect(store.topologia.alimentadores[0]?.estado_interruptor).toBe('cerrado')
    })

    it('las acciones sobre un id inexistente no rompen ni mutan nada', () => {
      const store = useUnifilarStore()
      store.alternarEstadoInterruptorAlimentador('no-existe')
      store.asociarDispositivoAlimentador('no-existe', 'aa:bb')
      expect(store.topologia.alimentadores.every((a) => a.estado_interruptor === 'cerrado')).toBe(
        true,
      )
      expect(store.topologia.alimentadores.every((a) => a.device_uid === null)).toBe(true)
    })
  })
})
