# SPEC: Notificador Tuya detrás de un flag apagado (app-datamaq)

**Estado:** terminada

> **Issue:** datamaq-automation/datamaq#97 (bloquea el release #70) · **Repo:** app-datamaq · **Estado al escribirla:** aprobado por el padre (`datamaq-ad`, 2026-10-29). Rama `fix/issue-97-flag-tuya` desde `origin/develop`.
> **Flag:** `VITE_FEATURE_TUYA_NOTIFICADOR` (apagado por defecto). Este spec no lo enciende.

---

## 1. Objetivo y Contexto

`7645f57` corrigió la ruta del notificador Tuya (`/api/v1/tuya/notificador/estado`). Con app `main`, la ruta daba 404 y no tenía efectos. En telemetry `main`, ese `GET` publica `alarma_sonora_on` por MQTT si el uso supera el 90 %, nunca publica el apagado y deja un cliente MQTT abierto por request con el mismo `client_id` (datamaq#98). Si se libera `develop` tal como está, abrir el Dashboard podría encender una alarma sonora física en planta.

Decisión técnica del padre: mantener el comportamiento actual de producción, en el que la app no llama al notificador. La tarjeta y la llamada quedan detrás de un flag de build apagado por defecto. Se enciende recién cuando #98 esté en producción.

## 2. Dominio y Puertos

No hay dominio nuevo. La regla del flag, igual que `VITE_FEATURE_GUIA_MCP`: está **encendido solo si vale exactamente `'true'`**. Ausente, vacío o `'false'` cuentan como apagado.

- Puerto afectado: `obtenerEstadoNotificador` (`src/core/services/tuya.service.ts`), sin cambios.
- Punto de corte: `useTuyaNotificador` (`src/features/telemetria/composables/useTuyaNotificador.ts`). Ahí se decide si se llama al servicio, así ningún consumidor puede saltearse el flag.

## 3. Casos de Uso & DTOs

- `useTuyaNotificador` expone `habilitado` (booleano reactivo, se lee del entorno en cada evaluación para que los tests puedan cambiarlo con `vi.stubEnv`).
- Con el flag apagado, `cargar(plantaId)` no llama a `obtenerEstadoNotificador`, deja `estado` en `null` y no marca `cargando`.
- `DashboardView` monta `TuyaNotificadorCard` solo si `habilitado && estado`. Las llamadas al montar y al cambiar de planta pasan por `cargar`, así que con el flag apagado no hay requests.
- `NotificadorEstadoDTO` sin cambios.
- `deploy.yml` no declara el flag, así que el build de producción y el de Cybersyn quedan apagados. `.env.example` lo documenta en `false`.

## 4. Matriz de Pruebas

| #   | Caso                                                                           | Archivo                                 | Esperado                                                       |
| --- | ------------------------------------------------------------------------------ | --------------------------------------- | -------------------------------------------------------------- |
| T1  | Flag ausente o vacío, `cargar('p1')`                                           | `tests/unit/useTuyaNotificador.test.ts` | Servicio no llamado, `estado` null, `habilitado` false         |
| T2  | Flag `'false'`, `cargar('p1')`                                                 | ídem                                    | Servicio no llamado                                            |
| T3  | Flag `'true'`, `cargar('p1')`                                                  | ídem                                    | Servicio llamado con `'p1'`, `estado` con el resultado         |
| T4  | Flag `'true'`, el servicio falla                                               | ídem                                    | `estado` null, `error` con el mensaje (comportamiento actual)  |
| T5  | Dashboard con flag por defecto, al montar y al cambiar de planta, en modo nodo | `tests/component/DashboardView.spec.ts` | Servicio no llamado; `contenedor-tuya-notificador` no existe   |
| T6  | Dashboard con flag `'true'`, en modo nodo                                      | ídem                                    | Servicio llamado con la planta de la ruta; la tarjeta se monta |

## 5. Criterios del Gauntlet

- `npm run gauntlet` verde: arquitectura, `vue-tsc`, ESLint, Prettier, Vitest con cobertura ≥ 85 % y build.
- Verificación del build por defecto: el bundle de `npm run build` sin el flag no llama a Tuya. Lo prueba T5. Además, Vite reemplaza `import.meta.env.VITE_FEATURE_TUYA_NOTIFICADOR` en el build.
