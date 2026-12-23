<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  type ConceptosFactura,
  validarBalanceContable,
} from '@/features/facturas/dominio/balanceContable'
import { formatearMonedaARS } from '@/shared/utils/format'

const emit = defineEmits<{
  (
    e: 'guardar',
    datos: ConceptosFactura & {
      periodo: string
    },
  ): void
}>()

const periodo = ref('')
const totalFacturado = ref<number | null>(null)
const cargosPotencia = ref<number | null>(null)
const cargosEnergia = ref<number | null>(null)
const recargoExceso = ref<number | null>(null)
const penalizacionReactiva = ref<number | null>(null)
const otrosImpuestos = ref<number | null>(null)

const conceptosActuales = computed<Partial<ConceptosFactura>>(() => ({
  totalFacturado: totalFacturado.value ?? 0,
  cargosPotencia: cargosPotencia.value ?? 0,
  cargosEnergia: cargosEnergia.value ?? 0,
  recargoExceso: recargoExceso.value ?? 0,
  penalizacionReactiva: penalizacionReactiva.value ?? 0,
  otrosImpuestos: otrosImpuestos.value ?? 0,
}))

const balance = computed(() => validarBalanceContable(conceptosActuales.value))

const hayDatosCargados = computed(
  () =>
    totalFacturado.value !== null || cargosPotencia.value !== null || cargosEnergia.value !== null,
)

const puedeGuardar = computed(() => {
  return balance.value.esCuadrado && hayDatosCargados.value
})

function alGuardar(): void {
  if (!puedeGuardar.value) return

  emit('guardar', {
    periodo: periodo.value,
    totalFacturado: totalFacturado.value ?? 0,
    cargosPotencia: cargosPotencia.value ?? 0,
    cargosEnergia: cargosEnergia.value ?? 0,
    recargoExceso: recargoExceso.value ?? 0,
    penalizacionReactiva: penalizacionReactiva.value ?? 0,
    otrosImpuestos: otrosImpuestos.value ?? 0,
  })
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <label for="input-periodo" class="mb-1 block text-xs font-semibold text-dm-text-muted">
          Período (AAAA-MM)
        </label>
        <input
          id="input-periodo"
          v-model="periodo"
          type="text"
          placeholder="2026-09"
          data-test="input-periodo"
          class="w-full rounded-xl border border-dm-text-0/10 bg-dm-surface-1/60 px-3 py-2 text-sm text-dm-text-0 outline-none focus:border-dm-primary focus:ring-1 focus:ring-dm-primary"
        />
      </div>

      <div>
        <label for="input-total" class="mb-1 block text-xs font-semibold text-dm-text-muted">
          Total Facturado ($ ARS)
        </label>
        <input
          id="input-total"
          v-model.number="totalFacturado"
          type="number"
          step="0.01"
          placeholder="0.00"
          data-test="input-total-facturado"
          class="w-full rounded-xl border border-dm-text-0/10 bg-dm-surface-1/60 px-3 py-2 text-sm text-dm-text-0 outline-none focus:border-dm-primary focus:ring-1 focus:ring-dm-primary"
        />
      </div>
    </div>

    <!-- Desglose de conceptos de la factura -->
    <div class="rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3.5">
      <h4 class="mb-3 text-xs font-bold uppercase tracking-wider text-dm-text-muted">
        Desglose de Conceptos
      </h4>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label for="input-potencia" class="mb-1 block text-xs font-medium text-dm-text-muted">
            Cargos de Potencia ($ ARS)
          </label>
          <input
            id="input-potencia"
            v-model.number="cargosPotencia"
            type="number"
            step="0.01"
            placeholder="0.00"
            data-test="input-cargos-potencia"
            class="w-full rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 px-2.5 py-1.5 text-sm text-dm-text-0 outline-none focus:border-dm-primary"
          />
        </div>

        <div>
          <label for="input-energia" class="mb-1 block text-xs font-medium text-dm-text-muted">
            Cargos de Energía ($ ARS)
          </label>
          <input
            id="input-energia"
            v-model.number="cargosEnergia"
            type="number"
            step="0.01"
            placeholder="0.00"
            data-test="input-cargos-energia"
            class="w-full rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 px-2.5 py-1.5 text-sm text-dm-text-0 outline-none focus:border-dm-primary"
          />
        </div>

        <div>
          <label for="input-exceso" class="mb-1 block text-xs font-medium text-dm-text-muted">
            Recargo por Exceso de Potencia ($ ARS)
          </label>
          <input
            id="input-exceso"
            v-model.number="recargoExceso"
            type="number"
            step="0.01"
            placeholder="0.00"
            data-test="input-recargo-exceso"
            class="w-full rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 px-2.5 py-1.5 text-sm text-dm-text-0 outline-none focus:border-dm-primary"
          />
        </div>

        <div>
          <label for="input-reactiva" class="mb-1 block text-xs font-medium text-dm-text-muted">
            Penalización Reactiva ($ ARS)
          </label>
          <input
            id="input-reactiva"
            v-model.number="penalizacionReactiva"
            type="number"
            step="0.01"
            placeholder="0.00"
            data-test="input-penalizacion-reactiva"
            class="w-full rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 px-2.5 py-1.5 text-sm text-dm-text-0 outline-none focus:border-dm-primary"
          />
        </div>

        <div>
          <label for="input-impuestos" class="mb-1 block text-xs font-medium text-dm-text-muted">
            Otros Impuestos y Tasas ($ ARS)
          </label>
          <input
            id="input-impuestos"
            v-model.number="otrosImpuestos"
            type="number"
            step="0.01"
            placeholder="0.00"
            data-test="input-otros-impuestos"
            class="w-full rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 px-2.5 py-1.5 text-sm text-dm-text-0 outline-none focus:border-dm-primary"
          />
        </div>
      </div>
    </div>

    <!-- Feedback visual en tiempo real de Balance Contable -->
    <div v-if="hayDatosCargados" class="flex flex-col gap-2">
      <div
        v-if="!balance.esCuadrado"
        data-test="alerta-discrepancia"
        class="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400"
      >
        <span class="text-base">⚠️</span>
        <div>
          <span class="font-bold">Discrepancia contable: </span>
          <span>
            {{ formatearMonedaARS(balance.discrepanciaExacta) }} ARS. (Suma de conceptos:
            {{ formatearMonedaARS(balance.sumaConceptos) }} vs Total:
            {{ formatearMonedaARS(conceptosActuales.totalFacturado ?? 0) }}).
          </span>
        </div>
      </div>

      <div
        v-else
        data-test="badge-balance-cuadrado"
        class="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-400"
      >
        <span class="text-base">✓</span>
        <span>Balance Cuadrado (Tolerancia aceptada &le; $1,00 ARS)</span>
      </div>
    </div>

    <!-- Botón de acción -->
    <div class="flex justify-end pt-2">
      <button
        type="button"
        data-test="btn-guardar-factura"
        :disabled="!puedeGuardar"
        class="inline-flex items-center justify-center gap-2 rounded-xl bg-dm-primary px-4 py-2.5 text-sm font-semibold text-dm-on-primary shadow-sm transition-all duration-150 ease-out active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 hover:bg-dm-primary/90"
        @click="alGuardar"
      >
        Guardar Factura
      </button>
    </div>
  </div>
</template>
