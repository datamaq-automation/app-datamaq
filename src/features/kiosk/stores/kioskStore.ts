import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useKioskStore = defineStore('kiosk', () => {
  const modoKioskActivo = ref(false)
  const intervaloRotacionSegundos = ref(30)
  const vistaActivaIndex = ref(0)
  const vistasDisponibles = ref(['/dashboard', '/cargas', '/unifilar'])

  const vistaActual = computed(() => {
    return vistasDisponibles.value[vistaActivaIndex.value] ?? '/dashboard'
  })

  function activarModoKiosk() {
    modoKioskActivo.value = true
  }

  function desactivarModoKiosk() {
    modoKioskActivo.value = false
  }

  function rotarSiguienteVista() {
    if (vistasDisponibles.value.length === 0) return
    vistaActivaIndex.value = (vistaActivaIndex.value + 1) % vistasDisponibles.value.length
  }

  return {
    modoKioskActivo,
    intervaloRotacionSegundos,
    vistaActivaIndex,
    vistasDisponibles,
    vistaActual,
    activarModoKiosk,
    desactivarModoKiosk,
    rotarSiguienteVista,
  }
})
