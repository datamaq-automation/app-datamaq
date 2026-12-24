#!/usr/bin/env bash
# Mergea PR a develop de a uno, en el orden dado: scripts/tren-pr.sh <PR> [PR...]
# develop exige que cada PR esté al día, así que por cada uno actualiza la rama, espera el CI,
# verifica `gh pr checks` y recién ahí mergea ese commit exacto. Frena en el primer problema.
# Solo develop: un PR a main lo autoriza el dueño y se rechaza antes de tocar nada.
# TREN_PAUSA: segundos entre consultas (10). TREN_INTENTOS: consultas por espera (90).
set -euo pipefail
PAUSA="${TREN_PAUSA:-10}"
INTENTOS="${TREN_INTENTOS:-90}"
REPO='datamaq-automation/app-datamaq'
# Los dos checks que exige la protección de develop.
REQUERIDOS=('Gauntlet (lint, tipos, formato, arquitectura, cobertura, build)' 'Política de PR (CI-8)')

frenar() {
  echo "tren-pr: $1" >&2
  exit 1
}

# La red de la estación se corta seguido: una consulta fallida se repite antes de frenar.
consultar() {
  local i salida
  for i in 1 2 3; do
    if salida="$(gh "$@" 2>/dev/null)"; then
      printf '%s\n' "$salida"
      return 0
    fi
    sleep "$PAUSA"
  done
  return 1
}

leer() { # deja estado, base, borrador, fusion y sha del PR $1
  local datos
  datos="$(consultar pr view "$1" -R "$REPO" --json state,baseRefName,isDraft,mergeable,headRefOid \
    --jq '[.state,.baseRefName,(.isDraft|tostring),.mergeable,.headRefOid]|@tsv')" ||
    frenar "#$1: no se pudo leer el PR"
  IFS=$'\t' read -r estado base borrador fusion sha <<<"$datos"
}

validar() {
  leer "$1"
  [ "$base" = develop ] || frenar "#$1 apunta a $base; este script solo mergea a develop"
  [ "$estado" = OPEN ] || frenar "#$1 no está abierto ($estado)"
  [ "$borrador" = false ] || frenar "#$1 es un borrador"
  [ "$fusion" != CONFLICTING ] || frenar "#$1 tiene un conflicto con develop"
}

medir_atraso() { # deja en atras cuántos commits de develop le faltan al PR
  atras="$(consultar api "repos/$REPO/compare/develop...$sha" --jq .behind_by)" &&
    [[ "$atras" =~ ^[0-9]+$ ]] || frenar "no se pudo comparar $sha con develop"
}

actualizar() {
  local previo="$sha" i
  echo "#$1 está atrasado: actualizo la rama"
  gh pr update-branch "$1" -R "$REPO" >/dev/null 2>&1 ||
    frenar "#$1: no se pudo actualizar la rama (¿conflicto?)"
  for ((i = 0; i < INTENTOS; i++)); do
    validar "$1"
    [ "$sha" = "$previo" ] || return 0
    sleep "$PAUSA"
  done
  frenar "#$1: GitHub no publicó la rama actualizada a tiempo"
}

esperar_checks() {
  local i lista falta nombre
  for ((i = 0; i < INTENTOS; i++)); do
    # Con checks pendientes gh sale con error pero igual los lista.
    lista="$(gh pr checks "$1" -R "$REPO" --json bucket,name \
      --jq '.[]|[.bucket,.name]|@tsv' 2>/dev/null || true)"
    if grep -qE $'^(fail|cancel)\t' <<<"$lista"; then
      frenar "#$1 tiene checks en rojo: $(grep -E $'^(fail|cancel)\t' <<<"$lista" | cut -f2 | paste -sd,)"
    fi
    falta=0
    for nombre in "${REQUERIDOS[@]}"; do
      grep -qxF "pass"$'\t'"$nombre" <<<"$lista" || falta=1
    done
    if grep -q $'^pending\t' <<<"$lista"; then falta=1; fi
    [ "$falta" = 1 ] || return 0
    sleep "$PAUSA"
  done
  frenar "#$1: los checks no terminaron en verde a tiempo"
}

mergear() {
  local n="$1" vuelta revisado
  for vuelta in 1 2 3 4 5; do
    validar "$n"
    medir_atraso
    if [ "$atras" != 0 ]; then actualizar "$n"; fi
    revisado="$sha"
    esperar_checks "$n"
    # Otro merge o un push pudo entrar durante la espera: ese verde ya no vale.
    validar "$n"
    medir_atraso
    if [ "$sha" != "$revisado" ] || [ "$atras" != 0 ]; then continue; fi
    consultar pr checks "$n" -R "$REPO" >/dev/null || frenar "#$n: gh pr checks no está en verde"
    gh pr merge "$n" -R "$REPO" --merge --match-head-commit "$sha" || true
    # Un corte de red puede ocultar un merge hecho: manda el estado del PR, no la salida de gh.
    leer "$n"
    if [ "$estado" = MERGED ]; then
      echo "#$n mergeado ($sha)"
      return 0
    fi
    sleep "$PAUSA"
  done
  frenar "#$n no se pudo mergear después de 5 vueltas"
}

[ $# -gt 0 ] || frenar "uso: scripts/tren-pr.sh <PR> [PR...]"
for n in "$@"; do
  [[ "$n" =~ ^[0-9]+$ ]] || frenar "«$n» no es un número de PR"
done
# Todos primero: un PR a main frena la tanda antes de mergear el primero.
for n in "$@"; do validar "$n"; done
for n in "$@"; do mergear "$n"; done
