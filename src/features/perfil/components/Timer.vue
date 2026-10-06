<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

interface Props {
  initialSeconds?: number
}

const props = withDefaults(defineProps<Props>(), {
  initialSeconds: 600, // 10 minutos
})

const secondsRemaining = ref(props.initialSeconds)
let interval: ReturnType<typeof setInterval> | null = null

const minutes = computed(() => Math.floor(secondsRemaining.value / 60))
const seconds = computed(() => secondsRemaining.value % 60)

const displayTime = computed(() => {
  return `${minutes.value}:${seconds.value.toString().padStart(2, '0')}`
})

const isExpired = computed(() => secondsRemaining.value <= 0)
const isLowTime = computed(() => secondsRemaining.value < 60 && secondsRemaining.value > 0)

const timerColor = computed(() => {
  if (isExpired.value) return 'text-gray-400'
  if (isLowTime.value) return 'text-red-600'
  return 'text-gray-700'
})

onMounted(() => {
  interval = setInterval(() => {
    if (secondsRemaining.value > 0) {
      secondsRemaining.value--
    } else {
      if (interval) clearInterval(interval)
    }
  }, 1000)
})

onUnmounted(() => {
  if (interval) clearInterval(interval)
})
</script>

<template>
  <div class="timer-container">
    <p class="timer-label">Código válido por:</p>
    <p class="timer-display" :class="timerColor">
      {{ displayTime }}
    </p>
    <p v-if="isExpired" class="timer-expired">Código expirado</p>
  </div>
</template>

<style scoped>
.timer-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background-color: #f9fafb;
  border-radius: 8px;
}

.timer-label {
  font-size: 12px;
  color: #6b7280;
  margin: 0;
}

.timer-display {
  font-size: 28px;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  margin: 0;
  transition: color 200ms ease;
}

.timer-expired {
  font-size: 12px;
  color: #dc2626;
  margin: 0;
}
</style>
