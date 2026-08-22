# SPEC: Degradé Continuo en Relojes Voltímetros (`VoltageGaugesCard`)

> **Documento:** `specs/degrade-relojes-voltaje.md`  
> **Estado:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/components/VoltageGaugesCard.vue`
> - `tests/component/VoltageGaugesCard.spec.ts`

---

## 1. Requisitos Funcionales y de Diseño UI/UX

1. **Arco de Escala con Degradé Continuo:**
   - Sustituir los arcos rígidos segmentados por franjas con degradé continuo SVG (`<linearGradient>`) que transicionen fluidamente entre los estados de tensión:
     - **Subtensión crítica a advertencia inferior ($180\text{ V} \rightarrow 198\text{ V}$):** Transición fluida de Rojo (`var(--color-dm-danger)`) a Amarillo (`var(--color-dm-warning)`).
     - **Zona contractual óptima ENRE ($198\text{ V} \rightarrow 242\text{ V}$):** Verde óptimo (`var(--color-dm-success)`) centrado en $220\text{ V}$.
     - **Advertencia superior a sobretensión crítica ($242\text{ V} \rightarrow 260\text{ V}$):** Transición fluida de Amarillo (`var(--color-dm-warning)`) a Rojo (`var(--color-dm-danger)`).
   - Utilizar gradientes SVG referenciados con IDs únicos por fase (`grad-subtension-${fase.id}`, `grad-sobretension-${fase.id}`) con coordenadas de usuario (`gradientUnits="userSpaceOnUse"`) para seguir la curvatura natural del dial.

2. **Pista de Fondo y Resplandor (Glow):**
   - Incorporar un carril base de fondo sutil (`stroke-dm-text-0/10`) a lo largo de todo el recorrido ($180\text{ V}$ a $260\text{ V}$).
   - Mantener las marcas principales (`180, 200, 220, 240, 260`) y marcas secundarias intermedias para lectura numérica precisa.

3. **Compatibilidad Dark / Light Mode y Accesibilidad:**
   - Los gradientes deben utilizar las variables de tema CSS (`var(--color-dm-danger)`, `var(--color-dm-warning)`, `var(--color-dm-success)`).
   - Se preservan las clases de estado en el contenedor de cada fase (`estado-optimo`, `estado-advertencia`, `estado-peligro`, `estado-vacio`), los textos accesibles `aria-label`, y los badges de desbalance trifásico.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/VoltageGaugesCard.spec.ts`:
   - Verifica que se rendericen los gradientes SVG (`<linearGradient>`) en el `<defs>` para cada fase.
   - Verifica que el dial contenga los arcos con las referencias a los gradientes y el arco central óptimo.
   - Verifica que se preserven las marcas de escala (`180, 200, 220, 240, 260`) y los valores instantáneos.
   - Verifica que se mantenga el cálculo de promedio, desbalance trifásico y estados normativos.
