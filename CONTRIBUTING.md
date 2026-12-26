# Cómo contribuir — app-datamaq

SPA Vue 3 + Vite + TypeScript de DataMaq (`app.datamaq.com.ar`). Consume la API de `datamaq-telemetry`.

- **Antes de subir:** el hook `.husky/pre-push` corre los controles rápidos, en serie: arquitectura, formato, lint, tipos y los tests relacionados con lo que cambió respecto de `develop`. La suite completa la corre el CI. Para correrla a mano: `npm run gauntlet`.
- **Worktree nuevo:** `scripts/worktree-nuevo.sh fix/issue-12-algo`. Instala dependencias, falla si el hook de push no quedó activo y asigna puertos propios a Vite y Playwright. Un worktree creado a mano comparte los puertos por defecto, pero Playwright ahí no reutiliza un servidor ajeno: falla.
- **CI en GitHub (CI-2, decisión 2026-11-27):** `ci.yml` corre en cada Pull Request hacia `develop` y `main`, y otra vez al mergear. Reparte el gauntlet en jobs paralelos: análisis estático, tests en cuatro partes y build de las dos marcas, más la búsqueda de secretos (gitleaks). El check «Gauntlet» une la cobertura y falla si falló cualquier otro. Se mergea solo con `gh pr checks` en verde y por `gh pr merge`. Cobertura, licencias y build se verifican solo ahí: el push local no los corre.
- **E2E (Playwright):** `e2e.yml` los corre en cada PR con la API simulada. Es informativo: la protección de `develop` no lo exige. Igual frena el merge si falla, porque `gh pr merge` y `tren-pr.sh` piden todos los checks en verde. Sin reintentos: un test inestable se arregla. En la máquina, solo el archivo que estés tocando: `npx playwright test <archivo> --workers=1`.
- **Varios PR seguidos:** `scripts/tren-pr.sh 12 13` los mergea a `develop` de a uno: actualiza la rama, espera el CI y verifica `gh pr checks`. Frena ante un check en rojo o un conflicto, y rechaza `main`. Con ramas apiladas, antes de subir: `scripts/tren-pr.sh --revisar rama-1 rama-2` avisa cuáles superan las 500 líneas porque su base no está en `develop`.
- **Paquete del commit:** al mergear a `develop` o `main`, el CI guarda 90 días el build de ese commit (`app-paquete-<sha>`). Si venció, se rehace con Actions → «CI» → Run workflow.
- **Despliegue:** a mano desde Actions, con aprobación del dueño: staging desde `develop` y producción desde `main`. Guía, vuelta atrás y configuración en `docs/despliegue.md`.
- **Runner:** GitHub (`ubuntu-latest`) con la variable `USAR_RUNNER_PUBLICO=true`, que es el estado actual. Sin ella se usa el runner propio `datamaq-ci`, que no corre PR desde forks (decisión 2026-11-28).
- **Falso positivo de gitleaks:** se agrega su huella exacta a `.gitleaksignore`, con el motivo. Si el secreto es real, se rota: borrarlo del código no alcanza.
- **Aportes externos:** se aceptan Pull Requests de colaboradores externos (incluidos forks) sujetos a esta guía, a la política de PR (`CI-8`) y al control obligatorio de DCO.
- **Flujo de ramas, Issues y PRs:** creá tu rama (o fork) desde `develop` y abrí el Pull Request hacia `develop` (nunca hacia `main`). Usá Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `ci:`), mantené el diff acotado (≤ 500 líneas salvo justificación explícita en el cuerpo del PR) y no mezcles cambios de tooling (`scripts/`, `.github/`, `.husky/`) con código de producto (`src/`) en el mismo PR.
- **Código:** capas FSD. Una feature no importa de otra feature (salvo las excepciones listadas en `test_architecture.mjs`). `shared/` y `core/` no importan `features/`. Lo que compone varias features va en `src/app/views/`.
- **Datos del backend:** todo lo que llega de la API se valida con un schema Zod en `src/core/schemas/`.
- **Tests:** Vitest con cobertura mínima de 85 % en líneas, sentencias, funciones y ramas. No se relajan ni se borran tests para hacer pasar el gauntlet.
- **Sin `any` ni supresiones de TypeScript:** `test_architecture.mjs` lo rechaza.

## Licencia y Developer Certificate of Origin (DCO)

El código se publica bajo la licencia **GNU Affero General Public License v3.0 o posterior** (`AGPL-3.0-or-later`,
ver `LICENSE`). Al contribuir, aceptás que tu aporte se distribuya bajo esa licencia.

No se pide un CLA. Cada commit **debe** llevar la línea `Signed-off-by` (obligatorio en CI), que certifica el
[Developer Certificate of Origin 1.1](https://developercertificate.org/): que escribiste el cambio, o que tenés derecho
a aportarlo, bajo la licencia del proyecto. Se agrega con `git commit -s`, y el nombre y el email tienen que coincidir
con los del autor del commit. En sesiones asistidas del repositorio, la firma usa la identidad del dueño (`contacto@datamaq.com.ar`).

Las marcas DataMaq y SYNCO y sus logos no están cubiertos por la licencia: ver `TRADEMARKS.md`.
