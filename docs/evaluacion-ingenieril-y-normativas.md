# Evaluación Ingenieril, Marco Normativo y Calidad de Suministro Eléctrico

> **Documento:** `docs/evaluacion-ingenieril-y-normativas.md`  
> **Área:** Ingeniería Industrial, Gestión Energética y Sistemas de Potencia  
> **Fecha:** 2026-08-23  
> **Autor:** DataMaq — Dirección de Ingeniería

---

## 1. El Trinomio de Valor Operativo en DataMaq

En plantas industriales, la priorización de variables se fundamenta en su impacto financiero y operativo directo:

```mermaid
flowchart TD
    A[1. Impacto Económico Directo OPEX] -->|ROI Inmediato en Factura| B[Factor de Potencia cos phi]
    C[2. Integridad de Activos OEE] -->|Prevención de Fallas Prematuras| D[Distorsión Armónica THD y Resonancia]
    E[3. Ergonomía y Diagnóstico Topológico] -->|Aislamiento Aguas Arriba/Abajo| F[Diagrama Unifilar Eléctrico]
    G[4. Facility Management] -->|Ubicación Física en Galpón| H[Layout 2D de Planta]
```

---

## 2. Marco Normativo y Criterios Electrotécnicos

### 2.1 Factor de Potencia y Régimen de Penalizaciones (ENRE / Distribuidoras)

- **Límite Normativo:** $\cos\varphi \ge 0.95$ inductivo (Resolución ENRE N° 184/2000 y reglamentaciones Edenor, Edesur, EPE, EPEC).
- **Penalización Financiera:** Recargos porcentuales sobre el total de potencia y energía activa facturada por operar en bajo factor de potencia ($< 0.95$).
- **Fórmula de Compensación de Reactiva ($Q_c$):**
  $$Q_c = P \cdot \left(\tan(\arccos(\text{FP}_{\text{actual}})) - \tan(\arccos(\text{FP}_{\text{objetivo}}))\right)$$
  _(donde $\text{FP}_{\text{objetivo}} = 0.96$ para asegurar margen de seguridad)._

### 2.2 Desbalance de Tensión y Corriente (NEMA MG-1 / IEC 61000-4-30)

- **Desbalance de Tensión (VUR%):**
  $$VUR = \frac{\max(|V_R - V_{\text{prom}}|, |V_S - V_{\text{prom}}|, |V_T - V_{\text{prom}}|)}{V_{\text{prom}}} \times 100\%$$
- **Impacto en Motores de Inducción:**
  - $\text{VUR} \le 2.0\%$: Operación nominal normal.
  - $2.0\% < \text{VUR} \le 3.0\%$: Advertencia normativa; desclasificación obligatoria del motor al $95\%$ de su carga útil por generación de corrientes de secuencia negativa.
  - $\text{VUR} > 3.0\%$: Peligro crítico de sobrecalentamiento destructivo en bobinados.

### 2.3 Niveles de Tensión Contractual en Baja Tensión

- **Tensión Nominal:** $220\,\text{V} / 380\,\text{V}, 50\,\text{Hz}$.
- **Tolerancia Contractual ENRE ($\pm 10\%$):** $198.0\,\text{V} \le V \le 242.0\,\text{V}$.
- **Límites de Alerta Crítica:** $V < 190.0\,\text{V}$ (Subtensión Crítica) o $V > 248.0\,\text{V}$ (Sobretensión Crítica). Son umbrales de la app (`src/features/telemetria/dominio/umbrales.ts`), sin una norma citada que los respalde; el límite contractual es el de arriba.

### 2.4 Código de Colores de Conductores (IRAM 2183 / AEA 90364)

- **Fase R ($L_1$):** Castaño / Marrón (`#d97706`).
- **Fase S ($L_2$):** Negro (`#404040`).
- **Fase T ($L_3$):** Rojo (`#ef4444`).
- **Neutro ($N$):** Celeste (`#38bdf8`).
- **Protección ($PE$):** Verde / Amarillo.

---

## 3. Directivas de Contenido para el Sitio Web Público (`www-datamaq`)

> [!NOTE]
> Esta sección es material de referencia normativa para el copy de `www-datamaq` (repo
> distinto). No es un requisito de `app-datamaq` ni implica trabajo pendiente en esta SPA.

Para aprovechar la autoridad técnica y generar prospectos comerciales calificados, se definen las calculadoras y recursos interactivos para `datamaq.com.ar/normativas`:

1. **Calculadora de Penalización por Reactiva:** Permite al cliente ingresar su factura mensual y su factor de potencia actual para estimar el ahorro anual y el retorno de inversión (ROI) de los analizadores DataMaq.
2. **Calculadora de Desclasificación de Motores (NEMA MG-1):** Estima la pérdida de vida útil de aislamientos y reducción de potencia mecánica útil según el desbalance de tensión medido.
