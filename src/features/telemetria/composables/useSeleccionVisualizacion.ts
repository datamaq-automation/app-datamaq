import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

type ModoVisualizacion = 'texto' | 'grafico'

export function useSeleccionVisualizacion() {
  const route = useRoute()
  const router = useRouter()

  const modo = computed(() => {
    const valor = route?.query?.visualizacion ?? 'grafico'
    return (valor === 'texto' ? 'texto' : 'grafico') as ModoVisualizacion
  })

  function cambiarModo(nuevoModo: ModoVisualizacion): void {
    void router.push({
      query: {
        ...route.query,
        visualizacion: nuevoModo,
      },
    })
  }

  function alternarModo(): void {
    cambiarModo(modo.value === 'texto' ? 'grafico' : 'texto')
  }

  return {
    modo,
    cambiarModo,
    alternarModo,
  }
}
