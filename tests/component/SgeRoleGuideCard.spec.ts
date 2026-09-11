import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SgeRoleGuideCard from '@/features/telemetria/components/SgeRoleGuideCard.vue'
import type { SgeDocArticle } from '@/core/types/sgeDocs'

describe('SgeRoleGuideCard.vue', () => {
  const articuloSinDoc: SgeDocArticle = {
    id: 'art-01',
    titulo: 'Protocolo de Operación Test',
    categoria: 'operacion',
    rolesPermitidos: ['operador'],
    resumen: 'Resumen descriptivo del procedimiento.',
    puntosClave: ['Punto 1', 'Punto 2'],
    accionesInmediatas: ['Accion inmediata 1'],
    referenciaIso: 'Cláusula 8.1',
  }

  const articuloConDoc: SgeDocArticle = {
    ...articuloSinDoc,
    id: 'art-02',
    documentoUrl: '/archivos/sge/informe.pdf',
  }

  it('renderiza título, categoría, referencia ISO y acciones', () => {
    const wrapper = mount(SgeRoleGuideCard, {
      props: { articulo: articuloSinDoc },
    })

    expect(wrapper.find('[data-test="sge-card-articulo"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Protocolo de Operación Test')
    expect(wrapper.text()).toContain('OPERACION')
    expect(wrapper.text()).toContain('Cláusula 8.1')
    expect(wrapper.text()).toContain('Accion inmediata 1')
    expect(wrapper.find('[data-test="link-documento-sge"]').exists()).toBe(false)
  })

  it('renderiza enlace al documento oficial cuando documentoUrl está presente', () => {
    const wrapper = mount(SgeRoleGuideCard, {
      props: { articulo: articuloConDoc },
    })

    const linkDoc = wrapper.find('[data-test="link-documento-sge"]')
    expect(linkDoc.exists()).toBe(true)
    expect(linkDoc.attributes('href')).toBe('/archivos/sge/informe.pdf')
    expect(linkDoc.attributes('target')).toBe('_blank')
    expect(linkDoc.text()).toContain('Descargar Informe / Documento Oficial (PDF)')
  })
})
