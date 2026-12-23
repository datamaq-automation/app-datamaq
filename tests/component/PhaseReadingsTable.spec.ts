import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import PhaseReadingsTable from '@/features/telemetria/components/PhaseReadingsTable.vue'
import type { NodoResumen } from '@/core/types/plantaUnifilar'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import { lecturaInstantanea } from '../fixtures'

describe('features/telemetria/components/PhaseReadingsTable', () => {
  it('renderiza estructura completa con 4 filas (R, S, T, N) y pie de tabla consolidado 3Φ', () => {
    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: lecturaInstantanea,
        fasesConTi: 'R,S,T',
      },
    })

    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('223.4 V')
    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('1.20 A')
    expect(wrapper.get('[data-test="potencia-activa-R"]').text()).toBe('250.0 W')
    expect(wrapper.get('[data-test="potencia-reactiva-R"]').text()).toBe('30.0 VAR')
    expect(wrapper.get('[data-test="factor-potencia-R"]').text()).toBe('0.99')

    expect(wrapper.get('[data-test="tension-S"]').text()).toBe('222.1 V')
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('1.10 A')

    expect(wrapper.get('[data-test="tension-T"]').text()).toBe('223.9 V')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('1.30 A')

    // Conductor Neutro
    expect(wrapper.get('[data-test="tension-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-N"]').text()).toBe('45.20 A')

    // Totales trifásicos
    expect(wrapper.get('[data-test="badge-fase-total"]').text()).toBe('3Φ')
    expect(wrapper.get('[data-test="tension-total"]').text()).toBe('223.1 V')
    expect(wrapper.get('[data-test="corriente-total"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-total"]').text()).toBe('755.0 W')
    expect(wrapper.get('[data-test="potencia-reactiva-total"]').text()).toBe('90.0 VAR')
    expect(wrapper.get('[data-test="factor-potencia-total"]').text()).toBe('0.99')
  })

  it('muestra placeholders con instantánea nula o sin datos', () => {
    const wrapper = mount(PhaseReadingsTable, {
      props: { instantanea: null },
    })

    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="factor-potencia-R"]').text()).toBe('—')

    expect(wrapper.get('[data-test="tension-total"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-total"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-total"]').text()).toBe('—')
    expect(wrapper.get('[data-test="factor-potencia-total"]').text()).toBe('—')
  })

  it('en medidor monofásico (fasesConTi="R") oculta filas S, T, N, el consolidado 3Φ y la columna Fase (D-16)', () => {
    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: lecturaInstantanea,
        fasesConTi: 'R',
      },
    })

    // Fase R activa con TI, sin badge "Sin TI"
    expect(wrapper.find('[data-test="badge-sinti-R"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('1.20 A')

    // Filas S, T y N ocultas por completo (no solo con guiones)
    expect(wrapper.find('[data-test="tension-S"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="tension-T"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="tension-N"]').exists()).toBe(false)

    // Consolidado 3Φ oculto
    expect(wrapper.find('[data-test="badge-fase-total"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="tension-total"]').exists()).toBe(false)

    // Columna "Fase" oculta (encabezado y celdas de badge de conductor)
    expect(wrapper.text()).not.toContain('Fase')
    expect(wrapper.find('th').text()).not.toBe('Fase')
  })

  it('muestra badge "Sin TI" y guiones en magnitudes para fases excluidas por fasesConTi con más de una fase instalada', () => {
    // Configuración parcial (2 de 3 fases con TI): sigue mostrando la fila con badge "Sin TI"
    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: lecturaInstantanea,
        fasesConTi: 'R,S',
      },
    })

    // Fase R activa con TI
    expect(wrapper.find('[data-test="badge-sinti-R"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('1.20 A')

    // Fase T marcada como Sin TI, pero visible
    expect(wrapper.find('[data-test="badge-sinti-T"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="factor-potencia-T"]').text()).toBe('—')

    // Con más de una fase instalada, se conserva el consolidado 3Φ y la columna Fase
    expect(wrapper.find('[data-test="badge-fase-total"]').exists()).toBe(true)
  })

  it('muestra badge "Sin TI" en fase R cuando la configuración es "S,T"', () => {
    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: lecturaInstantanea,
        fasesConTi: 'S,T',
      },
    })

    expect(wrapper.find('[data-test="badge-sinti-R"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-activa-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="potencia-reactiva-R"]').text()).toBe('—')

    expect(wrapper.find('[data-test="badge-sinti-S"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="badge-sinti-T"]').exists()).toBe(false)
  })

  it('identifica y muestra badge "Standby" bajo tensión nominal sin carga en fase', () => {
    const lecturaStandby = {
      ...lecturaInstantanea,
      fase_r: {
        ...lecturaInstantanea.fase_r,
        voltage_V: 220,
        current_A: 0.05,
      },
      fase_s: {
        ...lecturaInstantanea.fase_s,
        voltage_V: 220,
        current_A: 0.04,
      },
      fase_t: {
        ...lecturaInstantanea.fase_t,
        voltage_V: 220,
        current_A: 0.03,
      },
    }

    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: lecturaStandby,
        fasesConTi: 'R,S,T',
      },
    })

    expect(wrapper.find('[data-test="badge-standby-R"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-standby-S"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-standby-T"]').exists()).toBe(true)
  })

  it('formatea tensión y corriente de neutro cuando están disponibles', () => {
    const lecturaConNeutro = {
      ...lecturaInstantanea,
      tension_neutro_estimada_V: 3.8,
      corriente_neutro_estimada_A: 0.92,
    }

    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: lecturaConNeutro,
      },
    })

    expect(wrapper.get('[data-test="tension-N"]').text()).toBe('3.80 V')
    expect(wrapper.get('[data-test="corriente-N"]').text()).toBe('0.92 A')
  })

  it('maneja voltajes individuales ausentes y calcula tensión promedio correctamente', () => {
    const lecturaConVoltajesParciales = {
      ...lecturaInstantanea,
      fase_r: { ...lecturaInstantanea.fase_r, voltage_V: null },
      fase_s: { ...lecturaInstantanea.fase_s, voltage_V: 220 },
      fase_t: { ...lecturaInstantanea.fase_t, voltage_V: 230 },
    }

    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: lecturaConVoltajesParciales,
      },
    })

    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-S"]').text()).toBe('220.0 V')
    expect(wrapper.get('[data-test="tension-T"]').text()).toBe('230.0 V')
    // Promedio de S y T: (220 + 230) / 2 = 225.0 V
    expect(wrapper.get('[data-test="tension-total"]').text()).toBe('225.0 V')
  })

  it('muestra badge de TI duplicado y tooltip explicativo cuando duplicado_con_fase esta presente', () => {
    const lecturaDuplicado = {
      ...lecturaInstantanea,
      fase_r: {
        ...lecturaInstantanea.fase_r,
        power_factor: 0.02,
        duplicado_con_fase: 'S',
        validez_metrologica: false,
      },
    }

    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: lecturaDuplicado,
      },
    })

    const badgeDuplicado = wrapper.get('[data-test="badge-duplicado-R"]')
    expect(badgeDuplicado.text()).toContain('TI en Fase S')
    expect(badgeDuplicado.attributes('title')).toContain('Fase S')
  })

  it('muestra banner de diagnostico de instalacion cuando estado_metrologico es DEGRADADO', () => {
    const lecturaDegradada = {
      ...lecturaInstantanea,
      diagnostico_instalacion: {
        estado_metrologico: 'DEGRADADO' as const,
        fases_validas: ['S'],
        fases_comprometidas: ['R', 'T'],
        anomalias_detectadas: ['TIS_EN_MISMA_FASE: Canal R en Fase S'],
        potencia_estimada_simetrica_w: 177000,
        accion_correctiva_sugerida: 'Reubicar sensor toroidal del canal R',
      },
    }

    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: lecturaDegradada,
      },
    })

    const banner = wrapper.get('[data-test="banner-diagnostico-instalacion"]')
    expect(banner.text()).toContain('DEGRADADO')
    expect(banner.text()).toContain('177 kW')
    expect(banner.text()).toContain('Reubicar sensor toroidal')
  })

  it('muestra ángulo de desfasaje phi junto al factor de potencia cuando está presente', () => {
    const instConPhi = {
      ...lecturaInstantanea,
      phi_total_grados: -15.4,
      fase_r: {
        ...lecturaInstantanea.fase_r,
        power_factor: 0.37,
        phi_grados: -68.3,
      },
      fase_s: {
        ...lecturaInstantanea.fase_s,
        power_factor: 0.5,
        phi_grados: 59.9,
      },
    }
    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: instConPhi as unknown as LecturaInstantanea,
        fasesConTi: 'R,S,T',
      },
    })

    const phiR = wrapper.find('[data-test="phi-R"]')
    expect(phiR.exists()).toBe(true)
    expect(phiR.text()).toBe('(-68.3° Ind.)')

    const tipoR = wrapper.find('[data-test="tipo-reactiva-R"]')
    expect(tipoR.exists()).toBe(true)
    expect(tipoR.text()).toBe('Ind.')

    const phiS = wrapper.find('[data-test="phi-S"]')
    expect(phiS.exists()).toBe(true)
    expect(phiS.text()).toBe('(+59.9° Cap.)')

    const tipoS = wrapper.find('[data-test="tipo-reactiva-S"]')
    expect(tipoS.exists()).toBe(true)
    expect(tipoS.text()).toBe('Cap.')

    const phiTotal = wrapper.find('[data-test="phi-total"]')
    expect(phiTotal.exists()).toBe(true)
    expect(phiTotal.text()).toBe('(-15.4° Ind.)')

    const tipoTot = wrapper.find('[data-test="tipo-reactiva-total"]')
    expect(tipoTot.exists()).toBe(true)
    expect(tipoTot.text()).toBe('Ind.')
  })

  it('muestra badge de calibracion angular por software cuando angulo_correccion esta presente', () => {
    const instConAnguloCorreccion = {
      ...lecturaInstantanea,
      fase_r: {
        ...lecturaInstantanea.fase_r,
        angulo_correccion: -60,
      },
      fase_s: {
        ...lecturaInstantanea.fase_s,
        angulo_correccion: 60,
      },
    }
    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: instConAnguloCorreccion as unknown as LecturaInstantanea,
        fasesConTi: 'R,S,T',
      },
    })

    const badgeR = wrapper.find('[data-test="badge-calibracion-sw-R"]')
    expect(badgeR.exists()).toBe(true)
    expect(badgeR.text()).toBe('SW -60°')

    const badgeS = wrapper.find('[data-test="badge-calibracion-sw-S"]')
    expect(badgeS.exists()).toBe(true)
    expect(badgeS.text()).toBe('SW +60°')

    const badgeT = wrapper.find('[data-test="badge-calibracion-sw-T"]')
    expect(badgeT.exists()).toBe(false)
  })

  it('copia la tabla en formato Markdown al hacer clic en el botón de copiar', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    })

    const instConPhi = {
      ...lecturaInstantanea,
      fase_r: {
        ...lecturaInstantanea.fase_r,
        power_factor: 0.85,
        phi_grados: -25.7,
      },
    }

    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: instConPhi as unknown as LecturaInstantanea,
        fasesConTi: 'R,S,T',
      },
    })

    const btnCopiar = wrapper.find('[data-test="btn-copiar-tabla-md"]')
    expect(btnCopiar.exists()).toBe(true)
    expect(btnCopiar.text()).toBe('Copiar')

    await btnCopiar.trigger('click')

    expect(writeTextMock).toHaveBeenCalledTimes(1)
    const textoCopiado = writeTextMock.mock.calls[0]![0]
    expect(textoCopiado).toContain('Fase')
    expect(textoCopiado).toContain('Tensión')
    expect(textoCopiado).toContain('Pot. Activa')
    expect(textoCopiado).toContain('0.85 (-25.7° Ind.)')
    // Verifica que las columnas estén formateadas con barras delimitadoras alineadas
    const lineas = textoCopiado.split('\n')
    expect(lineas.length).toBeGreaterThan(4)
    // El separador debe tener formato markdown con padding de guiones
    expect(lineas[1]).toMatch(/^\|\s*:--+:.*\|$/)
    expect(wrapper.text()).toContain('¡Copiado!')
  })
})

describe('PhaseReadingsTable — nodo LINEA (tensiones compuestas)', () => {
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
    nodo_id: 'node-beta-acometida-mt',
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

  it('relabela las fases a R-S / S-T / T-R y muestra las compuestas', () => {
    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: lecturaInstantanea,
        fasesConTi: 'R,S,T',
        resumenNodo: resumenLinea,
      },
    })

    expect(wrapper.get('[data-test="badge-fase-R"]').text()).toBe('R-S')
    expect(wrapper.get('[data-test="badge-fase-S"]').text()).toBe('S-T')
    expect(wrapper.get('[data-test="badge-fase-T"]').text()).toBe('T-R')

    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('13525.2 V')
    expect(wrapper.get('[data-test="tension-S"]').text()).toBe('13490.0 V')
    expect(wrapper.get('[data-test="tension-T"]').text()).toBe('13510.0 V')
  })

  it('oculta la fila de neutro N y el consolidado 3Φ', () => {
    const wrapper = mount(PhaseReadingsTable, {
      props: {
        instantanea: lecturaInstantanea,
        fasesConTi: 'R,S,T',
        resumenNodo: resumenLinea,
      },
    })

    expect(wrapper.find('[data-test="tension-N"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="badge-fase-total"]').exists()).toBe(false)
  })

  // En pantalla angosta cada fase ocupa dos renglones y el encabezado no se ve: cada celda debe
  // llevar su rótulo, y los roles explícitos conservan la tabla al cambiar `display`.
  it.each([
    ['R,S,T', 6, 5],
    ['R', 5, 1],
  ])(
    'con TI en %s rotula cada medición y conserva la semántica de tabla',
    (ti, columnas, filas) => {
      const wrapper = mount(PhaseReadingsTable, {
        props: { instantanea: lecturaInstantanea, fasesConTi: ti },
      })

      const encabezados = wrapper.findAll('[role="columnheader"]').map((th) => th.text())
      expect(encabezados).toHaveLength(columnas)
      expect(wrapper.get('table').attributes('role')).toBe('table')

      const filasDatos = wrapper.findAll('tbody [role="row"], tfoot [role="row"]')
      expect(filasDatos).toHaveLength(filas)
      for (const fila of filasDatos) {
        const rotulos = fila.findAll('[role="cell"]').map((td) => td.attributes('data-rotulo'))
        expect(rotulos).toEqual(encabezados)
      }
    },
  )
})
