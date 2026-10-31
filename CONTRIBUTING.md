# Cómo contribuir — app-datamaq

SPA Vue 3 + Vite + TypeScript de DataMaq (`app.datamaq.com.ar`). Consume la API de `datamaq-telemetry`.

- **Gauntlet:** `npm run gauntlet` (lint, tipos, formato, arquitectura, cobertura y build). Corre en el hook `.husky/pre-push` antes de cada push. Atajo manual: `./scripts/pre-push.sh`.
- **CI en la nube:** solo corre en los Pull Requests hacia `main` (decisión 2026-10-27). Los push y PR a `develop` no disparan CI; `develop` se valida en local con el gauntlet antes de cada push.
- **Flujo de ramas, Issues, PRs, merge y producción:** ver el [`CONTRIBUTING.md` del repo padre](https://github.com/datamaq-automation/datamaq/blob/main/CONTRIBUTING.md). Aquí no se repiten esas reglas.
- **Código:** capas FSD. Una feature no importa de otra feature (salvo las excepciones listadas en `test_architecture.mjs`). `shared/` y `core/` no importan `features/`. Lo que compone varias features va en `src/app/views/`.
- **Datos del backend:** todo lo que llega de la API se valida con un schema Zod en `src/core/schemas/`.
- **Tests:** Vitest con cobertura mínima de 85 % en líneas, sentencias, funciones y ramas. No se relajan ni se borran tests para hacer pasar el gauntlet.
- **Sin `any` ni supresiones de TypeScript:** `test_architecture.mjs` lo rechaza.
