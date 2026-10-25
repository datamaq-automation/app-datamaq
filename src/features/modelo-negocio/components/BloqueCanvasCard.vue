<script setup lang="ts">
import { computed, ref } from 'vue'

import type { BloqueCanvas, ItemCanvas } from '@/core/schemas/modeloNegocio'
import { TEXTO_ITEM_CANVAS_MAX } from '@/core/schemas/modeloNegocio'

const props = defineProps<{
  bloque: BloqueCanvas
  titulo: string
  error?: string | null
}>()

const emit = defineEmits<{
  (e: 'agregar', texto: string): void
  (e: 'editar', id: string, texto: string): void
  (e: 'eliminar', id: string): void
}>()

const idBase = computed(() => `bloque-${props.bloque.clave}`)
const idTitulo = computed(() => `${idBase.value}-titulo`)
const idError = computed(() => `${idBase.value}-error`)

const nuevoTexto = ref('')
const edicionId = ref<string | null>(null)
const edicionTexto = ref('')

function enviarNuevo(): void {
  if (nuevoTexto.value.trim() === '') return
  emit('agregar', nuevoTexto.value)
  nuevoTexto.value = ''
}

function iniciarEdicion(item: ItemCanvas): void {
  edicionId.value = item.id
  edicionTexto.value = item.texto
}

function cancelarEdicion(): void {
  edicionId.value = null
  edicionTexto.value = ''
}

function guardarEdicion(): void {
  if (edicionId.value === null || edicionTexto.value.trim() === '') return
  emit('editar', edicionId.value, edicionTexto.value)
  cancelarEdicion()
}
</script>

<template>
  <section
    :aria-labelledby="idTitulo"
    :data-test="`bloque-${bloque.clave}`"
    class="flex flex-col gap-3 rounded-lg border border-dm-text-0/10 bg-dm-surface-1/60 p-4"
  >
    <h2 :id="idTitulo" class="text-sm font-semibold text-dm-text-0">{{ titulo }}</h2>

    <p
      v-if="bloque.items.length === 0"
      :data-test="`vacio-${bloque.clave}`"
      class="text-xs text-dm-text-muted"
    >
      Sin contenido todavía.
    </p>

    <ul v-else class="flex flex-col gap-2">
      <li
        v-for="item in bloque.items"
        :key="item.id"
        class="rounded-md bg-dm-surface-0/60 p-2 text-xs text-dm-text-0"
      >
        <form
          v-if="edicionId === item.id"
          class="flex flex-col gap-2"
          @submit.prevent="guardarEdicion"
        >
          <label :for="`${idBase}-editar-${item.id}`" class="sr-only">Editar texto</label>
          <input
            :id="`${idBase}-editar-${item.id}`"
            v-model="edicionTexto"
            type="text"
            :maxlength="TEXTO_ITEM_CANVAS_MAX"
            class="rounded-md border border-dm-text-0/20 bg-dm-surface-0 px-2 py-1 text-xs text-dm-text-0"
          />
          <div class="flex gap-2">
            <button
              type="submit"
              class="rounded-md px-2 py-1 font-medium text-dm-primary underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2"
            >
              Guardar
            </button>
            <button
              type="button"
              class="rounded-md px-2 py-1 text-dm-text-muted hover:text-dm-text-0 focus-visible:outline focus-visible:outline-2"
              @click="cancelarEdicion"
            >
              Cancelar
            </button>
          </div>
        </form>

        <div v-else class="flex items-start justify-between gap-2">
          <span class="break-words">{{ item.texto }}</span>
          <div class="flex shrink-0 gap-2">
            <button
              type="button"
              :aria-label="`Editar: ${item.texto}`"
              class="rounded-md px-2 py-1 text-dm-text-muted hover:text-dm-text-0 focus-visible:outline focus-visible:outline-2"
              @click="iniciarEdicion(item)"
            >
              Editar
            </button>
            <button
              type="button"
              :aria-label="`Eliminar: ${item.texto}`"
              class="rounded-md px-2 py-1 text-dm-text-muted hover:text-red-400 focus-visible:outline focus-visible:outline-2"
              @click="emit('eliminar', item.id)"
            >
              Eliminar
            </button>
          </div>
        </div>
      </li>
    </ul>

    <form class="flex flex-col gap-2" @submit.prevent="enviarNuevo">
      <label :for="`${idBase}-nuevo`" class="text-[11px] font-medium text-dm-text-muted"
        >Nuevo ítem</label
      >
      <div class="flex gap-2">
        <input
          :id="`${idBase}-nuevo`"
          v-model="nuevoTexto"
          type="text"
          :maxlength="TEXTO_ITEM_CANVAS_MAX"
          :aria-describedby="error ? idError : undefined"
          :aria-invalid="error ? 'true' : undefined"
          class="min-w-0 flex-1 rounded-md border border-dm-text-0/20 bg-dm-surface-0 px-2 py-1 text-xs text-dm-text-0"
        />
        <button
          type="submit"
          class="rounded-md border border-dm-primary/40 px-3 py-1 text-xs font-medium text-dm-primary hover:bg-dm-primary/10 focus-visible:outline focus-visible:outline-2"
        >
          Agregar
        </button>
      </div>
      <p v-if="error" :id="idError" role="alert" class="text-[11px] text-red-400">{{ error }}</p>
    </form>
  </section>
</template>
