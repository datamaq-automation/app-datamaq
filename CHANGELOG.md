# Changelog — `app-datamaq`

Todos los cambios notables en este proyecto se documentan en este archivo.
El formato se basa en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) y este proyecto adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.8.0] - 2026-09-11

### Eliminado (Breaking Change)

- **Calidad/OEE:** Se elimina por completo el módulo de métricas OEE, KPIs de producción y su tendencia horaria (`MetricasOeePanel`, `OeeGauge`, `KpiCardsOee`, `KpiCardsProduccion`, `DesgloseTiemposBar`, `TendenciaProduccionChart`), junto con sus stores, tipos, schemas y servicio (`disponibilidadService.ts`). El proyecto está centrado en SGEn, no en OEE/producción. La ruta `/disponibilidad` y su link de navbar ("Calidad / OEE") dejan de existir.

### Modificado

- **Gestión de Máquinas:** Se extrae de la carpeta `features/disponibilidad/` (donde convivía con OEE) a su propia feature `features/maquinas/`, con servicio propio `maquinasService.ts`. Nueva ruta `/maquinas` y vista `MaquinasPage.vue`, con link de navbar "Máquinas".
- La ficha de la máquina seleccionada ahora muestra el medidor de energía asociado y su umbral de marcha, reforzando la asociación máquina ↔ proceso productivo ↔ consumo energético.

---

## [1.7.0] - 2026-08-23

### Agregado

- **Analítica de Calidad de Potencia y Factor de Potencia (Backend SSOT):** Consumo del bloque `AnaliticaCalidadEnergiaDTO` provisto por `datamaq-telemetry` en `GET /api/telemetria/latest/{device_id}`.
- **Dimensionamiento de Bancos de Capacitores ($Q_c$):** Visualización del banco comercial sugerido en $\text{kVAr}$ en tarjetas y cajón de detalle unifilar.
- **Auditoría Financiera de Reactiva:** Banner de penalización económica estimada en facturación (`penalizacion_estimada_ars`) con formateador de moneda local `formatearMonedaARS`.
- **Desbalance de Corriente ($IUR\%$) y Tensión ($VUR\%$):** Visualización en tiempo real conforme a normas IEC 61000-4-30 y NEMA MG-1.
- **Cajón de Detalle Unifilar (`UnifilarDetalleDrawer.vue`):** Panel lateral interactivo con métricas electrotécnicas completas del nodo seleccionado.

### Modificado

- `spec.md`: Actualizado a v1.7.0 formalizando el requerimiento **FR-10** (Backend SSOT para cálculos pesados).
- `LatestReadingCard.vue`: Consume directamente `analitica.estado_fp` para mapear los estados `OPTIMO` / `ADVERTENCIA` / `PENALIZADO`.
- `DashboardView.vue`: Despliegue condicional del banner financiero `data-test="banner-penalizacion-reactiva"`.

---

## [1.6.0] - 2026-08-23

### Agregado

- **Módulo de Diagrama Unifilar (`/unifilar`):** Renderizado SVG vectorial interactivo con símbolos normalizados (Acometida MT, Transformador, Interruptor, Barras colectoras, Capacitores y Cargas).
- **Herramientas de Navegación Canvas (`UnifilarToolbar.vue`):** Controles de Pan & Zoom, centrado automático y selector de modo de inspección con soporte táctil y rueda de ratón.
- **Módulo de Layout Espacial (`/layout`):** Vista de planta 2D para mapeo físico de celdas y tableros.
- **Modal de Metrología y Configuración (`DeviceSettingsModal.vue`):** Edición de instalación (3P4W, 3P3W, 1P2W) y asignación de transformadores de corriente (`fases_con_ti`) consumiendo `PATCH /api/dispositivos/{id}`.

---

## [1.5.0] - 2026-08-22

### Agregado

- **Modal de Criterios Normativos (`NormativeCriteriaModal.vue`):** Guía técnica en panel contextual con umbrales ENRE/IRAM/IEC de tensión, factor de potencia y desbalance.
- **Soporte de Medidores 2-TI:** Detección de carga en Fases S y T con indicación de _Standby / Sin carga_ en Fase R sin desbalance de tensión.

### Corregido

- **Resiliencia ante Errores 5xx del Servidor (FR-09):** Aislamiento de fallos en peticiones paralelas con `Promise.allSettled` en `useTelemetryDashboard.ts` (desacople de gráficos históricos respecto a la telemetría en vivo).
- **Banner de Recuperación:** Visualización accesible con botón de reintento (`data-test="btn-reintentar-telemetria"`).
- **Trazabilidad de Errores:** Captura del header `x-request-id` en `httpClient` para diagnóstico de incidencias en backend (RCA de migraciones Alembic resuelto).

---

## [1.4.0] - 2026-08-18

### Agregado

- **Autenticación con Cookie HttpOnly (`datamaq_token`):** Migración completa a sesiones seguras donde la SPA no almacena ni firma tokens JWT, gestionando la expiración en memoria.
- **Restauración de Sesión:** Sondeo silencioso contra `GET /api/auth/me` con fallback automático a `/api/planes`.
- **Ruta Protegida de Perfil (`/perfil`):** Visualización de datos de cuenta y rol de usuario (`admin`, `operador`, `invitado`).
- **Observabilidad Diferenciada:** Manejo fino de respuestas 401 (anónimo esperado) vs 404/500/red con registro contextual en consola.

---

## [1.0.0] - 2026-08-15

### Agregado

- **Lanzamiento Inicial de `app-datamaq` (SPA):** Arquitectura Feature-Sliced Design en Vue 3 + TypeScript + Tailwind CSS + Pinia.
- **Dashboard de Telemetría Industrial:** Visualización de magnitudes trifásicas en tiempo real vía REST (`GET /api/telemetria/latest/{id}`) y WebSocket (`WS /ws/live`).
- **Gráficos Históricos:** Curvas de potencia activa/reactiva/aparente (`PowerChart.vue`) y barras de energía acumulada activa/reactiva (`EnergyChart.vue`).
- **Panel de Alertas:** Monitoreo y resolución interactiva de alarmas de subtensión, sobretensión y bajo factor de potencia.
- **Guantelete de Calidad y Arquitectura:** Cobertura de tests ≥85%, ESLint, Prettier y verificación estricta de capas (`test_architecture.mjs`).
