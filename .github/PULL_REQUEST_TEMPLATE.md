## Resumen del Cambio

<!-- Explicá qué problema resuelve este PR o qué funcionalidad incorpora. -->

- **Tipo de cambio:**
  - [ ] `fix`: Corrección de bug
  - [ ] `feat`: Nueva funcionalidad
  - [ ] `refactor`: Refactorización sin cambio funcional
  - [ ] `docs`: Documentación o especificaciones
  - [ ] `chore`: Configuración, dependencias o tooling
- **Issue vinculada:** `Refs #` (o `Closes #` solo si cierra el issue por completo)
- **Especificación técnica:** `specs/` o `spec.md` (si aplica)

---

## Checklist de Calidad y Gauntlet Local

> [!IMPORTANT]
> El gauntlet corre en el hook `.husky/pre-push` y en `ci.yml` (solo PR a `main`). Antes de abrir o actualizar este PR, correlo en local.

- [ ] **Gauntlet:** `npm run gauntlet` en verde (lint, tipos, formato, arquitectura, cobertura y build).
- [ ] **Lint:** `npm run lint` sin errores ni warnings.
- [ ] **Tipado:** `npm run type-check` sin supresiones nuevas (`@ts-ignore`, `any`).
- [ ] **Formato:** `npm run format:check` en limpio.
- [ ] **Arquitectura:** `npm run test:architecture` (capas FSD).
- [ ] **Cobertura:** `npm run test:coverage` con umbral de 85 % cumplido.
- [ ] **Build:** `npm run build` en verde.
- [ ] **E2E (si toca flujos de UI):** `npm run test:e2e` (Playwright, fuera del gauntlet; ver `./scripts/ci.sh`).
- [ ] **Commits Atómicos:** Conventional Commits, sin commits paraguas.
- [ ] **Seguridad e Integridad:** cero credenciales, `.env` o secretos expuestos.

---

## Impacto

- [ ] Requiere nuevas variables `VITE_*` (actualizar `.env.example`)
- [ ] Impacta contratos de API o schemas Zod compartidos con `datamaq-telemetry`
- [ ] Afecta al despliegue tras merge a `main` (CD)
