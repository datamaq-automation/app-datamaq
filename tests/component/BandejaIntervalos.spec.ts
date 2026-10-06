import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { Carga, IntervaloActividad } from '@/core/types/cargas'
import BandejaIntervalos from '@/features/analisis-cargas/components/BandejaIntervalos.vue'

describe('features/analisis-cargas/components/BandejaIntervalos.vue', () => {
  const cargasMock: Carga[] = [
    {
      id: 'carga-heladera',
      dispositivo_id: 'dev-1',
      nombre: 'Heladera',
      categoria: 'REFRIGERACION',
      naturaleza_electrica: 'MOTOR',
      patron_operacion: 'CICLICO_TERMOSTATICO',
      potencia_nominal_w: 150.0,
      potencia_esperada_w: 120.0,
      firma: null,
      esta_caracterizada: true,
      activa: true,
      creado_en: '2026-09-06T12:00:00Z',
      actualizado_en: '2026-09-06T12:00:00Z',
    },
  ]

  const intervaloMock: IntervaloActividad = {
    id: 10,
    dispositivo_id: 'dev-1',
    carga_id: null,
    inicio_at: '2026-09-06T10:00:00Z',
    fin_at: '2026-09-06T10:30:00Z',
    duracion_segundos: 1800.0,
    potencia_media_W: 130.0,
    delta_reactiva_VAR: 85.0,
    energia_kwh: 0.065,
    confianza: 0.88,
    origen: 'REGLA',
    esta_atribuido: false,
    corregido_por_usuario_id: null,
    corregido_at: null,
    notas: 'Sugerido por regla: Heladera (88%) - Delta P: 130 W, Q: 85 VAr',
  }

  it('renderiza evento con badge de sugerencia física y botón confirmar', async () => {
    const wrapper = mount(BandejaIntervalos, {
      props: {
        intervalos: [intervaloMock],
        cargas: cargasMock,
        guardando: false,
      },
    })

    expect(wrapper.text()).toContain('Sugerido por regla: Heladera')
    expect(wrapper.text()).toContain('130 W')
    expect(wrapper.text()).toContain('88%')

    const btnConfirmar = wrapper.find('[data-test="btn-confirmar-sugerencia"]')
    expect(btnConfirmar.exists()).toBe(true)

    await btnConfirmar.trigger('click')
    expect(wrapper.emitted('confirmar')).toBeTruthy()
    expect(wrapper.emitted('confirmar')?.[0]).toEqual([10, 'carga-heladera', 'Confirmación rápida'])
  })

  it('muestra mensaje cuando no hay intervalos pendientes', () => {
    const wrapper = mount(BandejaIntervalos, {
      props: {
        intervalos: [],
        cargas: cargasMock,
        guardando: false,
      },
    })

    expect(wrapper.text()).toContain('No hay eventos pendientes de confirmación')
  })

  it('deshabilita confirmar sugerencia y asignación manual cuando puedeEscribir es false', () => {
    const wrapper = mount(BandejaIntervalos, {
      props: {
        intervalos: [intervaloMock],
        cargas: cargasMock,
        guardando: false,
        puedeEscribir: false,
      },
    })

    const btnConfirmar = wrapper.find('[data-test="btn-confirmar-sugerencia"]')
    expect(btnConfirmar.attributes('disabled')).toBeDefined()

    const btnAsignar = wrapper.find('select + button')
    expect(btnAsignar.attributes('disabled')).toBeDefined()
  })
})
