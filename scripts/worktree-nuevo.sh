#!/usr/bin/env bash
# Crea un worktree listo para trabajar: scripts/worktree-nuevo.sh <tipo/rama> [base]
# Instala dependencias propias (compartir node_modules mezcla la caché de Vite), comprueba que el
# hook de push haya quedado activo y le asigna puertos de Vite y Playwright que no usa nadie más.
# Queda en ../worktrees/app-<rama>. WORKTREE_SIN_FETCH=1 no consulta a GitHub.
set -euo pipefail
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE
rama="${1:?falta la rama, p. ej. fix/issue-12-algo}"
base="${2:-origin/develop}"
aqui="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

fallar() {
  echo "worktree-nuevo: $1" >&2
  exit 1
}

[[ "$rama" =~ ^(feat|fix|chore|docs|refactor|test|ci|perf|build|style)/[A-Za-z0-9._-]+$ ]] ||
  fallar "la rama tiene que ser tipo/nombre, p. ej. fix/issue-12-algo (nunca main ni develop): $rama"
comun="$(git rev-parse --path-format=absolute --git-common-dir)"
destino="$(dirname "$(dirname "$comun")")/worktrees/app-${rama#*/}"
[ ! -e "$destino" ] || fallar "ya existe $destino"

if [ -z "${WORKTREE_SIN_FETCH:-}" ]; then
  git fetch -q origin || fallar "no se pudo traer origin; repetí cuando haya red"
fi
if git show-ref -q --verify "refs/heads/$rama"; then
  git worktree add -q "$destino" "$rama"
elif git show-ref -q --verify "refs/remotes/origin/$rama"; then
  git worktree add -q -b "$rama" "$destino" "origin/$rama"
else
  git worktree add -q --no-track -b "$rama" "$destino" "$base"
fi
[ -f "$destino/scripts/puertos.mjs" ] ||
  fallar "la rama no tiene scripts/puertos.mjs y usaría los puertos de otro: traé develop en $destino"

(cd "$destino" && npm ci --prefer-offline --no-audit --no-fund) || fallar "npm ci falló en $destino"

# Sin este archivo, git push no corre ningún control y no avisa.
hook="$(git -C "$destino" rev-parse --path-format=absolute --git-path hooks/pre-push)"
[ "$hook" = "$destino/.husky/_/pre-push" ] && [ -x "$hook" ] && [ -f "$destino/.husky/pre-push" ] ||
  fallar "el hook de push no quedó instalado en $destino (git usaría $hook). No subas nada desde ahí; probá con: npx husky"

puerto="$(flock "$comun/puertos.lock" node "$aqui/puertos.mjs" asignar "$destino")"
echo "Worktree listo: $destino"
echo "Rama $rama · Vite en $puerto · vistas por rol en $((puerto + 1))"
