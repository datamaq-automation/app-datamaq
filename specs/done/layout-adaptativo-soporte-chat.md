# Spec: Layout Adaptativo y Rediseño de Soporte Chat en `app-datamaq`

**Estado:** terminada · reemplazada por `specs/asistencia-tecnica-clientes.md`.

> **Documento:** `specs/done/layout-adaptativo-soporte-chat.md`  
> **Estado al escribirla:** `cerrada` (2026-10-02; adoptado desde el repo padre `../specs/layout-adaptativo-soporte-chat.md` y decisión `../decisions/2026-10-02_layout-adaptativo-soporte-chat.md`)  
> **Fecha:** 2026-10-02  
> **Módulos:**
>
> - `src/app/router/index.ts`
> - `src/App.vue`
> - `src/features/copilot/views/CopilotView.vue`
> - `src/features/copilot/components/CopilotChat.vue`
> - `tests/component/CopilotChat.spec.ts`

---

## 1. Objetivo y Contexto (adoptado del padre)

**Objetivo:**  
Rediseñar la vista `/soporte` y el componente `CopilotChat.vue` eliminando el antipatrón de widget flotante para transformarlo en una experiencia conversacional de primer nivel: un diseño inmersivo de pantalla completa (_Full-Viewport Standalone_) en mobile y un lienzo ergonómico centrado (_Centered Conversational Canvas_) en desktop, equipado con un campo de entrada multilínea auto-expansible.

**Alcance:**

1. **Configuración de Ruta e Inmersión (`src/app/router/index.ts` y `src/App.vue`):**
   - Configurar la ruta `/soporte` con metadatos de ruta `meta: { requiresAuth: true, layoutInmersivo: true }`.
   - En `App.vue`, condicionar el renderizado del encabezado global y del pie de página en resoluciones móviles (`< 768px`): si la ruta activa posee `meta.layoutInmersivo`, ocultar las barras globales para conceder el 100% del viewport al chat.
   - En desktop (`≥ 768px`), preservar el sidebar lateral de navegación global sin alterar la experiencia del usuario de escritorio.

2. **Rediseño de `src/features/copilot/views/CopilotView.vue` y `CopilotChat.vue`:**
   - Eliminar el botón flotante FAB `💬` (`fixed bottom-6 right-6`) y el modal emergente esquina condicionado a `chatAbierto`. El chat debe estar montado, abierto y visible de inmediato.
   - **Comportamiento Mobile (`< 768px`):**
     - Ocupar el 100% del alto dinámico disponible (`h-[100dvh] w-full flex flex-col bg-dm-surface-0`).
     - App Bar superior fija (`Sticky Top Bar`): avatar de IA, nombre del asistente (`MARCA.nombreCorto Co-Pilot`), estado en línea y botón de retroceso (`← Volver`) vinculado a `router.back()`.
     - Área de mensajes scrolleable (`flex-1 overflow-y-auto`) con anclaje automático al último mensaje.
     - Barra de entrada anclada al pie (`sticky bottom-0`) con padding de seguridad para dispositivos móviles.
   - **Comportamiento Desktop (`≥ 768px` / `md:`):**
     - Lienzo conversacional centrado con ancho ergonómico de lectura (`max-w-3xl mx-auto h-full flex flex-col`).
     - Contenedor con borde tenue, sombra sutil y padding perimetral integrado.

3. **Campo de Entrada Multilínea (`<textarea>` auto-expansible):**
   - Reemplazar el `<input type="text">` por un `<textarea>` que inicie con altura de una línea (`min-h-[42px]`) y crezca automáticamente conforme se escribe hasta un máximo de 5 líneas (`max-h-32`) antes de habilitar scroll.
   - Gestión ergonómica de eventos de teclado:
     - `Enter` (sin Shift): previene el salto de línea y envía el mensaje.
     - `Shift + Enter`: permite la inserción de nueva línea.
   - Botón táctil de envío dedicado con icono claro (flecha/avión), deshabilitado si el texto está vacío o `enviando === true`.

4. **Actualización de Tests Vitest:**
   - Adaptar `tests/component/CopilotChat.spec.ts` para verificar montaje abierto por defecto, navegación con botón volver, atajos de teclado `Enter` / `Shift + Enter` y modo Kiosk.

**Fuera de alcance:**

- Conectar con un modelo LLM real en el backend o streaming por WebSockets (el backend/store continúa con la simulación mock de diagnóstico electrotécnico actual).
- Modificar el store de copilot o persistencia histórica de mensajes.

---

## 2. Dominio & Arquitectura FSD

La solución sigue los principios de Feature-Sliced Design (FSD):

1. **Capa App / Enrutamiento y Layout Raíz:**
   - ↗ [src/app/router/index.ts](../../src/app/router/index.ts): Declara `meta: { requiresAuth: true, layoutInmersivo: true }` en la ruta `/soporte`.
   - ↗ [src/App.vue](../../src/App.vue): Evalúa `esRutaInmersiva = computed(() => Boolean(route.meta.layoutInmersivo))`. En mobile (`md:hidden`), oculta la cabecera compacta y el pie de página cuando `esRutaInmersiva` es `true`. El contenedor `<main>` otorga espacio completo a la vista.

2. **Capa Features / Copilot (`src/features/copilot/`):**
   - ↗ src/features/copilot/views/CopilotView.vue (eliminado en `0bd4221`): Actúa como wrapper directo sin anidamiento semántico redundante de `<main>`, ofreciendo altura completa (`h-full w-full`).
   - ↗ src/features/copilot/components/CopilotChat.vue (eliminado en `0bd4221`): Componente central conversacional.
     - Abandona las clases `fixed` flotantes en favor de un diseño flex vertical estructurado.
     - Secciona claramente: App Bar (`header`), Feed conversacional (`div.flex-1.overflow-y-auto`) y Barra de composición (`footer.sticky.bottom-0`).
     - Integra auto-resize del textarea mediante ajuste reactivo de `scrollHeight`.

---

## 3. Casos de Uso & DTOs

### 3.1. Metadatos de Ruta

```typescript
interface RouteMeta {
  requiresAuth?: boolean
  requiereRol?: RolUsuario[]
  layoutInmersivo?: boolean
}
```

### 3.2. Contrato de Componente `CopilotChat.vue`

- **Props:**
  - `modoKiosk?: boolean` (default: `false`): Si es `true`, el chat no se renderiza.
- **Acciones y Eventos:**
  - `volver()`: Ejecuta `router.back()` al pulsar `[data-test="btn-volver-chat"]`.
  - `alKeyDown(e: KeyboardEvent)`:
    - Si `key === 'Enter' && !shiftKey`: previene salto de línea e invoca `alEnviar()`.
    - Si `key === 'Enter' && shiftKey`: permite nueva línea.
  - `alEnviar()`: Invoca `copilotStore.enviarConsulta(texto)` y limpia el campo.
  - Auto-expansión: reinicia `height = 'auto'` y asigna `height = min(scrollHeight, 128) + 'px'`.

---

## 4. Matriz de Pruebas (RED Suite)

| ID     | Archivo de Prueba                     | Escenario de Verificación                                                                                                                    |
| :----- | :------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------- |
| **T1** | `tests/component/CopilotChat.spec.ts` | Monta el panel conversacional `[data-test="copilot-chat-panel"]` visible de inmediato, sin botón flotante `[data-test="btn-abrir-copilot"]`. |
| **T2** | `tests/component/CopilotChat.spec.ts` | Renderiza la barra superior con el nombre del Co-Pilot y el botón de regreso `[data-test="btn-volver-chat"]`.                                |
| **T3** | `tests/component/CopilotChat.spec.ts` | Al accionar `[data-test="btn-volver-chat"]`, invoca `router.back()`.                                                                         |
| **T4** | `tests/component/CopilotChat.spec.ts` | El campo de entrada es un `<textarea data-test="input-copilot-consulta">` con soporte multilínea.                                            |
| **T5** | `tests/component/CopilotChat.spec.ts` | Al presionar `Enter` (sin Shift), se dispara el envío del mensaje y se limpia el textarea.                                                   |
| **T6** | `tests/component/CopilotChat.spec.ts` | Al presionar `Shift + Enter`, no se dispara el envío y se mantiene el texto.                                                                 |
| **T7** | `tests/component/CopilotChat.spec.ts` | El botón de envío `[data-test="btn-enviar-copilot"]` dispara el envío al hacer click.                                                        |
| **T8** | `tests/component/CopilotChat.spec.ts` | El botón de envío permanece deshabilitado si el texto está en blanco o mientras se envía.                                                    |
| **T9** | `tests/component/CopilotChat.spec.ts` | Cuando `modoKiosk === true`, el componente no renderiza nada en el DOM.                                                                      |

---

## 5. Desglose de Commits Atómicos Planificados

1. `feat(ui): soporte de layout inmersivo en App.vue y router para rutas de pantalla completa`
   - Configuración de metadatos en `src/app/router/index.ts` y lógica de inmersión en `src/App.vue`.
2. `feat(copilot): rediseño adaptativo mobile full-viewport y desktop centrado con textarea auto-expansible`
   - Actualización de `src/features/copilot/views/CopilotView.vue` y `src/features/copilot/components/CopilotChat.vue`.
3. `test(copilot): adaptacion de pruebas de componentes en Vitest`
   - Actualización de `tests/component/CopilotChat.spec.ts` con la suite de pruebas del chat adaptativo.
4. `docs(copilot): spec cerrada para soporte chat adaptativo en app-datamaq`
   - Marcado de la especificación como cerrada.

---

## 6. Criterios del Gauntlet

- **Lint:** `npm run lint` (0 advertencias, 0 errores).
- **Tipado estático:** `npm run type-check` (`vue-tsc --noEmit` sin errores).
- **Formato:** `npm run format:check` (Prettier 100% conforme).
- **Arquitectura FSD:** `node test_architecture.mjs` (0 transgresiones).
- **Tests unitarios y de componentes:** `npm run test:unit` (100% tests pasando).
- **Build de producción:** `npm run build` (compilación limpia sin errores).
