<script setup lang="ts">
import { ref, computed } from 'vue'

interface Props {
  value: string
  disabled?: boolean
}

interface Emits {
  (e: 'update:value', value: string): void
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
})
const emit = defineEmits<Emits>()

const inputRef = ref<HTMLInputElement>()

const handleInput = (event: Event) => {
  const target = event.target as HTMLInputElement
  let value = target.value.replace(/\D/g, '').slice(0, 4)

  emit('update:value', value)

  if (value.length === 4) {
    setTimeout(() => {
      inputRef.value?.blur()
    }, 0)
  }
}

const isComplete = computed(() => props.value.length === 4)
</script>

<template>
  <div class="otp-input-container">
    <input
      ref="inputRef"
      aria-label="Código de validación (4 dígitos)"
      type="text"
      inputmode="numeric"
      maxlength="4"
      :value="value"
      :disabled="disabled"
      placeholder="0000"
      class="otp-input"
      :class="{ complete: isComplete, disabled }"
      @input="handleInput"
    />
  </div>
</template>

<style scoped>
.otp-input-container {
  display: flex;
  gap: 8px;
}

.otp-input {
  width: 100%;
  max-width: 150px;
  padding: 12px;
  font-size: 24px;
  font-weight: bold;
  letter-spacing: 16px;
  text-align: center;
  border: 2px solid #d1d5db;
  border-radius: 8px;
  transition: all 200ms ease;
}

.otp-input:focus {
  outline: none;
  border-color: #1976d2;
  box-shadow: 0 0 0 3px rgba(25, 118, 210, 0.1);
}

.otp-input.complete {
  border-color: #10b981;
}

.otp-input.disabled {
  background-color: #f3f4f6;
  cursor: not-allowed;
  opacity: 0.5;
}
</style>
