# SPEC — Replicar el estilo visual de `www-datamaq` en `app-datamaq` (SPA)

**Estado:** terminada

> **Documento:** `specs/done/replica-estilo-www.md`
> **Versión:** `1.1.0`
> **Estado al escribirla:** `aprobado` — Superseded parcialmente: el tema dejó de ser dark-only forzado,
> ver nota en §2.1/§2.2.
> **Fecha:** `2026-08-18`
> **Autor:** DataMaq — Agustín Bustos (CEO)
> **Referencia:** `spec.md` (documento maestro §4.1, §5.5)

---

## 1. Objetivo y Contexto

La SPA `app-datamaq` (Vue 3 + Vite + Tailwind CSS v4) usa estilos Tailwind por defecto
(`slate-*`, `blue-*`, `white`, `red-*`) en 10 archivos `.vue`. Esto rompe la identidad visual
canónica de DataMaq (`#0c092f` / `#ff6a00`) consolidada en `www-datamaq`
(FastAPI + Jinja2 + Tailwind v4).

**Objetivo:** portar el sistema de diseño de `www-datamaq` a la SPA para lograr paridad visual
1:1, respetando las reglas de arquitectura FSD y el Guantelete de Restricciones.

**Fuente de verdad de tokens:** `www-datamaq/static/css/src/tokens.css` (paleta canónica).

**Decisiones aprobadas:**

- Tipografía `Inter` vía Google Fonts (`preconnect` + link `display=swap` en `index.html`).
- Tailwind **sin prefijo** (`tw:` no se usa; las utilities `dm-*` ya son únicas).
- **Footer mínimo** (marca + tagline + copyright), estilo `c-home-footer`.
- Tema **dark-only** (`color-scheme: dark`), replicando `www-datamaq`. **Superseded:** más
  adelante se implementó un toggle claro/oscuro (`src/app/stores/theme.ts`, tipo
  `'claro' | 'oscuro'`, persistido en `localStorage`) sin una spec dedicada — este ítem ya
  no refleja el comportamiento actual.

**Fuera de alcance:** footer completo de `www`, dock móvil, cookie banner, WhatsApp FAB,
páginas de marketing/SEO.

---

## 2. Dominio Visual & Tokens (Value Objects)

El "dominio" de esta spec es la paleta y los tokens de diseño. Se definen en
`src/app/styles/main.css` vía `@theme` de Tailwind v4 (generan utilities `bg-dm-*`,
`text-dm-*`, `border-dm-*`, `stroke-dm-*`, `fill-dm-*`).

### 2.1. Matriz de tokens `www-datamaq` → `@theme`

| Token `@theme`          | Valor (fuente `tokens.css`)    | Uso en la SPA                    |
| :---------------------- | :----------------------------- | :------------------------------- |
| `--color-dm-bg-0`       | `#0c092f`                      | Fondo base (`body`, shell)       |
| `--color-dm-bg-1`       | `#0b2766`                      | Gradiente del shell              |
| `--color-dm-bg-2`       | `#155697`                      | Gradiente del shell              |
| `--color-dm-surface-0`  | `#0f1b3a`                      | Tarjetas (`BaseCard`)            |
| `--color-dm-surface-1`  | `#132449`                      | Inputs/formularios               |
| `--color-dm-border-0`   | `#2b3d6a`                      | Bordes (`BaseButton` secundario) |
| `--color-dm-border-1`   | `#40527f`                      | Bordes elevados                  |
| `--color-dm-text-0`     | `#e2e9f3`                      | Texto principal                  |
| `--color-dm-text-muted` | `#99a9d1`                      | Texto secundario, placeholder    |
| `--color-dm-primary`    | `#ff6a00` (= `data-cyan`)      | Acento primario (CTA)            |
| `--color-dm-accent`     | `#ff9a4d` (= `accent-orange`)  | Resaltes, iconos                 |
| `--color-dm-success`    | `#25d366` (= `status-green`)   | Estado conectado / éxito         |
| `--color-dm-danger`     | `#ef4444`                      | Error / peligro                  |
| `--color-dm-info`       | `#99a9d1` (= `line-blueprint`) | Informativo                      |
| `--font-sans`           | `Inter`, system-ui, …          | Tipografía base                  |

### 2.2. Estilos globales

| Regla                                     | Valor                                                                                                                                           |
| :---------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------- |
| `:root { color-scheme: dark }`            | Tema oscuro forzado — **superseded**, ver nota en §2.1                                                                                          |
| `body`                                    | `font-family: var(--font-sans)`; `background-color: var(--color-dm-bg-0)`; `color: var(--color-dm-text-0)`; `overflow-x: hidden`                |
| `:focus-visible`                          | `outline: 3px solid rgba(255,106,0,.95)`; `outline-offset: 4px`                                                                                 |
| `@media (prefers-reduced-motion: reduce)` | Animaciones/transiciones/scroll ~0ms                                                                                                            |
| `.app-shell`                              | Gradiente `radial(circle at top left, rgba(255,106,0,.16), transparent 30%)` + `linear-gradient(180deg, dm-bg-0 0%, dm-bg-1 38%, dm-bg-2 100%)` |
| `.skip-link`                              | Oculto hasta `:focus` (patrón sr-only + reveal, `z-index: 1050`, bg primary, texto `dm-bg-0`, radius `.5rem`)                                   |

---

## 3. Contratos de Componentes (DTOs de presentación)

### 3.1. `shared/ui/BaseButton.vue`

- Props: `tipo?: 'button' | 'submit' | 'reset'`, `variante?: 'primario' | 'secundario' | 'peligro'`, `deshabilitado?: boolean`.
- Clases base: `inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-medium transition disabled:opacity-50`.
- Variantes (paridad con `.tw:btn-primary` / `.tw:btn-outline`):
  - `primario`: `bg-dm-primary text-dm-bg-0 hover:brightness-110 active:scale-95`.
  - `secundario`: `border border-dm-border-0 text-dm-text-0 hover:bg-white/5`.
  - `peligro`: `bg-dm-danger text-white hover:brightness-110`.

### 3.2. `shared/ui/BaseCard.vue`

- Props: `titulo?: string`.
- Estructura: `<section>` con `rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-5 shadow-lg backdrop-blur`; `<h2>` con `mb-2 text-lg font-semibold text-dm-text-0` (paridad con `.c-home-panel`).

### 3.3. `shared/ui/BaseBadge.vue`

- Props: `etiqueta: string`, `variante?: 'exito' | 'peligro' | 'info' | 'neutro'`.
- Clases base: `inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium`.
- Variantes (paridad con `.c-home-hero__trust-chip` + estados semánticos):
  - `exito`: `bg-dm-success/15 text-dm-success`.
  - `peligro`: `bg-dm-danger/15 text-dm-danger`.
  - `info`: `bg-dm-info/15 text-dm-info`.
  - `neutro`: `bg-dm-text-0/10 text-dm-text-0`.

### 3.4. `App.vue` (shell + layout)

- Raíz: `app-shell min-h-screen bg-dm-bg-0 text-dm-text-0`.
- `a.skip-link` → `#contenido-principal` (accesibilidad WCAG).
- Header (solo autenticado en `/`, `/dispositivos`, `/perfil`): `app-header sticky top-0 z-40 border-b border-dm-text-0/10 bg-dm-bg-0/80 backdrop-blur-md`, con brand (icono circular `bg-dm-accent/15 text-dm-accent` + "DataMaq") que enlaza a `SITIO_URL` (`<a :href="SITIO_URL">`, misma pestaña, sin `target`, `aria-label="DataMaq, sitio institucional"`) y CTA `BaseButton variante="secundario"` (Salir). Ver `specs/done/navegacion-bidireccional.md` (FR-08).
- `<main id="contenido-principal">`.
- Footer mínimo: `app-footer border-t border-dm-text-0/10 bg-dm-bg-0/95 py-6` (marca + tagline "Telemetría industrial en tiempo real" + copyright). Sin enlace al sitio institucional (no-objetivo de FR-08).

### 3.5. Vistas y componentes de `features`

- `auth/views/LoginView.vue`: fondo tema (`bg-dm-bg-0`), título `text-dm-text-0`; enlace de retorno "Volver a datamaq.com.ar" a `SITIO_URL` (`text-dm-text-muted hover:text-dm-text-0`). Ver `specs/done/navegacion-bidireccional.md` (FR-08).
- `auth/components/LoginForm.vue`: labels `text-dm-text-muted`, inputs estilo `form-control` (bg `dm-surface-1`, borde `dm-border-0`, focus ring `dm-primary`), error `text-dm-danger`.
- `telemetria/views/DashboardView.vue`: badge conexión `dm-success`/`dm-danger`; error box tema.
- `telemetria/components/LatestReadingCard.vue`: tarjeta tema (mismos estilos que `BaseCard`), texto `dm-text-0` / `dm-text-muted`.
- `telemetria/components/AlertsPanel.vue`: tarjeta tema, botón Resolver `bg-dm-danger/15 text-dm-danger`.
- `telemetria/components/DeviceSelector.vue`: label `dm-text-muted`, select estilo `form-control`.
- `telemetria/components/PowerChart.vue`: polilínea `stroke-dm-primary`; texto vacío `fill-dm-text-muted`.
- `telemetria/components/EnergyChart.vue`: polilínea `stroke-dm-success`; texto vacío `fill-dm-text-muted`.

---

## 4. Matriz de Pruebas (RED Suite)

| #   | Tipo      | Archivo                              | Escenario (Gherkin)                                                                                                                                                                                                                                                                                                                                  |
| :-- | :-------- | :----------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | unit      | `tests/unit/tokens.test.ts` (nuevo)  | **Dado** `src/app/styles/main.css`, **cuando** se lee el contenido, **entonces** contiene los tokens `--color-dm-bg-0`, `--color-dm-primary`, `--color-dm-accent`, `--color-dm-success`, `--color-dm-danger`, `--color-dm-info`, `--color-dm-text-0`, `--color-dm-text-muted`, `--color-dm-surface-0`, `--color-dm-border-0` y `color-scheme: dark`. |
| T2  | component | `tests/component/BaseButton.spec.ts` | **Dado** `BaseButton` con `variante="peligro"`, **cuando** se monta, **entonces** su clase contiene `bg-dm-danger`.                                                                                                                                                                                                                                  |
| T3  | component | `tests/component/BaseBadge.spec.ts`  | **Dado** `BaseBadge` sin variante, **entonces** contiene `bg-dm-text-0/10`; **dado** `variante="peligro"`, **entonces** contiene `bg-dm-danger/15`.                                                                                                                                                                                                  |
| T4  | component | `tests/component/App.spec.ts`        | **Dado** `App` montado sin sesión, **entonces** existe `a.skip-link` y `footer` (footer siempre visible).                                                                                                                                                                                                                                            |
| T5  | component | `tests/component/App.spec.ts`        | **Dado** `App` montado con sesión autenticada, **entonces** el brand del header es un `<a>` con `href === SITIO_URL` (misma pestaña, sin `target`).                                                                                                                                                                                                  |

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
