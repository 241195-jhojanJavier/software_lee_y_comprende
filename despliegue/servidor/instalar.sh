#!/usr/bin/env bash
# Prepara un servidor Ubuntu 24.04 (sin Docker) para Lee y Comprende.
#
#   sudo bash despliegue/servidor/instalar.sh <dominio> <archivo_clave_publica_de_despliegue>
#
# Instala MariaDB, Keycloak, Nginx y Java, genera contrasenas nuevas y deja listo el
# CLAVE_DEMO=xxxx (opcional) fija la misma contrasena en las cuentas de la aplicacion;
# sin ella se generan al azar. Usarla solo para demostraciones.
# usuario "deploy", que TeamCity usa para publicar. Se puede volver a ejecutar: no
# cambia contrasenas ni datos que ya existan.
set -euo pipefail

DOMINIO="${1:-}"
CLAVE_PUBLICA="${2:-}"
KC_VERSION="26.8.2"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CONF=/etc/leeycomprende
BASE=/opt/leeycomprende
KC=/opt/keycloak

[[ $EUID -eq 0 ]] || { echo "Ejecutalo con sudo."; exit 1; }
[[ "$DOMINIO" =~ ^[A-Za-z0-9.-]+$ ]] || { echo "Uso: sudo bash $0 <dominio> <clave_publica.pub>"; exit 1; }
[[ -f "$CLAVE_PUBLICA" ]] || { echo "No existe la clave publica: $CLAVE_PUBLICA"; exit 1; }
ssh-keygen -l -f "$CLAVE_PUBLICA" >/dev/null || { echo "Ese archivo no es una clave publica."; exit 1; }
if grep -q "PRIVATE KEY" "$CLAVE_PUBLICA"; then
  echo "Esa es la clave PRIVADA. Usa el archivo .pub."; exit 1
fi

echo "== 1/7 Programas"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q openjdk-21-jre-headless mariadb-server nginx certbot python3-certbot-nginx curl python3

echo "== 2/7 Memoria de intercambio (2 GB)"
if ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "== 3/7 Usuarios y carpetas"
id lyc &>/dev/null || useradd --system --home-dir "$BASE" --shell /usr/sbin/nologin lyc
id deploy &>/dev/null || useradd --create-home --shell /bin/bash deploy
install -d -o lyc -g lyc -m 755 "$BASE" "$BASE/versiones"
install -d -o deploy -g deploy -m 700 /home/deploy/.ssh /home/deploy/entrada
install -o deploy -g deploy -m 600 "$CLAVE_PUBLICA" /home/deploy/.ssh/authorized_keys
install -d -m 700 "$CONF"

echo "== 4/7 Contrasenas (solo se generan la primera vez)"
aleatoria() { python3 -c 'import secrets,string; print("".join(secrets.choice(string.ascii_letters+string.digits) for _ in range(int("'"$1"'"))))'; }
if [[ ! -f "$CONF/secretos" ]]; then
  ( umask 077
    cat > "$CONF/secretos.tmp" <<FIN
DB_PASSWORD=$(aleatoria 32)
KC_DB_PASSWORD=$(aleatoria 32)
KC_ADMIN_PASSWORD=$(aleatoria 24)
KC_CLIENT_SECRET=$(aleatoria 40)
CLAVE_ADMIN=${CLAVE_DEMO:-$(aleatoria 12)}
CLAVE_CUENTAS=${CLAVE_DEMO:-$(aleatoria 10)}
FIN
    mv "$CONF/secretos.tmp" "$CONF/secretos" )
fi
# shellcheck disable=SC1091
source "$CONF/secretos"
( umask 077
  cat > "$CONF/backend.env" <<FIN
DB_URL=jdbc:mariadb://localhost:3306/lee_y_comprende_db
DB_USER=lyc
DB_PASSWORD=$DB_PASSWORD
SERVER_PORT=8081
SERVER_ADDRESS=127.0.0.1
CORS_ALLOWED_ORIGIN=https://$DOMINIO
KEYCLOAK_URL=http://localhost:8080
KEYCLOAK_CLIENT_SECRET=$KC_CLIENT_SECRET
FIN
  cat > "$CONF/keycloak.env" <<FIN
KC_DB=mariadb
KC_DB_URL=jdbc:mariadb://localhost:3306/keycloak
KC_DB_USERNAME=keycloak
KC_DB_PASSWORD=$KC_DB_PASSWORD
KC_HTTP_ENABLED=true
KC_HTTP_HOST=127.0.0.1
KC_HTTP_PORT=8080
KC_HOSTNAME_STRICT=false
KC_BOOTSTRAP_ADMIN_USERNAME=admin
KC_BOOTSTRAP_ADMIN_PASSWORD=$KC_ADMIN_PASSWORD
JAVA_OPTS_KC_HEAP=-Xms256m -Xmx640m
FIN
)

echo "== 5/7 Base de datos"
systemctl enable --now mariadb
TABLAS=$(mariadb -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='lee_y_comprende_db'")
if [[ "$TABLAS" == "0" ]]; then
  for f in 01_schema_lee_y_comprende 02_data_inicial 04_lectura_oral 05_docentes_y_estudiantes_prueba 06_lecturas_por_grado; do
    echo "   $f.sql"
    mariadb --default-character-set=utf8mb4 < "$REPO/BD/$f.sql"
  done
else
  echo "   La base ya tiene tablas: no se toca."
fi
mariadb <<FIN
CREATE DATABASE IF NOT EXISTS keycloak CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'lyc'@'localhost' IDENTIFIED BY '$DB_PASSWORD';
CREATE USER IF NOT EXISTS 'lyc'@'127.0.0.1' IDENTIFIED BY '$DB_PASSWORD';
CREATE USER IF NOT EXISTS 'keycloak'@'localhost' IDENTIFIED BY '$KC_DB_PASSWORD';
CREATE USER IF NOT EXISTS 'keycloak'@'127.0.0.1' IDENTIFIED BY '$KC_DB_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE ON lee_y_comprende_db.* TO 'lyc'@'localhost', 'lyc'@'127.0.0.1';
GRANT ALL PRIVILEGES ON keycloak.* TO 'keycloak'@'localhost', 'keycloak'@'127.0.0.1';
FIN

echo "== 6/7 Keycloak $KC_VERSION"
if [[ ! -x "$KC/bin/kc.sh" ]]; then
  URL="https://github.com/keycloak/keycloak/releases/download/$KC_VERSION/keycloak-$KC_VERSION.tar.gz"
  TMP=$(mktemp -d)
  curl -fsSL "$URL" -o "$TMP/keycloak.tar.gz"
  echo "$(curl -fsSL "$URL.sha1")  $TMP/keycloak.tar.gz" | sha1sum -c -
  mkdir -p "$KC"
  tar -xzf "$TMP/keycloak.tar.gz" -C "$KC" --strip-components=1
  rm -rf "$TMP"
fi
# El realm del repositorio es publico: aqui se reemplazan su secreto y sus contrasenas de prueba.
mkdir -p "$KC/data/import"
KC_CLIENT_SECRET="$KC_CLIENT_SECRET" CLAVE_ADMIN="$CLAVE_ADMIN" CLAVE_CUENTAS="$CLAVE_CUENTAS" \
  python3 "$REPO/despliegue/servidor/preparar_realm.py" \
  "$REPO/keycloak/lee-y-comprende-realm.json" "$KC/data/import/lee-y-comprende-realm.json"
chmod 600 "$KC/data/import/lee-y-comprende-realm.json"
chown -R lyc:lyc "$KC"

cat > /etc/systemd/system/keycloak.service <<FIN
[Unit]
Description=Keycloak (Lee y Comprende)
After=network.target mariadb.service
Requires=mariadb.service

[Service]
User=lyc
EnvironmentFile=$CONF/keycloak.env
ExecStart=$KC/bin/kc.sh start --import-realm
SuccessExitStatus=143
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
FIN
cat > /etc/systemd/system/leeycomprende.service <<FIN
[Unit]
Description=API Lee y Comprende
After=network.target mariadb.service keycloak.service
Requires=mariadb.service
ConditionPathExists=$BASE/actual/app.jar

[Service]
User=lyc
EnvironmentFile=$CONF/backend.env
ExecStart=/usr/bin/java -Xms128m -Xmx512m -jar $BASE/actual/app.jar
SuccessExitStatus=143
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
FIN
systemctl daemon-reload
systemctl enable leeycomprende
systemctl enable --now keycloak

echo "== 7/7 Nginx y despliegue"
SITIO=/etc/nginx/sites-available/leeycomprende
if [[ ! -f "$SITIO" ]]; then
  cat > "$SITIO" <<FIN
server {
    listen 80;
    server_name $DOMINIO;
    root $BASE/actual/web;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8081;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
    # index.html no se guarda en cache: asi cada despliegue se ve al recargar.
    location = /index.html {
        add_header Cache-Control "no-cache";
    }
    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
FIN
fi
ln -sfn "$SITIO" /etc/nginx/sites-enabled/leeycomprende
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable --now nginx
systemctl reload nginx

install -o root -g root -m 755 "$REPO/despliegue/servidor/desplegar.sh" /usr/local/bin/lyc-desplegar
REGLA=$(mktemp)
echo 'deploy ALL=(root) NOPASSWD: /usr/local/bin/lyc-desplegar' > "$REGLA"
visudo -cf "$REGLA" >/dev/null
install -o root -g root -m 440 "$REGLA" /etc/sudoers.d/leeycomprende
rm -f "$REGLA"

echo
echo "Servidor listo. Falta activar HTTPS (te pedira un correo y aceptar los terminos):"
echo "   sudo certbot --nginx -d $DOMINIO"
echo "Contrasenas generadas (CLAVE_ADMIN = usuario admin; CLAVE_CUENTAS = docentes y estudiantes):"
echo "   sudo cat $CONF/secretos"
