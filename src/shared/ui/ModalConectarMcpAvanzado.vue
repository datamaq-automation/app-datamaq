<script setup lang="ts">
import BaseButton from '@/shared/ui/BaseButton.vue'
import type { PromptSugeridoMcp } from '@/shared/ui/mcpSnippets'

defineProps<{
  pestañaActiva: 'web' | 'avanzado' | 'prompts' | 'tokens'
  subPestañaAvanzada: 'desktop' | 'cli'
  jsonClaudeDesktop: string
  comandoClaudeCode: string
  copiadoJson: boolean
  copiadoCli: boolean
  promptsSugeridos: readonly PromptSugeridoMcp[]
  idPromptCopiado: string | null
}>()

const emit = defineEmits<{
  'update:subPestañaAvanzada': [valor: 'desktop' | 'cli']
  descargarJson: []
  copiarJson: []
  copiarCli: []
  copiarPrompt: [id: string, texto: string]
}>()
</script>

<template>
  <!-- ============================================== -->
  <!-- PESTAÑA 2: Claude Desktop y CLI (Avanzado)     -->
  <!-- ============================================== -->
  <div v-if="pestañaActiva === 'avanzado'" class="space-y-4" data-test="contenido-tab-avanzado">
    <div
      class="rounded-xl border border-dm-warning/20 bg-dm-warning/10 p-3 text-xs text-dm-warning"
    >
      <span class="font-semibold">Modo Avanzado:</span> Para ingenieros y auditores avanzados que
      utilizan la aplicación de escritorio o terminal.
    </div>

    <!-- Sub-selector Desktop vs CLI -->
    <div class="flex gap-2">
      <button
        type="button"
        class="rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition"
        :class="
          subPestañaAvanzada === 'desktop'
            ? 'bg-dm-primary text-dm-on-primary'
            : 'bg-dm-surface-1 text-dm-text-muted hover:text-dm-text-0'
        "
        data-test="subtab-desktop"
        @click="emit('update:subPestañaAvanzada', 'desktop')"
      >
        Claude Desktop (JSON)
      </button>
      <button
        type="button"
        class="rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition"
        :class="
          subPestañaAvanzada === 'cli'
            ? 'bg-dm-primary text-dm-on-primary'
            : 'bg-dm-surface-1 text-dm-text-muted hover:text-dm-text-0'
        "
        data-test="subtab-cli"
        @click="emit('update:subPestañaAvanzada', 'cli')"
      >
        Claude Code CLI (Terminal)
      </button>
    </div>

    <!-- Contenido Sub-Pestaña: Claude Desktop -->
    <div
      v-if="subPestañaAvanzada === 'desktop'"
      class="space-y-3"
      data-test="contenido-desktop-avanzado"
    >
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p class="text-xs text-dm-text-muted">
          Agregá este bloque en tu archivo
          <code class="font-mono text-dm-text-0">claude_desktop_config.json</code>:
        </p>
        <div class="flex items-center gap-2">
          <BaseButton
            variante="secundario"
            tipo="button"
            class="!py-1 !px-2.5 text-xs"
            data-test="btn-descargar-json"
            @click="emit('descargarJson')"
          >
            Descargar JSON
          </BaseButton>
          <BaseButton
            variante="primario"
            tipo="button"
            class="!py-1 !px-2.5 text-xs"
            data-test="btn-copiar-json"
            @click="emit('copiarJson')"
          >
            {{ copiadoJson ? '¡Copiado!' : 'Copiar Configuración' }}
          </BaseButton>
        </div>
      </div>

      <pre
        class="overflow-x-auto rounded-xl border border-dm-text-0/10 bg-dm-surface-1/70 p-3.5 font-mono text-xs text-dm-text-0 leading-relaxed"
        data-test="bloque-codigo-json"
      ><code>{{ jsonClaudeDesktop }}</code></pre>

      <div class="text-[11px] text-dm-text-muted space-y-1">
        <p class="font-semibold text-dm-text-0">Ubicación del archivo de configuración:</p>
        <p>
          • <strong>macOS:</strong>
          <code>~/Library/Application Support/Claude/claude_desktop_config.json</code>
        </p>
        <p>• <strong>Windows:</strong> <code>%APPDATA%\Claude\claude_desktop_config.json</code></p>
      </div>
    </div>

    <!-- Contenido Sub-Pestaña: Claude Code CLI -->
    <div v-if="subPestañaAvanzada === 'cli'" class="space-y-3" data-test="contenido-cli-avanzado">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p class="text-xs text-dm-text-muted">
          Ejecutá este comando en tu terminal para registrar el servidor MCP con transporte SSE:
        </p>
        <BaseButton
          variante="primario"
          tipo="button"
          class="!py-1 !px-2.5 text-xs shrink-0"
          data-test="btn-copiar-cli"
          @click="emit('copiarCli')"
        >
          {{ copiadoCli ? '¡Copiado!' : 'Copiar Comando' }}
        </BaseButton>
      </div>

      <pre
        class="overflow-x-auto rounded-xl border border-dm-text-0/10 bg-dm-surface-1/70 p-3.5 font-mono text-xs text-dm-primary break-all leading-relaxed"
        data-test="bloque-codigo-cli"
      ><code>{{ comandoClaudeCode }}</code></pre>

      <p class="text-[11px] text-dm-text-muted">
        Transporte SSE Remoto Directo. No requiere compilar ni instalar extensiones.
      </p>
    </div>
  </div>

  <!-- ============================================== -->
  <!-- PESTAÑA 3: Prompts Sugeridos                  -->
  <!-- ============================================== -->
  <div v-if="pestañaActiva === 'prompts'" class="space-y-3" data-test="contenido-tab-prompts">
    <p class="text-xs text-dm-text-muted">
      Ejemplos probados para consultar directamente desde Claude una vez conectado:
    </p>

    <div class="space-y-2.5">
      <div
        v-for="p in promptsSugeridos"
        :key="p.id"
        class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-3 space-y-2"
        :data-test="'prompt-card-' + p.id"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-dm-text-0">{{ p.titulo }}</span>
          <button
            type="button"
            class="text-xs font-medium text-dm-primary hover:underline cursor-pointer"
            :data-test="'btn-copiar-prompt-' + p.id"
            @click="emit('copiarPrompt', p.id, p.texto)"
          >
            {{ idPromptCopiado === p.id ? '¡Copiado!' : 'Copiar Prompt' }}
          </button>
        </div>
        <p
          class="text-xs text-dm-text-muted italic bg-dm-surface-0/60 p-2.5 rounded-lg border border-dm-text-0/5"
        >
          "{{ p.texto }}"
        </p>
      </div>
    </div>
  </div>
</template>
