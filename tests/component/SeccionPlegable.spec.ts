import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import SeccionPlegable from '@/shared/ui/SeccionPlegable.vue'

const montar = (abiertoPorDefecto: boolean, clave = 'fases') =>
  mount(SeccionPlegable, {
    props: { titulo: 'Detalle por fase', clave, abiertoPorDefecto },
    slots: { default: '<p data-test="contenido">R S T</p>' },
  })

describe('shared/ui/SeccionPlegable', () => {
  beforeEach(() => localStorage.clear())

  it.each([true, false])('arranca según el valor por defecto (%s)', (abierto) => {
    const wrapper = montar(abierto)
    expect(wrapper.find('[data-test="contenido"]').exists()).toBe(abierto)
    expect(wrapper.get('button').attributes('aria-expanded')).toBe(String(abierto))
  })

  it('recuerda lo que la persona eligió, solo para esa sección', async () => {
    await montar(true).get('button').trigger('click')

    expect(montar(true).find('[data-test="contenido"]').exists()).toBe(false)
    expect(montar(true, 'otra').find('[data-test="contenido"]').exists()).toBe(true)
  })

  it('sin almacenamiento disponible igual abre y cierra', async () => {
    const leer = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    const escribir = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    const wrapper = montar(false)
    await wrapper.get('button').trigger('click')
    expect(wrapper.find('[data-test="contenido"]').exists()).toBe(true)
    leer.mockRestore()
    escribir.mockRestore()
  })
})
