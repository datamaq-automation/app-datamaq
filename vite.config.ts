import { execSync } from 'node:child_process'
import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

import { MARCA_POLITICO, resolverMarca } from './src/shared/config/marcas'
import { configurarPWA } from './vite.pwa'
import { resolverProxyConfig } from './vite.proxy'
import { inyectarTituloDeMarca } from './vite.titulo'
import { pluginEstadoDev } from './vite.estado-dev'
import { resolverPuertos } from './scripts/puertos.mjs'

function obtenerCommitGit(): string {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim()
  } catch {
    return 'desconocido'
  }
}

function obtenerRamaGit(): string {
  try {
    const salida = execSync('git rev-parse --abbrev-ref HEAD').toString().trim()
    return !salida || salida === 'HEAD' ? '' : salida
  } catch {
    return ''
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const marca = resolverMarca(env.VITE_MARCA)
  const puertos = resolverPuertos()

  return {
    plugins: [
      vue(),
      tailwindcss(),
      inyectarTituloDeMarca(marca.nombreCorto),
      pluginEstadoDev(),
      ...configurarPWA(marca),
    ],
    define: {
      __APP_VERSION__: JSON.stringify(obtenerCommitGit()),
      __APP_BRANCH__: JSON.stringify(obtenerRamaGit()),
      __APP_BUILD_DATE__: JSON.stringify(new Date().toISOString()),
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      host: '0.0.0.0',
      port: marca === MARCA_POLITICO ? puertos.roles : puertos.app,
      strictPort: puertos.esWorktree,
      allowedHosts: ['app-dev1.datamaq.com.ar'],
      proxy: resolverProxyConfig(mode, env),
    },
  }
})
