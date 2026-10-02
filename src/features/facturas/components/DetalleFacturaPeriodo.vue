<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'

import type { FacturaPeriodoDTO } from '@/core/types/facturas'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { formatearEnergia, formatearMonedaARS } from '@/shared/utils/format'

import { formatearEnergiaReactiva } from '@/features/facturas/dominio/formatoFactura'

const props = defineProps<{
  factura: FacturaPeriodoDTO
  anterior: string | null
  siguiente: string | null
}>()

const emit = defineEmits<{ mover: [periodo: string]; cerrar: [] }>()

const GUION = '—'

function formatearKw(valor: number | null): string {
  return valor === null ? GUION : `${valor.toFixed(1)} kW`
}

const tienePotencia = computed(() => props.factura.proveedorPotencia !== null)
const tieneEnergia = computed(() => props.factura.proveedorEnergia !== null)

const filasPotencia = computed(() => [
  {
    franja: 'Punta',
    contratada: props.factura.potenciaContratadaPuntaKw,
    adquirida: props.factura.potenciaAdquiridaPuntaKw,
    excedida: props.factura.potenciaExcedidaPuntaKw,
  },
  {
    franja: 'Fuera de punta',
    contratada: props.factura.potenciaContratadaFueraPuntaKw,
    adquirida: props.factura.potenciaAdquiridaFueraPuntaKw,
    excedida: props.factura.potenciaExcedidaFueraPuntaKw,
  },
])

const filasEnergia = computed(() => [
  { franja: 'Punta', valor: props.factura.energiaActivaPuntaKwh },
  { franja: 'Resto', valor: props.factura.energiaActivaRestoKwh },
  { franja: 'Valle', valor: props.factura.energiaActivaValleKwh },
  { franja: 'Facturada', valor: props.factura.energiaFacturadaKwh },
])

// Registrada = lo que midió el medidor de la distribuidora (documento de potencia). Bloque propio:
// nunca se muestra bajo "facturada" ni se suma con ella (D5).
const filasRegistrada = computed(() => [
  { franja: 'Punta', valor: props.factura.energiaRegistradaPuntaKwh },
  { franja: 'Resto', valor: props.factura.energiaRegistradaRestoKwh },
  { franja: 'Valle', valor: props.factura.energiaRegistradaValleKwh },
  { franja: 'Total', valor: props.factura.energiaRegistradaTotalKwh },
])

const filasReactiva = computed(() => [
  { franja: 'Punta', valor: props.factura.energiaReactivaPuntaKvarh },
  { franja: 'Resto', valor: props.factura.energiaReactivaRestoKvarh },
  { franja: 'Valle', valor: props.factura.energiaReactivaValleKvarh },
])

const tieneRegistrada = computed(() =>
  [...filasRegistrada.value, ...filasReactiva.value].some((f) => f.valor !== null),
)

const valorKwh = computed(() => {
  const v = props.factura.valorEnergiaArsKwhPromedio
  return v === null ? GUION : `${formatearMonedaARS(v)}/kWh`
})

const esFacturaMayoristaMem = computed(() => {
  return (
    props.factura.proveedorEnergia === 'CAMMESA' ||
    props.factura.importeAdicionalesMemArs !== null ||
    props.factura.importePotenciaMemArs !== null
  )
})

const valorIntegralKwh = computed(() => {
  const v = props.factura.valorEnergiaIntegralArsKwh
  return v === null ? GUION : `${formatearMonedaARS(v)}/kWh`
})

// El foco va al panel al abrirlo y al cambiar de período: lo desplaza a la vista y, si se abrió
// desde la tabla con teclado, el lector de pantalla anuncia el detalle.
const raiz = ref<HTMLElement | null>(null)
function enfocar(): void {
  void nextTick(() => raiz.value?.focus())
}
onMounted(enfocar)
watch(() => props.factura.periodo, enfocar)
</script>

<template>
  <section
    ref="raiz"
    tabindex="-1"
    data-test="detalle-factura"
    :aria-label="`Detalle de la factura ${factura.periodo}`"
    class="flex flex-col gap-4 rounded-2xl border border-dm-primary/40 bg-dm-surface-0/80 p-4 shadow-lg outline-none sm:p-5"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-semibold text-dm-text-0">Factura {{ factura.periodo }}</h2>
      <div class="flex gap-2">
        <BaseButton
          variante="secundario"
          data-test="detalle-anterior"
          :deshabilitado="anterior === null"
          aria-label="Factura anterior"
          @click="anterior && emit('mover', anterior)"
        >
          ◀
        </BaseButton>
        <BaseButton
          variante="secundario"
          data-test="detalle-siguiente"
          :deshabilitado="siguiente === null"
          aria-label="Factura siguiente"
          @click="siguiente && emit('mover', siguiente)"
        >
          ▶
        </BaseButton>
        <BaseButton
          variante="secundario"
          data-test="detalle-cerrar"
          aria-label="Cerrar detalle"
          @click="emit('cerrar')"
        >
          ✕
        </BaseButton>
      </div>
    </header>

    <dl class="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
      <div v-if="tienePotencia" class="flex gap-2">
        <dt class="text-dm-text-muted">Potencia:</dt>
        <dd class="text-dm-text-0">
          {{ factura.proveedorPotencia }} · Nº {{ factura.numeroFacturaPotencia ?? GUION }}
        </dd>
      </div>
      <div v-if="tieneEnergia" class="flex gap-2">
        <dt class="text-dm-text-muted">Energía:</dt>
        <dd class="text-dm-text-0">
          {{ factura.proveedorEnergia }} · Nº {{ factura.numeroFacturaEnergia ?? GUION }}
        </dd>
      </div>
      <div class="flex gap-2">
        <dt class="text-dm-text-muted">Tarifa:</dt>
        <dd class="text-dm-text-0">{{ factura.tarifa ?? GUION }}</dd>
      </div>
      <div class="flex gap-2">
        <dt class="text-dm-text-muted">Días facturados:</dt>
        <dd class="text-dm-text-0">{{ factura.diasFacturados ?? GUION }}</dd>
      </div>
    </dl>

    <div>
      <h3 class="mb-1 text-sm font-semibold text-dm-text-0">Potencia</h3>
      <div v-if="tienePotencia" class="overflow-x-auto">
        <table class="w-full min-w-[420px] text-left text-sm">
          <thead>
            <tr class="border-b border-dm-text-0/10 text-xs font-semibold text-dm-text-muted">
              <th class="py-1.5 pr-3">Franja</th>
              <th class="py-1.5 pr-3">Contratada</th>
              <th class="py-1.5 pr-3">Adquirida (demanda máx. registrada)</th>
              <th class="py-1.5 pr-3">Exceso</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="fila in filasPotencia"
              :key="fila.franja"
              class="border-b border-dm-text-0/5 text-dm-text-0"
            >
              <td class="py-1.5 pr-3">{{ fila.franja }}</td>
              <td class="py-1.5 pr-3">{{ formatearKw(fila.contratada) }}</td>
              <td class="py-1.5 pr-3">{{ formatearKw(fila.adquirida) }}</td>
              <td class="py-1.5 pr-3">
                <span
                  v-if="fila.excedida !== null && fila.excedida > 0"
                  data-test="exceso"
                  class="font-semibold text-dm-danger"
                >
                  ⚠ {{ formatearKw(fila.excedida) }} sobre la contratada
                </span>
                <span v-else>{{ formatearKw(fila.excedida) }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="text-sm text-dm-text-muted">Sin factura de potencia cargada</p>
    </div>

    <div>
      <h3 class="mb-1 text-sm font-semibold text-dm-text-0">Energía facturada</h3>
      <dl v-if="tieneEnergia" class="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
        <div v-for="fila in filasEnergia" :key="fila.franja" class="flex flex-col">
          <dt class="text-dm-text-muted">{{ fila.franja }}</dt>
          <dd class="text-dm-text-0">{{ formatearEnergia(fila.valor) }}</dd>
        </div>
      </dl>
      <p v-else class="text-sm text-dm-text-muted">Sin factura de energía cargada</p>
    </div>

    <div v-if="tieneRegistrada" data-test="detalle-energia-registrada">
      <h3 class="text-sm font-semibold text-dm-text-0">
        Energía registrada (medidor distribuidora)
      </h3>
      <p class="mb-1 text-xs text-dm-text-muted">
        Medida en media tensión, antes del transformador; no es la energía facturada.
      </p>
      <p class="text-xs font-semibold text-dm-text-muted">Activa</p>
      <dl class="mb-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
        <div v-for="fila in filasRegistrada" :key="fila.franja" class="flex flex-col">
          <dt class="text-dm-text-muted">{{ fila.franja }}</dt>
          <dd class="text-dm-text-0">{{ formatearEnergia(fila.valor) }}</dd>
        </div>
      </dl>
      <p class="text-xs font-semibold text-dm-text-muted">Reactiva</p>
      <dl class="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
        <div v-for="fila in filasReactiva" :key="fila.franja" class="flex flex-col">
          <dt class="text-dm-text-muted">{{ fila.franja }}</dt>
          <dd class="text-dm-text-0">{{ formatearEnergiaReactiva(fila.valor) }}</dd>
        </div>
      </dl>
    </div>

    <div>
      <h3 class="mb-1 text-sm font-semibold text-dm-text-0">Importes</h3>
      <dl
        v-if="esFacturaMayoristaMem"
        data-test="importes-mayorista-mem"
        class="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2"
      >
        <div v-if="tienePotencia" class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">
            Cargo por potencia distribuidora ({{ factura.proveedorPotencia }})
          </dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importePotenciaArs) }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Cargo por energía spot MEM</dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importeEnergiaArs) }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Cargo por potencia MEM</dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importePotenciaMemArs) }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Cargos adicionales MEM</dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importeAdicionalesMemArs) }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Transporte SADI</dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importeTransporteMemArs) }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Otros cargos MEM (MATER/Adm)</dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importeOtrosCargosMemArs) }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Subtotal neto</dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importeNetoArs) }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Impuestos y tasas (IVA, FNEE)</dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importeImpuestosArs) }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Valor medio monómico (spot)</dt>
          <dd class="text-dm-text-0">{{ valorKwh }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Tarifa integral mayorista</dt>
          <dd class="text-dm-text-0">{{ valorIntegralKwh }}</dd>
        </div>
        <div class="flex justify-between gap-2 font-semibold sm:col-span-2">
          <dt class="text-dm-text-0">Total período (con impuestos)</dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importeTotalArs) }}</dd>
        </div>
      </dl>
      <dl v-else class="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Cargo por potencia (neto)</dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importePotenciaArs) }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Cargo por energía</dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importeEnergiaArs) }}</dd>
        </div>
        <div class="flex justify-between gap-2">
          <dt class="text-dm-text-muted">Valor medio de la energía</dt>
          <dd class="text-dm-text-0">{{ valorKwh }}</dd>
        </div>
        <div class="flex justify-between gap-2 font-semibold">
          <dt class="text-dm-text-0">Total factura (con impuestos)</dt>
          <dd class="text-dm-text-0">{{ formatearMonedaARS(factura.importeTotalArs) }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
