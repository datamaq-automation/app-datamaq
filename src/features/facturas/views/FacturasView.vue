<script setup lang="ts">
import FormularioSubidaFactura from '@/features/facturas/components/FormularioSubidaFactura.vue'
import GraficoEnergiaFactura from '@/features/facturas/components/GraficoEnergiaFactura.vue'
import GraficoPotenciaFactura from '@/features/facturas/components/GraficoPotenciaFactura.vue'
import TablaHistoricoFacturas from '@/features/facturas/components/TablaHistoricoFacturas.vue'
import { useFacturasStore } from '@/features/facturas/stores/facturasStore'
import BaseCard from '@/shared/ui/BaseCard.vue'

defineProps<{
  plantaId: string
}>()

const facturas = useFacturasStore()
</script>

<template>
  <div class="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 sm:px-6">
    <BaseCard titulo="Subir factura">
      <FormularioSubidaFactura />
    </BaseCard>

    <p v-if="facturas.error" data-test="facturas-error" class="text-sm text-dm-danger">
      {{ facturas.error }}
    </p>

    <BaseCard titulo="Potencia — Punta">
      <GraficoPotenciaFactura :facturas="facturas.facturasOrdenadas" franja="punta" />
    </BaseCard>

    <BaseCard titulo="Potencia — Fuera de Punta">
      <GraficoPotenciaFactura :facturas="facturas.facturasOrdenadas" franja="fueraPunta" />
    </BaseCard>

    <BaseCard titulo="Energía facturada">
      <GraficoEnergiaFactura :facturas="facturas.facturasOrdenadas" />
    </BaseCard>

    <BaseCard titulo="Histórico de facturas">
      <TablaHistoricoFacturas :facturas="facturas.facturasOrdenadas" />
    </BaseCard>
  </div>
</template>
