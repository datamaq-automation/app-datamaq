# SPEC: Escala de Voltímetros (180 V a 260 V) (`VoltageGaugesCard`)

**Estado:** terminada

> **Documento:** `specs/done/escala-reloj-voltimetro.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/components/VoltageGaugesCard.vue`

---

## 1. Requisitos Funcionales

1. **Rango de Escala Simétrica:**
   - La escala de los 3 relojes voltímetros debe abarcar desde $180\text{ V}$ (`MIN_V = 180`) hasta $260\text{ V}$ (`MAX_V = 260`).
   - El punto central de la escala sigue siendo $220\text{ V}$ ($220 - 180 = 40\text{ V}$, $260 - 220 = 40\text{ V}$).

2. **Marcas del Dial:**
   - Marcas principales (con números): `[180, 200, 220, 240, 260]` (cada $20\text{ V}$).
   - Marcas secundarias intermedias (cada $5\text{ V}$): `[185, 190, 195, 205, 210, 215, 225, 230, 235, 245, 250, 255]`.

3. **Franjas Normativas ENRE / Crítico:**
   - Peligro bajo: $180\text{ V}$ a $190\text{ V}$ (`UMBRAL_CRITICO_BAJO`).
   - Advertencia bajo: $190\text{ V}$ a $198\text{ V}$ (`UMBRAL_ENRE_MIN`).
   - Óptimo: $198\text{ V}$ a $242\text{ V}$ (`UMBRAL_ENRE_MAX`).
   - Advertencia alto: $242\text{ V}$ a $248\text{ V}$ (`UMBRAL_CRITICO_ALTO`).
   - Peligro alto: $248\text{ V}$ a $260\text{ V}$ (`MAX_V`).

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/VoltageGaugesCard.spec.ts`:
   - Verifica que las marcas del dial incluyan `180`, `200`, `220`, `240`, `260` y no contengan `160` ni `280`.

---

## 3. Degradé Continuo del Arco (evolución posterior)

> Fusionado desde `degrade-relojes-voltaje.md` (en el historial de git, commit `0f48f48`; mismo componente, ahora consolidado
> en una sola spec).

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

### 3.1 Matriz de Pruebas (TDD)

1. `tests/component/VoltageGaugesCard.spec.ts`:
   - Verifica que se rendericen los gradientes SVG (`<linearGradient>`) en el `<defs>` para cada fase.
   - Verifica que el dial contenga los arcos con las referencias a los gradientes y el arco central óptimo.
   - Verifica que se preserven las marcas de escala (`180, 200, 220, 240, 260`) y los valores instantáneos.
   - Verifica que se mantenga el cálculo de promedio, desbalance trifásico y estados normativos.
