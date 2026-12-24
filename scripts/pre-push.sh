#!/usr/bin/env bash
# Guantelete a mano, con cobertura — app-datamaq. El hook .husky/pre-push corre solo los controles
# rápidos; la suite completa es la del CI.
set -euo pipefail

echo "==> 1/5 Lint (ESLint)"
npm run lint

echo "==> 2/5 Type-check (vue-tsc --noEmit)"
npm run type-check

echo "==> 3/5 Formato (Prettier)"
npm run format:check

echo "==> 4/5 Arquitectura (test_architecture.mjs)"
node test_architecture.mjs

echo "==> 5/5 Tests unit/component con cobertura >= 85%"
npm run test:unit -- --coverage

echo "✅ Guantelete superado"
