# SRS-SPECS: app-datamaq — Telemetría Industrial WebApp (SSOT & Especificación del Sistema — Frontend SPA)

> **Documento:** `spec.md`
> **Versión:** `1.7.1`
> **Estado:** `aprobado`
> **Fecha:** `2026-08-23` (última anotación: `2026-09-12`)
> **Nota de vigencia:** este documento es el SSOT **estratégico/de producto** (BMC, roles,
> arquitectura, guantelete). El contrato de API vigente (endpoints, DTOs, versión `1.9.0`)
> vive en `docs/contratos-api.md` — ese documento manda si hay discrepancia de detalle
> técnico con la §6 de aquí abajo.
> **Historial:** `1.7.1` (2026-09-12) — anotaciones históricas en FR-11/FR-13 (fusión
> `/layout`→`/unifilar`, diagrama unifilar apagado a propósito); sin cambios de contrato.
> **Autor(es):** `DataMaq — Agustín Bustos (CEO)`
> **Repositorio / Módulo:** `proyectos_software/app-datamaq`
> **Tipo de Aplicación:** Frontend puro (SPA) — consume `datamaq-telemetry` mediante HTTP + WebSocket; sin SSR ni backend embebido.

---

## 1. Contexto Estratégico & Propuesta de Valor

### 1.1. Foco Estratégico & Alcance

- **Mercado Objetivo:** PyMEs industriales de Zona Norte del GBA (Garín, Pilar, Escobar, Tigre, Campana, San Martín) con penalidades de factor de potencia (cos φ < 0,95) o sobrecostos por potencia contratada.
- **Buyer Persona (Decisor / Cliente Ideal):** Dueño o gerente de PyME industrial que opera medidores Powermeter (SmartPlus, Gateway, Automate) y necesita visibilidad de energía en tiempo real para reducir penalidades y optimizar potencia contratada.
- **User Persona (Operador / Usuario Final):** Operador de planta o técnico de mantenimiento que monitorea el dashboard de telemetría, revisa alertas y consulta históricos de potencia y energía.
- **Alcance Geográfico & Modalidad:** Web cloud responsive (móvil / tablet / desktop), acceso remoto sin intranet.
- **APIs Externas Consumidas:** Backend `datamaq-telemetry` (FastAPI + WebSocket) — ver §3.1 FR-01 y §4.3.
- **Fuera de Alcance (_Out of Scope_):** pasarela de pago (cobro manual vía WhatsApp), multi-idioma (i18n), PWA offline, CRUD de dispositivos/plantas (solo lectura en Fase 1), vista de precios/planes (vive en `www-datamaq/pricing`, alimentada por `data/content/planes.yaml`).

### 1.2. Pilares de Valor de la Solución

| Pilar                                    | Enfoque                                                                                         | Implementación en este Sistema                                                                                                                                                                                                                        |
| :--------------------------------------- | :---------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Experiencia & Interfaz de Usuario** | Navegación fluida, responsive y accesible (a11y) sobre la SPA; flujo bidireccional sitio ⇄ app. | Dashboard de telemetría con tarjetas de última lectura, gráficos de histórico y stream en vivo vía WebSocket; login y selector de dispositivo accesibles por teclado (WCAG AA).                                                                       |
| **2. Estado & Lógica de Presentación**   | Consumo de APIs, normalización de datos, estado global (Pinia) y validación de DTOs (Zod).      | Cliente Axios tipado + validación Zod de los DTOs del backend antes de ingresar a stores Pinia (`session`, `dispositivos`, `telemetria`, `alertas`).                                                                                                  |
| **3. Impacto Económico & ROI**           | Conversión, retención o eficiencia operativa del usuario final.                                 | Vitrina viva ("Máquinas + Datos + Dinero"): telemetría pública real (plan Gratuito) para prospectos y aislamiento privado por cliente (planes Privado y Predios) que habilita la escalera de monetización (instalación, análisis, integración Xubio). |

### 1.3. Coordinación Operativa, Roles & Seguridad

- **Liderazgo Técnico / Responsable:** Agustín Bustos (CEO — Bloque 1 Propuesta de Valor, `agente-ceo`).
- **Ventanas Operativas & Disponibilidad:** 24/7; degradación elegante ante caídas del backend o del stream WebSocket.
- **Habilitaciones, Normativas & Seguridad:** WCAG 2.1 AA; cero secretos en cliente (solo variables `VITE_*` públicas); mitigación OWASP (XSS, inyección HTML) en toda renderización de datos.

---

## 2. Modelo de Negocio Canvas (BMC de 9 Bloques) & Gobernanza

### 2.1. Matriz del Business Model Canvas

| Bloque Canvas                       | Definición Estratégica                                                                             | Componentes Clave en el Software                                                                                                                             |
| :---------------------------------- | :------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Socios Clave (KP)**            | Backend `datamaq-telemetry` (API REST + MQTT), fabricante Powermeter SAS, UNPAZ / IPAC / ISFT 199. | Cliente HTTP hacia `GET /api/*` y stream `WS /ws/live`.                                                                                                      |
| **2. Actividades Clave (KA)**       | Renderizado de telemetría, consumo de API, estado distribuido, soporte.                            | `features/telemetria` (dashboard, selector, gráficos, stream) y `features/auth` (login).                                                                     |
| **3. Recursos Clave (KR)**          | Design system UI, tipos de dominio, schemas de validación.                                         | `shared/ui/` (componentes base), `core/types/`, `core/schemas/`.                                                                                             |
| **4. Propuesta de Valor (VP)**      | Telemetría energética en tiempo real sin simuladores ("vitrina pública real").                     | Dashboard en vivo, históricos instantaneous/energy, alertas abiertas/resueltas.                                                                              |
| **5. Relación con Clientes (CR)**   | Autoservicio + alertas automáticas + soporte dedicado.                                             | Stream WebSocket con reconnect, toasts de alertas, estado de conexión.                                                                                       |
| **6. Canales de Distribución (CH)** | Web responsive (cloud).                                                                            | Vue Router 4 con rutas protegidas (`/login` pública, `/` dashboard); logo → sitio institucional y retorno en `/login` vía `SITIO_URL` (flujo bidireccional). |
| **7. Segmentos de Clientes (CS)**   | PyMEs industriales GBA Norte, predios subdivididos, sub-metering.                                  | Guardias de ruta por sesión; aislamiento de datos por dispositivo/planta (backend).                                                                          |
| **8. Estructura de Costos (CS)**    | Opex ultraliviano (VPS DonWeb), control de SEM.                                                    | Code-splitting por ruta, bundle < 250 kB gzip, caché eficiente.                                                                                              |
| **9. Fuentes de Ingresos (RS)**     | Instalación (5a), análisis (5b), integración Xubio (5c), financiamiento BAPRO.                     | La SPA habilita la escalera freemium (Gratuito público → Privado → Predios); sin pasarela de pago (cobro manual).                                            |

### 2.2. Organigrama Operativo / Gobernanza de Agentes IA

- **`agente-orquestador` / `agente-ceo`:** Gobernanza general, alineación con el trinomio de valor y arbitraje entre módulos.
- **`agente-core-ui`:** Supervisión del design system, componentes base (`shared/ui/`) y accesibilidad (a11y).
- **`agente-estado-datos`:** Gestión de stores (Pinia), schemas de validación (Zod) y contratos con `datamaq-telemetry`.
- **`agente-integraciones-api`:** Cliente HTTP tipado (Axios), interceptores, manejo de errores de red y cliente WebSocket.
- **`agente-qa-calidad`:** Validación continua del Guantelete de Restricciones (`test_architecture.mjs`), `vue-tsc`, ESLint y tests.

### 2.3. Escalera de Valor / Modelo de Conversión

- **Nivel de Entrada (_Lead Magnet_ / Tier Gratuito):** Dashboard público en vivo del medidor de prueba (telemetría real, sin simuladores) expuesto para prospectos.
- **Servicio Core (_Core Offering_):** Dashboard privado por cliente con histórico, alertas y selectores de dispositivo (plan Privado).
- **Nivel Avanzado (_Enterprise_ / Retención):** Multi-dispositivo y mayor retención (plan Predios & Prorrateo), integración con Xubio vía API REST.

---

## 3. Especificación de Requisitos de Software (SRS)

### 3.1. Requisitos Funcionales (FR)

- **FR-01 - Consumo de APIs Externas:** La SPA debe consumir el backend `datamaq-telemetry` (default dev `http://localhost:8000`) mediante un cliente HTTP tipado (`axios`) con interceptores y manejo centralizado de errores. Endpoints (contratos verificados contra el backend real):
  - `GET /api/planes?solo_publicos=` (default `false`) → `PlanResponseDTO[]`
  - `GET /api/dispositivos?planta_id=` → `DispositivoResponseDTO[]`
  - `GET /api/dispositivos/{device_id}` → `DispositivoResponseDTO`
  - `GET /api/telemetria/latest/{device_id}` → `TelemetriaLatestResponseDTO`
  - `GET /api/telemetria/instantaneous/{device_id}?limit=&hours=` (`limit ≤ 1000`, default `100`) → `LecturaInstantaneaDTO[]`
  - `GET /api/telemetria/energy/{device_id}?limit=&days=&granularity=&timezone=` (`granularity=raw|day|month`, default `raw`) → `AcumuladoEnergiaDTO[]` (modo `raw`) / `EnergiaAgregadaDTO[]` (modo `day|month`)
  - `GET /api/alertas?device_id=&solo_abiertas=&limit=` (`limit ≤ 500`, default `100`) → `AlertaResponseDTO[]`
  - `POST /api/alertas/{alerta_id}/resolver` → `AlertaResponseDTO`
  - Fuera de alcance Fase 1 (existen en backend, sin vistas SPA): `GET/POST /api/organizaciones`, `GET/POST /api/plantas`, `POST /api/system/purge`, `GET /health`.
- **FR-02 - Validación de DTOs en Cliente:** Los datos recibidos del backend deben validarse estrictamente mediante `zod` antes de ingresar al estado global (Pinia). Schemas: `PlanSchema`, `DispositivoSchema`, `MedicionFaseSchema`, `LecturaInstantaneaSchema`, `AcumuladoEnergiaSchema`, `EnergiaAgregadaSchema`, `TelemetriaLatestSchema`, `AlertaSchema`, `MensajeWSSchema`.
- **FR-03 - Gestión de Estado Global:** El sistema debe centralizar el estado compartido en stores Pinia: `session` (sesión/tema), `dispositivos` (catálogo y selección), `telemetria` (última lectura, histórico, stream), `alertas` (listado y resolución).
- **FR-05 - Accesibilidad & Responsive:** La interfaz debe cumplir WCAG 2.1 AA y renderizarse correctamente en breakpoints móvil (≤ 640 px), tablet (≤ 1024 px) y desktop. En pantallas móviles (< 768 px), la cabecera (`App.vue`) colapsa la navegación en un menú hamburguesa accesible con atributos ARIA (`aria-expanded`, `aria-controls="menu-movil"`), botón de alternancia (`data-test="boton-menu-movil"`) y cierre automático al navegar o presionar `Escape`. En desktop (≥ 768 px) se mantiene la navegación horizontal en línea (`hidden md:flex`).
- **FR-06 - Dashboard en Vivo (WebSocket):** El sistema debe suscribirse a `WS /ws/live`, parsear el mensaje `{"topic", "data", "received_at"}`, actualizar el estado de telemetría en tiempo real y reconectar con backoff exponencial ante desconexiones. `data` es el payload MQTT **crudo** (sin normalizar): la SPA debe normalizarlo a `LecturaInstantaneaDTO`/`AcumuladoEnergiaDTO` mediante un normalizador dedicado en `core/services/websocket.ts`. Subtópicos MQTT verificados: `inst` (instantánea), `acc`/`energyio` (energía), `status`, `event`. El topic tiene forma `datamaq/{...}/{mac}/{subtopico}`; el `device_id` se obtiene del topic (`partes[2]`) o del payload.
- **FR-07 - Históricos de Potencia y Energía:** El sistema debe graficar `GET /api/telemetria/instantaneous/{device_id}` (ventana de horas) y `GET /api/telemetria/energy/{device_id}` (granularidad `day` para 30 días y `month` para 12 meses en zona local) para el dispositivo seleccionado. En `EnergyChart`, cada barra representa el consumo real neto (delta) omitiendo el primer período de referencia nula (`energia_activa_neta_kwh === null`).
- **FR-09 - Resiliencia y Aislamiento de Fallos en Telemetría (Fault Isolation & Retry):** La carga concurrente de telemetría histórica y alertas (`cargarHistorico(deviceId)`) debe aislar los fallos mediante `Promise.allSettled` para que un error en un endpoint (ej. 500 en histórico o latest) no impida que los demás datos disponibles se carguen. Ante un error registrado en `telemetria.error`, `DashboardView.vue` debe presentar un banner accesible (`role="alert"`) informando el fallo con un botón de reintento (`data-test="btn-reintentar-telemetria"`) que invoque `recargarTelemetria(deviceId)`.
- **FR-10 - Analítica de Compensación Reactiva y Factor de Potencia (Backend SSOT):** La SPA consume el bloque analítico precalculado por el backend `AnaliticaCalidadEnergiaSchema` (`analitica` en `TelemetriaLatest` y `LecturaInstantanea`). Cuando `requiere_compensacion === true`, `LatestReadingCard` y `DashboardView` renderizan el badge de estado normativo (`OPTIMO` / `ADVERTENCIA` / `PENALIZADO`), la capacidad del banco de capacitores comercial sugerido (`banco_sugerido_kvar`) y el banner de auditoría financiera con la penalización estimada (`penalizacion_estimada_ars`). En caso de ausencia del bloque analítico, el frontend mantiene un fallback de degradación elegante.
- **FR-11 - Navegación Unifilar y Layout de Planta:** La aplicación debe exponer rutas autenticadas `/unifilar` (`UnifilarView.vue`) y `/layout` (`LayoutView.vue`) accesibles desde la barra de navegación superior (desktop y menú móvil), permitiendo la visualización de la topología de potencia eléctrica y el mapa espacial de la planta.
  > **Nota (2026-09-12, histórico):** `/layout` fue fusionado dentro de `/unifilar` como un 4to
  > modo de visualización ("Layout Espacial") del mismo selector — dos vistas que respondían la
  > misma pregunta (organización de la planta) desde dos ángulos (eléctrico vs. espacial) pasaron
  > a ser una sola con un switch. `/layout` como ruta redirige a `/unifilar`, ya no existe como
  > link de navegación separado. Ver `docs/contratos-api.md` / `CHANGELOG.md` [1.9.0].
- **FR-12 - Configuración Electrotécnica y Metrología de Medidores:** La vista `DispositivosView.vue` y `TablaDispositivos.vue` debe proporcionar una acción de configuración (`data-test="btn-configurar-dispositivo"`) que despliega el modal accesible `DeviceSettingsModal.vue` (`data-test="modal-configuracion-dispositivo"`). El usuario puede editar los metadatos operativos (`nombre`, `ubicacion_tag`, `numero_serie`) y los parámetros electrotécnicos de metrología (`tipo_instalacion`: `3P4W`/`3P3W`/`1P2W`, `fases_con_ti`: `R,S,T`/`S,T`/`R,T`). Al guardar, se actualiza el store de Pinia y se invoca `actualizarDispositivo` en `telemetry.ts`, manteniendo resiliencia de interfaz.
- **FR-13 - Analítica Electrotécnica Avanzada y Topología Unifilar:** El diagrama unifilar interactivo y su panel de detalle (`UnifilarDetalleDrawer.vue`, `NodoAlimentador.vue`, `unifilar.ts`) calculan y exponen magnitudes electrotécnicas en tiempo real: (1) potencia aparente total ($S = \sqrt{P^2 + Q^2}\text{ kVA}$), (2) porcentaje de carga respecto al calibre ($I_{\text{prom}} / I_n \times 100$) y del transformador principal ($S / S_n \times 100$), (3) desbalance de corrientes entre fases ($I_{\text{desb}}\%$) según método IEC 61000-4-30 / NEMA, (4) sugerencia de compensación reactiva ($Q_c$) por alimentador cuando $\text{FP} < 0.95$, (5) consistencia física de seccionamiento: cuando un interruptor se abre (`estado_interruptor === 'abierto'`), el circuito refleja estado seccionado/desconectado ($0\text{ W} \cdot 0\text{ A}$) y (6) flexibilidad para asociar dispositivos del catálogo a cualquier alimentador mediante `asociarDispositivoAlimentador(alimId, deviceUid)`.
  > **Nota (2026-09-12, histórico):** el diagrama unifilar interactivo está apagado a propósito
  > (`topologiaConfigurada=false` en `features/unifilar/stores/unifilar.ts`) — se detectó que la
  > topología mostrada era 100% un fixture mock (`semillaPlantaGarin.ts`), igual para cualquier
  > organización, no datos reales. El backend ya expone la topología real por planta
  > (`GET /api/v1/planta/unifilar`, lista plana de nodos por `parent_id`/`es_virtual`), pero el
  > componente `SvgUnifilarCanvas`/store todavía no fueron reescritos contra ese shape. Este FR
  > queda pendiente de reactivación, no de re-diseño.

### 3.2. Requisitos No Funcionales (NFR)

- **NFR-01 - Rendimiento de Carga:** LCP inferior a `2500` ms y CLS inferior a `0.1` en red 4G de referencia.
- **NFR-02 - Tamaño de Bundle:** Bundle JS inicial inferior a `250` kB (gzip) con code-splitting por ruta.
- **NFR-03 - Disponibilidad & Resiliencia:** Degradación elegante ante caídas del backend con retry/backoff (HTTP) y reconexión exponencial (WebSocket), con mensajes de error amigables.
- **NFR-04 - Seguridad:** Cero secretos expuestos en el bundle cliente; variables de entorno solo con prefijo `VITE_` y sin datos sensibles; sanitización de entradas y mitigación OWASP (XSS, inyección de HTML).
- **NFR-05 - Conformidad Arquitectónica:** 100% de cumplimiento en `node test_architecture.mjs`, `vue-tsc --noEmit`, ESLint y Prettier en cada commit o PR; cobertura de tests unit/component ≥ 85%.

---

## 4. Stack Tecnológico, Arquitectura & Convenciones (CONVENTIONS)

### 4.1. Stack Tecnológico Base

- **Lenguaje:** TypeScript 5.x (modo estricto: `strict`, `noUncheckedIndexedAccess`, `noImplicitAny`).
- **Framework UI:** Vue 3 (Composition API, `<script setup lang="ts">`).
- **Bundler & Dev Server:** Vite 5+.
- **Estilos:** Tailwind CSS v4 (utilities, preflight y tokens; sin CSS custom en SFC).
- **Enrutamiento:** Vue Router 4.
- **Estado Global:** Pinia.
- **Cliente HTTP:** Axios (instancia única tipada con interceptores).
- **Validación & Schemas:** Zod.
- **Testing:** Vitest (`@vue/test-utils`) + Playwright (E2E).
- **Linters & Tipado:** ESLint (`typescript-eslint`, `eslint-plugin-vue`), Prettier y `vue-tsc`.

### 4.2. Estructura Canónica de Directorios (Feature-Sliced Design)

```
.
├── .env.local                                   # Variables de entorno (NUNCA en git)
├── .env.example                                 # Plantilla canónica de variables VITE_*
├── .gitignore                                   # Exclusiones estándar (ignora .env.local, node_modules, dist)
│
├── src/
│   ├── app/                                     # CAPA 1: Bootstrap & Composición
│   │   ├── router/
│   │   │   └── index.ts                         # Rutas y guardias (Vue Router 4)
│   │   ├── stores/
│   │   │   └── session.ts                       # Store global Pinia (sesión/tema)
│   │   ├── providers/
│   │   │   └── i18n.ts                          # Plugins globales (vacío en Fase 1)
│   │   └── styles/
│   │       └── main.css                         # Tailwind v4 + variables de tema
│   │
│   ├── core/                                    # CAPA 2: Lógica Pura & Contratos — 100% .ts
│   │   ├── types/
│   │   │   ├── plan.ts                          # Contratos API (Plan, Visibilidad)
│   │   │   ├── dispositivo.ts                   # Dispositivo
│   │   │   ├── telemetria.ts                    # MedicionFase, LecturaInstantanea, AcumuladoEnergia, Latest
│   │   │   ├── alerta.ts                        # Alerta
│   │   │   └── websocket.ts                     # MensajeWS {topic, data, received_at}
│   │   ├── schemas/
│   │   │   ├── plan.ts                          # Zod: PlanSchema
│   │   │   ├── dispositivo.ts                   # Zod: DispositivoSchema
│   │   │   ├── telemetria.ts                    # Zod: mediciones/latest
│   │   │   ├── alerta.ts                        # Zod: AlertaSchema
│   │   │   └── websocket.ts                     # Zod: MensajeWSSchema
│   │   ├── http/
│   │   │   └── client.ts                        # Axios + interceptores
│   │   ├── services/
│   │   │   ├── telemetry.ts                     # Servicios REST (planes, dispositivos, telemetría, alertas)
│   │   │   └── websocket.ts                     # Cliente WS /ws/live con reconnect
│   │   └── composables/
│   │       └── useApi.ts                        # Composable genérico (loading/error)
│   │
│   ├── features/                                # CAPA 3: Módulos de Negocio Autocontenidos
│   │   ├── telemetria/                          # Dashboard de telemetría
│   │   │   ├── index.ts                         # Barril de API pública
│   │   │   ├── components/
│   │   │   │   ├── DeviceSelector.vue
│   │   │   │   ├── LatestReadingCard.vue
│   │   │   │   ├── PowerChart.vue
│   │   │   │   ├── EnergyChart.vue
│   │   │   │   └── AlertsPanel.vue
│   │   │   ├── composables/
│   │   │   │   └── useTelemetryDashboard.ts
│   │   │   ├── stores/
│   │   │   │   ├── dispositivos.ts
│   │   │   │   ├── telemetria.ts
│   │   │   │   └── alertas.ts
│   │   │   └── views/
│   │   │       └── DashboardView.vue
│   │   │
│   │   └── auth/                                # Autenticación
│   │       ├── index.ts                         # Barril de API pública
│   │       ├── components/
│   │       │   └── LoginForm.vue
│   │       ├── composables/
│   │       │   └── useLogin.ts
│   │       ├── stores/
│   │       │   └── authStore.ts
│   │       └── views/
│   │           └── LoginView.vue
│   │
│   ├── shared/                                  # CAPA 4: UI Reutilizable & Utilidades
│   │   ├── ui/
│   │   │   ├── BaseButton.vue
│   │   │   ├── BaseCard.vue
│   │   │   └── BaseBadge.vue
│   │   ├── utils/
│   │   │   └── format.ts                        # Formato de magnitudes (W, kW, kWh, cos φ)
│   │   └── config/
│   │       └── constants.ts                     # Constantes públicas de UI
│   │
│   ├── main.ts                                  # Entrypoint (createApp + router + pinia)
│   └── App.vue                                  # Componente raíz
│
├── vite.config.ts                               # Alias @/ → src/ + proxy dev /api y /ws
├── tsconfig.json                                # TypeScript estricto
├── .eslintrc.cjs                                # ESLint + typescript-eslint
├── .prettierrc.json                             # Prettier
├── playwright.config.ts                         # Playwright (E2E)
├── test_architecture.mjs                        # Guantelete de restricciones (5 baterías)
│
└── tests/
    ├── unit/                                    # .test.ts — Vitest (composables, stores, services, schemas)
    ├── component/                               # .spec.ts — Vitest + Vue Test Utils (SFC)
    └── e2e/                                     # .spec.ts — Playwright (flujos de navegación)
```

### 4.2.1. Regla de Separación de Archivos `.ts` vs `.vue`

| Extensión        | Rol                                                                                      | Dónde reside                                                                                                                                         |
| :--------------- | :--------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`.ts`**        | Lógica pura y estado: tipos, schemas Zod, servicios, stores Pinia, composables, rutas.   | `core/**` (100%), `app/router/`, `app/stores/`, `app/providers/`, `features/*/composables/`, `features/*/stores/`, `shared/utils/`, `shared/config/` |
| **`.vue` (SFC)** | Presentación/plantilla: `<template>` + `<script setup>` que **consume** la lógica `.ts`. | `App.vue` (+ layouts en `app/`), `features/*/components/`, `features/*/views/`, `shared/ui/`                                                         |

**Principio rector:** un `.vue` **nunca** contiene lógica de negocio; solo orquesta datos y renderiza. Toda la lógica reutilizable vive en `.ts` (composables/stores/services), testable con Vitest sin montar componentes. `core/` es 100% `.ts` y no admite `.vue`.

### 4.3. Especificación de Configuración & Entorno

#### A. Gestión de Entorno (`.env.local`, `.env.example`, `.gitignore`)

- **Regla de Seguridad:** `.env.local` contiene variables de desarrollo y **NUNCA** se commitea. `.gitignore` excluye `.env.local`, `node_modules`, `dist` y `coverage`.
- **Regla Crítica de Vite:** Solo las variables con prefijo `VITE_` se exponen al bundle del cliente. **Prohibido** usar `VITE_*` para secretos (API keys privadas, tokens, claves de firma); estos residen exclusivamente en el backend.
- **Variables de la WebApp (`.env.example`):**
  - `VITE_API_URL=http://localhost:8000` — base URL de `datamaq-telemetry` (REST).
  - `VITE_WS_URL=ws://localhost:8000/ws/live` — endpoint del stream WebSocket.
- **Constante de marca (no `VITE_*`):** `SITIO_URL` en `shared/config/constants.ts` = `https://datamaq.com.ar` (sitio institucional). Es marca, no infraestructura de entorno; por eso no usa `VITE_*`.

#### B. `vite.config.ts` (alias `@/` → `src/` + proxy dev)

```typescript
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': { target: 'http://localhost:8000', changeOrigin: true },
      '/ws': { target: 'ws://localhost:8000', ws: true },
    },
  },
})
```

#### C. `tsconfig.json` (modo estricto)

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitAny": true,
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src/**/*.ts", "src/**/*.vue"]
}
```

---

### 4.4. Las Siete Reglas Innegociables de Arquitectura Frontend

1. **Regla de Dependencia de Capas (Validada por `test_architecture.mjs`):**
   - `shared` no importa de `core`, `features` ni `app`.
   - `core` solo importa de `shared`.
   - `features` importa de `core` y `shared` (nunca de `app` ni de otras features; comunicación entre features vía core/composables).
   - `app` puede importar de `features`, `core` y `shared` (nunca al revés).
2. **Barriles Controlados (`index.ts`):**
   - El re-export en cascada (`export *`) solo se permite como barril de API pública en `features/{feature}/index.ts`.
   - Fuera de `features/`, los archivos `index.ts` (p. ej. `app/router/index.ts`) son módulos normales: prohibido `export *`; solo exports explícitos (`export { nombre }`) o símbolos definidos localmente.
3. **Imports Absolutos:**
   - Prohibidos los imports relativos entre capas (`../`); se exige alias `@/`.
4. **Tipado Estricto Exhaustivo:**
   - Prohibido `any`, `@ts-ignore`, `@ts-nocheck` y `as` casts sin restricción. `vue-tsc --noEmit` debe reportar 0 diagnósticos.
5. **Controladores/Componentes Delgados (_Thin Views_):**
   - Las vistas (`views/`) no contienen lógica de negocio; delegan en composables, stores y servicios de `core/`.
6. **Gobernanza Antialucinación de Parámetros Críticos:**
   - URLs de APIs (`VITE_API_URL`, `VITE_WS_URL`), timeouts y constantes de integración provienen de variables `VITE_*` (públicas) o de configuración en `shared/config/`, nunca hardcodeadas. Ejemplo: la URL del sitio institucional se expone como `SITIO_URL` en `shared/config/constants.ts` (marca), no quemada en los componentes.
7. **Cero Secretos en el Cliente:**
   - Prohibido hardcodear tokens, API keys privadas o credenciales en `src/`. El bundle cliente solo expone lo estrictamente público.

---

## 5. Gobernanza Normativa, Calidad & Matriz de Pruebas

### 5.1. Filosofía de Desarrollo Asistido por Agentes IA ("The Constraint Gauntlet")

> _"Mi estrategia actual es no leer el código generado por mis agentes. Lo que hago en su lugar es rodearlos de **restricciones extremas**: Unit tests, QA procedures, métricas de calidad, mutation testing, coverage... Tengo muy alta confianza en el código porque tiene que superar todo mi guantelete de restricciones."_
> — **Robert C. Martin ("Uncle Bob")**

Bajo este paradigma, el equipo de ingeniería y los agentes de IA operan dentro de un marco de verificación estricto, automatizado y determinista donde ningún código se fusiona a producción sin superar el 100% de los invariantes formales.

### 5.2. Las 5 Baterías del Guantelete (`test_architecture.mjs`)

1. **`check_layer_dependencies`:** Valida la regla de dependencia de capas FSD (shared puro, core acotado, features desacopladas, app orquestadora).
2. **`check_no_explicit_any`:** Prohíbe `any`, `@ts-ignore` y `@ts-nocheck` en `src/`.
3. **`check_barrel_control`:** Prohíbe `export *` en cascada fuera de `features/`; el barril de API pública (`export *`) solo se permite en `features/{feature}/index.ts`.
4. **`check_absolute_imports`:** Prohíbe imports relativos entre capas (`../`), exigiendo alias `@/`.
5. **`check_no_hardcoded_secrets`:** Detecta y bloquea API keys, tokens JWT o credenciales quemadas en código fuente.

### 5.3. Estándares de Calidad & Trazabilidad

- **Marco de Referencia:** Alineación con buenas prácticas de calidad de producto (ISO/IEC 25010), accesibilidad (WCAG 2.1 AA) y seguridad de la información (ISO/IEC 27001).
- **Trazabilidad de Cambios:** Commits bajo la convención estándar [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`); commits pequeños y atómicos.

### 5.4. Matriz de Verificación Automatizada Previa a Despliegues

Todos los cambios deben superar el 100% de la siguiente batería de comandos antes de integrarse a la rama principal o desplegarse a producción:

```bash
# 1. Linter
npm run lint

# 2. Chequeo de Tipos Estricto
npm run type-check        # vue-tsc --noEmit

# 3. Verificación de Formato
npm run format:check      # prettier --check .

# 4. Validación de Arquitectura y Guantelete de Restricciones
node test_architecture.mjs

# 5. Suite de Pruebas (Unit + Component) con cobertura >= 85%
npm run test:unit -- --coverage

# 6. Pruebas End-to-End (Playwright)
npm run test:e2e
```

### 5.5. Matriz de Pruebas (RED Suite) — Contratos con `datamaq-telemetry`

Los siguientes contratos de datos (fuente de verdad: `datamaq-telemetry/src/application/dtos/`) deben quedar tipados en `core/types/` y validados en `core/schemas/`:

| Schema Zod                      | Campos                                                                                                                                                                                                                                                                                                                                                                                               |
| :------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PlanSchema`                    | `id: string`, `nombre: string`, `descripcion: string`, `precio_mensual_ars: number`, `visibilidad: 'PUBLICO' \| 'PRIVADO'`, `retencion_dias: number`, `granularidad_minutos: number`, `max_dispositivos: number`, `canales_notificacion: string[]`, `creado_en: string`, `actualizado_en: string`                                                                                                    |
| `DispositivoSchema`             | `id: string`, `device_uid: string`, `nombre: string`, `modelo: string`, `planta_id: string \| null`, `numero_serie: string \| null`, `version_hw: string \| null`, `version_fw: string \| null`, `ubicacion_tag: string \| null`, `esta_activo: boolean`, `estado: string`, `visto_por_ultima_vez: string \| null`, `creado_en: string`, `actualizado_en: string`                                    |
| `MedicionFaseSchema`            | `voltage_V: number \| null`, `current_A: number \| null`, `net_active_power_W: number \| null`, `net_reactive_power_VAR: number \| null`, `net_apparent_power_VA: number \| null`, `power_factor: number \| null`                                                                                                                                                                                    |
| `LecturaInstantaneaSchema`      | `id: number \| null`, `dispositivo_id: string`, `registrado_en: string`, `fase_r/fase_s/fase_t: MedicionFaseSchema`, `potencia_activa_total_W: number \| null`, `potencia_reactiva_total_VAR: number \| null`, `potencia_aparente_total_VA: number \| null`, `factor_potencia_total: number \| null`                                                                                                 |
| `AcumuladoEnergiaSchema`        | `id: number \| null`, `dispositivo_id: string`, `registrado_en: string`, `net_active_energy_kwh: number \| null`, `net_reactive_energy_kvarh: number \| null`, `imported_active_energy_kwh: number \| null`, `exported_active_energy_kwh: number \| null`, `imported_reactive_energy_kvarh: number \| null`, `exported_reactive_energy_kvarh: number \| null`                                        |
| `EnergiaAgregadaSchema`         | `periodo: string`, `energia_activa_neta_kwh: number \| null`                                                                                                                                                                                                                                                                                                                                         |
| `TelemetriaLatestSchema`        | `device_id: string`, `instantanea: LecturaInstantaneaSchema \| null`, `energia: AcumuladoEnergiaSchema \| null`, `analitica?: AnaliticaCalidadEnergiaSchema \| null`                                                                                                                                                                                                                                 |
| `AnaliticaCalidadEnergiaSchema` | `requiere_compensacion: boolean`, `potencia_reactiva_a_compensar_kvar: number \| null`, `banco_sugerido_kvar: number \| null`, `penalizacion_estimada_ars: number \| null`, `desbalance_tension_porcentaje: number \| null`, `desbalance_corriente_porcentaje: number \| null`, `estado_fp: 'OPTIMO' \| 'ADVERTENCIA' \| 'PENALIZADO'`, `estado_tension: 'NORMAL' \| 'SUBTENSION' \| 'SOBRETENSION'` |
| `AlertaSchema`                  | `id: number`, `dispositivo_id: string`, `tipo_alerta: string`, `severidad: string`, `mensaje: string`, `esta_resuelta: boolean`, `disparada_en: string`, `resuelta_en: string \| null`                                                                                                                                                                                                               |
| `LoginRequestSchema`            | `usuario: string` (min 1), `contrasena: string` (min 1)                                                                                                                                                                                                                                                                                                                                              |
| `LoginResponseSchema`           | `token: string` (min 1), `expira_en: string` (min 1, parseable con `Date.parse`)                                                                                                                                                                                                                                                                                                                     |
| `MensajeWSSchema`               | `topic: string`, `data: Record<string, unknown>`, `received_at: string`                                                                                                                                                                                                                                                                                                                              |

**Casos de prueba unitarios mínimos (Vitest, `tests/unit/`):**

1. `schemas` — cada `*Schema.parse()` acepta un payload válido del backend y rechaza campos faltantes o de tipo incorrecto.
2. `services/telemetry` — el cliente tipado llama a los endpoints correctos y normaliza errores HTTP (mock de Axios).
3. `services/websocket` — parsea `MensajeWS` válido y reconecta con backoff ante cierre inesperado.
4. `stores/telemetria` — actualiza estado tras un mensaje WS y tras `get_latest`.
5. `composables/useTelemetryDashboard` — selecciona dispositivo, dispara carga de histórico con aislamiento de fallos (`Promise.allSettled`) y expone `recargarTelemetria(deviceId)`.
6. `services/auth` — `login()` hace `POST /api/auth/login` con `{usuario, contrasena}` (sin normalización cliente) y valida la respuesta con `LoginResponseSchema`; propaga `ApiError` en 401/403/422/429 y errores de red. `logout()` hace `POST /api/auth/logout` sin validar el cuerpo de respuesta.
7. `stores/authStore` — `iniciarSesion(usuario, response)` guarda `{usuario, expiraEnMs}` en memoria (sin token); `restaurarSesion(usuario)` marca sesión sin expiración local (`expiraEnMs: null`); `estaAutenticado` es `false` cuando la sesión venció; `cerrarSesion` limpia memoria y `sessionStorage`.
8. `http/client` — sin inyección de `Authorization` (la cookie viaja sola); interceptor response emite `auth:unauthorized` ante `401`; normaliza `detail` string y array (422) sin crash; expone `retryAfterSegundos` ante `429` (header `Retry-After`) y `requestId` ante `≥500` (header `X-Request-ID`) con mensaje genérico "Ocurrió un error en el servidor".
9. `composables/useLogin` — delega en el servicio; éxito navega a `/`; 401/403/422/429 muestran mensaje amigable y no navegan; `cerrarSesion` llama `logout()` (tolerando fallo de red) y luego limpia y navega a `/login`; credenciales vacías se rechazan sin llamar al servicio.
10. `services/restaurarSesion` — sondea `GET /api/auth/me` (D-01): con `200` restaura la sesión `{usuario, rol}`; con `401` (`ApiError`) deja la sesión anónima y loguea `auth:restauracion:anonimo`; con cualquier otro error (`404`, `≥500`, red) deja la sesión anónima y loguea `auth:restauracion:error` con `{status, detalle, request_id}`.
11. `shared/config/constants` — `SITIO_URL` es exactamente `'https://datamaq.com.ar'` (constante pública de marca).

**Casos de prueba de componente mínimos (Vitest + Vue Test Utils, `tests/component/`):**

6. `LatestReadingCard` renderiza potencia activa, factor de potencia y energía desde props tipadas, y tensión/amperaje en vivo por fase (R/S/T) mediante `formatearTension`/`formatearAmperaje`.
7. `DeviceSelector` emite el cambio de dispositivo seleccionado.
8. `DashboardView` muestra estado de conexión, banner de error accesible ante fallo de telemetría con botón de reintento (`btn-reintentar-telemetria`), y error amigable ante backend caído.
9. `App` — con sesión autenticada, el brand/logo del header renderiza un `<a>` con `href === SITIO_URL` y `aria-label` descriptivo; en mobile ofrece botón hamburguesa (`data-test="boton-menu-movil"`) que alterna el panel móvil (`data-test="panel-menu-movil"`) y se cierra al navegar o presionar Escape.
10. `LoginView` — renderiza un enlace "Volver a datamaq.com.ar" con `href === SITIO_URL` hacia el sitio institucional.

**Casos E2E mínimos (Playwright, `tests/e2e/`):**

9. Login → dashboard: navegación con guardia de ruta.
10. Dashboard muestra lecturas del dispositivo seleccionado (con backend de prueba levantado).

---

## 6. Contratos Verificados contra `datamaq-telemetry`

La tabla §5.5 fue contrastada contra el código real del backend (`src/application/dtos/`, routers FastAPI). Resultado: **los 9 schemas coinciden 1:1** con los DTOs Pydantic. Detalles verificados:

| Aspecto                  | Verificación en backend                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| :----------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Autenticación            | **Implementado y verificado.** `POST /api/v1/auth/login` (`auth_router.py`): request `{usuario, contrasena}`; 200 `{token, expira_en}` (JWT HS256, claims `sub/usuario/exp`, vigencia 480 min) + cookie HttpOnly `datamaq_token` (`SameSite=strict`, `Max-Age` 28800); 401 `credenciales_invalidas`; 403 `usuario_inactivo`; 422 array estándar FastAPI; 429 rate limiting; normalización minúsculas/sin espacios (`NombreUsuario`); seed idempotente (`scripts/seed_admin.py`). `POST /api/v1/auth/logout` borra la cookie. Guardas `get_usuario_actual` activas en los routers protegidos. La SPA consume la cookie (no la lee) y delega mejoras en `docs/delegaciones-backend.md`. |
| `PlanResponseDTO`        | `precio_mensual_ars: Decimal` → `number`; `visibilidad` enum `PUBLICO\|PRIVADO`; `canales_notificacion: list[str]`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `DispositivoResponseDTO` | `planta_id/numero_serie/version_hw/version_fw/ubicacion_tag/visto_por_ultima_vez` nullable; `esta_activo: bool`; `estado: str`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `LecturaInstantaneaDTO`  | `id: int\|None`; `fase_r/s/t: MedicionFaseDTO` (6 campos float nullable); 4 totales float nullable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `AcumuladoEnergiaDTO`    | 6 campos de energía float nullable + `id/dispositivo_id/registrado_en`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `AlertaResponseDTO`      | `id: int`; `resuelta_en: datetime\|None`; `disparada_en: datetime`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `MensajeWS`              | `server.py:40` → `{"topic", "data", "received_at"}`; `data` = payload MQTT crudo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Topic MQTT               | `ingestar_telemetria.py` → `partes[0]/partes[1]/{mac}/{subtopico}`; subtópicos `inst`, `acc`, `energyio`, `status`, `event`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Fechas                   | Pydantic serializa `datetime` a ISO 8601 string; los schemas Zod usan `z.string()` para fechas (robustez ante formato naive/UTC).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Límites de query         | `instantaneous/energy`: `limit ≤ 1000`; `alertas`: `limit ≤ 500`; defaults `100`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

### Formato del payload MQTT crudo (subtópico `inst`)

```json
{
  "f": [
    { "n": "R", "v": 223.4, "i": 1.2, "p": 250.0, "q": 30.0, "s": 252.0, "pf": 0.99 },
    { "n": "S", "v": 222.1, "i": 1.1, "p": 245.0, "q": 28.0, "s": 246.0, "pf": 0.99 },
    { "n": "T", "v": 223.9, "i": 1.3, "p": 260.0, "q": 32.0, "s": 262.0, "pf": 0.99 }
  ],
  "total": {
    "net_active_power_W": 755.0,
    "net_reactive_power_VAR": 90.0,
    "net_apparent_power_VA": 760.0,
    "power_factor": 0.99
  },
  "timestamp": "2026-08-17T12:00:00Z"
}
```

El normalizador de la SPA debe: extraer `device_id` del topic (`partes[2]`) o del payload; mapear `f[]` a `fase_r/s/t` (claves cortas `v/i/p/q/s/pf` o largas `voltage_V/current_A/...`); extraer `timestamp/t/time`; sumar totales si faltan; retornar `null` ante payload irreconocible.

### Coordinación bidireccional con `www-datamaq`

El ciclo sitio ⇄ app (FR-08) se coordina con `www-datamaq` (FastAPI + Jinja2, `datamaq.com.ar`), que ya enlaza a la SPA en tres puntos: CTA "Ver demo en vivo" (`data/content/home_sections.yaml`, `live_demo_href`), navbar "Ir a la App" y redirect 301 `GET /monitoreo` → `APP_DATAMAQ_URL` (sin spec dedicada en este repo). El lado institucional NO se modifica en este repositorio; su posible anti-drift (`pricing.live_demo_href` hardcodeado) se delega al repo `www-datamaq` con su propio proceso SDD.
