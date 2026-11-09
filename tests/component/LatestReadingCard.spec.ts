import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { NodoResumen } from '@/core/types/plantaUnifilar'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import {
  acumuladoEnergia,
  analiticaExenta,
  analiticaSinDatos,
  analiticaValida,
  lecturaInstantanea,
} from '../fixtures'

describe('features/telemetria/components/LatestReadingCard', () => {
  describe('carácter del factor de potencia', () => {
    it('indica inductivo con Q positiva (T3)', () => {
      const wrapper = mount(LatestReadingCard, {
        props: { instantanea: { ...lecturaInstantanea, potencia_reactiva_total_VAR: 90 } },
      })
      expect(wrapper.get('[data-test="kpi-fp-caracter"]').text()).toBe('Inductivo')
    })

    it('indica capacitivo con Q negativa (T4)', () => {
      const wrapper = mount(LatestReadingCard, {
        props: { instantanea: { ...lecturaInstantanea, potencia_reactiva_total_VAR: -800 } },
      })
      expect(wrapper.get('[data-test="kpi-fp-caracter"]').text()).toBe('Capacitivo')
    })

    it('no lo indica con FP estimado ni sin lectura (T5)', () => {
      const lecturaDegradada: LecturaInstantanea = {
        ...lecturaInstantanea,
        diagnostico_instalacion: {
          estado_metrologico: 'DEGRADADO',
          fases_validas: ['S'],
          fases_comprometidas: ['R', 'T'],
          anomalias_detectadas: ['TI_CANAL_R_EN_FASE_S'],
          potencia_estimada_simetrica_w: 177000,
          factor_potencia_estimado_simetrico: 0.99,
          accion_correctiva_sugerida: 'Reubicar TI canal R',
        },
      }
      const estimada = mount(LatestReadingCard, {
        props: { instantanea: lecturaDegradada, fasesConTi: 'R,S,T' },
      })
      expect(estimada.find('[data-test="kpi-fp-caracter"]').exists()).toBe(false)
      const vacia = mount(LatestReadingCard, { props: { instantanea: null, energia: null } })
      expect(vacia.find('[data-test="kpi-fp-caracter"]').exists()).toBe(false)
    })
  })

  it('muestra placeholders con datos nulos y guiones en KPIs de potencia trifásica y tabla', () => {
    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: null, energia: null },
    })
    expect(wrapper.get('[data-test="kpi-potencia-trifasica"]').text()).toBe('—')
    expect(wrapper.get('[data-test="kpi-factor-potencia"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-total"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-total"]').text()).toBe('—')
    expect(wrapper.get('[data-test="factor-potencia-total"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-total"]').text()).toBe('—')

    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="factor-potencia-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="factor-potencia-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="factor-potencia-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="factor-potencia-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="fecha-lectura"]').text()).toBe('—')
  })

  it('formatea valores presentes incluyendo potencias por fase, FP por fase, Neutro limpio y Standby', () => {
    const wrapper = mount(LatestReadingCard, {
      props: {
        instantanea: lecturaInstantanea,
        energia: acumuladoEnergia,
        fasesConTi: 'R,S,T',
      },
    })
    expect(wrapper.get('[data-test="fecha-lectura"]').text()).not.toBe('—')
    expect(wrapper.get('[data-test="fecha-lectura"]').text().length).toBeGreaterThan(5)

    // KPIs de cabecera y totales trifásicos
    expect(wrapper.get('[data-test="kpi-potencia-trifasica"]').text()).toBe('755.0 W')
    expect(wrapper.get('[data-test="kpi-factor-potencia"]').text()).toBe('0.99')
    expect(wrapper.get('[data-test="potencia-activa-total"]').text()).toBe('755.0 W')
    expect(wrapper.get('[data-test="potencia-reactiva-total"]').text()).toBe('90.0 VAR')
    expect(wrapper.get('[data-test="factor-potencia-total"]').text()).toBe('0.99')
    expect(wrapper.get('[data-test="tension-total"]').text()).toBe('223.1 V')

    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('223.4 V')
    expect(wrapper.get('[data-test="tension-S"]').text()).toBe('222.1 V')
    expect(wrapper.get('[data-test="tension-T"]').text()).toBe('223.9 V')
    expect(wrapper.get('[data-test="tension-N"]').text()).toBe('—')

    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('1.20 A')
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('1.10 A')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('1.30 A')
    expect(wrapper.get('[data-test="corriente-N"]').text()).toBe('45.20 A')

    expect(wrapper.get('[data-test="potencia-activa-R"]').text()).toBe('250.0 W')
    expect(wrapper.get('[data-test="potencia-activa-S"]').text()).toBe('245.0 W')
    expect(wrapper.get('[data-test="potencia-activa-T"]').text()).toBe('260.0 W')
    expect(wrapper.get('[data-test="potencia-activa-N"]').text()).toBe('—')

    expect(wrapper.get('[data-test="potencia-reactiva-R"]').text()).toBe('30.0 VAR')
    expect(wrapper.get('[data-test="potencia-reactiva-S"]').text()).toBe('28.0 VAR')
    expect(wrapper.get('[data-test="potencia-reactiva-T"]').text()).toBe('32.0 VAR')
    expect(wrapper.get('[data-test="potencia-reactiva-N"]').text()).toBe('—')

    expect(wrapper.get('[data-test="factor-potencia-R"]').text()).toBe('0.99')
    expect(wrapper.get('[data-test="factor-potencia-S"]').text()).toBe('0.99')
    expect(wrapper.get('[data-test="factor-potencia-T"]').text()).toBe('0.99')
    expect(wrapper.get('[data-test="factor-potencia-N"]').text()).toBe('—')

    // Neutro limpio (sin badge flotante 'Est.')
    expect(wrapper.find('[data-test="badge-estimado-N"]').exists()).toBe(false)

    // Como las corrientes de prueba son < 3A con tensión > 180V, se activa el badge de standby
    expect(wrapper.find('[data-test="badge-standby-R"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-standby-R"]').text()).toBe('Standby')
  })

  it('muestra badge Sin TI y oculta corriente y potencias residuales cuando la fase no tiene TI (ej. 2-TI "S,T")', () => {
    const wrapper = mount(LatestReadingCard, {
      props: {
        instantanea: lecturaInstantanea,
        energia: acumuladoEnergia,
        fasesConTi: 'S,T',
      },
    })
    // Tensión sigue presente
    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('223.4 V')
    // Corriente, potencias y FP de R se muestran como '—' con badge Sin TI
    expect(wrapper.get('[data-test="corriente-R"]').text()).toContain('—')
    expect(wrapper.find('[data-test="badge-sinti-R"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-sinti-R"]').text()).toBe('Sin TI')
    expect(wrapper.get('[data-test="potencia-activa-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="factor-potencia-R"]').text()).toBe('—')

    // Fases S y T con TI muestran amperaje, potencias y FP normales
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('1.10 A')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('1.30 A')
    expect(wrapper.get('[data-test="potencia-activa-S"]').text()).toBe('245.0 W')
    expect(wrapper.get('[data-test="potencia-reactiva-S"]').text()).toBe('28.0 VAR')
    expect(wrapper.get('[data-test="potencia-activa-T"]').text()).toBe('260.0 W')
    expect(wrapper.get('[data-test="potencia-reactiva-T"]').text()).toBe('32.0 VAR')
    expect(wrapper.get('[data-test="factor-potencia-S"]').text()).toBe('0.99')
    expect(wrapper.get('[data-test="factor-potencia-T"]').text()).toBe('0.99')
  })

  it('no sugiere compensación reactiva por su cuenta cuando el backend no la dimensionó', () => {
    // FP bajo pero sin analítica: el dimensionamiento es del backend, la SPA no lo estima.
    const lecturaBajoFp = {
      ...lecturaInstantanea,
      potencia_activa_total_W: 100_000,
      factor_potencia_total: 0.8,
    }
    const wrapper = mount(LatestReadingCard, {
      props: {
        instantanea: lecturaBajoFp,
        energia: acumuladoEnergia,
      },
    })
    expect(wrapper.find('[data-test="badge-compensacion-reactiva"]').exists()).toBe(false)
  })

  it('oculta el badge de compensación cuando el backend se abstiene por carga insuficiente', () => {
    const lecturaSinDatos = {
      ...lecturaInstantanea,
      factor_potencia_total: 0.65,
      analitica: analiticaSinDatos,
    }
    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: lecturaSinDatos, energia: acumuladoEnergia },
    })
    expect(wrapper.find('[data-test="badge-compensacion-reactiva"]').exists()).toBe(false)
  })

  it('con estado_fp SIN_DATOS no emite veredicto: ni ÓPTIMO ni PENALIZA', () => {
    const lecturaSinDatos = {
      ...lecturaInstantanea,
      factor_potencia_total: null,
      analitica: analiticaSinDatos,
    }
    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: lecturaSinDatos, energia: acumuladoEnergia },
    })
    expect(wrapper.get('[data-test="kpi-factor-potencia"]').text()).toBe('—')
    expect(wrapper.text()).not.toContain('ÓPTIMO')
    expect(wrapper.text()).not.toContain('PENALIZA')
    expect(wrapper.text()).not.toContain('ALERTA')
  })

  it('renderiza estado PENALIZA y banco sugerido directamente desde analitica del backend', () => {
    const lecturaConAnalitica = {
      ...lecturaInstantanea,
      factor_potencia_total: 0.82,
      analitica: analiticaValida,
    }
    const wrapper = mount(LatestReadingCard, {
      props: {
        instantanea: lecturaConAnalitica,
        energia: acumuladoEnergia,
      },
    })
    expect(wrapper.text()).toContain('PENALIZA')
    const badgeQc = wrapper.find('[data-test="badge-compensacion-reactiva"]')
    expect(badgeQc.exists()).toBe(true)
    expect(badgeQc.text()).toContain('50.00 kVAR')
  })

  it('muestra "FP CRÍTICO" (no "PENALIZA") cuando el backend confirma que la categoría tarifaria está exenta (D-11)', () => {
    // D-11 resuelto en backend: requiere_compensacion:false / penalizacion_estimada_ars:null es el
    // veredicto real (p. ej. T1-R residencial), no algo que la SPA deba inferir de fasesConTi.
    const lecturaExenta = {
      ...lecturaInstantanea,
      factor_potencia_total: 0.8,
      analitica: analiticaExenta,
    }
    const wrapper = mount(LatestReadingCard, {
      props: {
        instantanea: lecturaExenta,
        energia: acumuladoEnergia,
        fasesConTi: 'R',
      },
    })
    expect(wrapper.text()).not.toContain('PENALIZA')
    expect(wrapper.get('[data-test="kpi-factor-potencia"]').text()).toBe('0.80')
    expect(wrapper.text()).toContain('FP CRÍTICO')
    expect(wrapper.text()).not.toContain('FP BAJO')
  })

  it('muestra "PENALIZA" cuando el backend confirma el cargo, incluso en un medidor monofásico (D-11)', () => {
    // "Monofásico" no es sinónimo de "exento": una T1-G con medición de reactiva también es
    // monofásica y sí está alcanzada. El gate ya no depende de fasesConTi, solo del veredicto real.
    const lecturaConCargo = {
      ...lecturaInstantanea,
      factor_potencia_total: 0.8,
      analitica: analiticaValida,
    }
    const wrapper = mount(LatestReadingCard, {
      props: {
        instantanea: lecturaConCargo,
        energia: acumuladoEnergia,
        fasesConTi: 'R',
      },
    })
    expect(wrapper.text()).toContain('PENALIZA')
    expect(wrapper.text()).not.toContain('FP CRÍTICO')
  })

  it('conserva "PENALIZA" en trifásico cuando el backend confirma el cargo (no regresión)', () => {
    const lecturaConAnalitica = {
      ...lecturaInstantanea,
      factor_potencia_total: 0.82,
      analitica: analiticaValida,
    }
    const wrapper = mount(LatestReadingCard, {
      props: {
        instantanea: lecturaConAnalitica,
        energia: acumuladoEnergia,
        fasesConTi: 'R,S,T',
      },
    })
    expect(wrapper.text()).toContain('PENALIZA')
    expect(wrapper.text()).not.toContain('FP CRÍTICO')
  })
})

describe('features/telemetria/components/LatestReadingCard: edad de lectura', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('muestra edad relativa "hace 5s" sin badge obsoleto para lectura reciente', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-17T12:00:05Z'))
    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: lecturaInstantanea, energia: acumuladoEnergia },
    })
    expect(wrapper.get('[data-test="edad-lectura"]').text()).toBe('hace 5s')
    expect(wrapper.find('[data-test="badge-obsoleto"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('muestra badge obsoleto cuando la lectura supera el umbral de 30 s', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-08-17T12:00:35Z'))
    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: lecturaInstantanea, energia: acumuladoEnergia },
    })
    expect(wrapper.find('[data-test="badge-obsoleto"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('muestra guion en edad y sin badge obsoleto con instantanea nula', () => {
    const wrapper = mount(LatestReadingCard, { props: { instantanea: null } })
    expect(wrapper.get('[data-test="edad-lectura"]').text()).toBe('—')
    expect(wrapper.find('[data-test="badge-obsoleto"]').exists()).toBe(false)
  })
})

describe('features/telemetria/components/LatestReadingCard: diagnóstico y potencia estimada', () => {
  it('muestra potencia estimada simétrica, badge de contingencia y subtítulo de medición bruta cuando la instalación está DEGRADADA', () => {
    const lecturaDegradada: LecturaInstantanea = {
      ...lecturaInstantanea,
      potencia_activa_total_W: 56800,
      diagnostico_instalacion: {
        estado_metrologico: 'DEGRADADO',
        fases_validas: ['S'],
        fases_comprometidas: ['R', 'T'],
        anomalias_detectadas: ['TI_CANAL_R_EN_FASE_S', 'TI_FASE_T_DESCONECTADO'],
        potencia_estimada_simetrica_w: 177000,
        accion_correctiva_sugerida: 'Reubicar TI canal R en fase R y conectar fase T',
      },
    }

    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: lecturaDegradada, fasesConTi: 'R,S,T' },
    })

    // El KPI principal debe reflejar la potencia simétrica estimada (177 kW)
    expect(wrapper.get('[data-test="kpi-potencia-trifasica"]').text()).toBe('177.00 kW')
    // Debe mostrar el badge de estimación
    expect(wrapper.find('[data-test="badge-potencia-estimada"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="badge-potencia-estimada"]').text()).toContain('⚡ Estimado 3Φ')
    // Debe mostrar la medición bruta de hardware en el subtítulo
    expect(wrapper.find('[data-test="kpi-potencia-bruta-subtitulo"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="kpi-potencia-bruta-subtitulo"]').text()).toContain('56.80 kW')
  })

  it('mantiene la potencia bruta directa y badge estándar 3Φ cuando la instalación es CONFIABLE', () => {
    const lecturaConfiable: LecturaInstantanea = {
      ...lecturaInstantanea,
      potencia_activa_total_W: 56800,
      diagnostico_instalacion: {
        estado_metrologico: 'CONFIABLE',
        fases_validas: ['R', 'S', 'T'],
        fases_comprometidas: [],
        anomalias_detectadas: [],
        potencia_estimada_simetrica_w: null,
        accion_correctiva_sugerida: null,
      },
    }

    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: lecturaConfiable, fasesConTi: 'R,S,T' },
    })

    expect(wrapper.get('[data-test="kpi-potencia-trifasica"]').text()).toBe('56.80 kW')
    expect(wrapper.find('[data-test="badge-potencia-estimada"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="kpi-potencia-bruta-subtitulo"]').exists()).toBe(false)
  })

  it('muestra factor de potencia estimado simétrico, badge de estimación, subtítulo de medición bruta y oculta compensación reactiva cuando la instalación está DEGRADADA', () => {
    const lecturaDegradada: LecturaInstantanea = {
      ...lecturaInstantanea,
      factor_potencia_total: 0.57,
      diagnostico_instalacion: {
        estado_metrologico: 'DEGRADADO',
        fases_validas: ['S'],
        fases_comprometidas: ['R', 'T'],
        anomalias_detectadas: ['TI_CANAL_R_EN_FASE_S'],
        potencia_estimada_simetrica_w: 177000,
        factor_potencia_estimado_simetrico: 0.99,
        accion_correctiva_sugerida: 'Reubicar TI canal R',
      },
    }

    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: lecturaDegradada, fasesConTi: 'R,S,T' },
    })

    // El KPI principal de FP debe exhibir el valor real estimado (0.99)
    expect(wrapper.get('[data-test="kpi-factor-potencia"]').text()).toBe('0.99')
    // Badge de estimación presente
    expect(wrapper.find('[data-test="badge-fp-estimado"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="badge-fp-estimado"]').text()).toContain('⚡ Estimado')
    // Subtítulo con lectura física bruta de hardware presente
    expect(wrapper.find('[data-test="kpi-fp-bruto-subtitulo"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="kpi-fp-bruto-subtitulo"]').text()).toContain('0.57')
    // No debe sugerir banco de capacitores espurio por falso positivo
    expect(wrapper.find('[data-test="badge-compensacion-reactiva"]').exists()).toBe(false)
  })

  it('mantiene el factor de potencia bruto directo sin badge estimado en modo CONFIABLE', () => {
    const lecturaConfiable: LecturaInstantanea = {
      ...lecturaInstantanea,
      factor_potencia_total: 0.95,
      diagnostico_instalacion: {
        estado_metrologico: 'CONFIABLE',
        fases_validas: ['R', 'S', 'T'],
        fases_comprometidas: [],
        anomalias_detectadas: [],
        potencia_estimada_simetrica_w: null,
        factor_potencia_estimado_simetrico: null,
        accion_correctiva_sugerida: null,
      },
    }

    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: lecturaConfiable, fasesConTi: 'R,S,T' },
    })

    expect(wrapper.get('[data-test="kpi-factor-potencia"]').text()).toBe('0.95')
    expect(wrapper.find('[data-test="badge-fp-estimado"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="kpi-fp-bruto-subtitulo"]').exists()).toBe(false)
  })

  describe('Semáforo de Factor de Potencia (Res. ENRE 628/2024)', () => {
    it('muestra verde y tooltip Conforme a Norma para cos φ >= 0.95', () => {
      const lecturaVerde: LecturaInstantanea = {
        ...lecturaInstantanea,
        factor_potencia_total: 0.96,
        analitica: null,
      }
      const wrapper = mount(LatestReadingCard, {
        props: { instantanea: lecturaVerde },
      })
      const badge = wrapper.get('[data-test="badge-estado-fp"]')
      expect(badge.text()).toBe('ÓPTIMO')
      expect(badge.classes()).toContain('text-dm-success')
      expect(badge.attributes('title')).toBe('Conforme a Norma (Res. ENRE 628/2024)')
    })

    it('muestra amarillo y tooltip Alerta Preventiva para 0.85 <= cos φ < 0.95', () => {
      const lecturaAmarilla: LecturaInstantanea = {
        ...lecturaInstantanea,
        factor_potencia_total: 0.9,
        analitica: null,
      }
      const wrapper = mount(LatestReadingCard, {
        props: { instantanea: lecturaAmarilla },
      })
      const badge = wrapper.get('[data-test="badge-estado-fp"]')
      expect(badge.text()).toBe('ALERTA')
      expect(badge.classes()).toContain('text-dm-warning')
      expect(badge.attributes('title')).toBe('Riesgo de penalización bajo Res. ENRE 628/2024')
    })

    it('muestra rojo y tooltip Incumplimiento crítico para cos φ < 0.85', () => {
      const lecturaRoja: LecturaInstantanea = {
        ...lecturaInstantanea,
        factor_potencia_total: 0.8,
        analitica: null,
      }
      const wrapper = mount(LatestReadingCard, {
        props: { instantanea: lecturaRoja },
      })
      const badge = wrapper.get('[data-test="badge-estado-fp"]')
      expect(badge.classes()).toContain('text-red-500')
      expect(badge.attributes('title')).toBe('Incumplimiento crítico de factor de potencia')
    })
  })
})

describe('features/telemetria/components/LatestReadingCard (modo="nodo")', () => {
  const resumenValido: NodoResumen = {
    planta_id: 'planta-1',
    nodo_id: 'node-total-planta',
    es_virtual: true,
    dispositivos_ids: ['dev-101', 'dev-102'],
    potencia_activa_total_w: 15234,
    potencia_reactiva_total_var: -820,
    potencia_aparente_total_va: 15256,
    factor_desplazamiento_total: 0.998,
    dispositivos_sin_dato: [],
  }

  it('muestra las magnitudes agregadas y la cantidad de dispositivos', () => {
    const wrapper = mount(LatestReadingCard, {
      props: { modo: 'nodo', resumenNodo: resumenValido, nombreNodo: 'Total Planta' },
    })

    expect(wrapper.get('[data-test="nombre-nodo"]').text()).toBe('Total Planta')
    expect(wrapper.get('[data-test="badge-cantidad-dispositivos"]').text()).toContain('2')
    expect(wrapper.get('[data-test="kpi-potencia-activa-nodo"]').text()).toBe('15.23 kW')
    expect(wrapper.get('[data-test="kpi-cos-phi-agregado"]').text()).toBe('1.00')
  })

  it('nunca rotula el cos φ agregado como "Factor de Potencia"', () => {
    const wrapper = mount(LatestReadingCard, {
      props: { modo: 'nodo', resumenNodo: resumenValido, nombreNodo: 'Total Planta' },
    })

    expect(wrapper.text()).not.toContain('Factor de Potencia')
    expect(wrapper.text()).toContain('cos φ agregado')
  })

  it('avisa cuando hay dispositivos del nodo sin dato reciente', () => {
    const resumenParcial: NodoResumen = { ...resumenValido, dispositivos_sin_dato: ['dev-102'] }
    const wrapper = mount(LatestReadingCard, {
      props: { modo: 'nodo', resumenNodo: resumenParcial, nombreNodo: 'Total Planta' },
    })

    const aviso = wrapper.find('[data-test="aviso-dispositivos-sin-dato"]')
    expect(aviso.exists()).toBe(true)
    expect(aviso.text()).toContain('1 de 2')
  })

  it('no muestra el aviso de datos faltantes cuando todos los dispositivos reportan', () => {
    const wrapper = mount(LatestReadingCard, {
      props: { modo: 'nodo', resumenNodo: resumenValido, nombreNodo: 'Total Planta' },
    })

    expect(wrapper.find('[data-test="aviso-dispositivos-sin-dato"]').exists()).toBe(false)
  })

  it('muestra guiones cuando el resumen todavía no cargó (null)', () => {
    const wrapper = mount(LatestReadingCard, {
      props: { modo: 'nodo', resumenNodo: null, nombreNodo: 'Total Planta' },
    })

    expect(wrapper.get('[data-test="kpi-potencia-activa-nodo"]').text()).toBe('—')
    expect(wrapper.get('[data-test="badge-cantidad-dispositivos"]').text()).toContain('0')
  })

  it('muestra un banner de error en vez del aviso de datos faltantes cuando falló la carga', () => {
    const wrapper = mount(LatestReadingCard, {
      props: {
        modo: 'nodo',
        resumenNodo: null,
        nombreNodo: 'Total Planta',
        errorNodo: 'nodo inexistente',
      },
    })

    const error = wrapper.get('[data-test="error-resumen-nodo"]')
    expect(error.text()).toContain('nodo inexistente')
    expect(wrapper.find('[data-test="aviso-dispositivos-sin-dato"]').exists()).toBe(false)
  })

  it('muestra un esqueleto de carga cuando cargandoNodo es true y no hay error', () => {
    const wrapper = mount(LatestReadingCard, {
      props: { modo: 'nodo', resumenNodo: null, nombreNodo: 'Total Planta', cargandoNodo: true },
    })

    expect(wrapper.find('[data-test="cargando-resumen-nodo"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="error-resumen-nodo"]').exists()).toBe(false)
  })

  it('el error tiene prioridad visual sobre el estado de carga', () => {
    const wrapper = mount(LatestReadingCard, {
      props: {
        modo: 'nodo',
        resumenNodo: null,
        nombreNodo: 'Total Planta',
        cargandoNodo: true,
        errorNodo: 'falló',
      },
    })

    expect(wrapper.find('[data-test="error-resumen-nodo"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="cargando-resumen-nodo"]').exists()).toBe(false)
  })

  it('un cos φ agregado bajo se clasifica por umbral ENRE, nunca como "PENALIZA"', () => {
    const resumenFpBajo: NodoResumen = { ...resumenValido, factor_desplazamiento_total: 0.7 }
    const wrapper = mount(LatestReadingCard, {
      props: { modo: 'nodo', resumenNodo: resumenFpBajo, nombreNodo: 'Total Planta' },
    })

    expect(wrapper.text()).toContain('FP CRÍTICO')
    expect(wrapper.text()).not.toContain('PENALIZA')
  })

  it('no renderiza la tabla de fases ni los KPIs de dispositivo en modo nodo', () => {
    const wrapper = mount(LatestReadingCard, {
      props: { modo: 'nodo', resumenNodo: resumenValido, nombreNodo: 'Total Planta' },
    })

    expect(wrapper.find('[data-test="kpi-potencia-trifasica"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="tension-R"]').exists()).toBe(false)
  })

  it('en nodo de 1 dispositivo LINEA propaga resumenNodo y muestra compuestas', () => {
    const faseAgregada = {
      voltage_V: 7808.8,
      current_A: 12.3,
      net_active_power_W: 150000,
      net_reactive_power_VAR: -8200,
      net_apparent_power_VA: 150224,
      power_factor: 0.998,
      desbalance_tension_pct: 0.45,
    }

    const resumenUnDispositivoLinea: NodoResumen = {
      ...resumenValido,
      nodo_id: 'node-durax-acometida-mt',
      dispositivos_ids: ['dev-101'],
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

    const wrapper = mount(LatestReadingCard, {
      props: {
        modo: 'nodo',
        resumenNodo: resumenUnDispositivoLinea,
        nombreNodo: 'Acometida MT',
        instantanea: lecturaInstantanea,
        fasesConTi: 'R,S,T',
      },
    })

    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('13525.2 V')
  })
})
