import { createPinia } from 'pinia'
import { createApp } from 'vue'

import { router } from '@/app/router'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { restaurarSesion } from '@/features/auth/services/restaurarSesion'
import App from '@/App.vue'
import '@/app/styles/main.css'

async function arrancar(): Promise<void> {
  const app = createApp(App)
  const pinia = createPinia()

  app.use(pinia)
  app.use(router)

  window.addEventListener('auth:unauthorized', () => {
    useAuthStore(pinia).cerrarSesion()
    void router.push('/login')
  })

  await restaurarSesion(pinia)
  app.mount('#app')
}

void arrancar()
