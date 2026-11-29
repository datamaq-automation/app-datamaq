# Cómo contribuir — app-datamaq

SPA Vue 3 + Vite + TypeScript de DataMaq (`app.datamaq.com.ar`). Consume la API de `datamaq-telemetry`.

- **Gauntlet:** `npm run gauntlet` (lint, tipos, formato, arquitectura, cobertura y build). Corre en el hook `.husky/pre-push` antes de cada push. Atajo manual: `./scripts/pre-push.sh`.
- **CI en GitHub (CI-2, decisión 2026-11-27):** `ci.yml` corre el gauntlet en cada Pull Request hacia `develop` y hacia `main`, en el runner propio `datamaq-ci`. Se mergea solo con `gh pr checks` en verde y por `gh pr merge`. El hook pre-push local sigue corriendo el gauntlet antes de cada push. Los jobs del runner propio no corren para PR desde forks ni, en `claude.yml`, para autores que no sean OWNER, MEMBER o COLLABORATOR (decisión 2026-11-28).
- **Flujo de ramas, Issues, PRs, merge y producción:** ver el [`CONTRIBUTING.md` del repo padre](https://github.com/datamaq-automation/datamaq/blob/main/CONTRIBUTING.md). Aquí no se repiten esas reglas.
- **Código:** capas FSD. Una feature no importa de otra feature (salvo las excepciones listadas en `test_architecture.mjs`). `shared/` y `core/` no importan `features/`. Lo que compone varias features va en `src/app/views/`.
- **Datos del backend:** todo lo que llega de la API se valida con un schema Zod en `src/core/schemas/`.
- **Tests:** Vitest con cobertura mínima de 85 % en líneas, sentencias, funciones y ramas. No se relajan ni se borran tests para hacer pasar el gauntlet.
- **Sin `any` ni supresiones de TypeScript:** `test_architecture.mjs` lo rechaza.

## Licencia y Developer Certificate of Origin (DCO)

El código se publica bajo la licencia **GNU Affero General Public License v3.0 o posterior** (`AGPL-3.0-or-later`,
ver `LICENSE`). Al contribuir, aceptás que tu aporte se distribuya bajo esa licencia.

No se pide un CLA. Cada commit lleva la línea `Signed-off-by`, que certifica el
[Developer Certificate of Origin 1.1](https://developercertificate.org/): que escribiste el cambio, o que tenés derecho
a aportarlo, bajo la licencia del proyecto. Se agrega con `git commit -s`, y el nombre y el email tienen que coincidir
con los del autor del commit. El control automático en CI se adopta con CI-8 (datamaq-automation/datamaq#213).

Las marcas DataMaq y SYNCO y sus logos no están cubiertos por la licencia: ver `TRADEMARKS.md`.
