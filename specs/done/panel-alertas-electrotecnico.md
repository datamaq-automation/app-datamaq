# SPEC: Rediseño Electrotécnico del Panel de Alertas (`AlertsPanel.vue`)

**Estado:** terminada · reemplazada por el buzón de notificaciones (`src/app/components/AppBuzonNotificaciones.vue`). `AlertsPanel.vue` quedó sin uso.

> **Documento:** `specs/done/panel-alertas-electrotecnico.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos:**
>
> - `src/core/schemas/alerta.ts`
> - `src/core/types/alerta.ts`
> - `src/features/telemetria/components/AlertsPanel.vue`
> - `tests/component/AlertsPanel.spec.ts`

---

## 1. Requisitos Funcionales y de Diseño UI/UX

1. **Cabecera con Contadores y Filtro de Estado:**
   - Contador dinámico en la cabecera:
     - `[data-test="contador-criticas"]`: Cantidad de alertas críticas abiertas (rojo).
     - `[data-test="contador-advertencias"]`: Cantidad de advertencias abiertas (amarillo).
     - `[data-test="contador-normal"]`: Badge verde `"Sistema Normal"` si no hay alertas abiertas.
   - Pestañas de filtrado de estado:
     - **Activas (por defecto):** `data-test="tab-activas"`. Solo muestra alertas abiertas (`!esta_resuelta`).
     - **Resueltas:** `data-test="tab-resueltas"`. Solo muestra alertas cerradas (`esta_resuelta`).
     - **Todas:** `data-test="tab-todas"`. Muestra el conjunto completo.

2. **Categorización Electrotécnica de la Fila de Alerta:**
   - **Badge de Severidad:**
     - Crítica (`critical`, `critica`, `alta`): `bg-dm-danger/20 text-dm-danger border-dm-danger/40`.
     - Advertencia (`warning`, `advertencia`, `media`): `bg-dm-warning/20 text-dm-warning border-dm-warning/40`.
     - Info / Baja: `bg-dm-text-muted/20 text-dm-text-muted`.
   - **Badge de Conductor / Fase Cromático:**
     - Si la alerta involucra una fase específica (extraída de campo `fase` o del texto/tipo):
       - Fase R: `R` en marrón chocolate (`bg-dm-fase-r/20 text-[#d97706] border-dm-fase-r/40`).
       - Fase S: `S` en grafito (`bg-neutral-800 text-neutral-200 border-neutral-600`).
       - Fase T: `T` en rojo (`bg-red-500/20 text-red-400 border-red-500/40`).
       - Fase N: `N` en celeste (`bg-sky-500/20 text-sky-400 border-sky-500/40`).
       - Total Trifásico: `3Φ` en naranja DataMaq (`bg-dm-primary/15 text-dm-primary border-dm-primary/40`).
   - **Tipo de Alerta Formateado:** Traducción a texto técnico en mayúsculas (ej. `SUBTENSIÓN`, `DESBALANCE 3Φ`, `FACTOR POTENCIA`, `SOBRECARGA`).
   - **Timestamp:** Formato legible de fecha y hora (`disparada_en`).
   - **Botón Resolver:**
     - Solo visible en alertas no resueltas con `data-test="boton-resolver-{id}"` o `button`.
     - Al pulsar, emite `@resolver(id)`.
   - **Badge Resuelta:**
     - Si la alerta está resuelta, muestra `<span data-test="badge-resuelta">Resuelta</span>` en color verde.

---

## 2. Matriz de Pruebas (TDD)

1. `tests/component/AlertsPanel.spec.ts`:
   - Sin alertas: muestra badge `"Sistema Normal"` y texto `"Sin alertas activas"`.
   - Con alertas abiertas críticas y advertencias:
     - Muestra los contadores correspondientes (`[data-test="contador-criticas"]`, `[data-test="contador-advertencias"]`).
     - Renderiza las filas con el badge cromático de fase y severidad.
   - Filtrado por pestañas:
     - Pestaña Activas: oculta alertas resueltas.
     - Clic en pestaña Resueltas (`[data-test="tab-resueltas"]`): muestra solo alertas resueltas y oculta las abiertas.
     - Clic en pestaña Todas (`[data-test="tab-todas"]`): muestra ambas.
   - Resolución de alerta:
     - Al hacer clic en el botón Resolver, emite `resolver` con el `id` correspondiente.
