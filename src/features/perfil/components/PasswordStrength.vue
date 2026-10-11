<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  password?: string
  valor?: string
}

const props = withDefaults(defineProps<Props>(), {
  password: '',
  valor: '',
})

const valorActual = computed(() => props.valor || props.password)

const strength = computed(() => {
  const pwd = valorActual.value
  let score = 0

  if (pwd.length >= 8) score++
  if (/[A-Z]/.test(pwd)) score++
  if (/[a-z]/.test(pwd)) score++
  if (/\d/.test(pwd)) score++

  return score
})

const requirements = computed(() => ({
  minLength: valorActual.value.length >= 8,
  hasUppercase: /[A-Z]/.test(valorActual.value),
  hasLowercase: /[a-z]/.test(valorActual.value),
  hasDigit: /\d/.test(valorActual.value),
}))

const strengthLabel = computed(() => {
  if (strength.value === 0) return 'Muy débil'
  if (strength.value === 1) return 'Débil'
  if (strength.value === 2) return 'Regular'
  if (strength.value === 3) return 'Fuerte'
  return 'Muy fuerte'
})

const strengthColor = computed(() => {
  if (strength.value === 0) return 'text-red-600'
  if (strength.value === 1) return 'text-orange-600'
  if (strength.value === 2) return 'text-yellow-600'
  if (strength.value === 3) return 'text-green-600'
  return 'text-green-700'
})

const barColor = computed(() => {
  if (strength.value === 0) return 'bg-red-600'
  if (strength.value === 1) return 'bg-orange-600'
  if (strength.value === 2) return 'bg-yellow-600'
  if (strength.value === 3) return 'bg-green-600'
  return 'bg-green-700'
})
</script>

<template>
  <div class="password-strength">
    <div class="strength-bar">
      <div
        class="strength-fill"
        :class="barColor"
        :style="{ width: `${(strength / 4) * 100}%` }"
      ></div>
    </div>
    <p class="strength-label" :class="strengthColor">{{ strengthLabel }}</p>

    <div class="requirements">
      <div class="requirement" :class="{ met: requirements.minLength }">
        <span class="indicator">{{ requirements.minLength ? '✓' : '○' }}</span>
        <span>Mínimo 8 caracteres</span>
      </div>
      <div class="requirement" :class="{ met: requirements.hasUppercase }">
        <span class="indicator">{{ requirements.hasUppercase ? '✓' : '○' }}</span>
        <span>Mayúscula (A-Z)</span>
      </div>
      <div class="requirement" :class="{ met: requirements.hasLowercase }">
        <span class="indicator">{{ requirements.hasLowercase ? '✓' : '○' }}</span>
        <span>Minúscula (a-z)</span>
      </div>
      <div class="requirement" :class="{ met: requirements.hasDigit }">
        <span class="indicator">{{ requirements.hasDigit ? '✓' : '○' }}</span>
        <span>Número (0-9)</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.password-strength {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.strength-bar {
  height: 4px;
  background-color: #e5e7eb;
  border-radius: 2px;
  overflow: hidden;
}

.strength-fill {
  height: 100%;
  transition:
    width 200ms ease,
    background-color 200ms ease;
}

.strength-label {
  font-size: 12px;
  font-weight: 600;
  margin: 0;
}

.requirements {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.requirement {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #6b7280;
  transition: color 200ms ease;
}

.requirement.met {
  color: #10b981;
}

.indicator {
  font-weight: bold;
  width: 16px;
  text-align: center;
}
</style>
