<script setup lang="ts">
import { useThemeStore } from '@/app/stores/theme'
import { useMenuDesplegable } from '@/shared/composables/useMenuDesplegable'

defineProps<{
  /** Rol en pantalla; solo con las vistas por rol encendidas. */
  nombreRol?: string
}>()

const emit = defineEmits<{
  salir: []
  abrirGuias: []
  abrirNormativas: []
}>()

const theme = useThemeStore()
const {
  abierto: menuCuentaAbierto,
  contenedorRef: menuCuentaRef,
  alternar: alternarMenuCuenta,
  cerrar: cerrarMenuCuenta,
} = useMenuDesplegable()

function elegir(evento: 'abrirGuias' | 'abrirNormativas'): void {
  cerrarMenuCuenta()
  if (evento === 'abrirGuias') emit('abrirGuias')
  else emit('abrirNormativas')
}

function manejarSalir(): void {
  cerrarMenuCuenta()
  emit('salir')
}
</script>

<template>
  <!-- Menú desplegable de Cuenta en Sidebar -->
  <div ref="menuCuentaRef" class="relative" @keydown.escape="cerrarMenuCuenta">
    <button
      data-test="boton-menu-cuenta"
      type="button"
      class="flex w-full items-center justify-between rounded-xl border border-dm-text-0/15 bg-dm-surface-0/60 px-3 py-2 text-xs font-semibold text-dm-text-0 transition hover:bg-dm-surface-1 cursor-pointer"
      aria-haspopup="menu"
      :aria-expanded="menuCuentaAbierto"
      @click="alternarMenuCuenta"
    >
      <div class="flex items-center gap-2">
        <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path
            fill-rule="evenodd"
            d="M10 9a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 1114 0H3z"
            clip-rule="evenodd"
          />
        </svg>
        <span>Mi Cuenta</span>
      </div>
      <svg class="h-3.5 w-3.5 opacity-60" viewBox="0 0 20 20" fill="currentColor">
        <path
          fill-rule="evenodd"
          d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
          clip-rule="evenodd"
        />
      </svg>
    </button>

    <div
      v-if="menuCuentaAbierto"
      data-test="menu-cuenta-panel"
      role="menu"
      class="absolute bottom-full left-0 z-50 mb-2 w-full overflow-hidden rounded-xl border border-dm-text-0/10 bg-dm-surface-0 shadow-xl backdrop-blur-xl"
    >
      <p
        v-if="nombreRol"
        data-test="nombre-rol"
        class="border-b border-dm-text-0/10 px-3 py-2 text-xs text-dm-text-muted"
      >
        {{ nombreRol }}
      </p>
      <RouterLink
        to="/perfil"
        role="menuitem"
        class="flex w-full items-center px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 no-underline transition-colors hover:bg-dm-surface-2"
        @click="cerrarMenuCuenta"
      >
        Mi cuenta
      </RouterLink>
      <button
        data-test="btn-abrir-sge-docs"
        type="button"
        role="menuitem"
        class="flex w-full cursor-pointer items-center px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-2"
        @click="elegir('abrirGuias')"
      >
        Guías de gestión de energía
      </button>
      <button
        data-test="btn-abrir-normativas"
        type="button"
        role="menuitem"
        class="flex w-full cursor-pointer items-center px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-2"
        @click="elegir('abrirNormativas')"
      >
        Criterios de medición
      </button>
      <button
        data-test="boton-tema"
        type="button"
        role="menuitem"
        class="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-2 cursor-pointer"
        :title="theme.esOscuro ? 'Modo claro (Industrial Light)' : 'Modo oscuro (Dark SCADA)'"
        @click="theme.alternarTema"
      >
        <span>{{ theme.esOscuro ? 'Modo claro' : 'Modo oscuro' }}</span>
        <svg
          v-if="theme.esOscuro"
          class="h-4 w-4 text-dm-warning"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
        <svg
          v-else
          class="h-4 w-4 text-sky-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
          />
        </svg>
      </button>
      <button
        data-test="boton-salir"
        type="button"
        role="menuitem"
        class="flex w-full items-center px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-2 cursor-pointer border-t border-dm-text-0/10"
        @click="manejarSalir"
      >
        Salir
      </button>
    </div>
  </div>
</template>
