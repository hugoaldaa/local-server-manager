# PolÃ­tica de privacidad / Privacy policy

**Local Server Manager** funciona principalmente en tu equipo. No hay
cuentas de usuario, contraseÃ±as ni almacenamiento en la nube. Esta polÃ­tica
explica quÃ© datos se guardan localmente, cuÃ¡les pueden enviarse y cÃ³mo
eliminarlos.

---

## EspaÃ±ol

### 1. Responsable del tratamiento

El responsable es el autor del proyecto, publicado en
[github.com/hugoaldaa/local-server-manager](https://github.com/hugoaldaa/local-server-manager).
Para consultas o solicitudes, abre un *issue* en ese repositorio.

### 2. Datos que se guardan en tu equipo

La app usa una base de datos SQLite (`app.db`) dentro de la carpeta de datos de
la aplicaciÃ³n. No guarda servidores, ajustes ni estadÃ­sticas en archivos JSON.
Los archivos `.json` de versiones anteriores se leen una sola vez al migrar y se
eliminan despuÃ©s de verificar la migraciÃ³n; se conserva una copia `app.db.bak` en
SQLite por si hubiera que recuperarla.

| Archivo | Contenido |
| --- | --- |
| `app.db` | Servidores (nombre, ruta absoluta al `.jar` y a Java, RAM, argumentos JVM, versiÃ³n de Minecraft, color y fecha de creaciÃ³n), preferencias (idioma, tema, escala, notificaciones, carpetas, retenciÃ³n), ajustes por servidor, muestras de CPU/RAM, eventos de entrada/salida con **nombre de jugador** y marca de tiempo, horas encendido, tiempos por jugador, eventos tÃ©cnicos y hasta 100 errores con mensaje y traza de pila. |
| `app.db-wal`, `app.db-shm` | Archivos temporales de SQLite mientras la app estÃ¡ abierta. |
| `app.db.bak` | Copia de seguridad SQLite creada al migrar desde la versiÃ³n anterior. |

Solo si exportas manualmente un backup desde la app se genera un archivo JSON con
todos esos datos; la app no lo usa para funcionar ni lo escribe por su cuenta.

RetenciÃ³n por defecto: muestras de CPU/RAM 30 dÃ­as, eventos y totales de
jugadores 730 dÃ­as, y errores 100 entradas. Los dos primeros periodos se pueden
cambiar en Ajustes.

Las copias de seguridad y los archivos de configuraciÃ³n de Minecraft
(`server.properties`, whitelist, banlist, etc.) viven en la carpeta que tÃº
elijas; la app no los sube a ningÃºn servidor.

### 3. Datos que se envÃ­an

**Por defecto no se envÃ­a nada.** La app no incluye ningÃºn endpoint de
analytics ni de errores.

Solo se produce una salida de datos en estos casos:

- Si se configura manualmente `analyticsEndpoint`, se envÃ­an por HTTPS los
  eventos tÃ©cnicos aceptados: `app_launch`, `server_created`,
  `server_started`, `server_stopped`, `backup_created`, `backup_restored`,
  `server_downloaded` y `analytics_enabled`, con valores pequeÃ±os como tiempo
  de arranque, tiempo encendido, tamaÃ±o de copia, proveedor/versiÃ³n o nombre de
  archivo de la copia.
- Si se configura manualmente `crashEndpoint`, se envÃ­an los informes de error.
  No hay interfaz en la app para configurarlo.
- La app contacta con GitHub para comprobar actualizaciones y con Mojang,
  Paper, Fabric o Forge para descargar servidores. Esos servicios pueden ver tu
  direcciÃ³n IP, pero no reciben datos de tus servidores ni de tus jugadores.

Nunca se envÃ­an nombres de jugadores, IPs, contraseÃ±as ni datos del servidor a
los endpoints de analytics/errores.

### 4. Base y finalidad

- El funcionamiento local (guardar servidores, ajustes y estadÃ­sticas) es
  necesario para prestar el servicio.
- La telemetrÃ­a opcional se basa en tu **consentimiento** y solo se activa si
  lo aceptas expresamente. Rechazarla borra los eventos locales guardados.
- Los informes de error se guardan siempre en local para diagnÃ³stico; solo se
  envÃ­an si existe un endpoint configurado.

### 5. Tus controles

En **Ajustes â†’ Privacidad y datos** puedes activar o desactivar la telemetrÃ­a,
borrar los eventos de uso y limpiar los errores guardados. Al eliminar un
servidor se borran tambiÃ©n sus estadÃ­sticas.

### 6. Cambios

Esta polÃ­tica puede actualizarse cuando cambien las funciones de la app. La
versiÃ³n publicada en el repositorio es la vigente.

---

## English

### 1. Data controller

The controller is the project author, published at
[github.com/hugoaldaa/local-server-manager](https://github.com/hugoaldaa/local-server-manager).
For questions or requests, open an issue in that repository.

### 2. Data stored on your device

The app uses a SQLite database (`app.db`) inside its application data folder.
It does not store servers, settings or statistics in JSON files. JSON files from
older versions are read once during migration and deleted after verification; a
SQLite copy named `app.db.bak` is kept in case recovery is needed.

| File | Contents |
| --- | --- |
| `app.db` | Servers (name, absolute paths to the JAR and Java, RAM, JVM args, Minecraft version, color and creation date), preferences (language, theme, scale, notifications, folders, retention), per-server settings, CPU/RAM samples, join/leave events with **player name** and timestamp, uptime, time played per player, technical events and up to 100 errors with message and stack trace. |
| `app.db-wal`, `app.db-shm` | Temporary SQLite files while the app is running. |
| `app.db.bak` | SQLite backup created when migrating from the previous version. |

A JSON file containing all of this is created only when you manually export a
backup from the app; the app does not use it to run and never writes it on its own.

Default retention: CPU/RAM samples 30 days, player events and totals 730 days,
and errors 100 entries. The first two periods can be changed in Settings.

Backups and Minecraft configuration files (`server.properties`, whitelist,
banlist, etc.) live in the folder you choose; the app does not upload them.

### 3. Data sent anywhere

**By default nothing is sent.** The app ships with no analytics or crash
endpoint.

Data leaves your device only in these cases:

- If `analyticsEndpoint` is configured manually, accepted technical events are
  sent over HTTPS: `app_launch`, `server_created`, `server_started`,
  `server_stopped`, `backup_created`, `backup_restored`, `server_downloaded`
  and `analytics_enabled`, with small values such as startup time, uptime,
  backup size, provider/version or backup filename.
- If `crashEndpoint` is configured manually, crash reports are sent. There is
  no UI in the app to configure it.
- The app contacts GitHub for update checks and Mojang, Paper, Fabric or Forge
  to download servers. Those services may see your IP address, but they do not
  receive your server or player data.

Player names, IPs, passwords and server data are never sent to the
analytics/crash endpoints.

### 4. Basis and purpose

- Local operation (saving servers, settings and statistics) is necessary to
  provide the app.
- Optional telemetry is based on your **consent** and only becomes active if
  you explicitly accept it. Declining deletes locally stored events.
- Crash reports are always stored locally for diagnosis; they are only sent if
  an endpoint is configured.

### 5. Your controls

In **Settings â†’ Privacy & data** you can enable or disable telemetry, clear
usage events and clear stored errors. Deleting a server also deletes its
statistics.

### 6. Changes

This policy may be updated when app features change. The version published in
the repository is the current one.
