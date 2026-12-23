import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import SvgUnifilarCanvas from '@/features/unifilar/components/SvgUnifilarCanvas.vue'
import { useSvgPanZoom } from '@/features/unifilar/composables/useSvgPanZoom'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'
import SimboloAcometidaMT from '@/shared/ui/electrotecnia/SimboloAcometidaMT.vue'
import SimboloTrafo from '@/shared/ui/electrotecnia/SimboloTrafo.vue'

const rectangulo = (width: number, height: number) =>
  ({ getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) }) as SVGSVGElement

describe('ajuste del unifilar al contenido', () => {
  it('encuadra un contenido corrido a la izquierda, centrado y completo', () => {
    const pz = useSvgPanZoom({ baseWidth: 1100, baseHeight: 680 })
    pz.setSvgElement(rectangulo(1000, 600))
    pz.ajustarAContenido({ x: -60, y: 20, width: 220, height: 80 })
    const { minX, minY, width, height } = pz.viewBox
    expect(minX).toBeLessThan(-60)
    expect(minX + width).toBeGreaterThan(160)
    expect(minX + width / 2).toBeCloseTo(50)
    expect(minY + height / 2).toBeCloseTo(60)
    // Un nodo solo no se agranda hasta ocupar toda la pantalla.
    expect(1000 / width).toBeLessThanOrEqual(1.6)
  })

  it('en pantalla angosta arranca legible, y «Centrar» muestra el diagrama completo', () => {
    const pz = useSvgPanZoom({ baseWidth: 1100, baseHeight: 680 })
    pz.setSvgElement(rectangulo(328, 380))
    pz.ajustarAContenido({ x: 0, y: 0, width: 1400, height: 500 })
    expect(328 / pz.viewBox.width).toBeGreaterThanOrEqual(0.55)
    pz.resetView()
    expect(pz.viewBox.minX).toBeLessThan(0)
    expect(pz.viewBox.minX + pz.viewBox.width).toBeGreaterThan(1400)
  })

  it('se arrastra con un dedo', () => {
    const pz = useSvgPanZoom({ baseWidth: 1000, baseHeight: 600 })
    pz.onTouchStart({ touches: [{ clientX: 100, clientY: 100 }] } as unknown as TouchEvent)
    pz.onTouchMove({ touches: [{ clientX: 120, clientY: 130 }] } as unknown as TouchEvent)
    expect(pz.viewBox.minX).toBe(-20)
    pz.onMouseUp()
    expect(pz.isDragging.value).toBe(false)
  })
})

describe('nodos del unifilar', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('se eligen con el teclado y anuncian nombre y tipo', async () => {
    const store = useUnifilarStore()
    await store.inicializarConNodos('p', [
      {
        id: 'n1',
        parent_id: null,
        nombre: 'Tablero de bombas de riego norte',
        tipo: 'tgbt',
        nivel_tension: 'BT',
        device_id: null,
        es_virtual: false,
        orden: 0,
      },
    ])
    const wrapper = mount(SvgUnifilarCanvas)
    const nodo = wrapper.get('[data-test="nodo-unifilar-dinamico"]')
    expect(nodo.attributes('role')).toBe('button')
    expect(nodo.attributes('tabindex')).toBe('0')
    // El nombre accesible sale del contenido: nombre completo (title) y tipo.
    expect(nodo.text()).toContain('Tablero de bombas de riego norte')
    expect(nodo.text()).toContain('TGBT')
    await nodo.trigger('keydown.enter')
    await nodo.trigger('keydown.space')
    expect(wrapper.emitted('select-node')).toEqual([['n1'], ['n1']])

    // El nombre entra en su caja (≈6,4 px por carácter a 11 px).
    const texto = nodo.get('text').element.firstChild!.textContent!.trim()
    expect(Number(nodo.get('rect').attributes('width'))).toBeGreaterThanOrEqual(texto.length * 6.4)
  })

  it('la acometida no afirma que la red es trifásica: ese dato no llega', () => {
    const wrapper = mount(SimboloAcometidaMT, { props: { x: 0, y: 0, tensionV: 13200 } })
    expect(wrapper.text()).toContain('13.2 kV')
    expect(wrapper.text()).not.toContain('Trifásica')
  })

  it('el transformador muestra la relación de tensión de su placa', () => {
    const info = {
      tag: 'TR-1',
      potencia_kVA: 500,
      tension_primaria_V: 33000,
      tension_secundaria_V: 400,
      ucc_porcentaje: 5,
      grupo_conexion: 'Dyn5',
      regimen_neutro: 'TN-S',
    }
    const wrapper = mount(SimboloTrafo, { props: { x: 0, y: 0, info: info as never } })
    expect(wrapper.text()).toContain('33.0 / 0.4 kV')
  })
})
