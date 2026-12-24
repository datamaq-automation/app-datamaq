# SPEC: Fecha y Hora en Tarjeta de Última Lectura (`LatestReadingCard`)

**Estado:** terminada · reemplazada por `specs/ui-por-rol.md`.

> **Documento:** `specs/done/fecha-ultima-lectura.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/features/telemetria/components/LatestReadingCard.vue`

---

## 1. Requisitos Funcionales

1. **Visualización de Fecha y Hora:**
   - La tarjeta `LatestReadingCard.vue` debe incluir en su cabecera un elemento con atributo `data-test="fecha-lectura"` que presente la fecha y hora de la última medición (`props.instantanea.registrado_en`).
   - Cuando `props.instantanea` o `props.instantanea.registrado_en` sea nulo, debe mostrar `'—'`.
   - Cuando exista fecha válida, debe mostrar la fecha/hora formateada mediante `formatearFecha`.

2. **Diseño y Accesibilidad:**
   - Encabezado con contenedor flexible (`flex flex-wrap items-center justify-between gap-2`).
   - Pastilla discreta con icono SVG accesible (`aria-hidden="true"`) y `title="Fecha y hora de la última lectura registrada"`.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/LatestReadingCard.spec.ts`:
   - Verifica que con datos nulos (`instantanea: null`), el selector `[data-test="fecha-lectura"]` muestre `'—'`.
   - Verifica que con lectura válida (`lecturaInstantanea`), el selector `[data-test="fecha-lectura"]` contenga la fecha y hora formateada (no `'—'`).
