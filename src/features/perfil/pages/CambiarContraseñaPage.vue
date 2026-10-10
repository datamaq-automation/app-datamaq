<script setup lang="ts">
import { ref, computed } from 'vue'
import OTPInput from '@/features/perfil/components/OTPInput.vue'
import PasswordStrength from '@/features/perfil/components/PasswordStrength.vue'
import Timer from '@/features/perfil/components/Timer.vue'
import {
  requestPasswordChangeCode,
  confirmPasswordChange,
} from '@/features/perfil/services/cambiarContraseñaService'
import {
  mensajeErrorConfirmacion,
  mensajeErrorSolicitud,
} from '@/features/perfil/services/mensajesCambioContrasena'
import BaseButton from '@/shared/ui/BaseButton.vue'

type Step = 'request' | 'confirm'

// Step 1: Request Code
const currentPassword = ref('')
const requestLoading = ref(false)
const requestError = ref('')

// Step 2: Confirm Change
const currentStep = ref<Step>('request')
const otp = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const confirmLoading = ref(false)
const confirmError = ref('')
const successMessage = ref('')

// Validations
const isStep1Valid = computed(() => currentPassword.value.length > 0)

const newPasswordValid = computed(() => {
  const pwd = newPassword.value
  return pwd.length >= 8 && /[A-Z]/.test(pwd) && /[a-z]/.test(pwd) && /\d/.test(pwd)
})

const passwordsMatch = computed(
  () => newPassword.value === confirmPassword.value && newPassword.value.length > 0,
)

const isStep2Valid = computed(
  () => otp.value.length === 4 && newPasswordValid.value && passwordsMatch.value,
)

// Step 1: Request verification code
async function handleRequestCode() {
  requestError.value = ''
  requestLoading.value = true

  try {
    await requestPasswordChangeCode(currentPassword.value)
    currentStep.value = 'confirm'
    currentPassword.value = ''
  } catch (error) {
    requestError.value = mensajeErrorSolicitud(error).mensaje ?? ''
  } finally {
    requestLoading.value = false
  }
}

// Step 2: Confirm and change password
async function handleConfirmChange() {
  confirmError.value = ''
  confirmLoading.value = true

  try {
    await confirmPasswordChange(otp.value, newPassword.value, confirmPassword.value)
    successMessage.value = 'Contraseña cambiada exitosamente'
    // Las sesiones quedaron revocadas: `main.ts` cierra la sesión local y lleva a /login.
    window.dispatchEvent(new CustomEvent('auth:cambio-contrasena'))
  } catch (error) {
    confirmError.value = mensajeErrorConfirmacion(error).mensaje ?? ''
  } finally {
    confirmLoading.value = false
  }
}

// Back to Step 1
function backToStep1() {
  currentStep.value = 'request'
  otp.value = ''
  newPassword.value = ''
  confirmPassword.value = ''
  confirmError.value = ''
}
</script>

<template>
  <div class="cambiar-contrasena-page">
    <div class="container">
      <!-- Breadcrumb -->
      <div class="breadcrumb">
        <a href="/perfil">Perfil</a>
        <span>/</span>
        <span>Cambiar Contraseña</span>
      </div>

      <h1>Cambiar Contraseña</h1>

      <!-- Success State -->
      <div v-if="successMessage" class="success-message">
        <p>{{ successMessage }}</p>
        <p class="redirect-info">Redirigiendo a login...</p>
      </div>

      <!-- Step 1: Request Code -->
      <div v-else-if="currentStep === 'request'" class="step-container">
        <h2>Paso 1: Verificar Contraseña Actual</h2>
        <p class="step-description">
          Ingresa tu contraseña actual para solicitar un código de validación
        </p>

        <div class="form-group">
          <label for="current-password">Contraseña Actual</label>
          <input
            id="current-password"
            v-model="currentPassword"
            type="password"
            placeholder="Ingresa tu contraseña actual"
            :disabled="requestLoading"
            class="form-input"
          />
        </div>

        <div v-if="requestError" class="error-message">{{ requestError }}</div>

        <BaseButton
          class="submit-button"
          :disabled="!isStep1Valid || requestLoading"
          @click="handleRequestCode"
        >
          {{ requestLoading ? 'Enviando...' : 'Enviar Código de Validación' }}
        </BaseButton>
      </div>

      <!-- Step 2: Confirm Change -->
      <div v-else-if="currentStep === 'confirm'" class="step-container">
        <h2>Paso 2: Cambiar Contraseña</h2>
        <p class="step-description">
          Se envió un código a tu email. Úsalo para confirmar el cambio
        </p>

        <!-- Timer -->
        <Timer :initial-seconds="600" />

        <!-- OTP Code -->
        <div class="form-group">
          <label for="otp">Código de Validación (4 dígitos)</label>
          <OTPInput
            class="otp-input-wrapper"
            :value="otp"
            :disabled="confirmLoading"
            @update:value="otp = $event"
          />
        </div>

        <!-- New Password -->
        <div class="form-group">
          <label for="new-password">Nueva Contraseña</label>
          <input
            id="new-password"
            v-model="newPassword"
            type="password"
            placeholder="Ingresa tu nueva contraseña"
            :disabled="confirmLoading"
            class="form-input"
          />
          <PasswordStrength :password="newPassword" />
        </div>

        <!-- Confirm Password -->
        <div class="form-group">
          <label for="confirm-password">Confirmar Contraseña</label>
          <input
            id="confirm-password"
            v-model="confirmPassword"
            type="password"
            placeholder="Confirma tu nueva contraseña"
            :disabled="confirmLoading"
            class="form-input"
            :class="{ error: confirmPassword.length > 0 && !passwordsMatch }"
          />
          <p v-if="confirmPassword.length > 0" :class="passwordsMatch ? 'match-ok' : 'match-error'">
            {{ passwordsMatch ? '✓ Las contraseñas coinciden' : '✗ Las contraseñas no coinciden' }}
          </p>
        </div>

        <div v-if="confirmError" class="error-message">{{ confirmError }}</div>

        <div class="button-group">
          <BaseButton
            class="submit-button"
            :disabled="!isStep2Valid || confirmLoading"
            @click="handleConfirmChange"
          >
            {{ confirmLoading ? 'Cambiando...' : 'Cambiar Contraseña' }}
          </BaseButton>
          <button class="back-button" :disabled="confirmLoading" @click="backToStep1">
            Volver al Paso 1
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cambiar-contrasena-page {
  padding: 24px;
  background-color: #f9fafb;
  min-height: 100vh;
}

.container {
  max-width: 500px;
  margin: 0 auto;
}

.breadcrumb {
  display: flex;
  gap: 8px;
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 16px;
}

.breadcrumb a {
  color: #1976d2;
  text-decoration: none;
}

h1 {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 24px;
  color: #111827;
}

h2 {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #1f2937;
}

.step-description {
  font-size: 14px;
  color: #6b7280;
  margin-bottom: 24px;
}

.step-container {
  background: white;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
}

label {
  font-size: 14px;
  font-weight: 500;
  color: #374151;
}

.form-input {
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 200ms ease;
}

.form-input:focus {
  outline: none;
  border-color: #1976d2;
  box-shadow: 0 0 0 3px rgba(25, 118, 210, 0.1);
}

.form-input.error {
  border-color: #dc2626;
}

.form-input:disabled {
  background-color: #f3f4f6;
  cursor: not-allowed;
  opacity: 0.5;
}

.otp-input-wrapper {
  margin-top: 8px;
}

.match-ok {
  font-size: 12px;
  color: #10b981;
  margin: 0;
}

.match-error {
  font-size: 12px;
  color: #dc2626;
  margin: 0;
}

.error-message {
  padding: 12px;
  background-color: #fee2e2;
  border: 1px solid #fca5a5;
  border-radius: 6px;
  color: #991b1b;
  font-size: 14px;
  margin-bottom: 16px;
}

.success-message {
  padding: 20px;
  background-color: #dcfce7;
  border: 1px solid #bbf7d0;
  border-radius: 8px;
  color: #15803d;
  text-align: center;
}

.success-message p {
  margin: 0 0 8px 0;
  font-weight: 500;
}

.redirect-info {
  font-size: 12px;
  color: #059669;
  margin-top: 8px;
}

.button-group {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

.submit-button {
  flex: 1;
}

.back-button {
  flex: 0;
  padding: 10px 16px;
  background-color: #f3f4f6;
  color: #1f2937;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 200ms ease;
}

.back-button:hover:not(:disabled) {
  background-color: #e5e7eb;
}

.back-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
