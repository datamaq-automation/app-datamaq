import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import UnifilarDetalleDrawer from '@/features/telemetria/components/unifilar/UnifilarDetalleDrawer.vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { useUnifilarStore } from '@/features/telemetria/stores/unifilar'
import {
  analiticaSinDatos,
  analiticaValida,
  dispositivoValido,
  lecturaInstantanea,
  telemetriaLatest,
} from '../fixtures'

describe('features/telemetria/components/unifilar/UnifilarDetalleDrawer', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('no renderiza nada si no hay ningún nodo seleccionado', () => {
    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(false)
  })

  it('renderiza información nominal del nodo trafo', () => {
    const unifilarStore = useUnifilarStore()
    unifilarStore.seleccionarNodo('trafo')

    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Transformador Principal TR-01')
    expect(wrapper.text()).toContain('1000 kVA')
  })

  it('renderiza telemetría en vivo con potencia activa, aparente, desbalance y fases R-S-T', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = telemetriaLatest

    unifilarStore.seleccionarNodo('alim-01')

    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.text()).toContain('Q01')
    expect(wrapper.text()).toContain('Stream Activo')
    expect(wrapper.text()).toContain('755.0 W')
    expect(wrapper.text()).toContain('Fase R')
    expect(wrapper.text()).toContain('Fase S')
    expect(wrapper.text()).toContain('Fase T')
  })

  it('emite evento close al hacer clic en el botón de cierre', async () => {
    const unifilarStore = useUnifilarStore()
    unifilarStore.seleccionarNodo('tgbt')

    const wrapper = mount(UnifilarDetalleDrawer)
    const btnCerrar = wrapper.find('[data-test="btn-cerrar-drawer"]')
    await btnCerrar.trigger('click')

    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('advierte cuando el interruptor está abierto (circuito seccionado)', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = telemetriaLatest

    unifilarStore.alternarEstadoInterruptorAlimentador('alim-01')
    unifilarStore.seleccionarNodo('alim-01')

    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.text()).toContain('Interruptor Abierto')
  })

  it('renderiza compensación sugerida y desbalance desde el bloque analítica del backend', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = {
      ...telemetriaLatest,
      instantanea: {
        ...lecturaInstantanea,
        analitica: analiticaValida,
      },
    }

    unifilarStore.seleccionarNodo('alim-01')

    const wrapper = mount(UnifilarDetalleDrawer)
    expect(wrapper.text()).toContain('50.00 kVAR')
    expect(wrapper.text()).toContain('1.5%')
  })

  it('se abstiene igual que el backend cuando la analítica viene sin datos', () => {
    const dispStore = useDispositivosStore()
    const telemStore = useTelemetriaStore()
    const unifilarStore = useUnifilarStore()

    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id
    telemStore.ultima = {
      ...telemetriaLatest,
      instantanea: {
        ...lecturaInstantanea,
        potencia_aparente_total_VA: null,
        factor_potencia_total: 0.65,
        analitica: analiticaSinDatos,
      },
    }

    unifilarStore.seleccionarNodo('alim-01')

    const wrapper = mount(UnifilarDetalleDrawer)
    // Sin dimensionamiento del backend no se sugiere ningún banco de capacitores,
    // aunque el FP medido (0.65) esté muy por debajo de 0.95.
    expect(wrapper.find('[data-test="badge-compensacion-unifilar"]').exists()).toBe(false)
    // Sin desbalance medible no se inventa un porcentaje (antes salía un 170% absurdo)
    // y sin S del backend no se deriva con hypot(P,Q).
    expect(wrapper.text()).toContain('Desbalance (IEC)—')
    expect(wrapper.text()).toContain('Potencia Aparente—')
  })
})
