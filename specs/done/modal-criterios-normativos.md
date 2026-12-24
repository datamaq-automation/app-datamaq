# SPEC: Modal de Criterios y Normativas Electrotécnicas

**Estado:** terminada

> **Documento:** `specs/done/modal-criterios-normativos.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/components/NormativeCriteriaModal.vue`
> - `src/features/telemetria/views/DashboardView.vue`
> - `tests/component/NormativeCriteriaModal.spec.ts`
> - `tests/component/DashboardView.spec.ts`

---

## 1. Requisitos Funcionales

1. **Componente `NormativeCriteriaModal.vue`:**
   - Props: `abierto: boolean` (controlado por v-model o evento `cerrar`).
   - Emite: `cerrar` al hacer clic en el botón de cerrar (`data-test="btn-cerrar-modal"`), al hacer clic en el backdrop (`data-test="modal-backdrop"`) o al presionar la tecla `Escape`.
   - Accesibilidad: Diálogo modal con `role="dialog"`, `aria-modal="true"`, `aria-labelledby="modal-criterios-titulo"`.
   - Contenido de 4 fichas normativas claras:
     1. **Factor de Potencia ($\cos\varphi$):** Límite ENRE $\ge 0.95$, recargos por reactiva inductiva y capacitiva.
     2. **Tensión de Suministro ($V$):** Banda contractual $198\,\text{V} - 242\,\text{V}$ ($\pm 10\%$), disparo crítico $< 190\,\text{V}$ y $> 248\,\text{V}$.
     3. **Desbalance de Tensiones ($VUR$):** Umbral normativo $\le 2.0\%$ (NEMA MG-1 / IEC 61000), crítico $> 3.0\%$.
     4. **Código de Conductores:** Norma IRAM 2183 ($R$: Marrón, $S$: Negro, $T$: Rojo, $N$: Celeste, $3\Phi$: Naranja).
   - Enlace externo al pie (`data-test="link-web-normativas"`): Enlace a la guía completa en el sitio público (`https://datamaq.com.ar/normativas`).

2. **Integración en `DashboardView.vue`:**
   - Botón visible y accesible en la barra superior o cabecera del Dashboard (`data-test="btn-abrir-normativas"`): `"📚 Criterios Normativos"`.
   - Al hacer clic en el botón, abre `NormativeCriteriaModal`.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/NormativeCriteriaModal.spec.ts`:
   - No renderiza cuando `abierto: false`.
   - Renderiza cuando `abierto: true` con las 4 secciones normativas (Factor de Potencia, Tensión, Desbalance, Conductores).
   - Emite evento `cerrar` al presionar el botón cerrar o tecla Escape o click en backdrop.
   - Contiene el link externo a la web pública.
2. `tests/component/DashboardView.spec.ts`:
   - Botón `btn-abrir-normativas` existe y al hacer click abre el modal.
