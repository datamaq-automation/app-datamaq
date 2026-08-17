#!/usr/bin/env bash
# Guantelete CI completo — app-datamaq
set -euo pipefail

./scripts/pre-push.sh

echo "==> 6/6 E2E (Playwright)"
npm run test:e2e

echo "✅ CI superado"
