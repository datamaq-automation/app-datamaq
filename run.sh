#!/usr/bin/env bash
# Servidor de desarrollo — app-datamaq
# Verifica que el backend datamaq-telemetry esté activo; si está apagado, lo arranca.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="${DATAMAQ_TELEMETRY_DIR:-"$DIR/../datamaq-telemetry"}"
BACKEND_URL="${BACKEND_URL:-http://localhost:8000}"
BACKEND_LOG="${BACKEND_LOG:-/tmp/datamaq-telemetry.log}"
BACKEND_READY_TIMEOUT="${BACKEND_READY_TIMEOUT:-30}"

backend_activo() {
  curl -fsS -m 2 "$BACKEND_URL/health" >/dev/null 2>&1
}

if backend_activo; then
  echo "Backend datamaq-telemetry ya activo en $BACKEND_URL"
else
  echo "Backend apagado — iniciando datamaq-telemetry..."
  if [ ! -d "$BACKEND_DIR" ]; then
    echo "Error: no se encontró el backend en $BACKEND_DIR (override: DATAMAQ_TELEMETRY_DIR)" >&2
    exit 1
  fi

  setsid "$BACKEND_DIR/run.sh" >"$BACKEND_LOG" 2>&1 </dev/null &
  echo "PID backend: $! — logs: $BACKEND_LOG"

  for i in $(seq 1 "$BACKEND_READY_TIMEOUT"); do
    if backend_activo; then
      echo "Backend listo tras ${i}s"
      break
    fi
    sleep 1
  done

  if ! backend_activo; then
    echo "Error: el backend no respondió en ${BACKEND_READY_TIMEOUT}s — revisar $BACKEND_LOG" >&2
    exit 1
  fi
fi

npm run dev
