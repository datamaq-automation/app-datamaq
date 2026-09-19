import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { Dispositivo } from '@/core/types/dispositivo'
import type { AreaPlanta } from '@/core/types/plantaAreas'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import SelectorJerarquicoDispositivo from '@/features/telemetria/components/SelectorJerarquicoDispositivo.vue'
import { dispositivoValido } from '../fixtures'

const areaComposicion: AreaPlanta = {
  area_id: 'area-composicion',
  nombre: 'Composición',
  superficie_m2: 100,
  lineas_count: 0,
  dispositivos_activos_count: 1,
  dispositivos_total_count: 1,
  carga_promedio_kw: 10,
  coordenadas_layout: {
    x_porcentaje: 0,
    y_porcentaje: 0,
    ancho_porcentaje: 10,
    alto_porcentaje: 10,
  },
}

const areaHorno: AreaPlanta = {
  ...areaComposicion,
  area_id: 'area-horno',
  nombre: 'Horno',
}

const areas: AreaPlanta[] = [areaComposicion, areaHorno]

const nodos: NodoUnifilar[] = [
  {
    id: 'nodo-horno-1',
    parent_id: 'nodo-acometida',
    nombre: 'Alimentador Horno 1',
    tipo: 'seccional',
    device_id: 'dev-horno-1',
    es_virtual: false,
    orden: 1,
  },
  {
    id: 'nodo-horno-2',
    parent_id: 'nodo-acometida',
    nombre: 'Alimentador Horno 2',
    tipo: 'seccional',
    device_id: 'dev-horno-2',
    es_virtual: false,
    orden: 2,
  },
]

const devComposicion: Dispositivo = {
  ...dispositivoValido,
  id: 'dev-composicion-1',
  nombre: 'Medidor Composición',
  area_id: 'area-composicion',
  nodo_unifilar_id: null,
}

const devHorno1: Dispositivo = {
  ...dispositivoValido,
  id: 'dev-horno-1',
  nombre: 'Medidor Horno 1',
  area_id: 'area-horno',
  nodo_unifilar_id: 'nodo-horno-1',
}

const devHorno2: Dispositivo = {
  ...dispositivoValido,
  id: 'dev-horno-2',
  nombre: 'Medidor Horno 2',
  area_id: 'area-horno',
  nodo_unifilar_id: 'nodo-horno-2',
}

const devSinArea: Dispositivo = {
  ...dispositivoValido,
  id: 'dev-sin-area',
  nombre: 'Medidor Sin Área',
  area_id: null,
  nodo_unifilar_id: null,
}

const dispositivos: Dispositivo[] = [devComposicion, devHorno1, devHorno2, devSinArea]

interface OpcionesMontaje {
  permiteNodoAgregado?: boolean
  cargando?: boolean
  error?: string | null
  dispositivos?: Dispositivo[]
  sinPlantasConfiguradas?: boolean
}

/**
 * Monta el selector en el modo del Dashboard: es el host que sí atiende `seleccionar-nodo`, así
 * que declara `permiteNodoAgregado` explícitamente (el default de la prop es `false`, fail-safe).
 */
function montar(
  seleccionadoId: string | null = null,
  nodoSeleccionadoId: string | null = null,
  opciones: OpcionesMontaje = {},
) {
  return mount(SelectorJerarquicoDispositivo, {
    props: {
      dispositivos: opciones.dispositivos ?? dispositivos,
      seleccionadoId,
      areas,
      nodos,
      nodoSeleccionadoId,
      permiteNodoAgregado: opciones.permiteNodoAgregado ?? true,
      cargando: opciones.cargando ?? false,
      error: opciones.error ?? null,
      sinPlantasConfiguradas: opciones.sinPlantasConfiguradas ?? false,
    },
  })
}

describe('features/telemetria/components/SelectorJerarquicoDispositivo', () => {
  it('en mobile arranca listando las zonas, incluyendo "Sin zona asignada"', () => {
    const wrapper = montar()
    const botones = wrapper.findAll('[data-test="btn-area"]')
    const textos = botones.map((b) => b.text())
    expect(textos.some((t) => t.includes('Composición'))).toBe(true)
    expect(textos.some((t) => t.includes('Horno'))).toBe(true)
    expect(textos.some((t) => t.includes('Sin zona asignada'))).toBe(true)
  })

  it('un área con un solo dispositivo y sin alimentador salta directo a la lista de dispositivos', async () => {
    const wrapper = montar()
    const botonComposicion = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Composición'))
    await botonComposicion?.trigger('click')

    // Composición tiene 1 solo dispositivo sin alimentador -> un único grupo "Sin alimentador
    // asignado" -> se saltea directo a nivel dispositivos.
    expect(wrapper.find('[data-test="btn-alimentador"]').exists()).toBe(false)
    const botonDispositivo = wrapper.find('[data-test="btn-dispositivo"]')
    expect(botonDispositivo.exists()).toBe(true)
    expect(botonDispositivo.text()).toContain('Medidor Composición')
  })

  it('un área con 2 alimentadores distintos muestra el nivel intermedio y permite bajar a dispositivos', async () => {
    const wrapper = montar()
    const botonHorno = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonHorno?.trigger('click')

    const alimentadores = wrapper.findAll('[data-test="btn-alimentador"]')
    expect(alimentadores).toHaveLength(2)
    expect(alimentadores.map((a) => a.text())).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Alimentador Horno 1'),
        expect.stringContaining('Alimentador Horno 2'),
      ]),
    )

    await alimentadores[0]?.trigger('click')
    const dispositivoBtn = wrapper.find('[data-test="btn-dispositivo"]')
    expect(dispositivoBtn.text()).toContain('Medidor Horno 1')
  })

  it('emite "seleccionar" con el id del dispositivo elegido', async () => {
    const wrapper = montar()
    const botonComposicion = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Composición'))
    await botonComposicion?.trigger('click')
    await wrapper.find('[data-test="btn-dispositivo"]').trigger('click')

    expect(wrapper.emitted('seleccionar')?.[0]).toEqual(['dev-composicion-1'])
  })

  it('resalta el dispositivo seleccionado actual en la lista', async () => {
    const wrapper = montar('dev-composicion-1')
    const botonComposicion = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Composición'))
    await botonComposicion?.trigger('click')

    expect(wrapper.find('[data-test="btn-dispositivo"]').classes()).toContain('border-dm-primary')
  })

  it('en desktop el árbol expande un área y emite "seleccionar" al elegir un dispositivo', async () => {
    const wrapper = montar()
    const botonArbolHorno = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonArbolHorno?.trigger('click')

    const dispositivosArbol = wrapper.findAll('[data-test="btn-arbol-dispositivo"]')
    expect(dispositivosArbol.length).toBeGreaterThanOrEqual(2)

    await dispositivosArbol[0]?.trigger('click')
    expect(wrapper.emitted('seleccionar')).toBeTruthy()
  })

  it('en desktop el árbol emite "seleccionar-nodo" al elegir "Σ Ver total agregado" de un alimentador', async () => {
    const wrapper = montar()
    const botonArbolHorno = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonArbolHorno?.trigger('click')

    const botonesNodo = wrapper.findAll('[data-test="btn-arbol-nodo-total"]')
    expect(botonesNodo.length).toBe(2)
    await botonesNodo[0]?.trigger('click')

    expect(wrapper.emitted('seleccionar-nodo')?.[0]).toEqual(['nodo-horno-1'])
  })

  it('en mobile el drill-down permite ver el total agregado sin bajar a la lista de dispositivos', async () => {
    const wrapper = montar()
    const botonHorno = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonHorno?.trigger('click')

    const botonesNodo = wrapper.findAll('[data-test="btn-drilldown-nodo-total"]')
    expect(botonesNodo.length).toBe(2)
    await botonesNodo[0]?.trigger('click')

    expect(wrapper.emitted('seleccionar-nodo')?.[0]).toEqual(['nodo-horno-1'])
    // No navegó al nivel de dispositivos: el drill-down normal sigue intacto.
    expect(wrapper.find('[data-test="btn-dispositivo"]').exists()).toBe(false)
  })

  it('resalta el nodo agregado seleccionado en el árbol desktop', async () => {
    const wrapper = montar(null, 'nodo-horno-1')
    const botonArbolHorno = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonArbolHorno?.trigger('click')

    const botonesNodo = wrapper.findAll('[data-test="btn-arbol-nodo-total"]')
    // Fase 2 (specs/selector-equipo-accesibilidad-y-estados.md FR-V1): el resaltado ya no usa
    // `text-dm-primary`, que da 2.96:1 sobre `bg-dm-primary/15` en tema claro (falla WCAG AA).
    // Se conserva la identidad primaria en el fondo y el estado ahora viaja por aria-current.
    expect(botonesNodo[0]?.attributes('aria-current')).toBe('true')
    expect(botonesNodo[0]?.classes()).toContain('bg-dm-primary/20')
    expect(botonesNodo[0]?.classes()).not.toContain('text-dm-primary')
    expect(botonesNodo[1]?.classes()).not.toContain('bg-dm-primary/20')
  })

  it('el botón desktop de total agregado usa el mismo copy que el de mobile', async () => {
    const wrapper = montar()
    const botonArbolHorno = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonArbolHorno?.trigger('click')
    const botonMobileHorno = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonMobileHorno?.trigger('click')

    const botonDesktop = wrapper.find('[data-test="btn-arbol-nodo-total"]')
    const botonMobile = wrapper.find('[data-test="btn-drilldown-nodo-total"]')
    expect(botonDesktop.text()).toBe('Σ Ver total agregado')
    expect(botonMobile.text()).toBe(botonDesktop.text())
  })

  it('no ofrece "Σ Ver total agregado" para un alimentador cuyo nodo no está en la jerarquía cargada', async () => {
    // Puede pasar con un Dispositivo.nodo_unifilar_id de otra planta (agrupado igual bajo la
    // misma área por área_id) — pedir /resumen de ese id 404ea contra el backend, así que no
    // corresponde ofrecer la acción.
    const devOtraPlanta: Dispositivo = {
      ...dispositivoValido,
      id: 'dev-otra-planta',
      nombre: 'Medidor de otra planta',
      area_id: 'area-composicion',
      nodo_unifilar_id: 'nodo-otra-planta',
    }
    const wrapper = montar(null, null, { dispositivos: [...dispositivos, devOtraPlanta] })
    const botonArbolComposicion = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Composición'))
    await botonArbolComposicion?.trigger('click')

    expect(wrapper.findAll('[data-test="btn-arbol-nodo-total"]')).toHaveLength(0)
    expect(wrapper.text()).toContain('Medidor de otra planta')
  })

  it('al saltar el nivel de alimentador, la miga de pan muestra su nombre en vez de repetir el área', async () => {
    const wrapper = montar()
    const botonComposicion = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Composición'))
    await botonComposicion?.trigger('click')

    // Composición tiene 1 solo alimentador implícito ("Sin alimentador asignado") -> se saltea
    // el nivel de selección, pero la miga de pan debe seguir contando la verdad.
    expect(wrapper.find('[data-test="btn-dispositivo"]').exists()).toBe(true)
    const miga = wrapper.find('nav[aria-label="Miga de pan"]')
    expect(miga.text()).toContain('Composición')
    expect(miga.text()).toContain('Sin alimentador asignado')
  })

  it('resalta el área y el alimentador que contienen al dispositivo seleccionado (mobile)', () => {
    const wrapper = montar('dev-horno-1')

    const botonHorno = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Horno'))
    const botonComposicion = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Composición'))
    expect(botonHorno?.classes()).toContain('border-dm-primary')
    expect(botonComposicion?.classes()).not.toContain('border-dm-primary')
  })

  it('resalta el alimentador que contiene al nodo agregado seleccionado (mobile)', async () => {
    const wrapper = montar(null, 'nodo-horno-2')
    const botonHorno = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonHorno?.trigger('click')

    const alimentadores = wrapper.findAll('[data-test="btn-alimentador"]')
    const contenedorHorno2 = alimentadores
      .find((a) => a.text().includes('Alimentador Horno 2'))
      ?.element.closest('div')
    const contenedorHorno1 = alimentadores
      .find((a) => a.text().includes('Alimentador Horno 1'))
      ?.element.closest('div')
    expect(contenedorHorno2?.className).toContain('border-dm-primary')
    expect(contenedorHorno1?.className).not.toContain('border-dm-primary')
  })

  // --- Fase 2: semántica, estados y capacidad declarada ---
  // Ver `specs/selector-equipo-accesibilidad-y-estados.md` (hallazgos H-3, H-4, H-5, H-6, H-9
  // de `tmp/auditoria-ux-tarjeta-ubicacion.md`).

  it('el rótulo de la tarjeta es un encabezado h2 con el mismo copy', () => {
    const wrapper = montar()
    const titulo = wrapper.find('h2')
    expect(titulo.exists()).toBe(true)
    expect(titulo.text()).toBe('Qué estás viendo')
  })

  it('el botón de zona del árbol desktop expone aria-expanded y aria-controls', async () => {
    const wrapper = montar()
    const botonHorno = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Horno'))

    expect(botonHorno?.attributes('aria-expanded')).toBe('false')
    const idSubarbol = botonHorno?.attributes('aria-controls')
    expect(idSubarbol).toBeTruthy()

    await botonHorno?.trigger('click')

    expect(botonHorno?.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find(`#${idSubarbol}`).exists()).toBe(true)
  })

  it('los ítems activos exponen aria-current y los inactivos no', async () => {
    const wrapper = montar('dev-horno-1')
    const botonHorno = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Horno'))
    const botonComposicion = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Composición'))

    expect(botonHorno?.attributes('aria-current')).toBe('true')
    expect(botonComposicion?.attributes('aria-current')).toBeUndefined()

    await botonHorno?.trigger('click')
    const alimentadores = wrapper.findAll('[data-test="btn-alimentador"]')
    const alimentadorActivo = alimentadores.find((a) => a.text().includes('Alimentador Horno 1'))
    const alimentadorInactivo = alimentadores.find((a) => a.text().includes('Alimentador Horno 2'))
    expect(alimentadorActivo?.attributes('aria-current')).toBe('true')
    expect(alimentadorInactivo?.attributes('aria-current')).toBeUndefined()

    await alimentadorActivo?.trigger('click')
    expect(wrapper.find('[data-test="btn-dispositivo"]').attributes('aria-current')).toBe('true')
  })

  it('el dispositivo activo del árbol desktop expone aria-current', async () => {
    const wrapper = montar('dev-horno-1')
    const botonArbolHorno = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonArbolHorno?.trigger('click')

    const dispositivosArbol = wrapper.findAll('[data-test="btn-arbol-dispositivo"]')
    const activo = dispositivosArbol.find((d) => d.text().includes('Medidor Horno 1'))
    const inactivo = dispositivosArbol.find((d) => d.text().includes('Medidor Horno 2'))
    expect(activo?.attributes('aria-current')).toBe('true')
    expect(inactivo?.attributes('aria-current')).toBeUndefined()
  })

  it('los ítems activos muestran una marca ✓ no cromática', () => {
    const wrapper = montar('dev-horno-1')
    const botonHorno = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Horno'))
    const botonComposicion = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Composición'))

    expect(botonHorno?.text()).toContain('✓')
    expect(botonHorno?.find('span[aria-hidden="true"]').text()).toBe('✓')
    expect(botonComposicion?.text()).not.toContain('✓')
  })

  it('muestra el estado de carga mientras se resuelve la jerarquía', () => {
    const wrapper = montar(null, null, { cargando: true })
    const carga = wrapper.find('[data-test="cargando-jerarquia"]')

    expect(carga.exists()).toBe(true)
    expect(carga.attributes('role')).toBe('status')
    expect(wrapper.find('[data-test="btn-area"]').exists()).toBe(false)
    expect(wrapper.find('nav[aria-label="Miga de pan"]').exists()).toBe(false)
  })

  it('muestra el error con reintento y le da prioridad sobre la carga', async () => {
    const wrapper = montar(null, null, { cargando: true, error: 'Sin conexión con la jerarquía' })
    const alerta = wrapper.find('[data-test="error-jerarquia"]')

    expect(alerta.exists()).toBe(true)
    expect(alerta.attributes('role')).toBe('alert')
    expect(alerta.text()).toContain('Sin conexión con la jerarquía')
    expect(wrapper.find('[data-test="cargando-jerarquia"]').exists()).toBe(false)

    await wrapper.find('[data-test="btn-reintentar-jerarquia"]').trigger('click')
    expect(wrapper.emitted('reintentar')).toHaveLength(1)
  })

  it('muestra el estado vacío asistido de sin plantas y oculta alerta y reintento', () => {
    const wrapper = montar(null, null, { sinPlantasConfiguradas: true })
    const sinPlantas = wrapper.find('[data-test="sin-plantas-configuradas"]')

    expect(sinPlantas.exists()).toBe(true)
    expect(sinPlantas.text()).toContain('Tu organización aún no tiene plantas configuradas')
    expect(wrapper.find('[data-test="error-jerarquia"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="btn-reintentar-jerarquia"]').exists()).toBe(false)
  })

  it('muestra un estado vacío explícito cuando no hay equipos', () => {
    const wrapper = montar(null, null, { dispositivos: [] })

    expect(wrapper.find('[data-test="sin-dispositivos"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="btn-area"]').exists()).toBe(false)
  })

  it('sin permiteNodoAgregado no renderiza los botones de total agregado', async () => {
    const wrapper = montar(null, null, { permiteNodoAgregado: false })
    const botonArbolHorno = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonArbolHorno?.trigger('click')
    expect(wrapper.findAll('[data-test="btn-arbol-nodo-total"]')).toHaveLength(0)

    const botonHorno = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonHorno?.trigger('click')
    expect(wrapper.findAll('[data-test="btn-drilldown-nodo-total"]')).toHaveLength(0)
  })

  it('el chip de total agregado activo no usa el naranja como color de texto', async () => {
    const wrapper = montar(null, 'nodo-horno-1')
    const botonArbolHorno = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonArbolHorno?.trigger('click')

    const chips = wrapper.findAll('[data-test="btn-arbol-nodo-total"]')
    expect(chips[0]?.attributes('aria-current')).toBe('true')
    expect(chips[0]?.classes()).toContain('text-dm-text-0')
    expect(chips[0]?.classes()).not.toContain('text-dm-primary')
    expect(chips[1]?.classes()).not.toContain('text-dm-primary')
  })

  it('pluraliza el conteo de equipos en singular y plural', async () => {
    const wrapper = montar()
    const botonesArea = wrapper.findAll('[data-test="btn-area"]')
    const composicion = botonesArea.find((b) => b.text().includes('Composición'))
    const horno = botonesArea.find((b) => b.text().includes('Horno'))

    expect(composicion?.text()).toContain('1 dispositivo')
    expect(composicion?.text()).not.toContain('dispositivo(s)')
    expect(horno?.text()).toContain('2 dispositivos')

    await horno?.trigger('click')
    const alimentador = wrapper.findAll('[data-test="btn-alimentador"]')[0]
    expect(alimentador?.text()).toContain('1 dispositivo')
  })
})
