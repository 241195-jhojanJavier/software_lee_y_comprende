#!/usr/bin/env bash
# Publica una version subida por TeamCity. Se instala como /usr/local/bin/lyc-desplegar.
#
#   sudo lyc-desplegar <numero_de_build>
#
# Si la version nueva no responde, vuelve sola a la anterior y termina con error,
# para que TeamCity marque el despliegue en rojo.
set -euo pipefail

BASE="${LYC_BASE:-/opt/leeycomprende}"
ENTRADA="${LYC_ENTRADA:-/home/deploy/entrada}"
SALUD="${LYC_SALUD:-http://127.0.0.1:8081/api/estudiantes?grado=1}"
ESPERA="${LYC_ESPERA:-120}"
CONSERVAR=5

VERSION="${1:-}"
[[ "$VERSION" =~ ^[0-9]+$ ]] || { echo "Uso: lyc-desplegar <numero_de_build>"; exit 1; }
PAQUETE="$ENTRADA/lyc-$VERSION.tar.gz"
NUEVA="$BASE/versiones/$VERSION"

exec 9>"$BASE/.desplegando"
flock -n 9 || { echo "Ya hay otro despliegue en curso."; exit 1; }
[[ -f "$PAQUETE" ]] || { echo "No existe el paquete $PAQUETE"; exit 1; }

activar() {
  ln -sfn "$1" "$BASE/actual.nuevo"
  mv -T "$BASE/actual.nuevo" "$BASE/actual"
  systemctl restart leeycomprende
}
responde() {
  local fin=$((SECONDS + ESPERA))
  while ((SECONDS < fin)); do
    curl -fsS -m 5 -o /dev/null "$SALUD" 2>/dev/null && return 0
    sleep 2
  done
  return 1
}

ANTERIOR="$(readlink -f "$BASE/actual" 2>/dev/null || true)"
[[ -f "$ANTERIOR/app.jar" ]] || ANTERIOR=""
if [[ "$ANTERIOR" == "$NUEVA" ]]; then
  echo "La version $VERSION ya es la actual."; rm -f "$PAQUETE"; exit 0
fi

echo "Extrayendo la version $VERSION..."
rm -rf "$NUEVA"
runuser -u lyc -- mkdir "$NUEVA"
runuser -u lyc -- tar -xzf - -C "$NUEVA" < "$PAQUETE"
if [[ ! -f "$NUEVA/app.jar" || ! -f "$NUEVA/web/index.html" ]]; then
  echo "El paquete esta incompleto: falta app.jar o web/index.html."
  rm -rf "$NUEVA"; exit 1
fi

echo "Activando la version $VERSION..."
OK=si
activar "$NUEVA" || OK=no
if [[ $OK == si ]] && responde; then
  rm -f "$PAQUETE"
  echo "Version $VERSION publicada."
  # Conserva las ultimas versiones por si hay que volver atras.
  find "$BASE/versiones" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -rn | tail -n +$((CONSERVAR + 1)) |
    while read -r v; do [[ "$v" == "$VERSION" ]] || rm -rf "${BASE:?}/versiones/$v"; done
  exit 0
fi

echo "ERROR: la version $VERSION no responde. Ultimas lineas del registro:"
journalctl -u leeycomprende -n 40 --no-pager || true
if [[ -n "$ANTERIOR" ]]; then
  echo "Volviendo a la version $(basename "$ANTERIOR")..."
  activar "$ANTERIOR" || true
  rm -rf "$NUEVA"
  if responde; then echo "La version anterior funciona de nuevo."; else echo "La version anterior tampoco responde."; fi
else
  echo "No hay version anterior a la cual volver."
fi
exit 1
