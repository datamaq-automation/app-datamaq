<script setup lang="ts">
import { esEnlaceNavActivo, type EnlaceNav } from '@/app/navegacionApp'
import type { Planta } from '@/core/types/planta'
import SelectorPlanta from '@/features/telemetria/components/SelectorPlanta.vue'
import { SITIO_URL } from '@/shared/config/constants'
import { MARCA } from '@/shared/config/marca'
import BaseButton from '@/shared/ui/BaseButton.vue'

defineProps<{
  /** Rol en pantalla; solo con las vistas por rol encendidas. */
  nombreRol?: string
  /** Alarmas sin resolver: en el teléfono el menú está cerrado y no se vería el contador. */
  alarmas?: number
  abierto: boolean
  contextoOrganizacion: string | null | undefined
  mostrarSelectorPlanta: boolean
  plantas: Planta[]
  plantaActiva: Planta | null
  enlacesNav: EnlaceNav[]
  /** Nombre de la ruta actual, para marcar su enlace. */
  rutaActual?: unknown
}>()

const emit = defineEmits<{
  alternar: []
  cerrar: []
  salir: []
  abrirGuias: []
  abrirNormativas: []
  seleccionarPlanta: [plantaId: string]
}>()
</script>

<template>
  <!-- Header Compacto Exclusivo para Móvil (md:hidden) -->
  <header
    class="app-header sticky top-0 z-40 border-b border-dm-text-0/10 bg-dm-bg-0/80 backdrop-blur-md md:hidden"
  >
    <div class="flex min-h-14 items-center justify-between px-4">
      <a
        :href="SITIO_URL"
        class="inline-flex items-center gap-2 font-extrabold tracking-wide text-dm-text-0 no-underline"
      >
        <span
          class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-dm-accent/15 text-dm-accent"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="1em"
            height="1em"
            fill="currentColor"
            viewBox="0 0 16 16"
          >
            <path
              d="M0 3a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2zm9.5 5.5h-3a.5.5 0 0 0 0 1h3a.5.5 0 0 0 0-1m-6.354-.354a.5.5 0 1 0 .708.708l2-2a.5.5 0 0 0 0-.708l-2-2a.5.5 0 1 0-.708.708L4.793 6.5z"
            />
          </svg>
        </span>
        <span>{{ MARCA.nombreCorto }}</span>
      </a>
      <RouterLink
        v-if="alarmas"
        :to="{ name: 'dashboard' }"
        data-test="alarmas-movil"
        class="ml-auto mr-3 inline-flex min-h-[48px] items-center text-sm font-semibold text-dm-danger no-underline"
        >{{ alarmas }} {{ alarmas === 1 ? 'alarma' : 'alarmas' }}</RouterLink
      >

      <div class="flex items-center gap-2">
        <button
          data-test="boton-menu-movil"
          type="button"
          class="relative inline-flex h-12 w-12 items-center justify-center rounded-xl border border-dm-text-0/15 bg-dm-surface-0/60 text-dm-text-0 transition-all duration-200 ease-out hover:bg-dm-surface-1 active:scale-95 md:hidden cursor-pointer touch-manipulation"
          :aria-label="abierto ? 'Cerrar menú' : 'Abrir menú'"
          :aria-expanded="abierto ? 'true' : 'false'"
          aria-controls="menu-movil"
          @click="emit('alternar')"
        >
          <div class="flex h-3.5 w-4 flex-col justify-between" aria-hidden="true">
            <span
              class="h-0.5 w-full rounded-full bg-current transition-transform duration-300 ease-out origin-center"
              :class="{ 'translate-y-1.5 rotate-45': abierto }"
            />
            <span
              class="h-0.5 w-full rounded-full bg-current transition-opacity duration-200 ease-out"
              :class="{ 'opacity-0': abierto }"
            />
            <span
              class="h-0.5 w-full rounded-full bg-current transition-transform duration-300 ease-out origin-center"
              :class="{ '-translate-y-1.5 -rotate-45': abierto }"
            />
          </div>
        </button>
      </div>
    </div>

    <!-- Backdrop Móvil -->
    <Transition
      enter-active-class="transition-opacity duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="abierto"
        data-test="backdrop-menu-movil"
        class="fixed inset-0 top-14 z-40 bg-dm-bg-0/60 backdrop-blur-xs md:hidden cursor-pointer"
        aria-hidden="true"
        @click="emit('cerrar')"
      />
    </Transition>

    <!-- Menu Desplegable Móvil -->
    <Transition
      enter-active-class="transition duration-350 ease-out"
      enter-from-class="opacity-0 -translate-y-3 scale-[0.98]"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-250 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 -translate-y-3 scale-[0.98]"
    >
      <div
        v-if="abierto"
        id="menu-movil"
        data-test="panel-menu-movil"
        class="absolute top-full inset-x-0 z-50 border-b border-dm-text-0/10 bg-dm-bg-0/98 px-4 py-4 shadow-2xl backdrop-blur-xl md:hidden"
      >
        <div
          v-if="contextoOrganizacion"
          class="mb-3 flex items-center gap-2 rounded-lg border border-dm-primary/30 bg-dm-primary/10 px-3 py-2 text-xs font-semibold text-dm-primary"
        >
          <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path
              fill-rule="evenodd"
              d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z"
              clip-rule="evenodd"
            />
          </svg>
          <span>{{ contextoOrganizacion }}</span>
        </div>

        <SelectorPlanta
          v-if="mostrarSelectorPlanta"
          :plantas="plantas"
          :planta-activa-id="plantaActiva?.slug ?? null"
          id-select="selector-planta-movil"
          data-test="selector-planta-movil"
          class="mb-3"
          @seleccionar="emit('seleccionarPlanta', $event)"
        />

        <span
          v-else-if="plantaActiva"
          data-test="badge-planta-activa-movil"
          class="mb-3 inline-flex items-center gap-2 rounded-lg border border-dm-accent/30 bg-dm-accent/10 px-3 py-1.5 text-xs font-semibold text-dm-accent"
          :title="`Planta activa: ${plantaActiva.nombre}`"
        >
          <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path
              fill-rule="evenodd"
              d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
              clip-rule="evenodd"
            />
          </svg>
          <span class="truncate">{{ plantaActiva.nombre }}</span>
        </span>

        <nav class="flex flex-col gap-2" aria-label="Navegación móvil">
          <RouterLink
            v-for="enlace in enlacesNav"
            :key="enlace.etiqueta"
            :to="enlace.to"
            :data-test="enlace.dataTestMovil"
            class="flex min-h-[48px] items-center rounded-lg border-l-4 px-3 py-2.5 text-base no-underline transition-colors hover:bg-dm-surface-1"
            :class="
              esEnlaceNavActivo(rutaActual, enlace)
                ? 'border-dm-primary bg-dm-primary/15 font-bold text-dm-primary'
                : 'border-transparent font-semibold text-dm-text-muted hover:text-dm-text-0'
            "
            :aria-current="esEnlaceNavActivo(rutaActual, enlace) ? 'page' : undefined"
            @click="emit('cerrar')"
          >
            {{ enlace.etiqueta }}
          </RouterLink>
        </nav>

        <div class="mt-3 flex flex-col gap-2 border-t border-dm-text-0/10 pt-3">
          <!-- Soporte Técnico WhatsApp Móvil -->
          <a
            href="https://wa.me/541156297160"
            target="_blank"
            rel="noopener noreferrer"
            data-test="link-whatsapp-movil"
            class="flex items-center gap-2.5 rounded-lg border border-dm-text-0/10 bg-dm-surface-0/40 px-3 py-2.5 text-base font-semibold text-dm-text-muted transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0 no-underline"
            @click="emit('cerrar')"
          >
            <svg
              class="h-5 w-5 text-emerald-500 shrink-0"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"
              />
            </svg>
            <span>Soporte Técnico WhatsApp</span>
          </a>

          <p v-if="nombreRol" class="px-3 text-xs text-dm-text-muted">{{ nombreRol }}</p>
          <RouterLink
            to="/perfil"
            data-test="link-movil-perfil"
            class="flex items-center rounded-lg px-3 py-2.5 text-base font-semibold text-dm-text-muted no-underline transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0"
            @click="emit('cerrar')"
          >
            Mi cuenta
          </RouterLink>
          <button
            type="button"
            data-test="btn-guias-movil"
            class="flex min-h-[48px] cursor-pointer items-center rounded-lg px-3 py-2.5 text-left text-base font-semibold text-dm-text-muted transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0"
            @click="emit('abrirGuias')"
          >
            Guías de gestión de energía
          </button>
          <button
            type="button"
            data-test="btn-normativas-movil"
            class="flex min-h-[48px] cursor-pointer items-center rounded-lg px-3 py-2.5 text-left text-base font-semibold text-dm-text-muted transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0"
            @click="emit('abrirNormativas')"
          >
            Criterios de medición
          </button>
          <BaseButton
            data-test="boton-salir-movil"
            variante="secundario"
            class="w-full justify-center"
            @click="emit('salir')"
          >
            Salir
          </BaseButton>
        </div>
      </div>
    </Transition>
  </header>
</template>
