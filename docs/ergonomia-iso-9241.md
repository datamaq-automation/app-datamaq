# Ergonomía de Interacción y Accesibilidad Industrial (ISO 9241 / WCAG 2.1 AA)

Este documento especifica las pautas de diseño ergonómico, accesibilidad visual e interacción física implementadas en la interfaz de **DataMAQ** para terminales compartidas, salas de control y entornos industriales de planta, en conformidad con **ISO 9241-210**, **ISO 9241-220** y **WCAG 2.1 Nivel AA**.

---

## 1. Redundancia No Cromática en Fases Eléctricas (WCAG 1.4.1 / ISO 9241-220)

### 1.1 Principio de Identificación Independiente del Color

En entornos industriales y salas de monitoreo eléctrico no se permite utilizar el color como el único medio visual para transmitir información crítica (criterio de conformidad WCAG 1.4.1). El daltonismo (deuteranopía, protanopía, tritanopía) o el uso de pantallas monocromáticas/antirreflejo en sala de máquinas degrada la distinción cromática tradicional (marrón, negro, rojo, celeste).

### 1.2 Nomenclatura Dual y Glifos Textuales Obligatorios

Todo valor, badge, columna de tabla o traza gráfica asociada a un conductor debe incluir su designación alfanumérica explícita:

| Conductor / Línea   | Color IRAM Referencial    | Glifo / Etiqueta Textual No Cromática | Aplicación en Interfaz                                                  |
| :------------------ | :------------------------ | :------------------------------------ | :---------------------------------------------------------------------- |
| **Fase R**          | Marrón (`#d97706`)        | `[R / L1]`                            | Tablas de lectura, voltímetros analógicos, curvas de potencia, alertas. |
| **Fase S**          | Negro / Gris (`#6B7280`)  | `[S / L2]`                            | Tablas de lectura, voltímetros analógicos, curvas de potencia, alertas. |
| **Fase T**          | Rojo (`#DC2626`)          | `[T / L3]`                            | Tablas de lectura, voltímetros analógicos, curvas de potencia, alertas. |
| **Neutro**          | Celeste (`#38BDF8`)       | `[N]`                                 | Fila de tensión/corriente de retorno en tabla fasorial y alertas.       |
| **Compuesta R-S**   | Combinado                 | `[R-S / L1-L2]`                       | Mediciones de media/alta tensión (redes sin neutro accesible).          |
| **Compuesta S-T**   | Combinado                 | `[S-T / L2-L3]`                       | Mediciones de media/alta tensión (redes sin neutro accesible).          |
| **Compuesta T-R**   | Combinado                 | `[T-R / L3-L1]`                       | Mediciones de media/alta tensión (redes sin neutro accesible).          |
| **Total Trifásico** | Naranja Marca (`#ff6300`) | `[3Φ]`                                | Magnitudes consolidadas y sumatorias de potencia activa/reactiva.       |

### 1.3 Regla de Implementación

- Los badges circulares de color deben acompañarse invariablemente de la etiqueta de texto en tipografía monoespaciada con alto contraste (`font-mono font-bold`).
- En voltímetros de aguja (gauges SVG), el pie del reloj incorpora una pastilla con la etiqueta alfanumérica junto al valor digital medido en voltios.

---

## 2. Touch Targets Industriales (ISO 9241-210 / WCAG 2.5.5)

### 2.1 Criterio de Área Táctil para Operadores con EPP

Los operarios industriales frecuentemente manipulan terminales táctiles montadas en tablero o tótems HMI utilizando guantes de protección (dieléctricos, mecánicos o térmicos). Conforme a **ISO 9241-210**:

- **Área mínima objetivo:** 48 × 48 píxeles CSS (`min-h-[48px] min-w-[48px]`).
- **Separación entre objetivos adyacentes:** Mínimo de 8 píxeles para evitar pulsaciones accidentales.
- **Propiedad táctil:** Utilización obligatoria de `touch-manipulation` para anular la demora de 300 ms del doble toque en navegadores táctiles.

### 2.2 Componentes Auditados y Adecuados

1. **Selector de Planta:** Elemento `<select>` con altura mínima de 48 px para conmutación ágil en planta.
2. **Navegación de Ventana Temporal:**
   - Botones de desplazamiento temporal anterior (`◀`) y siguiente (`▶`): `min-h-[48px] min-w-[48px]`.
   - Botón de retorno al presente (`Ahora`): `min-h-[48px] min-w-[48px]`.
3. **Gráficos de Potencia (PowerChart):**
   - Botones selectores de ancho de ventana (`1h`, `8h`, `24h`, `7d`): `min-h-[48px] min-w-[48px]`.
   - Botón de exportación a archivo CSV: `min-h-[48px] min-w-[48px]`.
   - Botones toggle de visualización por fase (`Total`, `Fase R`, `Fase S`, `Fase T`): `min-h-[48px] min-w-[48px]`.
   - Botón flotante para restablecer zoom (`Restablecer Zoom`): `min-h-[48px] min-w-[48px]`.
4. **Modal de Inactividad de Terminal:**
   - Botón de extensión de sesión (`Continuar trabajando`): ancho completo con `min-h-[48px]`.

---

## 3. Contraste Visual y Pantallas de Sala de Control (ISO 9241-303)

### 3.1 Ratios de Contraste Luminoso

- **Texto estándar y datos métricos:** Ratio mínimo de contraste de 4.5:1 contra el fondo (`dm-surface-0` / `dm-surface-1`).
- **Texto grande o enfatizado (>=18 pt o >=14 pt negrita):** Ratio mínimo de 3.0:1.
- **Contornos de componentes y estados de foco:** Mínimo de 3.0:1 con anillo exterior accesible (`focus:ring-2 focus:ring-dm-primary/50`).

### 3.2 Visualización a Distancia en Sala de Control

- En terminales visualizadas a más de 1.5 metros de distancia (tableros SCADA y pantallas de pasillo):
  - El valor numérico principal de cada fase utiliza tamaño tipográfico extendido (`text-lg` a `text-xl sm:text-2xl`) en tipografía tabular/monoespaciada para evitar saltos de ancho al refrescar telemetría.
  - Los estados normativos de calidad (Óptimo, Advertencia, Crítico) se acompañan de texto en mayúsculas sostenidas (`ÓPTIMO`, `ADVERTENCIA`, `CRÍTICO`) y no únicamente del cambio cromático del arco del voltímetro.

---

## 4. Auditoría y Verificación Automatizada

Cualquier nuevo componente que incorpore selectores táctiles o visualización de variables por fase debe validarse mediante la batería de tests de integración:

- Archivo de pruebas: ↗ [tests/unit/features/telemetria/ergonomiaFasesA11y.spec.ts](file://tests/unit/features/telemetria/ergonomiaFasesA11y.spec.ts).
- Archivo de pruebas del monitor de enlace: ↗ [tests/unit/features/telemetria/bannerEstadoEnlace.spec.ts](file://tests/unit/features/telemetria/bannerEstadoEnlace.spec.ts).
- Verificación de clases CSS `min-h-[48px]`, presencia de etiquetas de fase `[R / L1]`, `[S / L2]`, `[T / L3]`, `[N]`, clases tabulares `font-mono tabular-nums` y atributo accesible `aria-live="polite"`.

---

## 5. Tipografía Técnica Tabular y Monitor de Enlace No Intrusivo (Fase 2 / ISO 9241-210 & 220)

### 5.1 Cifras Tabulares (`font-mono tabular-nums`)

Para garantizar la estabilidad perceptual a distancia (>1,5 m) sin oscilaciones horizontales ni fluctuaciones visuales ("jitter" por cambio de ancho de glifos en refrescos continuos de telemetría de 1 segundo), todas las lecturas cuantitativas adoptan tipografía monoespaciada con cifras tabulares:

- **Potencia Activa P (kW / W):** Aplicada en ↗ [PhaseReadingsTable.vue](file://src/features/telemetria/components/PhaseReadingsTable.vue), ↗ [DispositivoLatestReading.vue](file://src/features/telemetria/components/DispositivoLatestReading.vue) y ↗ [NodoTelemetriaAgregada.vue](file://src/features/telemetria/components/NodoTelemetriaAgregada.vue).
- **Potencia Reactiva Q (kVAr / VAR) y Aparente S (kVA / VA):** Alineación fija por fase y consolidado trifásico.
- **Factor de Potencia (cos φ) y Ángulo de Fase (ϕ):** Presentación monoespaciada tabular para rápida comparación entre fases.
- **Tensiones y Corrientes:** Valores digitales en voltímetros analógicos (↗ [GaugeFase.vue](file://src/features/telemetria/components/GaugeFase.vue), ↗ [VoltageGaugesCard.vue](file://src/features/telemetria/components/VoltageGaugesCard.vue)) y tablas de conductores.

### 5.2 Monitor de Estado de Enlace Accesible y No Intrusivo

El estado de conexión del canal de telemetría en tiempo real (WebSocket) se comunica a través del componente ↗ [BannerEstadoEnlace.vue](file://src/features/telemetria/components/BannerEstadoEnlace.vue) y el encabezado accesible de ↗ [DashboardView.vue](file://src/features/telemetria/views/DashboardView.vue):

- **Rol y Región Viva Accesible:** `role="status"` y `aria-live="polite"` para anunciar cambios de conexión en tecnologías de asistencia sin interrumpir el foco de trabajo.
- **Diseño No Intrusivo:** Disposición en el flujo natural del layout (`pointer-events-auto`), sin modales bloqueantes ni capas superpuestas fijas que impidan la interacción con las curvas de potencia o los selectores de rango temporal.
- **Estados Visibles Claros:**
  - `Conectado`: Identificador no cromático textual, indicador verde con pulso sutil y descripción _"Telemetría en tiempo real activa (WebSocket)"_.
  - `Reconectando`: Indicador ámbar pulsante y descripción _"Restableciendo enlace de telemetría..."_.
  - `Fuera de línea`: Indicador de peligro, descripción de operación en modo degradado/caché y botón accesible de reconexión rápida (`min-h-[48px]`).
