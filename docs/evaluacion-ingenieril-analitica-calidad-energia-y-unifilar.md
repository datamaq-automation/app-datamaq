# Evaluación y Hoja de Ruta de Ingeniería Industrial: Factor de Potencia, Distorsión Armónica (THD), Diagrama Unifilar y Layout de Planta

> **Documento:** `docs/evaluacion-ingenieril-analitica-calidad-energia-y-unifilar.md`  
> **Área:** Ingeniería Industrial, Gestión Energética y Sistemas Eléctricos de Potencia  
> **Sistema:** `app-datamaq` / `datamaq-telemetry`  
> **Estado:** Documento de Arquitectura y Priorización Estratégica  
> **Fecha:** 2026-08-23

---

## 1. Criterio de Priorización Ingenieril

En la gestión de activos industriales y monitoreo de plantas manufactureras, las decisiones de producto y analítica deben regirse por el **Trinomio de Valor Operativo**:

```mermaid
flowchart TD
    A[1. Impacto Económico Directo OPEX] -->|ROI en Factura Eléctrica| B[Factor de Potencia cos phi]
    C[2. Integridad de Activos y Continuidad OEE] -->|Prevención de Fallas y Resonancia| D[Distorsión Armónica THD]
    E[3. Ergonomía Cognitiva y Diagnóstico Topológico] -->|Causa-Raíz Eléctrica Aguas Arriba/Abajo| F[Diagrama Unifilar Dinámico]
    G[4. Contexto Físico Macro / Facility Management] -->|Ubicación Geográfica en Nave| H[Layout de Planta 2D]
```

### Matriz de Priorización Impacto vs. Esfuerzo

| Módulo / Dimensión                                         | Impacto Operativo                    | Complejidad Implementación         | Prioridad Estratégica                 |
| :--------------------------------------------------------- | :----------------------------------- | :--------------------------------- | :------------------------------------ |
| **1. Factor de Potencia ($\cos \varphi$)**                 | **Crítico (Financiero directo)**     | Baja (Algorítmica / DTO existente) | **Prioridad 1 (Inmediata)**           |
| **2. Distorsión Armónica ($\text{THD}_V / \text{THD}_I$)** | **Alto (Vida útil / Paradas)**       | Baja-Media (Ingesta MQTT / DTO)    | **Prioridad 2 (Inmediata)**           |
| **3. Diagrama Unifilar Eléctrico**                         | **Crítico (Diagnóstico causa-raíz)** | Media-Alta (Renderizado de grafo)  | **Prioridad 3 (Diferenciador Clave)** |
| **4. Layout de Planta (Vista Aérea)**                      | **Medio-Bajo (Contexto espacial)**   | Alta (Customización CAD/planta)    | **Prioridad 4 (Fase Futura)**         |

---

## 2. Analítica de Variables Eléctricas

### 2.1. Factor de Potencia ($\cos \varphi$ / PF) — Prioridad #1

#### Justificación Técnico-Económica

- **Marco Regulatorio y Penalizaciones:** Las distribuidoras eléctricas (ENRE, Edenor, Edesur, EPEC, EPE) imponen recargos exponenciales cuando el factor de potencia mensual promedio cae por debajo de $\mathbf{0.95}$ (o $\mathbf{0.85}$ en regímenes antiguos), cobrando energía reactiva inductiva ($\text{kVArh}$) con penalizaciones de hasta el 20-30% sobre el total de la factura.
- **Sobrecarga de Infraestructura:** Una instalación con $\cos \varphi = 0.75$ exige $1.33$ veces más corriente ($I = \frac{P}{\sqrt{3} \cdot V \cdot \cos \varphi}$) para entregar la misma potencia activa de trabajo, sobrecalentando cables principales por efecto Joule ($I^2 R$) y saturando la capacidad en $\text{kVA}$ del transformador de acometida.

#### Requerimiento Analítico en la App

1. **Cálculo en tiempo real de potencia reactiva a compensar ($Q_c$):**
   $$Q_c = P \cdot \left(\tan(\arccos(\text{FP}_{\text{actual}})) - \tan(\arccos(\text{FP}_{\text{objetivo}}))\right)$$
   _Donde $\text{FP}_{\text{objetivo}} = 0.96$_.
2. **Estimación Financiera de Penalización:** Semáforo en panel que advierte al jefe de mantenimiento el costo proyectado en factura si los bancos automáticos de capacitores se encuentran desconectados o descalibrados.

---

### 2.2. Distorsión Armónica ($\text{THD}_V$ y $\text{THD}_I$) — Prioridad #2

#### Justificación Técnico-Operativa

- **Proliferación de Cargas No Lineales:** Variadores de velocidad (VFD), servomotores, rectificadores industriales, soldadoras inverter e iluminación LED masiva inyectan corrientes armónicas ($3^\circ, 5^\circ, 7^\circ, 11^\circ$).
- **Riesgos Críticos en Planta:**
  1. **Destrucción de Bancos de Capacitores:** El fenómeno de resonancia paralela entre la inductancia del transformador y los capacitores multiplica la corriente armónica, provocando hinchamiento o explosión de celdas capacitivas.
  2. **Sobrecarga del Conductor Neutro:** Los armónicos triplen ($3^\circ, 9^\circ, 15^\circ$) no se cancelan en el neutro sino que se suman en fase ($I_N \approx 3 \cdot I_{3}$), pudiendo superar el 150% de la corriente de fase en conductores neutros de sección no reforzada.
  3. **Disparos Intempestivos:** Desensibilización o disparo errático de relés diferenciales y protecciones electrónicas, causando paradas no programadas en líneas de producción continua.

#### Marco Normativo y Umbrales (IEEE 519 / IEC 61000-4-30 / IRAM 2281)

- **$\text{THD}_V \le 5.0\%$:** Estado Óptimo / Normal.
- **$5.0\% < \text{THD}_V \le 8.0\%$:** Advertencia preventiva (riesgo moderado de calentamiento y degradación dieléctrica).
- **$\text{THD}_V > 8.0\%$:** Peligro Crítico (riesgo inminente de daño en aislamientos y disparo de protecciones).

---

## 3. Arquitectura UI/UX: Unifilar Eléctrico vs. Layout de Planta

### 3.1. Por qué el Diagrama Unifilar es la Visualización Superior

En ingeniería eléctrica de planta, **el unifilar es el mapa del territorio**. Una lista plana de medidores no permite discernir el origen de un problema; el unifilar estructura los datos según la topología de distribución de energía:

```
[ Acometida MT 13.2 kV ]
           │
  [ Transformador MT/BT 1000 kVA ] ── (Carga: 78% · Temp: 62°C)
           │
     [ TGBT Principal ] ── (P: 620 kW · FP: 0.96 · THD-V: 2.8%)
     ├── [ Interruptor 1: Línea Inyectoras ] ── (P: 280 kW · FP: 0.79 ⚠️ · THD-I: 18% 🔴)
     ├── [ Interruptor 2: Compresores Tornillo ] ── (P: 190 kW · FP: 0.95 · THD-I: 4%)
     └── [ Interruptor 3: Servicios Auxiliares ] ── (P: 150 kW · FP: 0.98 · THD-I: 2%)
```

#### Ventajas Operativas del Unifilar Dinámico

1. **Aislamiento Inmediato de Falla:** Permite ver que el $\text{THD}_I$ elevado no proviene de la red externa sino específicamente de la _Línea de Inyectoras_ (Interruptor 1).
2. **Balanceo de Cargas:** Monitoreo del porcentaje de carga por alimentador para evitar sobrecargas térmicas en barras colectoras.
3. **Escalabilidad del Modelo de Datos:** Se modela limpiamente en base de datos mediante una relación de árbol (`parent_id` o `nodo_padre_id` en el catálogo de dispositivos).

### 3.2. Posición sobre el Layout de Planta (Vista Aérea 2D/3D)

- **Utilidad:** Nivel gerencial / Facility Management / Recorridas de mantenimiento con tablet.
- **Desventajas:**
  - No refleja la jerarquía eléctrica (dos máquinas físicamente contiguas en el galpón pueden alimentarse de tableros eléctricos completamente distintos).
  - Requiere desarrollo de planos vectoriales a medida por cada planta cliente, elevando el costo de onboarding.
- **Dictamen:** Mantener como **Fase 3/4** posterior a la consolidación del unifilar y la analítica de calidad de energía.

---

## 4. Hoja de Ruta Estratégica (Roadmap de Implementación)

```mermaid
gantt
    title Hoja de Ruta de Calidad de Energía y Topología Eléctrica
    dateFormat  YYYY-MM-DD
    section Fase 1: Analítica de Facturación
    Factor de Potencia & Compensación Qc       :done,    2026-08-20, 2026-08-24
    Distorsión Armónica THD (IEEE 519)         :active,  2026-08-24, 2026-08-28
    section Fase 2: Diagnóstico Topológico
    Modelo de Árbol de Distribución (Backend)  :         2026-08-29, 2026-09-05
    Diagrama Unifilar Interactivo SVG (SPA)    :         2026-09-06, 2026-09-15
    section Fase 3: Contexto Espacial
    Layout de Planta / Mapa de Calor 2D        :         2026-09-20, 2026-10-05
```

1. **Hito 1 (Analítica Inmediata):**  
   Incorporar en el dashboard el cálculo de compensación reactiva ($Q_c$) y la visualización de $\text{THD}_V / \text{THD}_I$ con semáforo normativo IEEE 519.
2. **Hito 2 (Topología Eléctrica Unifilar):**  
   Diseñar el componente `SingleLineDiagram.vue` interactivo, con zoom, paneo y visualización en tiempo real del flujo de potencia activa ($\text{kW}$), reactiva ($\text{kVAr}$) y alarmas por nodo.
3. **Hito 3 (Vista Espacial):**  
   Layout de planta 2D como complemento visual para plantas con múltiples naves o áreas de producción distribuidas.
