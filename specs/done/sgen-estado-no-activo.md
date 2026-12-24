# SPEC: Gestión de Instalaciones y Usuarios sin SGEn Activo

**Estado:** terminada

> **Documento:** `specs/done/sgen-estado-no-activo.md`  
> **Estado al escribirla:** `aprobado`  
> **Módulos involucrados:**
>
> - `src/core/types/sgeDocs.ts`
> - `src/features/telemetria/components/SgeEmptyStateCard.vue`
> - `src/features/telemetria/components/SgeDocumentationModal.vue`
> - `src/features/telemetria/services/sgeService.ts`
> - `tests/unit/sgeDocsDomain.test.ts`
> - `tests/component/SgeDocumentationModal.spec.ts`

---

## 1. Contexto y Objetivos

En instalaciones que no cuentan con un Sistema de Gestión de la Energía (SGEn ISO 50001) configurado o activo:

1. El modal del SGE no debe quedar vacío ni roto.
2. Se debe mostrar un `EmptyState` pedagógico e instructivo (`SgeEmptyStateCard.vue`).
3. Se proporcionan **Buenas Prácticas Universales de Eficiencia Energética** y los **Criterios Normativos ENRE** transversales a toda industria.
4. Se provee un botón de contacto (CTA) para solicitar la caracterización energética con DataMaq.

---

## 2. Requisitos Funcionales y Técnicos

### 2.1 Modelo de Dominio y Tipos (`src/core/types/sgeDocs.ts`)

- Tipo `SgeEstadoInstalacion`:
  ```ts
  export interface SgeEstadoInstalacion {
    tieneSgenActivo: boolean
    articulos: SgeDocArticle[]
    mensajeEstado?: string
  }
  ```
- Función utilitaria pura `evaluarEstadoSgen(articulos: SgeDocArticle[]): SgeEstadoInstalacion`
  - Si los artículos contienen procedimientos o políticas específicas de una planta (ej. 'sge-op-01', 'sge-pol-01'), `tieneSgenActivo = true`.
  - Si el listado de artículos está vacío o no tiene procedimientos operativos, `tieneSgenActivo = false`.
- Constante `PAUTAS_UNIVERSALES_EFICIENCIA: SgeDocArticle[]` para proveer consejos de ahorro transversales (aire comprimido, motores en vacío, factor de potencia).

### 2.2 Componente UI de Estado No Activo (`SgeEmptyStateCard.vue`)

- Banner con badge descriptivo: `"Telemetría Estándar (SGEn no configurado)"`.
- Explicación de los beneficios de implementar un SGEn formal bajo ISO 50001.
- Tarjeta de buenas prácticas universales recomendadas.
- Botón CTA: `"Solicitar Asesoramiento SGEn ISO 50001"` que abre el cliente de correo o enlace de contacto con DataMaq.

### 2.3 Modal Adaptativo (`SgeDocumentationModal.vue`)

- Si `tieneSgenActivo === false`, en la pestaña "Mi Rol" se muestra `SgeEmptyStateCard.vue` junto con las pautas universales.
- Las pestañas de **Criterios Normativos & ENRE** y **Procedimientos** se mantienen funcionales.

---

## 3. Matriz de Pruebas (TDD)

### 3.1 Tests de Dominio (`tests/unit/sgeDocsDomain.test.ts`)

1. `evaluarEstadoSgen` retorna `tieneSgenActivo: true` cuando existen artículos con procedimientos ISO 50001.
2. `evaluarEstadoSgen` retorna `tieneSgenActivo: false` y provee `PAUTAS_UNIVERSALES_EFICIENCIA` cuando la lista está vacía.

### 3.2 Tests de Componente (`tests/component/SgeDocumentationModal.spec.ts`)

1. Renderiza `SgeEmptyStateCard` cuando no hay artículos de SGEn activos.
2. Permite interactuar con el botón CTA de solicitud de asesoramiento.
