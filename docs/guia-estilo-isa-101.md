# Guía de Estilo HMI de Alto Desempeño y Gestión de Alarmas (ANSI/ISA-101.01 & ANSI/ISA-18.2)

Este documento establece la normativa técnica de diseño de interfaces operativas (HMI) para la plataforma **DataMAQ**, aplicando los estándares internacionales **ANSI/ISA-101.01-2015** (_Human-Machine Interfaces for Process Automation Systems_) y **ANSI/ISA-18.2-2016** (_Management of Alarm Systems for the Process Industries_), en articulación con las exigencias regulatorias de la **Resolución ENRE 628/2024** para monitoreo electrotécnico industrial.

---

## 1. Principio Fundamental: High Performance HMI (HPHMI)

El diseño de alto desempeño prioriza la **conciencia situacional del operador** y minimiza la fatiga cognitiva durante turnos rotativos en salas de control:

1. **Uso Sobrio del Color (Color Reservado para Anomalías):**
   - El color **no es un elemento decorativo**. En condiciones normales de operación, el 90% de la interfaz emplea paletas neutras de baja saturación (`dm-bg-0`, `dm-surface-0`, `dm-surface-1`, grises técnicos).
   - Los colores vivos y cálidos (rojo, ámbar, amarillo) están estrictamente reservados para señalar **anomalías, desvíos y alarmas**.
   - Los elementos operativos normales (tensión nominal, factor de potencia adecuado, interruptores cerrados seguros) se representan mediante contrastes sutiles y tipografía clara sin estridencias visuales.
2. **Redundancia No Cromática:**
   - Toda indicación crítica debe combinar forma geométrica, posición, texto explícito y color, asegurando legibilidad ante daltonismo o terminales monocromáticas (conforme a **ISO 9241-220**).

---

## 2. Jerarquía de Visualización en Cuatro Niveles (ANSI/ISA-101.01 §6.2)

La arquitectura de navegación y visualización de DataMAQ organiza la información industrial en cuatro capas funcionales concéntricas:

| Nivel       | Denominación                          | Propósito Operativo                                                                                                                  | Implementación en DataMAQ                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| :---------- | :------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Nivel 1** | **Panorama Global de Planta**         | Visión general y estado macro de la instalación en una sola vista. Permite identificar desviaciones globales en menos de 5 segundos. | Dashboard general: KPI de potencia activa total 3Φ, factor de potencia global de acometida, demanda pico vs. contratada y banner de estado de alarmas activas.                                                                                                                                                                                                                                                                                                                                                                                              |
| **Nivel 2** | **Supervisión de Subestación / Área** | Monitoreo y control de subsistemas y centros de distribución de energía seccionales.                                                 | Diagrama unifilar interactivo (↗ [SvgUnifilarCanvas.vue](file://src/features/unifilar/components/SvgUnifilarCanvas.vue)), barras colectoras MT/BT, alimentadores y estados de interruptores.                                                                                                                                                                                                                                                                                                           |
| **Nivel 3** | **Detalle de Equipo / Medidor**       | Diagnóstico operacional detallado del punto de medición o máquina específica.                                                        | Vista de dispositivo: tabla de 4 conductores R, S, T, N (↗ [PhaseReadingsTable.vue](file://src/features/telemetria/components/PhaseReadingsTable.vue)), voltímetros de aguja (↗ [VoltageGaugesCard.vue](file://src/features/telemetria/components/VoltageGaugesCard.vue)) y curvas de demanda cuarto-horaria (↗ [PowerChart.vue](file://src/features/telemetria/components/PowerChart.vue)). |
| **Nivel 4** | **Diagnóstico y Calibración**         | Profundización metrológica y resolución de causas raíz.                                                                              | Diagnóstico fasorial interactivo (↗ [DiagramaFasorial.vue](file://src/features/telemetria/components/DiagramaFasorial.vue)), detección de inversión de TIs, compensación fasorial por software y bitácora de eventos.                                                                                                                                                                                                                                                                                  |

---

## 3. Codificación de Alarmas por Forma y Prioridad (ANSI/ISA-18.2)

Conforme a la norma **ANSI/ISA-18.2**, el sistema de gestión de alarmas clasifica cada evento en tres niveles de prioridad con diferenciación geométrica y cromática obligatoria:

| Prioridad       | Severidad                     |  Glifo Geométrico   | Esquema Cromático                            | Criterio Operativo                                                                                                                     |
| :-------------- | :---------------------------- | :-----------------: | :------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------- |
| **Prioridad 1** | **Crítica / Disparo**         | `[▲]` _(Triángulo)_ | Rojo tenue (`dm-danger`) con borde reforzado | Situación de disparo inminente, sobrecarga térmica severa o subtensión crítica (<198 V en BT) que exige acción inmediata del operador. |
| **Prioridad 2** | **Advertencia / Riesgo ENRE** | `[◆]` _(Diamante)_  | Ámbar (`dm-warning`) con realce medio        | Desvío con impacto técnico o económico directo (ej. cos φ < 0.95 en zona de apercibimiento preventivo o desbalance VUR > 2%).          |
| **Prioridad 3** | **Informativa / Evento**      | `[■]` _(Cuadrado)_  | Neutro / Cian (`cyan-400`)                   | Cambios de estado operativo, sincronizaciones de reloj o alertas resueltas sin riesgo inmediato.                                       |

### Regla de Implementación en Interfaz

El componente ↗ [AlertaItem.vue](file://src/features/telemetria/components/AlertaItem.vue) renderiza el glifo alfanumérico monoespaciado (`[▲]`, `[◆]`, `[■]`) en el selector `data-test="glifo-alarma-isa"`, garantizando affordance no cromática para operadores con daltonismo.

---

## 4. Indicadores de Rango Analógico en Contexto (Res. ENRE 628/2024)

### 4.1 Principio de Contexto Cualitativo Inmediato

Mostrar únicamente un valor numérico digital (ej. `0.89`) obliga al operador a recordar el límite normativo y calcular mentalmente el margen de seguridad. Un **indicador analógico de rango en contexto** (_In-Context Analog Range Bar_) sitúa inmediatamente la lectura dentro de las franjas regulatorias de la **Resolución ENRE 628/2024**:

```
[═══════════════ Rojo ═══════════════][══════ Amarillo ══════][══ Verde ══]
0.70                                0.85                    0.95        1.00
Penalización contractual activa     Apercibimiento preventivo  Óptimo (sin recargo)
```

### 4.2 Segmentación de Zonas Operativas

1. **Zona Verde (cos φ >= 0.95):**
   - **Estado:** Óptimo.
   - **Efecto regulatorio:** Sin recargos tarifarios ni apercibimientos por energía reactiva.
2. **Zona Amarilla (0.85 <= cos φ < 0.95):**
   - **Estado:** Advertencia / Apercibimiento preventivo.
   - **Efecto regulatorio:** Periodo de adecuación según Res. ENRE 628/2024. Alerta de dimensionamiento de banco de capacitores.
3. **Zona Roja (cos φ < 0.85):**
   - **Estado:** Crítico / Penalización activa.
   - **Efecto regulatorio:** Aplicación inmediata de penalización económica contractual en la factura eléctrica.

### 4.3 Componente Dedicado

El componente ↗ [IndicadorRangoCosPhi.vue](file://src/features/telemetria/components/IndicadorRangoCosPhi.vue) encapsula esta representación gráfica analógica mediante un indicador SVG compacto con `role="meter"` integrado en las celdas de factor de potencia de ↗ [PhaseReadingsTable.vue](file://src/features/telemetria/components/PhaseReadingsTable.vue).

---

## 5. Micro-tendencias en Tiempo Real (Sparklines HPHMI)

Conforme a las recomendaciones de ANSI/ISA-101.01 para HMI de alto desempeño, el operador no solo necesita conocer el valor instantáneo de una variable crítica sino también su **comportamiento dinámico reciente** (estabilidad, ruido o deriva de proceso):

1. **Diseño Visual Sobrio:**
   - Sin ejes, escalas numéricas ni mallas invasivas que generen ruido cognitivo.
   - Trazo fino y continuo en gris/azul desaturado técnico (`currentColor` / `slate-400`).
   - Punto final destacado (`circle` r=2.5) en celeste accesible (`sky-400`) para fijar la lectura más reciente.
2. **Horizonte Temporal Deslizante:**
   - Graficación reactiva de las últimas 10 a 20 muestras en vivo recibidas vía telemetría o WebSocket.
3. **Componentes Integrados:**
   - ↗ [SparklineTendencia.vue](file://src/features/telemetria/components/SparklineTendencia.vue): componente SVG ultraligero con rol accesible `role="img"`.
   - Integrado en ↗ [PhaseReadingsTable.vue](file://src/features/telemetria/components/PhaseReadingsTable.vue) (Potencia Activa Total 3Φ y cos φ total) y en ↗ [NodoTelemetriaAgregada.vue](file://src/features/telemetria/components/NodoTelemetriaAgregada.vue).
