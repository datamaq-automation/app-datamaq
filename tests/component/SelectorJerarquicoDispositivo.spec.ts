import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import type { Dispositivo } from '@/core/types/dispositivo'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import SelectorJerarquicoDispositivo from '@/features/telemetria/components/SelectorJerarquicoDispositivo.vue'
import { dispositivoValido } from '../fixtures'

// El selector expone un modo "texto" (árbol, lo que estas pruebas ejercitan) y uno "gráfico"
// (mini-unifilar, default) vía useSeleccionVisualizacion, que lee/escribe el modo en la URL.
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: { visualizacion: 'texto' } }),
  useRouter: () => ({ push: vi.fn() }),
}))

/**
 * Topología de 3 niveles como la de la planta Planta Alfa real: acometida y transformadores son virtuales
 * (sin medidor propio), los TGBT son los nodos con medidor. Es justo el caso que el árbol anterior
 * no podía representar: solo aparecían los TGBT.
 */
const nodos: NodoUnifilar[] = [
  {
    id: 'acometida',
    parent_id: null,
    nombre: 'Acometida MT',
    tipo: 'acometida',
    nivel_tension: 'MT',
    device_id: null,
    es_virtual: true,
    orden: 0,
  },
  {
    id: 'trafo-arriba',
    parent_id: 'acometida',
    nombre: 'Trafo Arriba',
    tipo: 'transformador',
    nivel_tension: 'MT',
    device_id: null,
    es_virtual: true,
    orden: 1,
  },
  {
    id: 'trafo-abajo',
    parent_id: 'acometida',
    nombre: 'Trafo Abajo',
    tipo: 'transformador',
    nivel_tension: 'MT',
    device_id: null,
    es_virtual: true,
    orden: 2,
  },
  {
    id: 'tgbt-arriba',
    parent_id: 'trafo-arriba',
    nombre: 'TGBT Arriba',
    tipo: 'tgbt',
    nivel_tension: 'BT',
    device_id: 'dev-arriba',
    es_virtual: false,
    orden: 1,
  },
  {
    id: 'tgbt-abajo',
    parent_id: 'trafo-abajo',
    nombre: 'TGBT Abajo',
    tipo: 'tgbt',
    nivel_tension: 'BT',
    device_id: 'dev-abajo',
    es_virtual: false,
    orden: 1,
  },
]

const devArriba: Dispositivo = {
  ...dispositivoValido,
  id: 'dev-arriba',
  nombre: 'Medidor Arriba',
  nodo_unifilar_id: 'tgbt-arriba',
}
const devAbajo: Dispositivo = {
  ...dispositivoValido,
  id: 'dev-abajo',
  nombre: 'Medidor Abajo',
  nodo_unifilar_id: 'tgbt-abajo',
}
const devHuerfano: Dispositivo = {
  ...dispositivoValido,
  id: 'dev-huerfano',
  nombre: 'Medidor de otra planta',
  nodo_unifilar_id: 'node-de-otra-planta',
}

const dispositivos: Dispositivo[] = [devArriba, devAbajo, devHuerfano]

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
      nodos,
      nodoSeleccionadoId,
      permiteNodoAgregado: opciones.permiteNodoAgregado ?? true,
      cargando: opciones.cargando ?? false,
      error: opciones.error ?? null,
      sinPlantasConfiguradas: opciones.sinPlantasConfiguradas ?? false,
    },
  })
}

/** Nombres de nodo visibles en el árbol, en orden de render. */
function nombresVisibles(wrapper: ReturnType<typeof montar>): string[] {
  return wrapper.findAll('[data-test="nombre-nodo-arbol"]').map((n) => n.text())
}

async function expandir(wrapper: ReturnType<typeof montar>, nombreNodo: string): Promise<void> {
  const rama = wrapper
    .findAll('[data-test^="rama-nodo-"]')
    .find((r) => r.find('[data-test="nombre-nodo-arbol"]').text() === nombreNodo)
  await rama?.find('[data-test="btn-expandir-nodo"]').trigger('click')
}

describe('features/telemetria/components/SelectorJerarquicoDispositivo', () => {
  // --- Estructura del árbol (topología eléctrica real, no agrupación por área) ---

  it('pinta la raíz expandida y los nodos intermedios aunque no tengan dispositivos propios', () => {
    // Regresión: el árbol anterior agrupaba solo por el nodo_unifilar_id directo de cada
    // dispositivo, así que acometida y transformadores nunca aparecían.
    const wrapper = montar()

    expect(nombresVisibles(wrapper)).toEqual(['Acometida MT', 'Trafo Arriba', 'Trafo Abajo'])
  })

  it('ofrece "Σ Ver total agregado" en un nodo intermedio sin dispositivos propios', () => {
    // Es el fix funcional: el nodo padre existe en el árbol, así que su agregado es seleccionable.
    const wrapper = montar()

    const chipsPorNodo = wrapper.findAll('[data-test^="rama-nodo-"]').map((r) => ({
      nombre: r.find('[data-test="nombre-nodo-arbol"]').text(),
      conChip: r.find('[data-test="btn-arbol-nodo-total"]').exists(),
    }))
    expect(chipsPorNodo).toEqual(
      expect.arrayContaining([
        { nombre: 'Acometida MT', conChip: true },
        { nombre: 'Trafo Arriba', conChip: true },
      ]),
    )
  })

  it('expande un nodo colapsado y muestra sus hijos y dispositivos', async () => {
    const wrapper = montar()
    // Los medidores del árbol están detrás de dos niveles colapsados (el de "Sin asignar" no).
    expect(wrapper.text()).not.toContain('Medidor Arriba')

    await expandir(wrapper, 'Trafo Arriba')
    expect(nombresVisibles(wrapper)).toContain('TGBT Arriba')

    await expandir(wrapper, 'TGBT Arriba')
    const dispositivosVisibles = wrapper.findAll('[data-test="btn-arbol-dispositivo"]')
    expect(dispositivosVisibles.map((d) => d.text())).toContain('Medidor Arriba')
  })

  it('arranca expandido hasta el dispositivo seleccionado para mostrar dónde está el usuario', () => {
    const wrapper = montar('dev-abajo')

    expect(nombresVisibles(wrapper)).toContain('TGBT Abajo')
    expect(nombresVisibles(wrapper)).not.toContain('TGBT Arriba')
    const activo = wrapper
      .findAll('[data-test="btn-arbol-dispositivo"]')
      .find((d) => d.text().includes('Medidor Abajo'))
    expect(activo?.attributes('aria-current')).toBe('true')
  })

  it('lista en "Sin asignar" los dispositivos cuyo nodo no está en esta jerarquía', () => {
    const wrapper = montar()

    const grupo = wrapper.find('[data-test="grupo-sin-asignar"]')
    expect(grupo.exists()).toBe(true)
    expect(grupo.text()).toContain('Medidor de otra planta')
    // Y no tiene chip de agregado: no hay nodo contra el que pedirlo.
    expect(grupo.find('[data-test="btn-arbol-nodo-total"]').exists()).toBe(false)
  })

  it('no muestra el grupo "Sin asignar" si todos los dispositivos resuelven a un nodo', () => {
    const wrapper = montar(null, null, { dispositivos: [devArriba, devAbajo] })

    expect(wrapper.find('[data-test="grupo-sin-asignar"]').exists()).toBe(false)
  })

  it('muestra el badge de nivel de tensión de cada nodo', () => {
    const wrapper = montar()
    const acometida = wrapper.find('[data-test="rama-nodo-acometida"]')

    expect(acometida.text()).toContain('MT')
  })

  // --- Emits ---

  it('emite "seleccionar" con el id del dispositivo elegido, también desde niveles profundos', async () => {
    const wrapper = montar()
    await expandir(wrapper, 'Trafo Abajo')
    await expandir(wrapper, 'TGBT Abajo')

    const boton = wrapper
      .findAll('[data-test="btn-arbol-dispositivo"]')
      .find((d) => d.text().includes('Medidor Abajo'))
    await boton?.trigger('click')

    expect(wrapper.emitted('seleccionar')?.[0]).toEqual(['dev-abajo'])
  })

  it('emite "seleccionar" desde un dispositivo del grupo "Sin asignar"', async () => {
    const wrapper = montar()
    await wrapper
      .find('[data-test="grupo-sin-asignar"] [data-test="btn-arbol-dispositivo"]')
      .trigger('click')

    expect(wrapper.emitted('seleccionar')?.[0]).toEqual(['dev-huerfano'])
  })

  it('emite "seleccionar-nodo" con el id del nodo padre al elegir su total agregado', async () => {
    const wrapper = montar()
    await wrapper
      .find('[data-test="rama-nodo-acometida"] [data-test="btn-arbol-nodo-total"]')
      .trigger('click')

    expect(wrapper.emitted('seleccionar-nodo')?.[0]).toEqual(['acometida'])
  })

  // --- Semántica, estados y capacidad declarada (H-3, H-4, H-5, H-6, H-9 de la auditoría) ---

  it('el rótulo de la tarjeta es un encabezado h2 con el mismo copy', () => {
    const wrapper = montar()
    const titulo = wrapper.find('h2')
    expect(titulo.exists()).toBe(true)
    expect(titulo.text()).toBe('Qué estás viendo')
  })

  it('el botón de expandir expone aria-expanded y un aria-label con el nombre del nodo', async () => {
    const wrapper = montar()
    const rama = wrapper.find('[data-test="rama-nodo-trafo-arriba"]')
    const boton = rama.find('[data-test="btn-expandir-nodo"]')

    expect(boton.attributes('aria-expanded')).toBe('false')
    expect(boton.attributes('aria-label')).toContain('Trafo Arriba')

    await boton.trigger('click')
    expect(boton.attributes('aria-expanded')).toBe('true')
  })

  it('el dispositivo activo expone aria-current y el inactivo no', async () => {
    const wrapper = montar('dev-arriba')
    await expandir(wrapper, 'Trafo Abajo')
    await expandir(wrapper, 'TGBT Abajo')

    const botones = wrapper.findAll('[data-test="btn-arbol-dispositivo"]')
    const activo = botones.find((d) => d.text().includes('Medidor Arriba'))
    const inactivo = botones.find((d) => d.text().includes('Medidor Abajo'))
    expect(activo?.attributes('aria-current')).toBe('true')
    expect(inactivo?.attributes('aria-current')).toBeUndefined()
  })

  it('el dispositivo activo muestra una marca ✓ no cromática', () => {
    const wrapper = montar('dev-arriba')

    const activo = wrapper
      .findAll('[data-test="btn-arbol-dispositivo"]')
      .find((d) => d.text().includes('Medidor Arriba'))
    expect(activo?.find('span[aria-hidden="true"]').text()).toBe('✓')
  })

  it('el chip de total agregado activo expone aria-current y no usa el naranja como color de texto', () => {
    // Fase 2 (FR-V1): `text-dm-primary` da 2.96:1 sobre `bg-dm-primary/15` en tema claro (falla
    // WCAG AA). Se conserva la identidad primaria en el fondo y el estado viaja por aria-current.
    const wrapper = montar(null, 'trafo-arriba')

    const activo = wrapper.find(
      '[data-test="rama-nodo-trafo-arriba"] [data-test="btn-arbol-nodo-total"]',
    )
    const inactivo = wrapper.find(
      '[data-test="rama-nodo-trafo-abajo"] [data-test="btn-arbol-nodo-total"]',
    )
    expect(activo.attributes('aria-current')).toBe('true')
    expect(activo.classes()).toContain('text-dm-text-0')
    expect(activo.classes()).not.toContain('text-dm-primary')
    expect(inactivo.attributes('aria-current')).toBeUndefined()
    expect(inactivo.classes()).not.toContain('text-dm-primary')
  })

  it('sin permiteNodoAgregado no renderiza ningún chip de total agregado', () => {
    const wrapper = montar(null, null, { permiteNodoAgregado: false })

    expect(wrapper.findAll('[data-test="btn-arbol-nodo-total"]')).toHaveLength(0)
    // Pero el árbol sigue operativo.
    expect(nombresVisibles(wrapper)).toContain('Acometida MT')
  })

  it('muestra el estado de carga mientras se resuelve la jerarquía', () => {
    const wrapper = montar(null, null, { cargando: true })
    const carga = wrapper.find('[data-test="cargando-jerarquia"]')

    expect(carga.exists()).toBe(true)
    expect(carga.attributes('role')).toBe('status')
    expect(wrapper.find('[data-test="nombre-nodo-arbol"]').exists()).toBe(false)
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
    expect(wrapper.find('[data-test="nombre-nodo-arbol"]').exists()).toBe(false)
  })

  it('hacer clic en el nombre del nodo emite seleccionar-nodo cuando permiteNodoAgregado es true', async () => {
    const wrapper = montar(null, null, { permiteNodoAgregado: true })
    const botonNodo = wrapper.find('[data-test="nombre-nodo-arbol"]')

    expect(botonNodo.element.tagName).toBe('BUTTON')
    await botonNodo.trigger('click')
    expect(wrapper.emitted('seleccionar-nodo')).toBeTruthy()
  })

  it('muestra el indicador de contexto activo cuando hay un dispositivo seleccionado', () => {
    const wrapper = montar('dev-arriba')
    const contexto = wrapper.find('[data-test="contexto-seleccion-activa"]')

    expect(contexto.exists()).toBe(true)
    expect(contexto.text()).toContain('Medidor Arriba')
  })

  it('muestra el indicador de contexto activo cuando hay un nodo seleccionado', () => {
    const wrapper = montar(null, 'trafo-arriba', { permiteNodoAgregado: true })
    const contexto = wrapper.find('[data-test="contexto-seleccion-activa"]')

    expect(contexto.exists()).toBe(true)
    expect(contexto.text()).toContain('Trafo Arriba')
    expect(contexto.text()).toContain('Total agregado')
  })
})
