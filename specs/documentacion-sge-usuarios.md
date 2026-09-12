# SPEC: Sistema de Gestión de la Energía (SGE) ISO 50001 por Rol de Usuario

> **Documento:** `specs/documentacion-sge-usuarios.md`  
> **Estado:** Implementado (histórico) — ver `CHANGELOG.md` [1.9.0]  
> **Módulos involucrados:**
>
> - `scripts/procesar_sge_docs.py` (Script local $0 tokens para procesar planilla/docs ISO 50001)
> - `scripts/consultar_sge.py` (CLI local de consulta y filtrado quirúrgico a $0 tokens)
> - `docs/delegaciones-backend.md` (Contrato de delegación formal para `GET /api/v1/sge/documentacion`)
> - `src/core/types/sgeDocs.ts` (Modelado y contratos TypeScript / Zod)
> - `src/core/constants/sgeDefaultCatalogo.ts` (Catálogo local estructurado y fallback resiliente)
> - `src/features/telemetria/services/sgeService.ts` (Servicio cliente con fallback offline/local)
> - `src/features/telemetria/components/SgeDocumentationModal.vue` (Modal interactivo por rol con WCAG 2.1 AA)
> - `src/features/telemetria/components/SgeRoleGuideCard.vue` (Ficha resumida de responsabilidades y acciones)
> - `src/features/telemetria/components/SgeEmptyStateCard.vue` (Estado vacío accesible cuando no hay guías para el rol activo)
> - `src/features/telemetria/views/DashboardView.vue` (Disparador accesible en cabecera)
> - `tests/unit/sgeDocsDomain.spec.ts` (Pruebas unitarias de dominio y filtrado por rol)
> - `tests/component/SgeDocumentationModal.spec.ts` (Pruebas de componente UI y accesibilidad)

---

## 1. Contexto y Objetivos

La organización cliente implementa la norma **ISO 50001:2018** (Sistema de Gestión de la Energía —
SGE) para el uso racional de la energía eléctrica y térmica.

El objetivo de esta especificación es integrar el centro de documentación y guías operativas en la
plataforma `app-datamaq`, adaptando el contenido dinámicamente al perfil de cada usuario
(`operador`, `mantenimiento`, `ingeniero`, `administrador` / `auditor`).

Siguiendo el principio de **Trabajo Pesado en Hardware Local ($0 Tokens)** y el paradigma **Thin
Client / Resilient Frontend**:

1. Se procesan los documentos fuente (planilla ISO 50001 y carpetas de guías) en la CPU local
   mediante scripts en Python.
2. Se genera un catálogo tipado estático ultracompacto, con lenguaje genérico ISO 50001 (sin datos
   identificatorios de ninguna organización cliente), que funciona inmediatamente sin dependencias
   externas.
3. Se formaliza el contrato de delegación backend en `docs/delegaciones-backend.md` para que,
   cuando el backend implemente `GET /api/v1/sge/documentacion`, la SPA lo consuma de forma
   transparente manteniendo el catálogo local como fallback resiliente.

---

## 2. Requisitos Funcionales y Técnicos

### 2.1 Procesamiento Local ($0 Tokens) e Ingesta

- **Script `scripts/procesar_sge_docs.py`:**
  - Lee la planilla y carpetas de guías fuente (fuera de control de versiones, o en `docs/` sin
    exponer datos de clientes reales).
  - Extrae: Política energética, Usos Significativos de la Energía (USE / SEU), Objetivos y Metas,
    Matriz de Roles y Responsabilidades, Procedimientos Operativos.
  - Genera `src/core/constants/sgeDefaultCatalogo.ts` validado con tipos TypeScript, en lenguaje
    genérico ISO 50001.
- **Script `scripts/consultar_sge.py`:**
  - Permite consultas quirúrgicas desde terminal:
    `python3 scripts/consultar_sge.py --rol operador --tema "compresores"`
  - Cero consumo de tokens de API.

### 2.2 Delegación Backend y Resiliencia en Cliente

- **Documentación en `docs/delegaciones-backend.md`:**
  - Especificación formal del endpoint `GET /api/v1/sge/documentacion?rol={rol}`.
  - Esquema del DTO de respuesta con códigos HTTP 200, 401, 500.
- **Servicio Frontend (`src/features/telemetria/services/sgeService.ts`):**
  - Intenta consultar la API si está disponible.
  - Si el endpoint responde 404/500 o la red no está disponible, conmuta silenciosamente al
    catálogo local `sgeDefaultCatalogo.ts` garantizando servicio 100% ininterrumpido.

### 2.3 Modelo de Dominio y Tipos (`src/core/types/sgeDocs.ts`)

- Tipos principales:
  - `SgeRoleLevel`: `'operador' | 'mantenimiento' | 'ingeniero' | 'administrador' | 'auditor'`
  - `SgeDocCategory`: `'politica' | 'operacion' | 'mantenimiento' | 'normativa_enre' | 'metas_enpi'`
  - `SgeDocArticle`: `{ id, titulo, categoria, rolesPermitidos, resumen, puntosClave, accionesInmediatas, referenciaIso, documentoUrl? }`
- Función pura: `obtenerGuiasPorRol(rol: string, articulos: SgeDocArticle[]): SgeDocArticle[]`
  - Incluye fallback a rol genérico si el usuario no tiene rol asignado o es invitado.
  - Si no hay guías para el rol resultante, la UI muestra `SgeEmptyStateCard.vue` en vez de una
    lista vacía silenciosa.

### 2.4 Interfaz de Usuario y Accesibilidad (`SgeDocumentationModal.vue`)

- **Modal accesible (WCAG 2.1 AA):** `role="dialog"`, `aria-modal="true"`, focus trap y tecla `Escape`.
- **Estructura de pestañas:**
  1. **Mi Rol en la ISO 50001:** Muestra las obligaciones directas, acciones inmediatas y buenas
     prácticas según el rol de la sesión activa (`authStore.usuario.rol`).
  2. **Procedimientos Operativos & USEs:** Procedimientos de arranque/parada de cargas pesadas
     (rotativas, compresores, calderas) para evitar picos de demanda.
  3. **Criterios Normativos & Tarifarios:** Reglas ENRE ($\cos\varphi \ge 0.95$, desbalances
     $VUR \le 2\%$) y su impacto en penalizaciones.
  4. **Metas y Política Energética:** Compromisos generales de la organización en la ISO 50001.
- **Integración en `DashboardView.vue`:**
  - Botón accesible `btn-abrir-sge-docs` en la cabecera junto a las acciones globales.

---

## 3. Matriz de Pruebas (TDD)

### 3.1 Tests de Dominio y Scripts (`tests/unit/sgeDocsDomain.spec.ts`)

- Validación de que `obtenerGuiasPorRol('operador')` retorna instrucciones de piso de planta y paradas operativas.
- Validación de que `obtenerGuiasPorRol('mantenimiento')` incluye rutinas de inspección, bancos de capacitores y tableros.
- Validación de que `obtenerGuiasPorRol('ingeniero')` incluye análisis de calidad, THD, $VUR$ y $Q_c$.
- Validación de que `obtenerGuiasPorRol('administrador')` contiene visión de costos, contratos y auditoría.
- Validación de fallback para roles no reconocidos.

### 3.2 Tests de Componentes (`tests/component/SgeDocumentationModal.spec.ts`)

- Apertura y cierre por props, botón `btn-cerrar-sge-docs`, backdrop y tecla `Escape`.
- Cambio reactivo entre pestañas temáticas.
- Indicador visual del rol activo del usuario.
- Renderizado correcto de tarjetas de guía rápida (`SgeRoleGuideCard.vue`).
- Renderizado de `SgeEmptyStateCard.vue` cuando el rol activo no tiene guías asignadas.

### 3.3 Tests de Integración en Dashboard (`tests/component/DashboardView.spec.ts`)

- Existencia del botón `btn-abrir-sge-docs`.
- Verificación del cambio de estado `abierto = true` al hacer clic en el botón.

---

## 4. Guantelete de Verificación y Criterios de Aceptación

1. `npm run test:unit` al 100% verde (cobertura sin regresiones).
2. `npx vue-tsc --noEmit` sin errores de tipado TypeScript.
3. `node test_architecture.mjs` validando Clean Architecture y capas de la SPA.
4. `npm run lint` / `npm run format` ejecutados.
5. Verificación de diseño responsive (desktop y mobile).

---

## 5. Nota histórica (2026-09-12)

El catálogo local (`sgePlanta EjemploCatalogo.ts`, hoy `sgeDefaultCatalogo.ts`) y este spec se escribieron
originalmente a partir de la documentación ISO 50001 de un cliente específico (nombre y PDF de
diagnóstico energético reales). En v1.9.0 se genericizó el contenido a lenguaje ISO 50001 neutro
(sin nombre de cliente ni datos de su industria) y se removió el link visible al PDF confidencial de
la UI — **sin borrar el archivo físico**, que permanece en `docs/sge_planta-ejemplo/` por trazabilidad
interna. Este spec se reescribió en la misma tanda para no describir contenido, rutas de archivo ni
`Estado` que ya no correspondían con la implementación real.
