# Spec — Desagregación de Cargas (NILM) y Catálogo de Aparatos

**Estado:** terminada

> **Documento:** `specs/done/desagregacion-cargas-nilm.md`  
> **Estado al escribirla:** Aprobado  
> **Fecha:** 2026-09-06  
> **Autor(es):** DataMaq — Agustín Bustos (CEO) & Antigravity  
> **Repositorio / Módulo:** `proyectos_software/app-datamaq`  
> **Dependencias backend:** `datamaq-telemetry` (`/api/v1/cargas/*`, desplegado en producción `main`)

---

## 1. Contexto & Propuesta de Valor

El backend `datamaq-telemetry` ha completado y puesto en producción el motor de desagregación de cargas residenciales e industriales basado en reglas físicas deterministas y catálogo de presets estándar.

Este módulo en `app-datamaq` permite al operador o usuario de planta/hogar:

1. **Visualizar el balance y reparto exacto de energía (kWh y %)** atribuido a cada carga identificada frente al **residual honesto** (energía no explicada por el catálogo a la cadencia actual).
2. **Inicializar y gestionar el catálogo de cargas** con los 9 presets precalibrados de fábrica (Heladera, Freezer, Pava eléctrica, Termotanque eléctrico, Anafe eléctrico, Horno eléctrico, Caloventor, Computadora / PC, Iluminación) o añadir cargas personalizadas.
3. **Revisar la bandeja de eventos heurísticos y aplicar corrección humana** en 1-clic a intervalos no imputados, transformando la telemetría en un dataset etiquetado protegido contra futuros reprocesos.
4. **Disparar análisis bajo demanda** para ventanas temporales configurables (7, 14, 30 días).

---

## 2. Contratos de Backend (`/api/v1/cargas`)

Todos los endpoints requieren autenticación activa mediante cookie HttpOnly `datamaq_token`.

### 2.1. Catálogo & Presets

- `GET /api/v1/cargas?device_id={uuid}&solo_activas=true` → `list[CargaResponseDTO]`
- `GET /api/v1/cargas/presets` → `list[CargaResponseDTO]` (9 presets de fábrica con firmas típicas)
- `POST /api/v1/cargas/presets/inicializar?device_id={uuid}` → `list[CargaResponseDTO]` (creación idempotente de presets faltantes)
- `POST /api/v1/cargas` → Body `CargaCreateDTO` → `CargaResponseDTO`
- `PATCH /api/v1/cargas/{id}` → Body `CargaUpdateDTO` → `CargaResponseDTO`

### 2.2. Atribución & Análisis

- `GET /api/v1/cargas/atribucion?device_id={uuid}&dias={n}` → `AtribucionConsumoResponseDTO`
  - `energia_total_kwh`: float | null
  - `energia_atribuida_kwh`: float
  - `residual_kwh`: float | null
  - `residual_porcentaje`: float | null
  - `items`: `list[ItemAtribucionDTO]` (`carga_id`, `nombre`, `energia_kwh`, `porcentaje`, `intervalos`, `confianza_media`)
  - `calidad_suficiente`: bool
  - `advertencia`: string | null
- `POST /api/v1/cargas/analisis?device_id={uuid}&dias={n}` → `AnalisisConsumoResponseDTO` (batch de detección de escalones y emparejamiento)

### 2.3. Bandeja de Detección e Intervalos (Dataset Etiquetado)

- `GET /api/v1/cargas/intervalos?device_id={uuid}&solo_no_atribuidos=true&dias={n}&limite={limite}` → `list[IntervaloActividadResponseDTO]`
  - `id`: int
  - `dispositivo_id`: string
  - `carga_id`: string | null
  - `inicio_at`, `fin_at`: ISO 8601 UTC
  - `duracion_segundos`: float
  - `potencia_media_W`: float | null
  - `delta_reactiva_VAR`: float | null
  - `energia_kwh`: float | null
  - `confianza`: float | null
  - `origen`: `REGLA` | `CORRECCION_HUMANA`
  - `esta_atribuido`: bool
  - `notas`: string | null (incluye sugerencia determinista del backend, ej. `"Sugerido por regla: Heladera (88%) - Delta P: 120 W, Q: 90 VAr"`)
- `PATCH /api/v1/cargas/intervalos/{intervalo_id}/corregir` → Body `{ carga_id: string | null, notas?: string | null }` → `IntervaloActividadResponseDTO`

### 2.4. Control de Roles y Permisos (4 niveles)

- Jerarquía: `superadmin` > `admin` > `operador` > `invitado`.
- Escritura y análisis (`POST /api/v1/cargas/analisis`, `POST /api/v1/cargas/presets/inicializar`, `POST /api/v1/cargas`, `PATCH /intervalos/{id}/corregir`): permitida únicamente a `superadmin`, `admin` y `operador`.
- Rol `invitado`: Solo lectura. La UI deshabilita las acciones de mutación, muestra un banner explicativo y degrada elegantemente ante HTTP 403 con mensaje informativo.

---

## 3. Arquitectura FSD & Módulos en `src/`

```
src/
├── core/
│   ├── schemas/
│   │   └── cargas.ts               # Schemas Zod: Carga, Atribucion, Intervalo, etc.
│   ├── types/
│   │   └── cargas.ts               # Tipos TypeScript derivados de los schemas Zod
│   └── services/
│       └── cargasService.ts        # Métodos HTTP tipados con parseo defensivo
├── features/
│   └── cargas/
│       ├── components/
│       │   ├── CargasDonutChart.vue # Gráfico SVG accesible de distribución de energía
│       │   ├── BandejaIntervalos.vue # Lista de eventos detectados con badge de confianza y acción 1-clic
│       │   ├── CatalogoCargas.vue   # Tabla/Cards de aparatos del medidor y botón de presets
│       │   └── ModalCrearCarga.vue  # Modal accesible para agregar carga manual
│       ├── stores/
│       │   └── cargas.ts           # Store Pinia useCargasStore
│       ├── views/
│       │   └── CargasView.vue      # Vista principal de la feature
│       └── index.ts                # Barril controlado de exportación
├── app/
│   ├── views/
│   │   └── CargasPage.vue          # Orquestación app-layer (vincula dispositivosStore con cargasStore)
│   └── router/
│       └── index.ts                # Ruta /cargas protegida con meta { requiresAuth: true }
```

---

## 4. Reglas de Interfaz & Experiencia de Usuario (a11y & Design System)

1. **Gráfico Donut de Desglose Energético:**
   - SVG nativo sin librerías externas pesadas (estilo consistente con `PowerHistogramChart.vue` y `VoltageGaugesCard.vue`).
   - Muestra segmentos proporcionales para cada carga atribuida más el segmento destacado para `Residual Honesto`.
   - Etiquetas accesibles con `aria-label` y tabla/leyenda textual de apoyo para lectores de pantalla.
2. **Bandeja de Corrección Humana:**
   - Si un intervalo tiene sugerencia en `notas`, parsear o mostrar la carga sugerida y porcentaje de confianza.
   - Botón directo "Confirmar sugerencia" que ejecuta `corregirIntervalo(id, cargaSugeridaId)` de forma inmediata.
   - Selector alternativo para imputar a cualquier carga del catálogo o desatribuir.
3. **Feedback y Estados de Carga:**
   - Banners informativos cuando `calidad_suficiente` es false o hay `advertencia` en la atribución.
   - Estado vacío ("Sin cargas configuradas") con CTA prominente "Cargar electrodomésticos típicos".
   - Notificaciones y feedback inmediato al ejecutar análisis o corregir intervalos.

---

## 5. Matriz de Pruebas (TDD RED → GREEN)

| Tipo          | Archivo                                     | Casos a Cubrir                                                                                                                                                          |
| :------------ | :------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Unit**      | `tests/unit/cargasSchemas.test.ts`          | Validación de DTOs válidos, campos opcionales/nulos, enums (`CategoriaCarga`, etc.), degradación defensiva.                                                             |
| **Unit**      | `tests/unit/cargasService.test.ts`          | Llamadas correctas de `cargasService` a Axios (`GET /api/v1/cargas`, `/presets`, `/atribucion`, etc.), deserialización y manejo de errores `ApiError`.                  |
| **Unit**      | `tests/unit/cargasStore.test.ts`            | Inicialización, carga de datos, cálculo de getters (`itemsAtribucion`, `cargasActivas`), acción de inicializar presets, disparo de análisis y corrección de intervalos. |
| **Component** | `tests/component/CargasDonutChart.spec.ts`  | Renderizado SVG con segmentos acordes a porcentajes, presencia de residual honesto, accesibilidad ARIA.                                                                 |
| **Component** | `tests/component/BandejaIntervalos.spec.ts` | Listado de intervalos pendientes, renderizado de badges de confianza, botón de confirmación rápida y emisión de evento.                                                 |
| **Component** | `tests/component/CatalogoCargas.spec.ts`    | Renderizado de cargas, botón de presets de fábrica, apertura de modal de creación.                                                                                      |
| **Component** | `tests/component/CargasView.spec.ts`        | Orquestación completa de la vista, cambio de rango de días, renderizado de secciones.                                                                                   |

---

## 6. Criterios de Aceptación

1. **Zero Violations Guantelete:** `./scripts/pre-push.sh` pasa al 100% (ESLint, `vue-tsc`, Prettier, `test_architecture.mjs`, Vitest ≥ 85%).
2. **Cero `any`:** Ningún `any` o supresión de TypeScript en `src/`.
3. **FSD Estricto:** Capas unidireccionales `shared` ← `core` ← `features` ← `app`. No hay imports relativos inter-capas ni entre features hermanas.
4. **Idempotencia:** La inicialización de presets no duplica cargas y el análisis batch no pisa correcciones humanas previas.
