<script setup lang="ts">
import { computed } from 'vue'

import { ALCANCE_PERMISO_MCP, textoAceptacionPorRol } from '@/core/constants/aceptacionMcp'
import { resolverMcpUrl } from '@/shared/config/constants'

// Guía de conexión del MCP con el conector OAuth de Claude y ChatGPT (decisión 2026-10-15, opción A).
// Detrás de un flag apagado por defecto: sin `VITE_FEATURE_GUIA_MCP=true` no se renderiza nada.
// El rol llega por prop y solo elige el texto de aceptación; no es un control de seguridad.
const props = defineProps<{ rol?: string | null }>()

const habilitada = computed(() => import.meta.env.VITE_FEATURE_GUIA_MCP === 'true')
const urlServidorMcp = computed(() => resolverMcpUrl())
const textoAceptacion = computed(() => textoAceptacionPorRol(props.rol))

const pasos = [
  'En Claude o en ChatGPT, abrí la sección de conectores y agregá un conector personalizado con esta dirección:',
  'Te vamos a pedir que inicies sesión en DataMaq y que toques «Autorizar Conexión».',
  'Verificá que el conector aparezca como conectado en tu asistente.',
]
</script>

<template>
  <section
    v-if="habilitada"
    data-test="guia-conexion-mcp-claude"
    class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/50 p-4 space-y-3"
  >
    <div>
      <h3 class="text-sm font-semibold text-dm-text-0">Cómo conectar tu asistente de IA</h3>
      <p class="text-xs text-dm-text-muted">
        Conectá Claude o ChatGPT a tus datos de DataMaq con el conector OAuth. No hace falta copiar
        ningún token. El nombre de los menús puede variar según la versión del proveedor.
      </p>
    </div>

    <ol class="list-decimal space-y-1.5 pl-5 text-xs text-dm-text-0" data-test="guia-pasos-mcp">
      <li v-for="(paso, indice) in pasos" :key="indice">
        {{ paso }}
        <code
          v-if="indice === 0 && urlServidorMcp"
          class="block pt-1 font-mono text-[11px] text-dm-primary break-all"
        >
          {{ urlServidorMcp }}
        </code>
        <span
          v-else-if="indice === 0"
          class="block pt-1 text-[11px] text-dm-text-muted italic"
          data-test="aviso-url-mcp"
        >
          URL del conector no configurada
        </span>
      </li>
    </ol>

    <div class="space-y-1 border-t border-dm-text-0/10 pt-3 text-xs text-dm-text-muted">
      <h4 class="font-semibold text-dm-text-0">Para desconectar</h4>
      <p>
        Revocá la conexión desde la sección «Conexiones activas» de esta página. Revocarla es la
        forma de quitar el acceso desde DataMaq. No garantizamos que una conexión ya abierta se
        corte al instante.
      </p>
    </div>

    <div class="space-y-1 border-t border-dm-text-0/10 pt-3 text-xs text-dm-text-muted">
      <h4 class="font-semibold text-dm-text-0">Datos que recibe la IA</h4>
      <p data-test="texto-aceptacion-mcp">{{ textoAceptacion }}</p>
      <p data-test="alcance-permiso-mcp">{{ ALCANCE_PERMISO_MCP }}</p>
    </div>
  </section>
</template>
