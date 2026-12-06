<script setup lang="ts">
import type { TokenMcp } from '@/core/types/integraciones'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { formatearFechaToken } from '@/shared/ui/mcpSnippets'

defineProps<{
  tokens: TokenMcp[]
  cargandoTokens: boolean
  generandoToken: boolean
  revocandoTokenId: string | null
  errorTokens: string | null
  nombreNuevoToken: string
  tokenSecretoGenerado: string | null
  copiadoTokenSecreto: boolean
}>()

const emit = defineEmits<{
  'update:nombreNuevoToken': [valor: string]
  copiarTokenSecreto: []
  crearToken: []
  revocarToken: [id: string]
}>()

const formatearFecha = formatearFechaToken
</script>

<template>
  <!-- ============================================== -->
  <!-- PESTAÑA 4: Tokens PAT Activos                 -->
  <!-- ============================================== -->
  <div class="space-y-4" data-test="contenido-tab-tokens">
    <div class="space-y-1">
      <h3 class="text-xs font-semibold text-dm-text-0">
        Gestión de Tokens de Acceso Personal (PAT)
      </h3>
      <p class="text-[11px] text-dm-text-muted">
        Tokens de larga duración para Claude Desktop o scripts automatizados. Conectados a
        <code class="font-mono">/api/v1/auth/tokens-mcp</code>.
      </p>
    </div>

    <!-- Alerta de Token recién generado -->
    <div
      v-if="tokenSecretoGenerado"
      data-test="alerta-token-generado"
      class="rounded-xl border border-dm-success/40 bg-dm-success/10 p-3 space-y-2 text-xs"
    >
      <div class="flex items-center justify-between">
        <span class="font-semibold text-dm-success"
          >¡Token generado con éxito! Guardalo ahora:</span
        >
        <button
          type="button"
          data-test="btn-copiar-token-secreto"
          class="text-xs font-bold text-dm-primary underline cursor-pointer"
          @click="emit('copiarTokenSecreto')"
        >
          {{ copiadoTokenSecreto ? '¡Copiado!' : 'Copiar Token' }}
        </button>
      </div>
      <code class="block font-mono text-[11px] text-dm-text-0 break-all select-all">
        {{ tokenSecretoGenerado }}
      </code>
      <p class="text-[11px] text-dm-text-muted">
        Por seguridad, este secreto no volverá a mostrarse. Ya se encuentra inyectado en los
        snippets de la pestaña Avanzado.
      </p>
    </div>

    <!-- Formulario para crear nuevo token -->
    <div v-else class="flex flex-col sm:flex-row gap-2">
      <input
        :value="nombreNuevoToken"
        type="text"
        data-test="input-nombre-token"
        placeholder="Nombre (ej. Claude Desktop Oficina)"
        class="flex-1 rounded-xl border border-dm-text-0/15 bg-dm-surface-0 px-3 py-1.5 text-xs text-dm-text-0 placeholder:text-dm-text-muted/60 outline-none focus:border-dm-primary focus:ring-1 focus:ring-dm-primary"
        @input="emit('update:nombreNuevoToken', ($event.target as HTMLInputElement).value)"
        @keydown.enter.prevent="emit('crearToken')"
      />
      <BaseButton
        variante="primario"
        tipo="button"
        class="!py-1.5 !px-3 text-xs shrink-0"
        :deshabilitado="generandoToken || !nombreNuevoToken.trim()"
        data-test="btn-crear-token"
        @click="emit('crearToken')"
      >
        {{ generandoToken ? 'Generando…' : 'Generar Token PAT' }}
      </BaseButton>
    </div>

    <p v-if="errorTokens" class="text-[11px] text-dm-danger" role="alert">
      {{ errorTokens }}
    </p>

    <!-- Lista de tokens existentes -->
    <div v-if="cargandoTokens" class="py-6 text-center text-xs text-dm-text-muted">
      Cargando tokens de acceso...
    </div>

    <div
      v-else-if="tokens.length === 0"
      data-test="sin-tokens"
      class="rounded-xl border border-dashed border-dm-text-0/15 p-5 text-center text-xs text-dm-text-muted"
    >
      No tenés tokens de acceso activos creados aún. Usá el formulario superior para generar uno.
    </div>

    <ul v-else class="divide-y divide-dm-text-0/10" data-test="lista-tokens">
      <li
        v-for="t in tokens"
        :key="t.id"
        class="flex items-center justify-between py-2.5 gap-3"
        :data-test="'item-token-' + t.id"
      >
        <div class="space-y-0.5">
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-dm-text-0">{{ t.nombre }}</span>
            <BaseBadge :etiqueta="t.prefijo" variante="info" />
          </div>
          <p class="text-[11px] text-dm-text-muted">
            Creado: {{ formatearFecha(t.creado_en) }} · Último uso:
            {{ formatearFecha(t.ultimo_uso_en) }}
          </p>
        </div>

        <BaseButton
          variante="secundario"
          tipo="button"
          class="!py-1 !px-2.5 text-xs text-dm-danger hover:border-dm-danger"
          :deshabilitado="revocandoTokenId === t.id"
          :data-test="'btn-revocar-token-' + t.id"
          @click="emit('revocarToken', t.id)"
        >
          {{ revocandoTokenId === t.id ? 'Revocando…' : 'Revocar' }}
        </BaseButton>
      </li>
    </ul>
  </div>
</template>
