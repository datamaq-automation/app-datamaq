<script setup lang="ts">
import { computed } from 'vue'

import type { FacturaDistribuidoraDTO } from '@/core/types/facturas'
import { formatearEnergia, formatearMonedaARS } from '@/shared/utils/format'

const props = defineProps<{
  facturas: FacturaDistribuidoraDTO[]
}>()

// Lectura: más reciente primero. Los gráficos, en cambio, trazan cronológicamente ascendente.
const filas = computed(() => [...props.facturas].sort((a, b) => b.periodo.localeCompare(a.periodo)))

function formatearKw(valor: number): string {
  return `${valor.toFixed(1)} kW`
}

function formatearParPuntaFueraPunta(punta: number, fueraPunta: number): string {
  return `${formatearKw(punta)} / ${formatearKw(fueraPunta)}`
}
</script>

<template>
  <div class="overflow-x-auto">
    <table v-if="filas.length > 0" class="w-full min-w-[820px] text-left text-sm">
      <thead>
        <tr class="border-b border-dm-text-0/10 text-xs font-semibold text-dm-text-muted">
          <th class="py-2 pr-3">Período</th>
          <th class="py-2 pr-3">Distribuidora</th>
          <th class="py-2 pr-3">Tarifa</th>
          <th class="py-2 pr-3">Energía</th>
          <th class="py-2 pr-3">Contratada (Punta / F.P.)</th>
          <th class="py-2 pr-3">Adquirida (Punta / F.P.)</th>
          <th class="py-2 pr-3">Excedida (Punta / F.P.)</th>
          <th class="py-2 pr-3">Importe total</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="factura in filas"
          :key="factura.id"
          data-test="factura-fila"
          class="border-b border-dm-text-0/5 text-dm-text-0"
        >
          <td class="py-2 pr-3 font-medium">{{ factura.periodo }}</td>
          <td class="py-2 pr-3">{{ factura.distribuidora }}</td>
          <td class="py-2 pr-3">{{ factura.tarifa }}</td>
          <td class="py-2 pr-3">{{ formatearEnergia(factura.energiaFacturadaKwh) }}</td>
          <td class="py-2 pr-3">
            {{
              formatearParPuntaFueraPunta(
                factura.potenciaContratadaPuntaKw,
                factura.potenciaContratadaFueraPuntaKw,
              )
            }}
          </td>
          <td class="py-2 pr-3">
            {{
              formatearParPuntaFueraPunta(
                factura.potenciaAdquiridaPuntaKw,
                factura.potenciaAdquiridaFueraPuntaKw,
              )
            }}
          </td>
          <td class="py-2 pr-3">
            {{
              formatearParPuntaFueraPunta(
                factura.potenciaExcedidaPuntaKw,
                factura.potenciaExcedidaFueraPuntaKw,
              )
            }}
          </td>
          <td class="py-2 pr-3">{{ formatearMonedaARS(factura.importeTotalArs) }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else data-test="factura-sin-datos" class="py-6 text-center text-sm text-dm-text-muted">
      Todavía no hay facturas cargadas para esta planta.
    </p>
  </div>
</template>
