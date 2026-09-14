<script setup lang="ts">
/** Fase 6 del plan de billing: checkout de suscripción, dentro de la app autenticada
 * (D1/D2 — solo para la organización ya existente del usuario, no self-service). */
import { onMounted, ref } from 'vue'

import {
  iniciarCheckoutSuscripcion,
  listarPlanesPublicos,
} from '@/core/services/suscripcionService'
import type { Plan } from '@/core/types/plan'
import { useAuthStore } from '@/features/auth/stores/authStore'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { logError, logInfo } from '@/shared/utils/logger'

const auth = useAuthStore()

const planes = ref<Plan[]>([])
const cargando = ref(false)
const error = ref<string | null>(null)
const procesandoPlanId = ref<string | null>(null)

async function cargarPlanes(): Promise<void> {
  cargando.value = true
  error.value = null
  try {
    planes.value = await listarPlanesPublicos()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'No se pudo cargar el catálogo de planes.'
    logError('suscripcion:error_cargar_planes', { error: error.value })
  } finally {
    cargando.value = false
  }
}

async function suscribirse(plan: Plan): Promise<void> {
  error.value = null
  procesandoPlanId.value = plan.id
  try {
    logInfo('suscripcion:checkout_iniciado', { planId: plan.id })
    const { init_point: initPoint } = await iniciarCheckoutSuscripcion(plan.id)
    window.location.href = initPoint
  } catch (err) {
    error.value =
      err instanceof Error
        ? err.message
        : 'No se pudo iniciar el pago. Probá de nuevo en unos minutos.'
    logError('suscripcion:error_checkout', { planId: plan.id, error: error.value })
    procesandoPlanId.value = null
  }
}

onMounted(() => {
  void cargarPlanes()
})
</script>

<template>
  <div class="mx-auto max-w-3xl p-4 sm:p-6">
    <h1 class="mb-1 text-lg font-bold text-dm-text-0">Facturación</h1>
    <p class="mb-4 text-sm text-dm-text-muted">
      Estado actual:
      <BaseBadge
        :etiqueta="
          auth.modoFree
            ? `Free — histórico de ${auth.retentionDays} días`
            : `${auth.planNombre ?? 'PRO'}`
        "
        :variante="auth.modoFree ? 'neutro' : 'exito'"
      />
    </p>

    <p v-if="error" role="alert" class="mb-4 text-sm text-dm-danger">{{ error }}</p>

    <p v-if="cargando" class="text-sm text-dm-text-muted">Cargando planes disponibles...</p>

    <div v-else class="flex flex-col gap-3">
      <BaseCard v-for="plan in planes" :key="plan.id" class="p-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <h2 class="font-semibold text-dm-text-0">{{ plan.nombre }}</h2>
            <p class="text-sm text-dm-text-muted">{{ plan.descripcion }}</p>
            <p class="mt-1 text-sm font-medium text-dm-text-0">
              ${{ plan.precio_mensual_ars.toLocaleString('es-AR') }} / mes
            </p>
          </div>
          <BaseButton
            data-test="boton-suscribirse"
            :deshabilitado="procesandoPlanId === plan.id"
            @click="suscribirse(plan)"
          >
            {{ procesandoPlanId === plan.id ? 'Redirigiendo...' : 'Suscribirme' }}
          </BaseButton>
        </div>
      </BaseCard>

      <p v-if="!cargando && planes.length === 0 && !error" class="text-sm text-dm-text-muted">
        No hay planes públicos disponibles en este momento.
      </p>
    </div>
  </div>
</template>
