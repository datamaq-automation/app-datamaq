# Spec 3 — Mis Dispositivos (catálogo en lectura)

**Estado:** terminada

> **Estado al escribirla:** Implementado (histórico) — spec original; el contrato vigente vive en docs/contratos-api.md.
> **Dependencias backend:** ninguna nueva. `GET /api/dispositivos` y `GET /api/plantas` ya existen y están protegidos por `get_usuario_actual` (verificado en `datamaq-telemetry/src/infrastructure/fastapi/routes/dispositivos_router.py` y `organizaciones_router.py`).

## 1. Objetivo y Contexto

Exponer una vista de catálogo de dispositivos en modo lectura, accesible a cualquier rol autenticado (`admin`, `operador`, `invitado`). El usuario puede filtrar por planta y, al elegir un dispositivo, navegar al dashboard con ese dispositivo preseleccionado.

Límites:

- **Solo lectura.** No se crea, edita ni elimina dispositivos ni plantas desde la SPA.
- No se gestionan organizaciones (solo se listan plantas para el filtro).
- El filtro por planta es opcional; sin filtro se listan todos los dispositivos que el backend devuelva para el rol actual.

## 2. Dominio y Puertos

### Entidad nueva: `Planta`

Contrato verificado contra `PlantaResponseDTO` del backend:

| Campo             | Tipo                | Observación               |
| :---------------- | :------------------ | :------------------------ |
| `id`              | `string`            | UUID                      |
| `organizacion_id` | `string`            | Referencia a organización |
| `nombre`          | `string`            | Nombre de la planta       |
| `direccion`       | `string \| null`    | Opcional                  |
| `latitud`         | `number \| null`    | Opcional                  |
| `longitud`        | `number \| null`    | Opcional                  |
| `creado_en`       | `string` (ISO 8601) | Timestamp                 |
| `actualizado_en`  | `string` (ISO 8601) | Timestamp                 |

Ubicación: `src/core/schemas/planta.ts` (`PlantaSchema` con Zod) y `src/core/types/planta.ts` (`Planta = z.infer<...>`).

### Servicio nuevo en `src/core/services/telemetry.ts`

- `listarPlantas(organizacionId?: string): Promise<Planta[]>` → `GET /api/plantas` con `params = { organizacion_id }` solo si se pasa el id. Valida `z.array(PlantaSchema)`.

### Servicio existente (reutilizado)

- `listarDispositivos(plantaId?: string)` ya filtra por `planta_id`.

## 3. Casos de Uso y DTOs

1. **Cargar catálogo con detalle:** al entrar a `/dispositivos`, cargar plantas y dispositivos.
2. **Filtrar por planta:** al elegir una planta en el selector, recargar `listarDispositivos(plantaId)`.
3. **Navegar al dispositivo:** al hacer clic en una fila, fijar `seleccionadoId` en el store global y `router.push({ name: 'dashboard' })`. El dashboard conserva la selección (comportamiento ya cubierto: `cargarCatalogo` no sobrescribe una selección existente).

### Estado de Pinia (`src/features/telemetria/stores/dispositivos.ts`)

Ampliación del store existente:

- `state`: añadir `plantas: Planta[]`.
- `action cargarPlantas(organizacionId?: string): Promise<void>`:
  - `this.cargando = true`, `this.error = null`.
  - éxito → `this.plantas = await listarPlantas(organizacionId)`.
  - fallo → `this.error = e instanceof Error ? e.message : 'Error al cargar plantas'`.
  - `finally` → `this.cargando = false`.

## 4. Vista y Componentes

### Ruta nueva (`src/app/router/index.ts`)

```
{ path: '/dispositivos', name: 'dispositivos', component: DispositivosView, meta: { requiresAuth: true } }
```

Sin `requiereRol`: cualquier rol autenticado accede.

### `TablaDispositivos.vue` (presentacional, `src/features/telemetria/components/`)

- Props: `dispositivos: Dispositivo[]`, `seleccionadoId: string | null`.
- Emite: `seleccionar` (id `string`).
- Columnas: `nombre`, `modelo`, `estado`, `esta_activo` (Sí/No), `visto_por_ultima_vez` (con `formatearFecha`), `ubicacion_tag` (guion si `null`).
- Sin dispositivos → mensaje "Sin dispositivos".

### `DispositivosView.vue` (orquestador, `src/features/telemetria/views/`)

- `onMounted`: `cargarPlantas()` + `cargarCatalogo()`.
- Selector de planta: opción "Todas las plantas" (valor `''`) + una opción por planta (`valor = planta.id`). Al cambiar → `cargarCatalogo(plantaId || undefined)`.
- `TablaDispositivos` con `catalogo` y `seleccionadoId`; `@seleccionar` → `dispositivos.seleccionar(id)` + `router.push({ name: 'dashboard' })`.
- Muestra `error` si existe (`role="alert"`).

## 5. Matriz de Pruebas (RED Suite)

### `tests/unit/schemas.test.ts` (ampliar)

- `PlantaSchema` acepta payload válido (`plantaValido`).
- `PlantaSchema` acepta `direccion/latitud/longitud = null`.
- `PlantaSchema` rechaza `organizacion_id` faltante y `latitud` no numérica.

### `tests/unit/telemetry.test.ts` (ampliar)

- `listarPlantas()` sin id → `GET /api/plantas` sin `params`.
- `listarPlantas('org-1')` → `GET /api/plantas` con `params: { organizacion_id: 'org-1' }` y parsea arreglo.

### `tests/unit/dispositivos.test.ts` (ampliar)

- `cargarPlantas` carga el catálogo de plantas.
- `cargarPlantas` captura error y no rompe estado (`error === 'fallo'`, `plantas === []`).
- `cargarPlantas` captura rechazo no-`Error` (`error === 'Error al cargar plantas'`).

### `tests/unit/router.test.ts` (ampliar)

- `/dispositivos` sin sesión → redirige a `login`.
- `/dispositivos` con sesión vigente (cualquier rol) → permite `dispositivos`.

### `tests/component/TablaDispositivos.spec.ts` (nuevo)

- Muestra "Sin dispositivos" con lista vacía.
- Renderiza `nombre`, `modelo`, `estado` y emite `seleccionar` al hacer clic en una fila.

### `tests/component/DispositivosView.spec.ts` (nuevo)

- Al montar, carga plantas y dispositivos y renderiza el nombre del dispositivo.
- Al cambiar el selector de planta, llama `listarDispositivos` con el `planta_id` elegido.
- Al cliquear una fila, fija la selección y navega a `dashboard`.

## 6. Criterios del Gauntlet

- `./scripts/pre-push.sh` debe terminar con exit code 0.
- `vue-tsc --noEmit` sin diagnósticos; ESLint y Prettier sin errores.
- `node test_architecture.mjs` superado (los nuevos archivos respetan `src/core` ↔ `src/features` y la regla de `__init__` no aplica en TS; se respeta la dirección de dependencias).
- Cobertura global `>= 85%` (umbral de Vitest).
