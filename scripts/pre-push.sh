#!/usr/bin/env bash
# Guantelete pre-push — app-datamaq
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

# Cache de verificación: le avisa al hook .husky/pre-push que este árbol de trabajo (HEAD)
# ya pasó lint/tipos/formato/arquitectura/cobertura, para que git push no repita esos 5 pasos
# desde cero — solo corre el build, que esta corrida manual no cubre. Se invalida sola si HEAD
# cambia (nuevo commit) o si hay cambios sin commitear al momento del push.
if [ -z "$(git status --porcelain)" ]; then
  CACHE_FILE=$(git rev-parse --git-path gauntlet-cache)
  git rev-parse HEAD > "$CACHE_FILE"
  date +%s >> "$CACHE_FILE"
fi

echo "✅ Guantelete pre-push superado"
