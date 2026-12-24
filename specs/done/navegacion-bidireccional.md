# SPEC — Navegación bidireccional sitio ⇄ app

**Estado:** terminada

> **Documento:** `specs/done/navegacion-bidireccional.md`
> **Versión:** `1.0.0`
> **Estado al escribirla:** `aprobado`
> **Fecha:** `2026-08-18`
> **Autor:** DataMaq — Agustín Bustos (CEO)
> **Referencia:** `spec.md` §3.1 FR-08, §4.3 A, §4.4 Regla 6, §5.5

---

## 1. Objetivo y Contexto

La topología de dominios es:

- `datamaq.com.ar` → `www-datamaq` (FastAPI + Jinja2, sitio institucional SEO).
- `app.datamaq.com.ar` → `app-datamaq` (SPA Vue/Vite, telemetría).

**Asimetría detectada (auditoría H-01/H-02):** el sitio institucional enlaza a la SPA en tres
puntos (CTA "Ver demo en vivo", navbar "Ir a la App", redirect 301 `GET /monitoreo`), pero la
SPA **no ofrece ningún camino de retorno** al sitio: el logo "DataMaq" apunta a `/` (dashboard
interno) y la pantalla pública `/login` carece de vínculo institucional. El usuario autenticado
queda atrapado en la SPA.

**Objetivo:** cerrar el ciclo bidireccional agregando puntos de retorno en la SPA, sin modificar
archivos de `www-datamaq`.

**Decisiones aprobadas:**

- El logo/brand del header enlaza a `SITIO_URL` (misma pestaña, sin `target="_blank"`).
- En `/login` (público, sin header) se agrega un enlace de retorno al sitio.
- La URL vive en la constante pública `SITIO_URL` de `shared/config/constants.ts` (marca, no `VITE_*`).
- Misma pestaña para todos los enlaces (convención estándar de marca).

**No-objetivos (fuera de alcance):**

- El footer mínimo **no** incorpora enlace al sitio institucional.
- No se usan `target="_blank"` ni `rel="noopener"`.
- No se modifican archivos de `www-datamaq`; la coordinación con ese repo es referencial (§6).

---

## 2. Dominio & Contratos

### 2.1. Constante de marca (`shared/config/constants.ts`)

| Constante   | Valor                      | Observación                                                                  |
| :---------- | :------------------------- | :--------------------------------------------------------------------------- |
| `SITIO_URL` | `'https://datamaq.com.ar'` | Sitio institucional. Marca, no infraestructura de entorno → no usa `VITE_*`. |

Regla de arquitectura (spec.md §4.4 Regla 6): la URL nunca se hardcodea en componentes `.vue`;
siempre se importa desde `@/shared/config/constants`.

### 2.2. Contratos de presentación

| Punto de retorno      | Archivo                                 | Condición de render                                | Comportamiento                                                                                         |
| :-------------------- | :-------------------------------------- | :------------------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| Logo/brand del header | `src/App.vue`                           | Sesión autenticada (dashboard/dispositivos/perfil) | `<a :href="SITIO_URL">` en la misma pestaña, `aria-label` descriptivo ("DataMaq, sitio institucional") |
| Enlace de retorno     | `src/features/auth/views/LoginView.vue` | Ruta pública `/login` (sin header)                 | Enlace "Volver a datamaq.com.ar" → `SITIO_URL`, mismo estilo tipográfico muted                         |

---

## 3. Casos de Uso & DTOs (presentación)

### 3.1. `shared/config/constants.ts`

- Agregar `export const SITIO_URL = 'https://datamaq.com.ar'` junto al resto de constantes públicas.

### 3.2. `src/App.vue` (header)

- Importar `SITIO_URL` desde `@/shared/config/constants`.
- Reemplazar el `href="/"` del brand por `:href="SITIO_URL"`.
- Actualizar `aria-label` de "DataMaq, inicio" a "DataMaq, sitio institucional".
- Mantener los `RouterLink` internos (`/`, `/dispositivos`, `/perfil`) intactos: el nav interno
  sigue siendo el acceso al dashboard; el logo pasa a ser el punto de salida al sitio.

> **Nota (2026-09-12, histórico):** desde v1.9.0 `/layout` deja de existir como ruta/link separado
> (fusionado dentro de `/unifilar`, ver `CHANGELOG.md` [1.9.0]), y "Mi cuenta"/`/perfil` deja de ser
> un `RouterLink` fijo en el nav principal para pasar a un menú desplegable de cuenta (ícono de
> usuario en desktop, sección propia en el panel mobile) junto con "Salir". El punto de salida al
> sitio institucional descrito en este spec no cambia.

### 3.3. `src/features/auth/views/LoginView.vue`

- Importar `SITIO_URL` desde `@/shared/config/constants`.
- Debajo del formulario, agregar enlace `<a :href="SITIO_URL">Volver a datamaq.com.ar</a>` con
  estilo `text-dm-text-muted hover:text-dm-text-0` (paridad con el resto de la vista).

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Tipo      | Archivo                                            | Escenario (Gherkin)                                                                                                                                                                                       |
| :-- | :-------- | :------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| N1  | unit      | `tests/unit/constants.test.ts` (o `index.test.ts`) | **Dado** `shared/config/constants`, **cuando** se importa, **entonces** `SITIO_URL === 'https://datamaq.com.ar'`.                                                                                         |
| N2  | component | `tests/component/App.spec.ts`                      | **Dado** `App` montado con sesión autenticada, **entonces** el brand del header es un `<a>` con `href === SITIO_URL`, sin atributo `target`, y `aria-label` descriptivo ("DataMaq, sitio institucional"). |
| N3  | component | `tests/component/LoginView.spec.ts`                | **Dado** `LoginView` montado, **entonces** renderiza un enlace "Volver a datamaq.com.ar" con `href === SITIO_URL`.                                                                                        |

---

## 5. Criterios del Gauntlet

```bash
npm run lint            # 0 errores, 0 warnings
npm run type-check      # vue-tsc --noEmit, 0 diagnósticos
npm run format:check    # prettier --check ., 0 diferencias
node test_architecture.mjs   # exit code 0
npm run test:unit -- --coverage   # 100% tests aprobados, cobertura ≥85%
```

Sin relajar tests. Prohibido `any`, `@ts-ignore`, `@ts-nocheck`, `# noqa`.

---

## 6. Coordinación referencial con `www-datamaq`

El lado institucional (`www-datamaq`) ya enlaza a la SPA en tres puntos verificados:

| Punto                         | Ubicación                                                   | Estado                                   |
| :---------------------------- | :---------------------------------------------------------- | :--------------------------------------- |
| CTA "Ver demo en vivo"        | `data/content/home_sections.yaml` → `live_demo_href`        | ✅ Activo (`https://app.datamaq.com.ar`) |
| Navbar "Ir a la App"          | `data/content/home_sections.yaml` → `navbar.links`          | ✅ Activo                                |
| Redirect 301 `GET /monitoreo` | `src/infrastructure/settings/config.py` → `APP_DATAMAQ_URL` | ✅ Activo                                |

**Anti-drift pendiente (H-03, delegado al repo `www-datamaq`):** `pricing.live_demo_href`
(`data/content/home_sections.yaml:104`) y `content_dto.py` quedaron hardcodeados con
`https://app.datamaq.com.ar` en lugar de usar `APP_DATAMAQ_URL`; el test anti-drift P7
(`desacoplamiento-spa.md:146` de `www-datamaq`, que ya no existe) solo cubre `planes.live_demo_href`. Este ajuste
se ejecuta con su propio proceso SDD en `www-datamaq`, fuera del alcance de este repositorio.
