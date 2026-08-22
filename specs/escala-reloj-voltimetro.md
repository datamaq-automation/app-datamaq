# SPEC: Escala de Voltímetros (180 V a 260 V) (`VoltageGaugesCard`)

> **Documento:** `specs/escala-reloj-voltimetro.md`  
> **Estado:** `aprobado`  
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
