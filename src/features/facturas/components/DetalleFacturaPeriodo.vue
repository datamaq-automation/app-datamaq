<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'

import type { FacturaPeriodoDTO } from '@/core/types/facturas'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { formatearEnergia, formatearMonedaARS } from '@/shared/utils/format'

import { formatearEnergiaReactiva } from '@/features/facturas/dominio/formatoFactura'
import BaseIcono from '@/shared/ui/BaseIcono.vue'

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

const costoTotalConsolidado = computed(() => {
  return props.factura.importeTotalConsolidadoArs ?? props.factura.importeTotalArs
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
    class="flex flex-col gap-5 rounded-2xl border border-dm-primary/40 bg-dm-surface-0/80 p-4 shadow-lg outline-none sm:p-6"
  >
    <!-- Cabecera Consolidada -->
    <header
      data-test="cabecera-consolidada"
      class="flex flex-wrap items-center justify-between gap-4 border-b border-dm-text-0/10 pb-4"
    >
      <div class="flex flex-col gap-1">
        <div class="flex items-center gap-3">
          <h2 class="text-xl font-bold text-dm-text-0">Factura {{ factura.periodo }}</h2>
          <span
            v-if="esFacturaMayoristaMem"
            class="rounded-full border border-dm-primary/30 bg-dm-primary/10 px-2.5 py-0.5 text-xs font-semibold text-dm-primary"
          >
            Gran Usuario MEM
          </span>
        </div>
        <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
          <span class="text-dm-text-muted">
            Total período (con impuestos):
            <strong class="text-base font-semibold text-dm-text-0">
              {{ formatearMonedaARS(costoTotalConsolidado) }}
            </strong>
          </span>
          <span
            v-if="esFacturaMayoristaMem && factura.valorEnergiaIntegralArsKwh !== null"
            class="text-xs text-dm-text-muted"
          >
            Tarifa integral mayorista:
            <strong class="text-dm-text-0">{{ valorIntegralKwh }}</strong>
          </span>
        </div>
      </div>

      <div class="flex gap-2">
        <BaseButton
          variante="secundario"
          data-test="detalle-anterior"
          :deshabilitado="anterior === null"
          aria-label="Factura anterior"
          @click="anterior && emit('mover', anterior)"
        >
          <BaseIcono nombre="anterior" />
        </BaseButton>
        <BaseButton
          variante="secundario"
          data-test="detalle-siguiente"
          :deshabilitado="siguiente === null"
          aria-label="Factura siguiente"
          @click="siguiente && emit('mover', siguiente)"
        >
          <BaseIcono nombre="siguiente" />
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

    <!-- Contenedor desacoplado de dos tarjetas independientes -->
    <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <!-- Tarjeta 1: Distribuidora de Red (EDELAP) -->
      <article
        data-test="tarjeta-distribuidora"
        class="flex flex-col gap-4 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4"
      >
        <header class="flex items-center justify-between border-b border-dm-text-0/10 pb-2">
          <div>
            <h3 class="text-base font-semibold text-dm-text-0">
              {{ factura.proveedorPotencia ?? 'EDELAP' }}
            </h3>
            <p class="text-xs text-dm-text-muted">Distribuidora de Red Física · Media Tensión</p>
          </div>
          <span class="rounded bg-dm-text-0/5 px-2 py-0.5 font-mono text-xs text-dm-text-muted">
            Nº {{ factura.numeroFacturaPotencia ?? GUION }}
          </span>
        </header>

        <dl class="grid grid-cols-2 gap-2 border-b border-dm-text-0/10 pb-2 text-xs">
          <div>
            <dt class="text-dm-text-muted">Tarifa:</dt>
            <dd class="font-medium text-dm-text-0">{{ factura.tarifa ?? GUION }}</dd>
          </div>
          <div>
            <dt class="text-dm-text-muted">Días facturados:</dt>
            <dd class="font-medium text-dm-text-0">{{ factura.diasFacturados ?? GUION }}</dd>
          </div>
        </dl>

        <div v-if="tienePotencia" class="flex flex-col gap-4">
          <!-- Potencia y Demanda -->
          <div>
            <h4 class="mb-1 text-xs font-semibold uppercase tracking-wider text-dm-text-muted">
              Potencia
            </h4>
            <div
              class="overflow-x-auto"
              tabindex="0"
              role="region"
              aria-label="Detalle de potencia de la factura"
            >
              <table class="w-full text-left text-sm">
                <thead>
                  <tr class="border-b border-dm-text-0/10 text-xs font-semibold text-dm-text-muted">
                    <th class="py-1.5 pr-2">Franja</th>
                    <th class="py-1.5 pr-2">Contratada</th>
                    <th class="py-1.5 pr-2">Adquirida</th>
                    <th class="py-1.5 pr-2">Exceso</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="fila in filasPotencia"
                    :key="fila.franja"
                    class="border-b border-dm-text-0/5 text-dm-text-0"
                  >
                    <td class="py-1.5 pr-2">{{ fila.franja }}</td>
                    <td class="py-1.5 pr-2">{{ formatearKw(fila.contratada) }}</td>
                    <td class="py-1.5 pr-2">{{ formatearKw(fila.adquirida) }}</td>
                    <td class="py-1.5 pr-2">
                      <span
                        v-if="fila.excedida !== null && fila.excedida > 0"
                        data-test="exceso"
                        class="font-semibold text-dm-danger"
                      >
                        <BaseIcono nombre="alerta" /> {{ formatearKw(fila.excedida) }} sobre la
                        contratada
                      </span>
                      <span v-else>{{ formatearKw(fila.excedida) }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Energía Registrada por el medidor (MT) -->
          <div
            v-if="tieneRegistrada"
            data-test="detalle-energia-registrada"
            class="rounded-lg bg-dm-text-0/5 p-3"
          >
            <h4 class="text-xs font-semibold text-dm-text-0">
              Energía registrada (medidor distribuidora)
            </h4>
            <p class="mb-2 text-xs text-dm-text-muted">
              Medida en media tensión, antes del transformador; no es la energía facturada.
            </p>
            <p class="text-xs font-semibold text-dm-text-muted">Activa</p>
            <dl class="mb-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div v-for="fila in filasRegistrada" :key="fila.franja" class="flex flex-col">
                <dt class="text-dm-text-muted">{{ fila.franja }}</dt>
                <dd class="font-medium text-dm-text-0">{{ formatearEnergia(fila.valor) }}</dd>
              </div>
            </dl>
            <p class="text-xs font-semibold text-dm-text-muted">Reactiva</p>
            <dl class="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div v-for="fila in filasReactiva" :key="fila.franja" class="flex flex-col">
                <dt class="text-dm-text-muted">{{ fila.franja }}</dt>
                <dd class="font-medium text-dm-text-0">
                  {{ formatearEnergiaReactiva(fila.valor) }}
                </dd>
              </div>
            </dl>
          </div>

          <!-- Desglose Contable EDELAP (Balance cerrado) -->
          <div
            data-test="balance-distribuidora"
            class="mt-auto rounded-lg border border-dm-text-0/10 bg-dm-surface-0/60 p-3"
          >
            <h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-dm-text-muted">
              Liquidación Distribuidora
            </h4>
            <dl class="flex flex-col gap-1.5 text-sm">
              <div class="flex justify-between gap-2">
                <dt class="text-dm-text-muted">
                  {{
                    esFacturaMayoristaMem
                      ? `Cargo por potencia distribuidora (${factura.proveedorPotencia ?? 'EDELAP'})`
                      : 'Cargo por potencia (neto)'
                  }}
                </dt>
                <dd class="font-mono text-dm-text-0">
                  {{ formatearMonedaARS(factura.importePotenciaArs) }}
                </dd>
              </div>
              <div v-if="!esFacturaMayoristaMem" class="flex justify-between gap-2">
                <dt class="text-dm-text-muted">Cargo por energía</dt>
                <dd class="font-mono text-dm-text-0">
                  {{ formatearMonedaARS(factura.importeEnergiaArs) }}
                </dd>
              </div>
              <div v-if="!esFacturaMayoristaMem" class="flex justify-between gap-2">
                <dt class="text-dm-text-muted">Valor medio de la energía</dt>
                <dd class="font-mono text-dm-text-0">{{ valorKwh }}</dd>
              </div>
              <div
                v-if="factura.importeNetoPotenciaArs !== null"
                class="flex justify-between gap-2 border-t border-dm-text-0/5 pt-1"
              >
                <dt class="text-dm-text-muted">Subtotal neto</dt>
                <dd class="font-mono text-dm-text-0">
                  {{ formatearMonedaARS(factura.importeNetoPotenciaArs) }}
                </dd>
              </div>
              <div
                v-if="factura.importeImpuestosPotenciaArs !== null"
                class="flex justify-between gap-2"
              >
                <dt class="text-dm-text-muted">Impuestos y tasas</dt>
                <dd class="font-mono text-dm-text-0">
                  {{ formatearMonedaARS(factura.importeImpuestosPotenciaArs) }}
                </dd>
              </div>
              <div
                class="flex justify-between gap-2 border-t border-dm-text-0/10 pt-1.5 font-semibold"
              >
                <dt class="text-dm-text-0">Total factura (con impuestos)</dt>
                <dd class="font-mono text-dm-text-0">
                  {{
                    formatearMonedaARS(factura.importeTotalPotenciaArs ?? factura.importeTotalArs)
                  }}
                </dd>
              </div>
            </dl>
          </div>
        </div>
        <p v-else class="py-6 text-center text-sm text-dm-text-muted">
          Sin factura de potencia cargada para este período.
        </p>
      </article>

      <!-- Tarjeta 2: Mercado Eléctrico Mayorista (CAMMESA) -->
      <article
        data-test="tarjeta-mayorista-mem"
        class="flex flex-col gap-4 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4"
      >
        <header class="flex items-center justify-between border-b border-dm-text-0/10 pb-2">
          <div>
            <h3 class="text-base font-semibold text-dm-text-0">
              {{ factura.proveedorEnergia ?? 'CAMMESA' }}
            </h3>
            <p class="text-xs text-dm-text-muted">Mercado Eléctrico Mayorista · Abastecimiento</p>
          </div>
          <span class="rounded bg-dm-text-0/5 px-2 py-0.5 font-mono text-xs text-dm-text-muted">
            Nº {{ factura.numeroFacturaEnergia ?? GUION }}
          </span>
        </header>

        <dl class="grid grid-cols-2 gap-2 border-b border-dm-text-0/10 pb-2 text-xs">
          <div>
            <dt class="text-dm-text-muted">Tipo comprobante:</dt>
            <dd class="font-medium text-dm-text-0">Liquidación Mayorista</dd>
          </div>
          <div>
            <dt class="text-dm-text-muted">Días facturados:</dt>
            <dd class="font-medium text-dm-text-0">{{ factura.diasFacturados ?? GUION }}</dd>
          </div>
        </dl>

        <div v-if="tieneEnergia && esFacturaMayoristaMem" class="flex flex-col gap-4">
          <!-- Energía Facturada -->
          <div>
            <h4 class="mb-1 text-xs font-semibold uppercase tracking-wider text-dm-text-muted">
              Energía facturada
            </h4>
            <dl class="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div v-for="fila in filasEnergia" :key="fila.franja" class="flex flex-col">
                <dt class="text-dm-text-muted">{{ fila.franja }}</dt>
                <dd class="font-medium text-dm-text-0">{{ formatearEnergia(fila.valor) }}</dd>
              </div>
            </dl>
          </div>

          <!-- Desglose Regulatorio MEM (Balance cerrado) -->
          <div
            data-test="balance-mayorista-mem"
            class="mt-auto rounded-lg border border-dm-text-0/10 bg-dm-surface-0/60 p-3"
          >
            <h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-dm-text-muted">
              Liquidación Mayorista MEM
            </h4>
            <dl data-test="importes-mayorista-mem" class="flex flex-col gap-1.5 text-sm">
              <div v-if="factura.importeEnergiaArs !== null" class="flex justify-between gap-2">
                <dt class="text-dm-text-muted">Cargo por energía spot MEM</dt>
                <dd class="font-mono text-dm-text-0">
                  {{ formatearMonedaARS(factura.importeEnergiaArs) }}
                </dd>
              </div>
              <div v-if="factura.importePotenciaMemArs !== null" class="flex justify-between gap-2">
                <dt class="text-dm-text-muted">Cargo por potencia MEM</dt>
                <dd class="font-mono text-dm-text-0">
                  {{ formatearMonedaARS(factura.importePotenciaMemArs) }}
                </dd>
              </div>
              <div
                v-if="factura.importeAdicionalesMemArs !== null"
                class="flex justify-between gap-2"
              >
                <dt class="text-dm-text-muted">Cargos adicionales MEM</dt>
                <dd class="font-mono text-dm-text-0">
                  {{ formatearMonedaARS(factura.importeAdicionalesMemArs) }}
                </dd>
              </div>
              <div
                v-if="factura.importeTransporteMemArs !== null"
                class="flex justify-between gap-2"
              >
                <dt class="text-dm-text-muted">Transporte SADI</dt>
                <dd class="font-mono text-dm-text-0">
                  {{ formatearMonedaARS(factura.importeTransporteMemArs) }}
                </dd>
              </div>
              <div
                v-if="factura.importeOtrosCargosMemArs !== null"
                class="flex justify-between gap-2"
              >
                <dt class="text-dm-text-muted">Otros cargos MEM (MATER/Adm)</dt>
                <dd class="font-mono text-dm-text-0">
                  {{ formatearMonedaARS(factura.importeOtrosCargosMemArs) }}
                </dd>
              </div>
              <div
                v-if="factura.importeNetoEnergiaArs !== null || factura.importeNetoArs !== null"
                class="flex justify-between gap-2 border-t border-dm-text-0/5 pt-1"
              >
                <dt class="text-dm-text-muted">Subtotal neto</dt>
                <dd class="font-mono text-dm-text-0">
                  {{ formatearMonedaARS(factura.importeNetoEnergiaArs ?? factura.importeNetoArs) }}
                </dd>
              </div>
              <div
                v-if="
                  factura.importeImpuestosEnergiaArs !== null ||
                  factura.importeImpuestosArs !== null
                "
                class="flex justify-between gap-2"
              >
                <dt class="text-dm-text-muted">Impuestos y tasas (IVA, FNEE)</dt>
                <dd class="font-mono text-dm-text-0">
                  {{
                    formatearMonedaARS(
                      factura.importeImpuestosEnergiaArs ?? factura.importeImpuestosArs,
                    )
                  }}
                </dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-dm-text-muted">Valor medio monómico (spot)</dt>
                <dd class="font-mono text-dm-text-0">{{ valorKwh }}</dd>
              </div>
              <div
                v-if="factura.valorEnergiaIntegralArsKwh !== null"
                class="flex justify-between gap-2"
              >
                <dt class="text-dm-text-muted">Tarifa integral mayorista</dt>
                <dd class="font-mono text-dm-text-0">{{ valorIntegralKwh }}</dd>
              </div>
              <div
                class="flex justify-between gap-2 border-t border-dm-text-0/10 pt-1.5 font-semibold"
              >
                <dt class="text-dm-text-0">Total liquidación mayorista</dt>
                <dd class="font-mono text-dm-text-0">
                  {{
                    formatearMonedaARS(factura.importeTotalEnergiaArs ?? factura.importeEnergiaArs)
                  }}
                </dd>
              </div>
            </dl>
          </div>
        </div>
        <p v-else class="py-6 text-center text-sm text-dm-text-muted">
          Sin liquidación de energía cargada · Sin factura de energía cargada
        </p>
      </article>
    </div>
  </section>
</template>
