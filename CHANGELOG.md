# Changelog — `app-datamaq`

Todos los cambios notables en este proyecto se documentan en este archivo.
El formato se basa en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) y este proyecto adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Sin publicar]

Cambios en `main` posteriores a 1.10.3 (varios ya desplegados en producción). Reconstruido desde
el historial de git el 2026-09-24.

### Agregado

- **Navegación temporal del gráfico de potencia** (◀ ▶ "Ahora"): desplaza la ventana un ancho
  completo, indicador "● En vivo" / "⏸ Histórico" y pausa del polling y del WebSocket en modo
  histórico. Usa `hasta` y el corte de retención `X-Datos-Desde` del backend.
- **Ventana del gráfico en la URL** (`?periodo=`, `?conta=`): los enlaces abren exactamente ese
  período y recargar la página no lo pierde. Ver `docs/parametros-url.md`.
- **Escala vertical fija** en el gráfico de potencia: el techo del eje Y toma la potencia de
  referencia (P99 de 30 días, header `X-Potencia-Referencia-W`), así dos ventanas se comparan a
  simple vista. Sin el header, el eje escala a la ventana como antes.
- **Día de la semana** en los tooltips de potencia y de energía diaria.
- **FP inductivo o capacitivo** en la tarjeta "Última lectura" (convención de carga: Q > 0
  inductivo). No se muestra con FP estimado por anomalía de TI.
- **Tensiones compuestas en MT** (R-S, S-T, T-R) y escalado dinámico de los relojes de tensión
  según nivel (V_L en MT, V_LN en BT).
- **Nodo agregado:** tabla de fases (R, S, T), edad de la lectura y compensación histórica.
- **Unifilar** 100 % con la topología real (se eliminó el fixture de Localidad Norte).

### Corregido

- **Título de energía:** si el backend devuelve menos días que los pedidos (retención), dice
  "N de 30 días disponibles" en lugar de "últimos 30 días".
- **Gráficos de energía e histograma estirados en desktop:** alto responsivo y ancho máximo
  centrado, igual que el gráfico de potencia.
- Potencia aparente en kVA (no kW) en la telemetría agregada.
- Desbordamiento horizontal del grafo de topología.

### Cambiado

- **Planta y selección en la ruta:** el Dashboard vive en `/plantas/:plantaId/dispositivos/:id`
  o `/plantas/:plantaId/nodos/:id`, Cargas en `/plantas/:plantaId/dispositivos/:id/cargas` y el
  Unifilar en `/plantas/:plantaId/unifilar`. Un enlace identifica la planta sin depender de la
  planta activa de quien lo abre. Cambiar de medidor o de nodo agrega una entrada al historial
  (◀ del navegador vuelve al anterior). Los enlaces viejos (`/?dispositivo=`, `/?nodo=`,
  `/cargas?dispositivo=`, `/unifilar?nodo=`) siguen funcionando: redirigen a la ruta nueva. El
  menú mantiene la planta actual. Ver `docs/parametros-url.md`.

- Logs de consola: se quitaron los ruidosos y los diagnósticos temporales (pico de 92 MW en nodo
  MT) y quedaron logs estratégicos con archivo:línea de origen.

## [1.10.3] - 2026-09-16

### Corregido

- **Aislamiento multitenant de sesión y validación de catálogo:** se corrigió la fuga de medidores
  entre cuentas al cambiar de usuario o cerrar sesión. Ahora `dispositivosStore.cargarCatalogo()`
  valida que `seleccionadoId` pertenezca al catálogo del usuario actual (asignando `null` o el primer
  dispositivo legítimo); `useLogin.ts` emite el evento global `auth:logout` y `main.ts` orquesta el
  `$reset()` de los stores de telemetría y catálogo. Además, `useDeviceDataLoader.ts` deselecciona
  de inmediato cualquier medidor reportado como 404 (`"dispositivo_no_encontrado"`), eliminando los
  bucles de reintento.

## [1.10.2] - 2026-09-16

### Corregido

- **Empty State asistido ante ausencia de plantas (404):** cuando el backend devuelve HTTP 404
  (`"No se encontraron plantas configuradas."`) en `GET /api/v1/planta/areas` y
  `GET /api/v1/planta/unifilar` debido a que el tenant u organización aún no posee plantas
  registradas en base de datos, el frontend ya no trata la respuesta como un fallo no controlado
  con banner de alerta roja y botón "Reintentar" en bucle (violación de Nielsen #9). Ahora el store
  `jerarquiaDispositivos` activa `sinPlantasConfiguradas = true` y el componente
  `SelectorJerarquicoDispositivo.vue` renderiza un Empty State asistido y neutral con icono industrial
  🏭 orientando al usuario para contactar al administrador.

## [1.10.1] - 2026-09-13

> [!NOTE]
> Fase 2 de la auditoría UI/UX de la tarjeta de selección de equipo del Dashboard
> (auditoría no conservada, antes rotulada "Ubicación"). Solo entran los
> hallazgos sin decisión de producto pendiente; H-1 (encabezado con la identidad del equipo),
> H-2 (aplanar la jerarquía cuando todo cae en `SIN_ASIGNAR`), H-7, H-8 y H-10 quedan abiertos.

### Corregido

- **Fallo silencioso de la jerarquía de planta (H-3):** `jerarquiaDispositivos` exponía
  `cargando` y `error` y **ninguna vista los leía**, así que un fallo de
  `GET /api/v1/planta/areas` dejaba la tarjeta igual que "todavía cargando": sin mensaje y sin
  reintento. Ahora muestra un skeleton (`role="status"`) mientras carga y un bloque
  `role="alert"` con botón "Reintentar" cuando falla, con el error por encima de la carga.
  Cableado en `/` (con `cargarJerarquia()` como reintento) y en `/cargas`.
- **Control muerto en `/cargas` (H-9):** el componente dibujaba los chips "Σ Ver total agregado"
  aunque el host no atendiera `seleccionar-nodo` (CargasPage no lo escuchaba ni resaltaba el
  nodo): el usuario toca y no pasa nada, sin feedback. Nueva prop `permiteNodoAgregado`
  (`default: false`, fail-safe) que el Dashboard declara y `/cargas` no — el control que el host
  no puede atender ya no se renderiza.
- **Contraste insuficiente en tema claro (H-6):** el chip de total agregado activo usaba
  `text-dm-primary` sobre `bg-dm-primary/15`, que mide **2.96:1** (WCAG AA exige 4.5:1) sobre
  texto de 10-11 px. Pasa a `text-dm-text-0` sobre `bg-dm-primary/20`, conservando la identidad
  primaria en bordes y fondos (≥3:1) y sin tocar los tokens del design system.
- **Estado de selección solo por color (H-4):** los ítems activos (zona, alimentador, equipo y
  chip de total agregado) ahora exponen `aria-current="true"` y, en los tres primeros, una marca
  ✓ visible no cromática.
- **`aria-expanded` faltante (H-5):** el botón de zona del árbol desktop expandía/colapsaba
  contenido sin publicar su estado; ahora expone `aria-expanded` y `aria-controls` hacia el
  subárbol (`#arbol-area-{area_id}`), igual que ya hacía "Análisis avanzado" en la misma pantalla.
- **Encabezado sin semántica:** el rótulo "Qué estás viendo" era un `<span>`; ahora es un `<h2>`,
  coherente con las tarjetas hermanas del Dashboard y navegable por encabezados.
- **Estado vacío explícito:** sin equipos en el catálogo la tarjeta quedaba en blanco; ahora
  muestra "No hay equipos disponibles para esta planta."
- **Pluralización del conteo:** "1 dispositivo(s)" → "1 dispositivo" / "N dispositivos".

### Documentación

- **`specs/done/selector-equipo-accesibilidad-y-estados.md`:** spec de la tanda (requisitos
  FR-A1…FR-V2, matriz de trazabilidad y no-objetivos explícitos).
- **Auditoría de la tarjeta de ubicación** (documento no conservado): auditoría de origen (hallazgos, evidencia
  `archivo:línea`, contrastes medidos y los pendientes que requieren decisión de producto).

---

## [1.10.0] - 2026-09-13

> [!NOTE]
> `package.json` quedó en `1.8.0` mientras este archivo ya documentaba `1.9.0` (2026-09-12);
> este release sincroniza ambos.

### Agregado

- **PWA instalable (Fase 0 del plan Android):** manifest (`manifest.webmanifest`) y service worker
  vía `vite-plugin-pwa` (`registerType: autoUpdate`). El precache sólo cubre el app shell
  (JS/CSS/HTML/fuentes/íconos); `/api/` y `/ws/` quedan explícitamente `NetworkOnly` — la
  telemetría en vivo y la sesión nunca se sirven desde caché.
- **Íconos maskable reales (192/512 PNG):** generados con `npm run icons:generate`
  (`@resvg/resvg-js`, sin dependencias de sistema) a partir de `scripts/assets/pwa-icon.svg` — el
  isotipo real de DataMaq recoloreado a la paleta de esta app, con zona segura al 80% para
  Android/Play Store.
- **Build empaquetado (`npm run build:android`):** modo Vite con `VITE_API_URL`/`VITE_WS_URL`
  absolutos (`.env.android`), necesario porque un WebView empaquetado (TWA/Capacitor) no comparte
  el origen que hoy permite URLs relativas en el deploy web (proxy nginx same-origin).
- **`dominio/configuracionFases.ts`:** fuente única para derivar "instalación monofásica"
  (`esInstalacionMonofasica`, `fasesInstaladas`, `tieneTiInstalado`) a partir de `fases_con_ti` —
  reemplaza la lógica duplicada que tenían `PhaseReadingsTable`, `PowerChart` y `VoltageGaugesCard`.

### Cambiado

- **Medidor monofásico (D-16), leyenda de `PowerChart.vue`:** un único botón "Potencia Total" en
  vez de duplicar "Total Trifásico" + "Fase R" (ambos mostraban la misma magnitud).
- **`PhaseReadingsTable.vue` en monofásico:** las filas S, T y N, el consolidado 3Φ y la columna
  "Fase" se ocultan por completo (antes se mostraban con guiones y badge "Sin TI").
- **`DashboardView.vue` en monofásico:** el Diagnóstico Fasorial se colapsa y se reemplaza por la
  nota "Instalación monofásica: la rotación de fases y el desbalance trifásico no aplican con un
  único conductor instalado".

### Corregido

- **Badge de Factor de Potencia no penaliza en monofásico (D-11):** `LatestReadingCard.vue`
  rotulaba "PENALIZA" con el mismo umbral de FP para cualquier medidor. La Res. ENRE 184/2000 sólo
  alcanza a categorías T2/T3 (>10 kW); un T1-R residencial/monofásico está exento. Ahora muestra
  "FP BAJO" en esos casos, conservando el color de alerta técnica sin insinuar un cargo tarifario
  inexistente. Paliativo de presentación (D-11 sigue pendiente en backend: `categoria_tarifaria` /
  `penalizacion_reactiva_aplica`).

---

## [1.9.0] - 2026-09-12

### Agregado

- **Selector Jerárquico Planta→Área→Alimentador→Dispositivo:** Nuevo componente `SelectorJerarquicoDispositivo.vue` (drill-down con breadcrumb en mobile, árbol expandible en desktop) en Dashboard y Cargas, respaldado por el store `jerarquiaDispositivos.ts` y los endpoints reales `GET /api/v1/planta/areas` y `GET /api/v1/planta/unifilar`. `Dispositivo` incorpora `area_id`/`nodo_unifilar_id`. El selector plano (`DeviceSelector.vue`) queda como fallback colapsable "Ver lista completa de dispositivos".
- **Menú de Cuenta:** "Mi cuenta" sale de la navegación principal a un menú desplegable (ícono de usuario en desktop, sección propia en el panel mobile), junto con "Salir".
- **Composable `useMenuDesplegable`:** Extraído tras el 3er uso del mismo patrón hand-rolled (menú Documentación del Dashboard, leyenda IEC del Unifilar, menú de Cuenta).
- **Cache de guantelete pre-push:** `.git/gauntlet-cache` evita que `.husky/pre-push` repita lint/tipos/formato/arquitectura/cobertura si `scripts/pre-push.sh` ya verificó el mismo commit hace menos de 30 minutos (solo corre el build en ese caso).

### Cambiado

- **Fusión `/layout` → `/unifilar`:** La vista de Layout Espacial pasa a ser un 4to modo del mismo selector de modos del Unifilar (junto a Flujo de Potencia / Calidad & Armónicos / Esquemático Puro). La ruta `/layout` redirige a `/unifilar`.
- **Dashboard reorganizado:** sección "Análisis avanzado" colapsable (Voltímetros, Energía, Histograma, Diagnóstico Fasorial) y menú "Documentación" reemplazando los botones sueltos de Guías SGE / Criterios Normativos.
- **2FA bloqueado también para `invitado_global`** (antes solo `invitado`), alineado con el guard del backend.
- **Catálogo de Documentación SGE genericizado:** `sgePlantaGammaCatalogo.ts` renombrado a `sgeDefaultCatalogo.ts`; contenido reescrito a lenguaje ISO 50001 neutro (sin nombre de cliente ni referencias a la industria gráfica).
- **`DispositivosView.vue` desacoplado de `authStore`:** nueva `DispositivosPage.vue` en la capa `app` orquesta el permiso de escritura (corrige violación de arquitectura FSD).

### Corregido

- **Diagrama Unifilar ya no muestra datos de ejemplo como reales:** se detectó que era 100% mock hardcodeado (`semillaPlantaLocalidadNorte.ts`) igual para cualquier organización; ahora muestra un estado vacío explícito (`topologiaConfigurada=false`) hasta reconectar el diagrama a la topología real por nodos.
- **`superficie_m2`/`superficie_total_m2` nullable:** ambos campos de `GET /api/v1/planta/areas` pueden venir `null`; se ajustaron los schemas Zod y `LayoutEspacialPanel.vue` para no romper al renderizar.
- **`residual_porcentaje` (NILM/Cargas):** backend normalizó la escala a 0–100; se revirtió la mitigación temporal que ocultaba el porcentaje en la UI.
- Deuda de arquitectura preexistente resuelta: imports relativos en `RealtimePowerChart.vue`/`scadaStore.ts`/`KonvaUnifilarCanvas.vue`, y limpieza de error de Cargas movida a una acción del store (`cargas.limpiarError()`).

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
