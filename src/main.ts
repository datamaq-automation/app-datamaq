import { createPinia } from 'pinia'
import { createApp } from 'vue'

import { router } from '@/app/router'
import { useAuthStore } from '@/features/auth/stores/authStore'
import App from '@/App.vue'
import '@/app/styles/main.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

window.addEventListener('auth:unauthorized', () => {
  useAuthStore(pinia).cerrarSesion()
  void router.push('/login')
})

app.mount('#app')
