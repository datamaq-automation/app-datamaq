<script setup lang="ts">
defineProps<{
  id: string
  etiqueta: string
  placeholder?: string
  dataTest?: string
  requerido?: boolean
}>()

const modelo = defineModel<string>({ required: true })
</script>

<template>
  <div>
    <label :for="id" class="block text-xs font-semibold text-dm-text-muted mb-1">
      {{ etiqueta }}
    </label>
    <input
      :id="id"
      v-model="modelo"
      type="text"
      :required="requerido ?? false"
      :data-test="dataTest"
      class="w-full rounded-xl border border-dm-border-1 bg-dm-surface-1 px-4 py-3 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
      :placeholder="placeholder"
    />
  </div>
</template>
