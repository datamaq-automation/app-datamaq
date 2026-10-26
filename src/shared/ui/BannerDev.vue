<script setup lang="ts">
import { onMounted, ref } from 'vue'

export interface EstadoDev {
  rama: string
  commit: string
  sucio: boolean
}

const esDev = import.meta.env.DEV
const estado = ref<EstadoDev | null>(null)

onMounted(async () => {
  if (!import.meta.env.DEV) return

  try {
    const respuesta = await fetch('/__estado-dev')
    if (!respuesta.ok) return
    const datos = (await respuesta.json()) as Partial<EstadoDev>
    if (
      datos &&
      typeof datos.rama === 'string' &&
      typeof datos.commit === 'string' &&
      typeof datos.sucio === 'boolean'
    ) {
      estado.value = {
        rama: datos.rama,
        commit: datos.commit,
        sucio: datos.sucio,
      }
    }
  } catch {
    estado.value = null
  }
})
</script>

<template>
  <aside
    v-if="esDev && estado"
    data-test="banner-dev"
    class="banner-dev border-b border-amber-500/30 bg-amber-500/15 px-3 py-1 font-mono text-xs text-amber-900 select-none dark:border-amber-500/20 dark:bg-amber-950/70 dark:text-amber-200"
    role="status"
    aria-label="Estado de desarrollo"
  >
    <div class="mx-auto flex max-w-7xl items-center justify-between gap-2">
      <div class="flex items-center gap-2 overflow-hidden truncate">
        <span
          class="inline-flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300"
        >
          <span
            class="inline-block h-2 w-2 animate-pulse rounded-full bg-amber-500"
            aria-hidden="true"
          ></span>
          <span>DEV</span>
        </span>
        <span class="opacity-40" aria-hidden="true">·</span>
        <span class="truncate">
          Rama:
          <span class="font-bold text-dm-text-0" data-test="banner-dev-rama">{{
            estado.rama
          }}</span>
        </span>
        <span class="opacity-40" aria-hidden="true">·</span>
        <span>
          Commit:
          <span class="font-bold text-dm-text-0" data-test="banner-dev-commit">{{
            estado.commit
          }}</span>
        </span>
      </div>
      <div v-if="estado.sucio" data-test="banner-dev-sucio" class="flex items-center">
        <span
          class="rounded border border-amber-600/40 bg-amber-500/25 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/20 dark:text-amber-200"
        >
          con cambios sin commitear
        </span>
      </div>
    </div>
  </aside>
</template>
