# Spec: Auditoría UX/UI — Opción A (Renombrar Rutas)

**Estado:** terminada

**Decisión:** `decisions/2026-10-06_uxui-opcion-a-renombrar-rutas-aprobada.md` (repo padre)

**Basado en:** `decisions/2026-10-05_uxui-cargas-brief-ejecutivo.md` (repo padre) + análisis UX 2026-10-06

---

## 1. Objetivo y Contexto (Padre)

**Problema:** Confusión de modelo mental del usuario. Frontend expone dos rutas aparentemente sinónimas:

- `/cargas` → Análisis automático/ML (máquinas inferidas)
- `/maquinas` → Registro manual de activos reales (máquinas auditadas)

Usuario piensa: "¿Cuál es la diferencia? ¿No son lo mismo?"

**Solución:** Renombrar conceptualmente (Opción A) para reflejar la realidad:

- `/cargas` → `/plantas/:id/analisis-cargas` (análisis automático)
- `/maquinas` → `/plantas/:id/maquinas` (activos auditados)

**Copys sincronizadas:**

- "Cargas" → "**Desglose de Consumo**" (análisis ML, fragmentos inferidos)
- "Máquinas" → "**Máquinas Registradas**" (activos auditados, reales)

**Justificación UX:** Nielsen Heuristic #2 (Match System ↔ Real World), prevención de errores, escalabilidad futura.

**Esfuerzo:** 2 sprints (refactor app-datamaq, no backend)

---

## 2. Dominio & Puertos (Hija: app-datamaq-6a)

### Entidades de Dominio

- **Ruta/Nombre:** Identidad conceptual de una página (qué pregunta responde)
- **Label/Etiqueta:** Texto visible en UI que comunica el propósito (menú, títulos)
- **Contrato de Ruta:** Path en la URL + nombre de ruta en Vue Router (ej. `cargas-planta`)

### Cambios en el Dominio

1. **Concepto "Cargas"** se divide ahora en dos contextos:
   - **Análisis ML automático:** `/plantas/:id/analisis-cargas` (nombre: `cargas-planta-analisis`)
   - **Activos auditados:** `/plantas/:id/maquinas` (nombre: `maquinas`)
2. **Labels:**
   - "Cargas" (ambiguo, puede significar análisis o máquinas) → "Desglose de Consumo" (ML, análisis)
   - "Máquinas" (sin aclaración) → "Máquinas Registradas" (auditadas, reales)
3. **Puertos Afectados:**
   - `src/app/router/index.ts`: definición de rutas nuevo/actualizada
   - `src/app/App.vue`: array `enlacesNav` con labels
   - `src/app/views/ResolverRutaLegadaPage.vue`: mapeo `destino: 'cargas'` → `'analisis-cargas'`
   - `src/features/telemetria/composables/useSeleccionTelemetria.ts`: referencias a ruta antigua

### Servicios/Stores (Sin Cambios Internos)

- `useCargasStore()`: lógica de datos idéntica
- `useMaquinasStore()`: lógica de datos idéntica
- `useSeleccionTelemetria()`: props de ruta actualizados, lógica intacta

---

## 3. Casos de Uso & DTOs (Hija)

### UC1: Navegar a Análisis de Cargas (Desglose de Consumo)

```
Precondición: Usuario autenticado, en planta activa
1. Usuario ve menú lateral con "Desglose de Consumo" (era "Cargas")
2. Click → navegación a `/plantas/{plantaId}/analisis-cargas`
3. Router resuelve: nombre=`cargas-planta`, component=CargasPage
4. CargasPage monta, carga datos de useCargasStore()
5. Resultado: Página de análisis ML visible
```

**DTOs:** Ninguno nuevo. Usa `cargasStore.listarCargas()` (idem).

### UC2: Compatibilidad Legacy — Link Antiguo `/cargas`

```
Precondición: Usuario tiene bookmark antiguo: /cargas
1. Navega a /cargas
2. Router → ResolverRutaLegadaPage con destino:'cargas'
3. ResolverRuta averigua plantaActiva, redirige a `/plantas/{actual}/analisis-cargas`
4. Idem UC1
```

**DTOs:** Ninguno nuevo.

### UC3: Navegar a Máquinas Registradas

```
Precondición: Usuario autenticado
1. Usuario ve menú lateral con "Máquinas Registradas" (era "Máquinas")
2. Click → navegación a `/maquinas` (entrada sin planta)
3. Router → ResolverRutaLegadaPage con destino:'maquinas'
4. ResolverRuta redirige a `/plantas/{plantaActual}/maquinas`
5. Router resuelve: nombre=`maquinas`, component=MaquinasPage
6. MaquinasPage monta, carga datos de useMaquinasStore()
7. Resultado: Página de máquinas registradas visible
```

**DTOs:** Ninguno nuevo. Usa `maquinasStore.listarMaquinas()` (idem).

### Props/Eventos Afectados

- **App.vue `enlacesNav` array:**
  - Entrada para "Desglose de Consumo": `to: '/plantas/{id}/analisis-cargas'`, `rutas: ['cargas-planta-analisis', 'cargas-dispositivo-analisis']`
  - Entrada para "Máquinas Registradas": `to: '/maquinas'`, `rutas: ['maquinas']`
- **CargasPage.vue / AnalisisCargasPage.vue:** No cambios de props/emits
- **MaquinasPage.vue:** No cambios de props/emits

---

## 4. Matriz de Pruebas (Hija)

| #   | Caso                                                         | Precondición                             | Acción                               | Resultado Esperado                                       | Tipo      |
| --- | ------------------------------------------------------------ | ---------------------------------------- | ------------------------------------ | -------------------------------------------------------- | --------- |
| T1  | Router: ruta nueva `/plantas/:id/analisis-cargas` existe     | Router definido                          | Resolver ruta                        | Nombre `cargas-planta`, component CargasPage             | Unit      |
| T2  | Link activo "Desglose de Consumo"                            | En Dashboard                             | Ver menú                             | Etiqueta actualizada, `to` correcto                      | Unit      |
| T3  | Navegación: click "Desglose" sin planta explícita            | En menú móvil                            | Click                                | Redirige a `/plantas/{actual}/analisis-cargas`           | Unit      |
| T4  | CargasPage carga en ruta nueva                               | Montar en `/plantas/:id/analisis-cargas` | onMounted                            | useCargasStore().cargarTodo() llamado                    | Component |
| T5  | Router: alias legacy `/cargas` → nuevo path                  | Ruta antigua visitada                    | ResolverRutaLegadaPage               | Redirige a `/plantas/{actual}/analisis-cargas`           | Unit      |
| T6  | Router: ruta nueva `/plantas/:id/maquinas` existe            | Router definido                          | Resolver ruta                        | Nombre `maquinas`, component MaquinasPage                | Unit      |
| T7  | Link activo "Máquinas Registradas"                           | En Dashboard                             | Ver menú                             | Etiqueta actualizada a "Máquinas Registradas"            | Unit      |
| T8  | Navegación: click "Máquinas Registradas" sin planta          | En menú móvil                            | Click                                | Redirige a `/plantas/{actual}/maquinas`                  | Unit      |
| T9  | MaquinasPage carga en ruta                                   | Montar en `/plantas/:id/maquinas`        | onMounted                            | useMaquinasStore().listarMaquinas() llamado              | Component |
| T10 | useSeleccionTelemetria: detecta `cargas-planta` → nueva ruta | En CargasPage                            | Evaluar composable                   | `estaEnCargas()` detecta nombre `cargas-planta-analisis` | Unit      |
| T11 | E2E: flujo análisis completo                                 | Login, planta elegida                    | Nav → "Desglose" → cargar datos      | Sin errores console, datos visibles, activo en menú      | E2E       |
| T12 | E2E: flujo máquinas completo                                 | Login, planta elegida                    | Nav → "Máquinas Reg." → cargar datos | Sin errores console, datos visibles, activo en menú      | E2E       |
| T13 | Regresión: tests viejos con `/cargas`                        | Suite existente                          | Ejecutar                             | Todos pasan (alias legacy activo)                        | Unit      |
| T14 | Lint: grep "Cargas"/Máquinas"` en menú                       | src/app/App.vue                          | Búsqueda                             | Cero ocurrencias en etiquetas de menú                    | Lint      |

---

## 5. Criterios del Gauntlet (Hija)

### Cobertura Mínima

- **Tests:** 1200+ tests verdes (incluyen T1-T14 nuevos + suite heredada)
- **ESLint:** 0 errores
- **vue-tsc:** 0 errores de tipo
- **Prettier --check:** 100%
- **test:architecture:** OK (FSD strictness)
- **Build:** Tamaño gzip ±0.5% respecto a HEAD
- **E2E Playwright:** 100% de flujos (legacy + nuevos)

### Puntos de Control Específicos

1. ✅ **Router:** Ambas rutas nuevas (`analisis-cargas`, `maquinas`) funcionan
2. ✅ **Alias legacy:** `/cargas` redirige correctamente a `/plantas/{id}/analisis-cargas`
3. ✅ **Labels sincronizados:** "Desglose de Consumo" + "Máquinas Registradas" en menú + páginas (nunca aparece "Cargas" fuera de contextos de interno de cargas, ej. "Cargas Inferidas")
4. ✅ **Componentes:** Si renombrado CargasPage → AnalisisCargasPage, todos los imports actualizados
5. ✅ **Stores/Composables:** No regresión en `useCargasStore()`, `useMaquinasStore()`, `useSeleccionTelemetria()`
6. ✅ **No hardcoding:** Todos los labels centralizados en `enlacesNav` o constantes
7. ✅ **Commits atómicos:** Router | Labels | Renombrados | Tests (Conventional Commits español)

### Fallidas Esperadas

- Ninguna. Cambios son puramente de navegación, sin lógica de dominio.

---

## Alcance Detallado (Padre)

### Cambios de Rutas

| Vieja                 | Nueva                                     | Contexto                        |
| --------------------- | ----------------------------------------- | ------------------------------- |
| `/plantas/:id/cargas` | `/plantas/:id/analisis-cargas`            | Página análisis automático (ML) |
| `/cargas` (alias)     | Redirect a `/plantas/:id/analisis-cargas` | Legacy support                  |
| `/maquinas`           | `/plantas/:id/maquinas`                   | Página activos registrados      |

### Copys y Labels

| Ubicación             | Viejo              | Nuevo                  | Nota                                           |
| --------------------- | ------------------ | ---------------------- | ---------------------------------------------- |
| Menú nav / Header     | "Cargas"           | "Desglose de Consumo"  | Cuando apunta a `/plantas/:id/analisis-cargas` |
| Menú nav / Header     | "Máquinas"         | "Máquinas Registradas" | Cuando apunta a `/plantas/:id/maquinas`        |
| Page title (análisis) | "Cargas"           | "Desglose de Consumo"  | En vista `/analisis-cargas`                    |
| Page title (activos)  | "Máquinas"         | "Máquinas Registradas" | En vista `/maquinas`                           |
| Badge/Card (análisis) | "Cargas Inferidas" | "Cargas Inferidas"     | Sin cambio (es término correcto)               |
| Badge/Card (activos)  | "Máquinas"         | "Máquinas Registradas" | Aclarador                                      |

### Componentes/Vistas Afectados

**Impactadas (requieren refactor):**

- `src/app/views/DashboardView.vue` — Menú lateral + navegación
- `src/app/views/ResolverRutaLegadaPage.vue` — Alias de rutas legacy
- `src/app/router/index.ts` — Definición de rutas
- `src/shared/config/menu.ts` (si existe) — Labels de menú

**Potencialmente afectadas (revisar):**

- `src/features/cargas/views/CargasPage.vue` — Cambiar a `AnalisisCargasPage.vue`?
- `src/features/cargas/` → `src/features/analisis-cargas/` (opcional: depende de FSD strictness)
- `src/features/maquinas/views/MaquinasPage.vue` — Revisar labels
- Todos los servicios/stores que referencien rutas viejas

### Alcance EXCLUIDO (no tocar)

- ❌ Backend API (`datamaq-telemetry`) — sin cambios
- ❌ DTOs/contratos — sin cambios
- ❌ Base de datos — sin cambios
- ❌ Tests de negocio (domain logic) — ya están pasando

### Tests Requeridos

**Matriz de cobertura:**

- Navegación: links viejos redirigen a nuevas rutas ✅
- Guards: acceso validado a `/plantas/:id/analisis-cargas` ✅
- Guards: acceso validado a `/plantas/:id/maquinas` ✅
- Alias legacy: `/cargas` → `/plantas/:id/analisis-cargas` ✅
- Copy: labels actualizados en nav + pages ✅
- E2E Playwright: flujo completo usuario (nav → click → cargar vista) ✅
- Componentes: selectors y props actualizados ✅

**Cobertura mínima:** 1200+ tests, gauntlet verde

---

## Verificación Cruzada Final (Padre)

A completar al cierre:

- [ ] Rutas nuevas activas en todas las vistas
- [ ] Copy sincronizada (nunca "Cargas" donde debería ser "Desglose de Consumo")
- [ ] Links legacy funcionan
- [ ] Gauntlet 1200+ tests verde
- [ ] E2E Playwright pasando
- [ ] Commits atómicos (Conventional Commits español)

---

**Traspasada a hija:** sí · **Bloque cerrado:** no
