<script setup lang="ts">
// Deshabilitado a propósito (reconciliado 2026-09-24): la carga de facturas es un flujo GitOps en
// `datamaq-telemetry` (script CLI que parsea el PDF y deja el YAML para revisión humana y commit),
// no un endpoint de la API. No hay backend contra el cual subir un archivo desde la SPA. Se deja
// el formulario visible y deshabilitado, con el aviso, en vez de sacarlo, hasta que se defina si el
// dueño invierte esa decisión.
import BaseButton from '@/shared/ui/BaseButton.vue'
</script>

<template>
  <div class="flex flex-col gap-3">
    <p data-test="factura-aviso-gitops" class="text-sm text-dm-text-muted">
      La carga de facturas se hace hoy por un proceso interno del equipo (parseo del PDF y commit
      del histórico), no desde esta pantalla. Esta sección queda deshabilitada hasta que se defina
      un flujo de subida directa.
    </p>
    <div class="flex flex-col gap-3 opacity-50">
      <div>
        <label for="factura-periodo" class="mb-1 block text-xs font-semibold text-dm-text-muted">
          Período (AAAA-MM)
        </label>
        <input
          id="factura-periodo"
          type="text"
          placeholder="2026-08"
          disabled
          data-test="factura-periodo"
          class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none"
        />
      </div>
      <div>
        <label for="factura-archivo" class="mb-1 block text-xs font-semibold text-dm-text-muted">
          PDF de la factura
        </label>
        <input
          id="factura-archivo"
          type="file"
          accept="application/pdf"
          disabled
          data-test="factura-archivo"
          class="w-full text-sm text-dm-text-0"
        />
      </div>
      <BaseButton tipo="button" variante="primario" :deshabilitado="true" data-test="factura-subir">
        Subir factura
      </BaseButton>
    </div>
  </div>
</template>
