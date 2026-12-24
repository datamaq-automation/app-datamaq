# SPEC — Aislamiento Multitenant de Sesión: Limpieza y Validación de Dispositivos

**Estado:** terminada

> **Documento:** `specs/done/aislamiento-sesion-dispositivos.md`
> **Versión:** `1.0.0`
> **Estado al escribirla:** `propuesto`
> **Fecha:** `2026-09-16`
> **Componentes:** `src/features/telemetria/stores/dispositivos.ts`, `src/features/auth/composables/useLogin.ts`, `src/features/telemetria/composables/useDeviceDataLoader.ts`
> **Referencia:** Principio de Mínimo Privilegio, Aislamiento Multitenant en SPA, Heurística de Nielsen #5 (Prevención de errores)

---

## 1. Diagnóstico del Problema

Tras el reinicio del servidor de backend (evidenciado por los códigos WS 1012 y Cloudflare 502 durante el despliegue automático), se observó la siguiente secuencia en la consola:

1. Inicio de sesión exitoso de `instrumental@planta-beta.example` (con medidor activo `00000000-0000-4000-8000-0000000000b1`).
2. Posterior inicio de sesión de otro usuario (`usuario@planta-epsilon.example`).
3. El frontend continuó realizando peticiones continuas de telemetría a `GET /api/v1/telemetria/*` solicitando el medidor `00000000-0000-4000-8000-0000000000b1`.
4. El backend devolvió legítimamente HTTP `404 Not Found` (`"dispositivo_no_encontrado"`) debido a que ese medidor pertenece a otra organización.

### Causa Raíz en Frontend

- `useDispositivosStore.cargarCatalogo()` solo asignaba `seleccionadoId` si era estrictamente `null`. Al tener guardado en memoria el ID del usuario anterior, **nunca validaba si ese ID pertenecía al catálogo del nuevo usuario**.
- Ni `cerrarSesion()` ni el evento `auth:unauthorized` reseteaban los stores en memoria de `dispositivos`, `telemetria`, `jerarquiaDispositivos` y `alertas`.

---

## 2. Criterios de Aceptación (Gherkin)

### Escenario 1: Validación estricta de pertenencia al catálogo

- **Dado** que `dispositivosStore.seleccionadoId` tiene un valor previo (ej. `"dev-alien"`),
- **Cuando** se ejecuta `cargarCatalogo()` y el catálogo devuelto no contiene dicho ID,
- **Entonces** `seleccionadoId` se actualiza al primer dispositivo del catálogo (`catalogo[0]?.id ?? null`),
- **Y** si el catálogo viene vacío, `seleccionadoId` se convierte en `null`.

### Escenario 2: Preservación de selección legítima

- **Dado** que `dispositivosStore.seleccionadoId` es `"dev-1"`,
- **Cuando** se recarga el catálogo y `"dev-1"` sigue existiendo en el catálogo,
- **Entonces** `seleccionadoId` permanece en `"dev-1"`.

### Escenario 3: Limpieza total en cierre de sesión

- **Dado** que un usuario tiene datos cargados en telemetría, catálogo y jerarquía,
- **Cuando** se invoca `cerrarSesion()` o se dispara el evento `auth:unauthorized`,
- **Entonces** se ejecutan los métodos `$reset()` de `dispositivosStore`, `telemetriaStore`, `jerarquiaDispositivosStore` y `alertasStore`,
- **Y** se limpia el cache de instantáneas en memoria.

### Escenario 4: Deselección ante 404 dispositivo_no_encontrado

- **Dado** que se solicita telemetría para un dispositivo y el backend responde 404 `"dispositivo_no_encontrado"`,
- **Cuando** se procesa la respuesta,
- **Entonces** el store deselecciona el dispositivo si no está en el catálogo, impidiendo bucles de polling.
