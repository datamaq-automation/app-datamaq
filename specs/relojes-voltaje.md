# SPEC: Relojes de Voltaje Trifásico en Vivo (`VoltageGaugesCard`)

> **Documento:** `specs/relojes-voltaje.md`  
> **Estado:** `aprobado`  
> **Módulo:** `src/features/telemetria/components/VoltageGaugesCard.vue`

---

## 1. Requisitos Funcionales

1. **Gauges Individuales por Fase (R, S, T):**
   - Renderiza 3 relojes semicirculares en SVG representando las fases **R**, **S** y **T**.
   - Cada gauge muestra:
     - Etiqueta de la fase (`Fase R`, `Fase S`, `Fase T`).
     - Arco de fondo (escala 0 V a 260 V).
     - Arco de progreso que refleja la tensión instantánea de la fase.
     - Valor central numérico formateado (ej: `223.4 V` o `— V` si es null).
     - Código de color dinámico:
       - **Óptimo (verde `dm-success`):** 200 V ≤ V ≤ 240 V.
       - **Advertencia (amarillo `dm-warning`):** 180 V ≤ V < 200 V ó 240 V < V ≤ 250 V.
       - **Peligro (rojo `dm-danger`):** V < 180 V ó V > 250 V.

2. **Consolidado Trifásico:**
   - **Voltaje Promedio ($V_{prom}$):** Media aritmética de las fases con lectura:
     $$V_{prom} = \frac{\sum V_i}{N}$$
   - **Desbalance de Tensión (%):**
     $$\text{Desbalance} = \frac{\max_i |V_i - V_{prom}|}{V_{prom}} \times 100$$
   - Muestra el valor promedio formateado y el porcentaje de desbalance.

3. **Accesibilidad (a11y):**
   - Contenedor con `role="region"` y `aria-label="Voltajes trifásicos por fase"`.
   - Cada gauge con `aria-label="Fase {X}: {V} V"` y atributos para lectores de pantalla.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/VoltageGaugesCard.spec.ts`:
   - Renderiza los 3 gauges para las fases R, S y T.
   - Muestra valores numéricos correctos formateados con unidad `V`.
   - Calcula correctamente el voltaje promedio trifásico.
   - Calcula correctamente el desbalance de tensión porcentual.
   - Muestra estado "Sin datos" / guiones cuando `instantanea` es `null`.
   - Aplica las clases de color adecuadas según el rango de tensión.
