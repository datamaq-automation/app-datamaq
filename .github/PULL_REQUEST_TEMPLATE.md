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

## Checklist de Calidad

> [!IMPORTANT]
> El hook `.husky/pre-push` corre los controles rápidos; la suite completa la corre `ci.yml` en este PR, y tiene que quedar en verde para mergear.

- [ ] **CI en verde:** lint, tipos, formato, arquitectura, licencias, cobertura (≥ 85 %), build y secretos.
- [ ] **Tipado:** sin supresiones nuevas (`@ts-ignore`, `any`).
- [ ] **E2E (si toca flujos de UI):** `npm run test:e2e` (Playwright; en el PR corre como check informativo).
- [ ] **Commits Atómicos:** Conventional Commits, sin commits paraguas.
- [ ] **Seguridad e Integridad:** cero credenciales, `.env` o secretos expuestos.

---

## Impacto

- [ ] Requiere nuevas variables `VITE_*` (actualizar `.env.example`)
- [ ] Impacta contratos de API o schemas Zod compartidos con `datamaq-telemetry`
- [ ] Afecta al despliegue tras merge a `main` (CD)
