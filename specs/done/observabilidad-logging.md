# Spec: Observabilidad de logging en app-datamaq + contrato `dispositivos`

**Estado:** terminada

> **Estado al escribirla:** aprobada por el padre (datamaq-c7, 2026-10-09) · **Fecha:** 2026-09-19 · **Dueño:** agustin
> **Decisiones aplicables:** `decisions/2026-09-19_observabilidad-frontend-app-datamaq.md` (repo padre)
> **Origen:** `specs/observabilidad-frontend-app-datamaq.md` (repo padre), bloque `app-datamaq`.
> **Repos afectados:** `app-datamaq` (el backend no se toca).

## 1. Objetivo y Contexto

**Objetivo:** que la consola de app-datamaq muestre en producción solo señal accionable (warnings y
errores reales), y que el descarte de `dispositivos` quede diagnosticado.

Certezas verificadas (lectura del código, 2026-10-09):

- `src/shared/utils/logger.ts` es la única fuente de logs `[datamaq]`. Antes, `logInfo` salía siempre;
  solo `logDebug` estaba gateado por `localStorage.datamaq_debug === 'true'`.
- `src/core/schemas/parseo.ts` (`parsearLista`) logueaba solo el primer ítem descartado.
- `power_chart:diagnostico_potencia` ya no existe en el código (se eliminó antes, ver memoria
  `feedback_logging_cleanup_2026_09_23`). El call site `PowerChart.vue` que quedó es `power_chart:rango_cambiado`.
- `dashboard:cambio_rango_potencia` en `DashboardView.vue` (línea 272 al día de hoy; la spec del padre decía 98).

## 2. Dominio & Puertos

### 2.1 Predicado de debug (logger)

**Decisión:** `logInfo` usa **exactamente el mismo predicado que `logDebug`**: solo el flag
`localStorage.datamaq_debug === 'true'`. El predicado vive en una función interna `debugHabilitado()`.

**Desviación aprobada por el padre (2026-10-09):** la spec decía "DEV o flag", pero `logDebug`
nunca usó `import.meta.env.DEV`: su comentario dice que está silenciado incluso en `npm run dev`, a
propósito (decisión de a5f037e). Se mantiene el predicado del código, solo el flag, para ambas funciones.
Cambiarlo sería una decisión aparte.

| Función    | Gate                 | Motivo                                                     |
| ---------- | -------------------- | ---------------------------------------------------------- |
| `logDebug` | flag `datamaq_debug` | Sin cambio de comportamiento.                              |
| `logInfo`  | flag `datamaq_debug` | Eventos discretos: visibles con el flag, no en producción. |
| `logWarn`  | ninguno              | Señal de problema que debe verse siempre.                  |
| `logError` | ninguno              | Fallo real, siempre visible.                               |

### 2.2 Resumen de descartes (`parsearLista`)

`parsearLista` ya no loguea `contrato:item_descartado` (el del primer ítem). Emite **un solo**
`contrato:items_descartados` (warn) con:

- `contexto`, `descartados` (cantidad de ítems), `total`
- `issues`: lista agrupada por `{ codigo, campo, cantidad, ejemplo }`, ordenada por cantidad.

`contrato:lista_invalida`, `contrato:respuesta_invalida` (error) no cambian.

## 3. Casos de Uso & DTOs

### 3.1 Auditoría de call sites `logInfo` (decisión caso por caso)

| Contexto                                                                                   | Archivo                  | Nivel anterior | Nivel nuevo    | Razón                                                                                                                |
| ------------------------------------------------------------------------------------------ | ------------------------ | -------------- | -------------- | -------------------------------------------------------------------------------------------------------------------- |
| `dashboard:cambio_rango_potencia`                                                          | DashboardView.vue        | info           | **debug**      | Traza de reactividad (lo pidió el padre).                                                                            |
| `dashboard:desplazar_ventana_potencia`                                                     | DashboardView.vue        | info           | **debug**      | Misma familia: traza de ventana.                                                                                     |
| `dashboard:sincronizar_url_a_store` / `_store_a_url`                                       | DashboardView.vue        | info           | **debug**      | Sync de URL, se dispara en cada cambio de ruta.                                                                      |
| `dashboard:nodo_seleccion_auto_dispositivo` / `auto_seleccionar_nodo_mt`                   | DashboardView.vue        | info           | **debug**      | Auto-selección: ruido en cada carga.                                                                                 |
| `power_chart:rango_cambiado`                                                               | PowerChart.vue           | info           | **debug**      | Traza de reactividad del gráfico.                                                                                    |
| `auth:restauracion:anonimo`                                                                | restaurarSesion.ts       | info           | **debug**      | Ocurre en cada carga para visitantes anónimos.                                                                       |
| `auth:perfil:estado_cargado`                                                               | PerfilView.vue           | info           | **debug**      | Ruido al abrir la vista.                                                                                             |
| `auth:login:perfil_hidratado`                                                              | useLogin.ts              | info           | **debug**      | Paso intermedio del login; el evento discreto es `auth:login:ok`.                                                    |
| `telemetria:historico_inicio` / `_completado`                                              | useDeviceDataLoader.ts   | info           | **debug**      | Traza de carga por dispositivo.                                                                                      |
| `maquinas:catalogo_cargado`                                                                | maquinas.ts              | info           | **debug**      | Carga de catálogo: traza.                                                                                            |
| `cargas:todo_cargado` / `presets_inicializados` / `analisis_completado`                    | cargas.ts                | info           | **debug**      | Traza de carga.                                                                                                      |
| `auth:logout:fallo`                                                                        | useLogin.ts              | info           | **warn**       | Es un fallo real (el backend rechazó el cierre), no un evento.                                                       |
| `auth:login:ok`, `auth:login:requiere_2fa`, `auth:invitado:ok`, `auth:2fa:*`               | auth                     | info           | info (gateado) | Eventos discretos de usuario.                                                                                        |
| `auth:unauthorized`, `auth:cambio_contrasena`                                              | main.ts                  | info           | info (gateado) | Eventos discretos.                                                                                                   |
| `telemetria:planta_cambiada`                                                               | useTelemetryDashboard.ts | info           | info (gateado) | Acción del usuario.                                                                                                  |
| `maquinas:creada` / `actualizada`, `cargas:creada` / `actualizada` / `intervalo_corregido` | stores                   | info           | info (gateado) | Altas y ediciones: evento de negocio.                                                                                |
| `dispositivos:deseleccionado_invalido`, `dispositivos:configuracion_actualizada`           | dispositivos.ts          | info           | info (gateado) | Eventos discretos. Se evaluó subir `deseleccionado_invalido` a warn y se dejó igual: no es un fallo para el usuario. |
| `ws:parseo_inst_legacy_ok`                                                                 | websocket/parseo.ts      | info           | info (gateado) | Indica un productor de backend anterior; útil con el flag.                                                           |
| `router:ruta_legada_resuelta`, `suscripcion:checkout_iniciado`                             | views                    | info           | info (gateado) | Eventos discretos.                                                                                                   |

Los `logWarn` y `logError` de `contrato:*` no cambian su nivel.

### 3.2 Contrato `dispositivos` (hallazgo)

**Causa verificada por lectura del backend (`datamaq-telemetry`, solo lectura):**

1. `GET /api/v1/dispositivos` (`dispositivos_router.py:35`) responde `list[DispositivoResponseDTO]`.
2. `DispositivosConDatosMaestrosGateway.listar` (`dispositivos_datos_maestros_gateway.py`) pasa cada
   dispositivo por `DatosMaestrosMedidorService.aplicar_contrato`.
3. `aplicar_contrato` copia `categoria_tarifaria` de la **acometida** del unifilar
   (`datos_maestros_medidor.py:71`). En `data/organizaciones.yml:104` esa acometida declara `T3-MT`.
4. `DispositivoResponseDTO.categoria_tarifaria` es `str | None` (`dispositivo_dto.py:44`), así que el
   backend lo envía sin validar contra enum.
5. El front tenía `categoria_tarifaria: z.enum(['T1-R','T1-G','T2','T3'])`. Con `T3-MT`, Zod rechaza el
   dispositivo y `parsearLista` lo descarta. Con un solo medidor afectado se ve como "descartado 1 de N".

**Corrección aplicada en el front:** `categoria_tarifaria: z.string().nullable().optional()`, igual al
tipo del backend. Test de contrato en `tests/unit/contratoDispositivos.test.ts`, armado desde los campos
de `DispositivoResponseDTO`. Reproduce el fallo con el schema anterior (1 fallo) y pasa con el nuevo.

**Límites de lo verificado:**

- No se reprodujo el payload de producción en runtime (requiere la app corriendo con Network abierto).
  El test usa la forma del DTO, no una respuesta capturada. Si el dueño quiere la confirmación en vivo,
  hay que abrir `/plantas/:id/dispositivos` con el flag activo y leer `contrato:items_descartados`.
- **Discrepancia del backend (para el padre, no se corrige en este repo):** el DTO describe
  `categoria_tarifaria` como "T1-R, T1-G, T2, T3", pero el dato real (`T3-MT`) viene de la acometida y
  es distinto. No está claro si `T3-MT` es un valor válido de dominio o un error de carga del YAML. Esa
  decisión es del dueño y del backend.
- **Efecto colateral en la UI, no tocado:** `DeviceSettingsModal.vue` tiene un selector de 4 opciones.
  Un dispositivo con `T3-MT` lo muestra sin opción seleccionada, y al guardar enviaría `T3-MT`. Hoy no
  rompe nada, pero conviene revisarlo junto con la decisión anterior.
- **No verificado:** `PlantaSchema.categoria_tarifaria` (`src/core/schemas/planta.ts:11`) tiene el mismo
  enum de 4 valores. No se revisó si el endpoint de plantas puede enviar `T3-MT`.

## 4. Matriz de Pruebas

| Caso                                                                                               | Tipo | Archivo                                                             |
| -------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------- |
| `logInfo` no imprime sin el flag; imprime con el flag                                              | unit | `tests/unit/logger.test.ts`                                         |
| `logWarn` y `logError` imprimen sin el flag                                                        | unit | `tests/unit/logger.test.ts`                                         |
| `parsearLista` no loguea si todo pasa                                                              | unit | `tests/unit/parseoLista.test.ts`                                    |
| `parsearLista` emite un solo log con todas las causas agrupadas por campo                          | unit | `tests/unit/parseoLista.test.ts`                                    |
| Trazas reclasificadas (`auth:restauracion:anonimo` → debug; `auth:logout:fallo` → warn)            | unit | `tests/unit/restaurarSesion.test.ts`, `tests/unit/useLogin.test.ts` |
| Login / invitado (info) salen solo con el flag                                                     | unit | `tests/unit/useLogin.test.ts`                                       |
| Contrato `dispositivos`: DTO con valores por defecto, con `T3-MT`, con `categoria_tarifaria: null` | unit | `tests/unit/contratoDispositivos.test.ts`                           |

## 5. Criterios del Gauntlet

- `eslint`, `vue-tsc --noEmit`, `prettier --check`, `node test_architecture.mjs` en verde.
- `vitest run` completo en verde.
- `vite build` en verde.
- Ningún `logInfo` de alta frecuencia (listado en §3.1) imprime en producción sin el flag.
- Sin cambios en `datamaq-telemetry`.

## 6. Verificación cruzada y pendientes

- [x] Reclasificación verificada por tests (§4). Ningún flujo de diagnóstico depende de `logInfo` sin el
      flag: los eventos discretos siguen disponibles con `datamaq_debug=true`.
- [x] `categoria_tarifaria = T3-MT` es válido (decisión del padre, 2026-10-09): Tarifa 3 se subdivide por
      nivel de tensión y la acometida de Planta Beta es MT a 13,2 kV. Es texto libre; la descripción del DTO la
      actualiza datamaq-telemetry.
- [x] `PlantaSchema.categoria_tarifaria` pasa a string (commit 2c9f9e0). El `PlantaResponseDTO` no envía el campo
      hoy; el cambio es preventivo.
- [x] Selector de tarifa del medidor: pasa de enum a texto libre con sugerencias (commit e0fd1c1).
- [ ] Confirmación en runtime del descarte de `dispositivos` (opcional, ver §3.2).
