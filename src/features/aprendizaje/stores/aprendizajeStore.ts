import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface GuiaCapacitacion {
  id: string
  titulo: string
  categoria: 'normativas' | 'eficiencia' | 'mantenimiento'
  descripcion: string
  duracionMinutos: number
}

export const useAprendizajeStore = defineStore('aprendizaje', () => {
  const guias = ref<GuiaCapacitacion[]>([
    {
      id: 'guia-1',
      titulo: 'Optimización del Factor de Potencia (cos φ)',
      categoria: 'eficiencia',
      descripcion:
        'Aprende a eliminar recargos tarifarios instalando bancos de capacitores automáticos.',
      duracionMinutos: 15,
    },
    {
      id: 'guia-2',
      titulo: 'Normativa ENRE y Resolución 85/2024',
      categoria: 'normativas',
      descripcion: 'Límites admisibles de cos φ, penalizaciones e inspecciones de metrología.',
      duracionMinutos: 20,
    },
    {
      id: 'guia-3',
      titulo: 'Mantenimiento Preventivo de Tableros Eléctricos',
      categoria: 'mantenimiento',
      descripcion: 'Inspección termográfica, desbalance de corrientes y ajuste de protecciones.',
      duracionMinutos: 25,
    },
  ])

  function guiasPorCategoria(cat: 'normativas' | 'eficiencia' | 'mantenimiento') {
    return guias.value.filter((g) => g.categoria === cat)
  }

  return {
    guias,
    guiasPorCategoria,
  }
})
