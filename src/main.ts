import { createPinia } from 'pinia'
import { createApp } from 'vue'

import { router } from '@/app/router'
import { manejarErrorModuloDinamico } from '@/app/router/errorModulos'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { cerrarSesionPorRolRetirado } from '@/features/auth/services/cerrarSesionPorRolRetirado'
import { restaurarSesion } from '@/features/auth/services/restaurarSesion'
import { logInfo } from '@/shared/utils/logger'
import App from '@/App.vue'
import '@/app/styles/main.css'

async function arrancar(): Promise<void> {
  const app = createApp(App)
  const pinia = createPinia()

  app.use(pinia)
  await restaurarSesion(pinia)

  app.use(router)

  function resetearStoresSesion(): void {
    useDispositivosStore(pinia).$reset()
    useTelemetriaStore(pinia).$reset()
    useJerarquiaDispositivosStore(pinia).$reset()
    useAlertasStore(pinia).$reset()
  }

  window.addEventListener('auth:logout', () => {
    resetearStoresSesion()
  })

  window.addEventListener('auth:unauthorized', () => {
    logInfo('auth:unauthorized', { ruta: router.currentRoute.value.name })
    const auth = useAuthStore(pinia)
    auth.marcarAvisoCierre('sesion_expirada')
    auth.cerrarSesion()
    resetearStoresSesion()
    void router.push({ name: 'login', query: { aviso: 'sesion_expirada' } })
  })

  // Tras cambiar la contraseña el backend revoca todas las sesiones: cierre local, sin llamar a
  // /logout con el token anterior, y aviso en /login (specs/done/cambio-contrasena-cableado-backend.md §3.2).
  window.addEventListener('auth:cambio-contrasena', () => {
    logInfo('auth:cambio_contrasena', {})
    useAuthStore(pinia).cerrarSesion()
    resetearStoresSesion()
    void router.push({ name: 'login', query: { aviso: 'contrasena_cambiada' } })
  })

  // Rol retirado detectado fuera del store de sesión (p. ej. la vista de OAuth, que no puede importar
  // de features/auth): cierre local y el guard del router lleva a /login con el aviso.
  window.addEventListener('auth:rol-retirado', () => {
    logInfo('auth:rol_retirado', {})
    const auth = useAuthStore(pinia)
    auth.marcarAvisoCierre()
    void cerrarSesionPorRolRetirado(auth).then(() => router.push('/login'))
  })

  // Captura fallos de carga diferida emitidos por el runtime de Vite (chunks obsoletos tras deploy)
  window.addEventListener('vite:preloadError', (event) => {
    const errorEvent = event as Event & { payload?: unknown; preventDefault: () => void }
    errorEvent.preventDefault()
    manejarErrorModuloDinamico(errorEvent.payload)
  })

  await router.isReady()
  app.mount('#app')
}

void arrancar()
