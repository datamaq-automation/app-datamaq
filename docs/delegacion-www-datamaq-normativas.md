# Guía y Requerimientos de Contenido: Centro de Normativas y Calidad de Energía

> **Destino:** Equipo de Desarrollo y Marketing Web (`www-datamaq`)  
> **Origen:** Equipo Frontend & Ingeniería Eléctrica (`app-datamaq`)  
> **Fecha:** 2026-08-22  
> **Objetivo:** Definir la estructura, contenido y calculadoras interactivas para la sección pública de Normativas, Marco Regulatorio y Calidad de Energía (Power Quality) en el sitio web institucional de DataMaq (`datamaq.com.ar/normativas`).

---

## 1. Justificación Estratégica y Audiencia

La aplicación operativa (`app-datamaq`) implementa una experiencia de usuario ágil y contextual orientada a operadores y jefes de mantenimiento en planta. Por ende, los textos extensos, explicaciones pedagógicas, marcos regulatorios detallados y calculadoras de amortización deben residir en el **sitio web público**, sirviendo a tres propósitos clave:

1. **Autoridad Técnica (Thought Leadership) & SEO:** Capturar búsquedas orgánicas sobre _"multas por factor de potencia ENRE"_, _"desbalance de tensión NEMA MG-1"_, _"calidad de energía industrial Argentina"_.
2. **Educación y Justificación de Compra (ROI):** Proveer a gerentes de planta y directores financieros herramientas para calcular el costo de las penalizaciones eléctricas y el período de repago de los analizadores DataMaq.
3. **Punto de Destino de la App:** Brindar a los usuarios de la SPA un enlace de referencia profunda (_"Ver marco legal y técnico completo en datamaq.com.ar/normativas ↗"_).

---

## 2. Estructura de Secciones Recomendada

### A. Marco Regulatorio Nacional: Factor de Potencia y Penalizaciones por Reactiva

- **Normativa Clave:**
  - **Resolución ENRE N° 184/2000 & Resoluciones Actualizadas (Reglamentación de Suministro Edenor / Edesur / EPE / EPEC):**
    - Exigencia de $\cos\varphi \ge 0.95$ inductivo.
    - Régimen de recargos porcentuales sobre el total de la facturación de potencia y energía activa por operar con $\cos\varphi < 0.95$.
    - Tratamiento de la energía reactiva capacitiva (inyección a la red por sobrecompensación de bancos de capacitores sin control automático).
- **Contenido Pedagógico:**
  - ¿Por qué las distribuidoras multan la energía reactiva? (Pérdidas en transformadores, saturación de alimentadores, caídas de tensión).
  - Solución DataMaq: Monitoreo en tiempo real de potencia reactiva inductiva ($Q_{\text{IND}}$) y capacitiva ($Q_{\text{CAP}}$) por fase para dimensionamiento óptimo de bancos automáticos.

---

### B. Calidad de Tensión y Desbalance de Fases (NEMA MG-1 / IEC 61000)

- **Normativa Clave:**
  - **NEMA MG-1 (Secciones 14.36 y 20.43) / IEEE 141:**
    - Efecto del desbalance de tensiones en motores de inducción.
    - Explicación del fenómeno de secuencia negativa ($V_2$) y la amplificación de corriente ($IUR \approx 6\text{ a }10 \times VUR$).
    - Tabla de factor de desclasificación (_derating factor_):
      - $VUR \le 1.0\%$: Operación nominal ($100\%$).
      - $VUR = 2.0\%$: Desclasificación obligatoria a $95\%$ de carga.
      - $VUR = 3.0\%$: Desclasificación al $88\%$.
      - $VUR > 5.0\%$: Prohibida la operación (riesgo de quemado inminente).
  - **IEC 61000-4-30 / IEC 61000-2-4:** Clases de compatibilidad electromagnética en redes industriales.
  - **Tolerancia Contractual ENRE:** Límites de tensión admisible ($220\,\text{V} \pm 10\% \rightarrow 198\,\text{V} \text{ a } 242\,\text{V}$).

---

### C. Código de Colores de Conductores y Seguridad Eléctrica

- **Normativa IRAM 2183 / IRAM 2001 / AEA 90364:**
  - Fase $R$ / $L_1$: **Castaño / Marrón** (`#854d0e` / `#d97706`).
  - Fase $S$ / $L_2$: **Negro** (`#262626` / `#404040`).
  - Fase $T$ / $L_3$: **Rojo** (`#dc2626` / `#ef4444`).
  - Conductor Neutro ($N$): **Azul Claro / Celeste** (`#0284c7` / `#38bdf8`).
  - Conductor de Protección ($PE$): **Verde / Amarillo**.
- Explicación de la importancia de la secuencia de fases y la detección de transformadores de corriente (TI) invertidos.

---

## 3. Herramientas Interactivas Recomendadas para la Web

### 1. Calculadora de Penalización por Factor de Potencia (Reactiva)

- **Inputs del Usuario:**
  - Monto promedio de factura mensual ($ o USD).
  - Factor de potencia actual medido (slider de $0.70$ a $0.99$).
  - Distribuidora eléctrica / Tarifa (T2, T3, Gran Demanda).
- **Outputs Dinámicos:**
  - Recargo mensual estimado por bajo factor de potencia.
  - Ahorro anual directo corrigiendo a $\cos\varphi \ge 0.95$.
  - Retorno de inversión (ROI) estimado para la instalación de telemetría DataMaq y banco de condensadores.

### 2. Calculadora de Desclasificación de Motores por Desbalance ($VUR$)

- **Inputs:**
  - Potencia nominal del motor ($\text{kW}$ o $\text{HP}$).
  - Tensiones de línea ($V_{RS}, V_{ST}, V_{TR}$) o de fase ($V_R, V_S, V_T$).
- **Outputs:**
  - Porcentaje de $VUR$.
  - Pérdida de potencia útil en $\text{kW}$.
  - Estimación de sobretemperatura del motor ($^\circ\text{C}$) y reducción de vida útil estimada del aislamiento.

---

## 4. Recursos Descargables (Lead Magnets)

1. **Whitepaper PDF:** _"Guía Práctica de Calidad de Energía y Optimización Tarifaria Industrial"_ (DataMaq Whitepaper Series).
2. **Póster de Taller en Alta Resolución (PDF imprimible):** _"Guía Rápida de Conductores IRAM y Límites Eléctricos de Seguridad"_.
