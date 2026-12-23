<script setup lang="ts">
import { computed } from 'vue'

import type { FacturaPeriodoDTO } from '@/core/types/facturas'
import { formatearEnergia, formatearMonedaARS } from '@/shared/utils/format'

const props = defineProps<{
  facturas: FacturaPeriodoDTO[]
  seleccionado?: string | null
}>()

const emit = defineEmits<{ seleccionar: [periodo: string] }>()

// Lectura: más reciente primero. Los gráficos, en cambio, trazan cronológicamente ascendente.
const filas = computed(() => [...props.facturas].sort((a, b) => b.periodo.localeCompare(a.periodo)))

const GUION = '—'

function formatearKw(valor: number | null): string {
  return valor === null ? GUION : `${valor.toFixed(1)} kW`
}

function formatearParPuntaFueraPunta(punta: number | null, fueraPunta: number | null): string {
  return `${formatearKw(punta)} / ${formatearKw(fueraPunta)}`
}

// Potencia y energía pueden venir facturadas por proveedores distintos en el mismo período (ej.
// Planta Alfa: EDELAP potencia, CAMMESA energía) — se muestran los dos, o el único presente.
function formatearProveedores(factura: FacturaPeriodoDTO): string {
  const proveedores = [factura.proveedorEnergia, factura.proveedorPotencia].filter(
    (p): p is string => p !== null,
  )
  return proveedores.length > 0 ? proveedores.join(' / ') : GUION
}

function formatearImportePeaje(factura: FacturaPeriodoDTO): string {
  if (
    factura.proveedorPotencia === null &&
    factura.importeTotalPotenciaArs === null &&
    factura.importePotenciaArs === null
  ) {
    return GUION
  }
  const valor = factura.importeTotalPotenciaArs ?? factura.importePotenciaArs
  return valor === null ? GUION : formatearMonedaARS(valor)
}

function formatearImporteEnergia(factura: FacturaPeriodoDTO): string {
  if (
    factura.proveedorEnergia === null &&
    factura.importeTotalEnergiaArs === null &&
    factura.importeEnergiaArs === null
  ) {
    return GUION
  }
  const valor = factura.importeTotalEnergiaArs ?? factura.importeEnergiaArs
  return valor === null ? GUION : formatearMonedaARS(valor)
}

function formatearImporteTotal(factura: FacturaPeriodoDTO): string {
  const valor = factura.importeTotalConsolidadoArs ?? factura.importeTotalArs
  return formatearMonedaARS(valor)
}
</script>

<template>
  <div class="overflow-x-auto" tabindex="0" role="region" aria-label="Histórico de facturas">
    <table v-if="filas.length > 0" class="w-full min-w-[1100px] text-left text-sm">
      <thead>
        <tr class="border-b border-dm-text-0/10 text-xs font-semibold text-dm-text-muted">
          <th class="py-2 pr-3">Período</th>
          <th class="py-2 pr-3">Distribuidora</th>
          <th class="py-2 pr-3">Tarifa</th>
          <th class="py-2 pr-3">Energía facturada</th>
          <th class="py-2 pr-3">Energía registrada (medidor distrib.)</th>
          <th class="py-2 pr-3">Contratada (Punta / F.P.)</th>
          <th class="py-2 pr-3">Adquirida (Punta / F.P.)</th>
          <th class="py-2 pr-3">Excedida (Punta / F.P.)</th>
          <th class="py-2 pr-3">Peaje Red (EDELAP)</th>
          <th class="py-2 pr-3">Energía MEM (CAMMESA)</th>
          <th class="py-2 pr-3">Total Período</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="factura in filas"
          :key="factura.id"
          data-test="factura-fila"
          class="cursor-pointer border-b border-dm-text-0/5 text-dm-text-0 transition-colors hover:bg-dm-text-0/5"
          :class="factura.periodo === seleccionado ? 'bg-dm-primary/10' : ''"
          @click="emit('seleccionar', factura.periodo)"
        >
          <td class="py-2 pr-3 font-medium">
            <!-- El botón es el camino por teclado (Enter/Espacio); su click burbujea a la fila. -->
            <button
              type="button"
              data-test="factura-periodo"
              :aria-pressed="factura.periodo === seleccionado"
              :aria-label="`Ver detalle de la factura ${factura.periodo}`"
              class="rounded underline decoration-dotted underline-offset-4 focus-visible:outline-2 focus-visible:outline-dm-primary"
            >
              {{ factura.periodo }}
            </button>
          </td>
          <td class="py-2 pr-3">{{ formatearProveedores(factura) }}</td>
          <td class="py-2 pr-3">{{ factura.tarifa ?? GUION }}</td>
          <td class="py-2 pr-3">{{ formatearEnergia(factura.energiaFacturadaKwh) }}</td>
          <td data-test="energia-registrada" class="py-2 pr-3">
            {{ formatearEnergia(factura.energiaRegistradaTotalKwh) }}
          </td>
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
          <td class="py-2 pr-3 font-mono">{{ formatearImportePeaje(factura) }}</td>
          <td class="py-2 pr-3 font-mono">{{ formatearImporteEnergia(factura) }}</td>
          <td class="py-2 pr-3 font-mono font-semibold">{{ formatearImporteTotal(factura) }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else data-test="factura-sin-datos" class="py-6 text-center text-sm text-dm-text-muted">
      Todavía no hay facturas cargadas para esta planta.
    </p>
  </div>
</template>
