@echo off
rem Arranca Keycloak local (sin Docker). Deja esta ventana abierta mientras uses la aplicacion.
set KC_HOME=C:\keycloak-26.8.2
set KC_BOOTSTRAP_ADMIN_USERNAME=admin
set KC_BOOTSTRAP_ADMIN_PASSWORD=admin
set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-21.0.13.9-hotspot
rem --import-realm solo importa el realm la primera vez; despues lo ignora.
call "%KC_HOME%\bin\kc.bat" start-dev --import-realm
