import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import AlertaItem from '@/features/telemetria/components/AlertaItem.vue'
import NavegacionVentanaTemporal from '@/features/telemetria/components/NavegacionVentanaTemporal.vue'
import PhaseReadingsTable from '@/features/telemetria/components/PhaseReadingsTable.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import SelectorPlanta from '@/features/telemetria/components/SelectorPlanta.vue'
import VoltageGaugesCard from '@/features/telemetria/components/VoltageGaugesCard.vue'
import type { Alerta } from '@/core/types/alerta'
import type { NodoResumen } from '@/core/types/plantaUnifilar'
import { lecturaInstantanea, plantaValida } from '../../../fixtures'

describe('Ergonomía de Interacción y Accesibilidad (ISO 9241-210 / 220 / Issue #75)', () => {
  describe('A. Affordance No Cromática para Fases Eléctricas', () => {
    it('PhaseReadingsTable renderiza glifos explícitos [R / L1], [S / L2], [T / L3] y [N] en modo normal', () => {
      const wrapper = mount(PhaseReadingsTable, {
        props: {
          instantanea: lecturaInstantanea,
          fasesConTi: 'R,S,T',
        },
      })

      expect(wrapper.get('[data-test="glifo-fase-R"]').text()).toBe('[R / L1]')
      expect(wrapper.get('[data-test="glifo-fase-S"]').text()).toBe('[S / L2]')
      expect(wrapper.get('[data-test="glifo-fase-T"]').text()).toBe('[T / L3]')
      expect(wrapper.get('[data-test="glifo-fase-N"]').text()).toBe('[N]')
    })

    it('PhaseReadingsTable renderiza glifos compuestos [R-S / L1-L2], [S-T / L2-L3], [T-R / L3-L1] en modo línea', () => {
      const faseAgregada = {
        voltage_V: 7808.8,
        current_A: 12.3,
        net_active_power_W: 150000,
        net_reactive_power_VAR: -8200,
        net_apparent_power_VA: 150224,
        power_factor: 0.998,
        desbalance_tension_pct: 0.45,
      }

      const resumenLinea: NodoResumen = {
        planta_id: 'planta-1',
        nodo_id: 'node-subestacion-mt',
        es_virtual: true,
        dispositivos_ids: ['dev-1'],
        potencia_activa_total_w: 15234,
        potencia_reactiva_total_var: -820,
        potencia_aparente_total_va: 15256,
        factor_desplazamiento_total: 0.998,
        dispositivos_sin_dato: [],
        nivel_tension: 'MT',
        tension_nominal_V: 13200,
        tension_nominal_fase_V: 7621.02,
        magnitud_tension_canonica: 'LINEA',
        agregado_por_fase: {
          fase_r: faseAgregada,
          fase_s: faseAgregada,
          fase_t: faseAgregada,
          tension_linea_rs_V: 13525.2,
          tension_linea_st_V: 13490.0,
          tension_linea_tr_V: 13510.0,
        },
      }

      const wrapper = mount(PhaseReadingsTable, {
        props: {
          instantanea: lecturaInstantanea,
          fasesConTi: 'R,S,T',
          resumenNodo: resumenLinea,
        },
      })

      expect(wrapper.get('[data-test="glifo-fase-R"]').text()).toBe('[R-S / L1-L2]')
      expect(wrapper.get('[data-test="glifo-fase-S"]').text()).toBe('[S-T / L2-L3]')
      expect(wrapper.get('[data-test="glifo-fase-T"]').text()).toBe('[T-R / L3-L1]')
    })

    it('VoltageGaugesCard renderiza pastillas no cromáticas en cada reloj voltímetro', () => {
      const wrapper = mount(VoltageGaugesCard, {
        props: {
          instantanea: lecturaInstantanea,
          fasesConTi: 'R,S,T',
        },
      })

      expect(wrapper.get('[data-test="etiqueta-no-cromatica-r"]').text()).toBe('[R / L1]')
      expect(wrapper.get('[data-test="etiqueta-no-cromatica-s"]').text()).toBe('[S / L2]')
      expect(wrapper.get('[data-test="etiqueta-no-cromatica-t"]').text()).toBe('[T / L3]')
    })

    it('AlertaItem renderiza etiquetas textuales [R / L1], [S / L2], [T / L3] y [N] en badges', () => {
      const crearAlerta = (fase: string, mensaje: string): Alerta => ({
        id: 1,
        dispositivo_id: 'dev-1',
        tipo_alerta: 'SUBTENSION',
        severidad: 'CRITICA',
        mensaje,
        esta_resuelta: false,
        disparada_en: '2026-11-15T00:00:00.000Z',
        resuelta_en: null,
        fase,
      })

      const wrapperR = mount(AlertaItem, {
        props: { alerta: crearAlerta('R', 'Subtensión en Fase R detectada') },
      })
      expect(wrapperR.get('[data-test="badge-fase-R"]').text()).toBe('[R / L1]')

      const wrapperS = mount(AlertaItem, {
        props: { alerta: crearAlerta('S', 'Subtensión en Fase S detectada') },
      })
      expect(wrapperS.get('[data-test="badge-fase-S"]').text()).toBe('[S / L2]')

      const wrapperT = mount(AlertaItem, {
        props: { alerta: crearAlerta('T', 'Subtensión en Fase T detectada') },
      })
      expect(wrapperT.get('[data-test="badge-fase-T"]').text()).toBe('[T / L3]')

      const wrapperN = mount(AlertaItem, {
        props: { alerta: crearAlerta('N', 'Sobrecarga en Conductor Neutro') },
      })
      expect(wrapperN.get('[data-test="badge-fase-N"]').text()).toBe('[N]')
    })

    it('PowerChart incorpora identificadores no cromáticos [R / L1], [S / L2], [T / L3] y [3Φ] en botones de fase', () => {
      const wrapper = mount(PowerChart, {
        props: {
          lecturas: [{ ...lecturaInstantanea, origen: 'vivo' as const }],
          cargando: false,
        },
      })

      const textoBotones = wrapper.findAll('button').map((b) => b.text())
      expect(textoBotones.some((t) => t.includes('[3Φ]'))).toBe(true)
      expect(textoBotones.some((t) => t.includes('[R / L1]'))).toBe(true)
      expect(textoBotones.some((t) => t.includes('[S / L2]'))).toBe(true)
      expect(textoBotones.some((t) => t.includes('[T / L3]'))).toBe(true)
    })
  })

  describe('B. Touch Targets Industriales (ISO 9241-210 >=48x48 px)', () => {
    it('SelectorPlanta implementa altura y ancho táctil mínimo de 48px', () => {
      const wrapper = mount(SelectorPlanta, {
        props: {
          plantas: [plantaValida],
          plantaActivaId: plantaValida.id,
        },
      })

      const select = wrapper.get('select')
      expect(select.classes()).toContain('min-h-[48px]')
      expect(select.classes()).toContain('min-w-[48px]')
    })

    it('NavegacionVentanaTemporal cuenta con touch targets >=48px en controles de desplazamiento', () => {
      const wrapper = mount(NavegacionVentanaTemporal, {
        props: {
          hasta: new Date('2026-11-14T12:00:00.000Z'),
          rangoHoras: 24,
          datosDesde: new Date('2026-11-01T00:00:00.000Z'),
        },
      })

      const btnAnterior = wrapper.get('[data-test="btn-periodo-anterior"]')
      const btnSiguiente = wrapper.get('[data-test="btn-periodo-siguiente"]')
      const btnAhora = wrapper.get('[data-test="btn-volver-ahora"]')

      expect(btnAnterior.classes()).toContain('min-h-[48px]')
      expect(btnAnterior.classes()).toContain('min-w-[48px]')
      expect(btnSiguiente.classes()).toContain('min-h-[48px]')
      expect(btnSiguiente.classes()).toContain('min-w-[48px]')
      expect(btnAhora.classes()).toContain('min-h-[48px]')
      expect(btnAhora.classes()).toContain('min-w-[48px]')
    })

    it('PowerChart implementa touch target >=48px en exportar CSV, botones de rango y botones de fase', () => {
      const wrapper = mount(PowerChart, {
        props: {
          lecturas: [{ ...lecturaInstantanea, origen: 'vivo' as const }],
          cargando: false,
        },
      })

      const btnCsv = wrapper.get('[data-test="btn-exportar-csv"]')
      expect(btnCsv.classes()).toContain('min-h-[48px]')
      expect(btnCsv.classes()).toContain('min-w-[48px]')

      const btn1h = wrapper.get('[data-test="rango-1h"]')
      const btn8h = wrapper.get('[data-test="rango-8h"]')
      const btn24h = wrapper.get('[data-test="rango-24h"]')
      const btn7d = wrapper.get('[data-test="rango-7d"]')

      expect(btn1h.classes()).toContain('min-h-[48px]')
      expect(btn1h.classes()).toContain('min-w-[48px]')
      expect(btn8h.classes()).toContain('min-h-[48px]')
      expect(btn8h.classes()).toContain('min-w-[48px]')
      expect(btn24h.classes()).toContain('min-h-[48px]')
      expect(btn24h.classes()).toContain('min-w-[48px]')
      expect(btn7d.classes()).toContain('min-h-[48px]')
      expect(btn7d.classes()).toContain('min-w-[48px]')
    })
  })

  describe('C. Ergonomía de Visualización a Distancia y Tipografía Técnica (Fase 2)', () => {
    it('PhaseReadingsTable aplica tipografía font-mono y tabular-nums a métricas numéricas', () => {
      const wrapper = mount(PhaseReadingsTable, {
        props: {
          instantanea: lecturaInstantanea,
          fasesConTi: 'R,S,T',
        },
      })

      // Potencia activa P por fase y total 3Φ
      const celdaPotenciaR = wrapper.get('[data-test="potencia-activa-R"]')
      expect(celdaPotenciaR.classes()).toContain('font-mono')
      expect(celdaPotenciaR.classes()).toContain('tabular-nums')

      const celdaPotenciaTotal = wrapper.get('[data-test="potencia-activa-total"]')
      expect(celdaPotenciaTotal.classes()).toContain('font-mono')
      expect(celdaPotenciaTotal.classes()).toContain('tabular-nums')

      // Potencia reactiva Q por fase y total
      const celdaReactivaR = wrapper.get('[data-test="potencia-reactiva-R"]')
      expect(celdaReactivaR.classes()).toContain('font-mono')
      expect(celdaReactivaR.classes()).toContain('tabular-nums')

      const celdaReactivaTotal = wrapper.get('[data-test="potencia-reactiva-total"]')
      expect(celdaReactivaTotal.classes()).toContain('font-mono')
      expect(celdaReactivaTotal.classes()).toContain('tabular-nums')

      // Factor de potencia (cos φ) por fase y total
      const celdaFpR = wrapper.get('[data-test="factor-potencia-R"]')
      expect(celdaFpR.classes()).toContain('font-mono')
      expect(celdaFpR.classes()).toContain('tabular-nums')

      const celdaFpTotal = wrapper.get('[data-test="factor-potencia-total"]')
      expect(celdaFpTotal.classes()).toContain('font-mono')
      expect(celdaFpTotal.classes()).toContain('tabular-nums')

      // Tensiones por fase y consolidada
      const celdaTensionR = wrapper.get('[data-test="tension-R"]')
      expect(celdaTensionR.classes()).toContain('font-mono')
      expect(celdaTensionR.classes()).toContain('tabular-nums')

      const celdaTensionTotal = wrapper.get('[data-test="tension-total"]')
      expect(celdaTensionTotal.classes()).toContain('font-mono')
      expect(celdaTensionTotal.classes()).toContain('tabular-nums')
    })

    it('VoltageGaugesCard y GaugeFase aplican tipografía monoespaciada tabular a lecturas de tensión', () => {
      const wrapper = mount(VoltageGaugesCard, {
        props: {
          instantanea: lecturaInstantanea,
          fasesConTi: 'R,S,T',
        },
      })

      // Lectura digital en reloj de fase
      const lecturaDigitalR = wrapper.get('[data-test="voltaje-r"]')
      expect(lecturaDigitalR.classes()).toContain('font-mono')
      expect(lecturaDigitalR.classes()).toContain('tabular-nums')

      // Consolidado al pie: Promedio y Desbalance VUR
      const promedio = wrapper.get('[data-test="voltaje-promedio"]')
      expect(promedio.classes()).toContain('font-mono')
      expect(promedio.classes()).toContain('tabular-nums')

      const desbalance = wrapper.get('[data-test="desbalance-voltaje"]')
      expect(desbalance.classes()).toContain('font-mono')
      expect(desbalance.classes()).toContain('tabular-nums')
    })
  })
})
