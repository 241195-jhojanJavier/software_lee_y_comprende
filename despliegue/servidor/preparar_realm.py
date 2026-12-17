"""Copia el realm de desarrollo cambiando el secreto del cliente y todas las contrasenas.

Uso: preparar_realm.py <origen.json> <destino.json>
Lee KC_CLIENT_SECRET, CLAVE_ADMIN y CLAVE_CUENTAS del entorno.
"""
import json
import os
import sys

origen, destino = sys.argv[1:3]
with open(origen, encoding="utf-8") as f:
    realm = json.load(f)

clientes = [c for c in realm["clients"] if c["clientId"] == "lyc-backend"]
if len(clientes) != 1:
    sys.exit("No se encontro el cliente lyc-backend en el realm")
clientes[0]["secret"] = os.environ["KC_CLIENT_SECRET"]

cambiadas = 0
for usuario in realm["users"]:
    if "credentials" not in usuario:
        continue  # cuenta de servicio
    clave = os.environ["CLAVE_ADMIN" if usuario["username"] == "admin" else "CLAVE_CUENTAS"]
    usuario["credentials"] = [{"type": "password", "value": clave, "temporary": False}]
    cambiadas += 1

with open(destino, "w", encoding="utf-8") as f:
    json.dump(realm, f, ensure_ascii=False, indent=2)
print(f"   Realm preparado: {cambiadas} cuentas con contrasena nueva")
