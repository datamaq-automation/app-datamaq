import { onMounted, onUnmounted, ref, type Ref } from 'vue'

/**
 * Estado + cierre por click-afuera/Escape para un menú/popover hand-rolled (sin dependencia
 * externa). Ya se repetía a mano en el menú de Documentación del Dashboard y la leyenda IEC del
 * Unifilar antes de extraerlo acá.
 */
export function useMenuDesplegable(): {
  abierto: Ref<boolean>
  contenedorRef: Ref<HTMLElement | null>
  alternar: () => void
  cerrar: () => void
} {
  const abierto = ref(false)
  const contenedorRef = ref<HTMLElement | null>(null)

  function alternar(): void {
    abierto.value = !abierto.value
  }

  function cerrar(): void {
    abierto.value = false
  }

  function alClicFuera(evento: MouseEvent): void {
    if (abierto.value && !contenedorRef.value?.contains(evento.target as Node)) {
      cerrar()
    }
  }

  onMounted(() => {
    window.addEventListener('click', alClicFuera)
  })

  onUnmounted(() => {
    window.removeEventListener('click', alClicFuera)
  })

  return { abierto, contenedorRef, alternar, cerrar }
}
