# Changelog

Historial de versiones de **Local Server Manager**, reconstruido a partir
de los tags y commits del repositorio. Formato de [Keep a Changelog](https://keepachangelog.com/es/1.1.0/).


## v2.8.1 - Fix Fabric server download checksum handling and folder name validation (2026-12-24)

### Añadido

- Casos de prueba para slugify que cubren nombres reservados de Windows (CON, lpt1), puntos finales y rutas ./...

### Corregido

- Corregido el error de checksum que bloqueaba la descarga/instalación de servidores Fabric: cuando el proveedor no expone hash (caso de Fabric), la descarga se acepta confiando en HTTPS y en la lista de hosts permitidos, en vez de fallar.
- Corregida la normalización de nombres de carpeta para instalaciones: se eliminan puntos/espacios finales y se evitan nombres reservados de Windows y ./.., que podían provocar errores al crear la carpeta del servidor o seleccionar la ruta de destino.

### Cambios

- La validación de integridad en la descarga de servidores ahora distingue entre “checksum no coincide” y “el proveedor no publica checksum”, con mensajes más claros para el usuario.
- La vista previa de la carpeta de instalación usa la misma normalización segura del nombre que aplica el backend.

### Otros

- Verificación realizada: node --check en main/downloader.js, main/versions.js, src/renderer/download.js, main/window.js y preload.js; node --test test/versions.test.js (11/11 pruebas en verde).
- Nota: no pude reproducir un fallo específico del diálogo nativo de selección de carpeta solo con el código; si persiste, conviene indicar el sistema, la ruta elegida y el mensaje exacto que muestra la app para acotarlo.

## v2.8.0 - Fix update installation on quit and restart (2026-12-18)

### Añadido

- Indicador interno de cierre forzado (setForceClosing) en el gestor de ventana para permitir cierres de app iniciados por el actualizador.

### Corregido

- Actualizaciones descargadas que no se aplicaban al cerrar y volver a abrir la app.
- “Instalar y reiniciar” podía no completar la instalación cuando el cierre estaba interceptado por “cerrar a bandeja” o por la confirmación de servidores en ejecución.

### Cambios

- main/updater.js: al descargar una actualización se habilita autoInstallOnAppQuit = true; al instalar se fuerza el cierre antes de quitAndInstall.
- main/window.js: exporta setForceClosing para que el flujo de actualización pueda omitir la intercepción de cierre (bandeja/confirmación).

### Otros

- Verificado con node --check y ESLint en main/updater.js y main/window.js, y npm test completo en verde (119/119).

## v2.7.9 - Sync server skeleton count with real server total during load (2026-12-17)

### Añadido

- Nada.

### Corregido

- Caso donde aparecían 2 esqueletos y luego 3 servidores reales: ahora el skeleton se ajusta al total real tan pronto como se conoce.

### Cambios

- src/renderer/servers-ui.js: al refrescar la lista de servidores, en cuanto se obtiene la lista real se actualiza el skeleton al número real de servidores (por ejemplo 3) sin esperar al render final.
- Se mantiene el uso del conteo real conocido (memoria/localStorage) para el arranque inicial; si no hay dato previo, se muestran pocos placeholders (2) y se corrige al cargar.

### Otros

- Verificado con node --check (src/renderer/servers-ui.js) y npm test completo en verde (119/119).

## v2.7.8 - Fix skeleton loader as real server card spoiler and remove search hover (2026-12-16)

### Añadido

- Esqueleto de carga con misma estructura que las tarjetas reales (nombre, estado, dirección IP)
- Anchos de placeholder realistas en el esqueleto

### Corregido

- Esqueleto de carga que no se parecía a lo que se vería después.
- Hover residual en la barra de búsqueda.

### Cambios

- src/css/components.css: esqueleto reescrito como spoiler de tarjeta de servidor; eliminado hover del buscador.
- src/index.html: estructura HTML del esqueleto actualizada para coincidir con tarjetas reales.

### Otros

- Verificado: ESLint 0 errores, 119/119 tests pasando.

## v2.7.7 - Implement all remaining user-facing performance improvements (2026-12-16)

### Añadido

- Caché persistente de versiones de proveedores (Paper, Fabric, Forge, Vanilla) en SQLite con TTL de 24 h (main/downloader.js)
- Worker thread dedicado para compresión ZIP de backups, sin bloquear el hilo principal de Electron (main/backup-worker.js, main/backups.js)
- Virtualización de consola: solo 200 líneas renderizadas en el DOM en vez de 2000, historial completo conservado en memoria (src/renderer.js, src/renderer/servers-ui.js, src/renderer/console.js)
- Lazy loading de 9 scripts de pestañas de detalle (consola, jugadores, estadísticas, listas, propiedades, backups, horas muertas, notificaciones, configuración), cargados solo al abrir un servidor (src/index.html, src/renderer/bootstrap.js, src/renderer/servers-ui.js)

### Corregido

- Nada.

### Cambios

- main/downloader.js: list*Versions() consulta SQLite antes que la API externa
- main/backups.js: archiver eliminado del hilo principal, compresión delegada a Worker
- src/index.html: 9 scripts de detalle eliminados de la carga inicial
- src/renderer/bootstrap.js: función loadDetailScripts() para carga bajo demanda
- src/renderer/servers-ui.js: openServer() llama a loadDetailScripts() antes de renderizar el detalle
- src/renderer.js: nueva constante CONSOLE_DOM_LINES = 200
- src/renderer/console.js: appendLog limita el DOM a 200 nodos

### Otros

- Verificado: node --check y ESLint pasan sin errores en todos los archivos modificados.
- Pendiente: probar en build real con electron-builder para confirmar que worker_threads funciona en el empaquetado de Electron.

## v2.7.6 - Migrate legacy app data to the new data folder on update (2026-12-15)

### Añadido

- Migración automática al arrancar desde la carpeta de datos antigua (minecraft-local-server-app) a la nueva (local-server-manager): copia app.db, app.db-wal y app.db-shm cuando la BD nueva no existe o está vacía/tiene menos datos que la antigua.
- Soporte de migración también cuando solo existen los JSON legacy antiguos y la BD nueva está vacía: se copian los JSON a la carpeta nueva para que la importación existente los procese.
- Resguardo de seguridad: si hay que sobrescribir archivos en la carpeta nueva, los existentes se renombran como *.before-migration antes de copiar (no se borra nada).

### Corregido

- Corregida la pérdida aparente de servidores/ajustes tras la actualización con el nombre nuevo: los datos de la carpeta antigua se trasladan automáticamente a la nueva en el siguiente arranque (incluido el caso en que la versión renombrada ya había creado una BD nueva vacía).

### Cambios

- dataPath() ahora ejecuta la migración legacy→nueva y usa siempre la carpeta de datos nueva (userData actual), en lugar de quedarse trabajando en la carpeta antigua.
- La migración copia datos (no los elimina) desde la carpeta antigua, para no perder información.

### Otros

- Verificación: node --test test/db.test.js → 8 pruebas OK.

## v2.7.5 - Rename app to Local Server Manager and update repository references (2026-12-15)

### Añadido

- Compatibilidad al importar backups: se acepta también el formato anterior (minecraft-local-server-app) además del nuevo (local-server-manager).
- Compatibilidad de ruta de datos: si la carpeta nueva de datos de usuario no existe pero sí la anterior (minecraft-local-server-app), la app usa la anterior para conservar los datos existentes.

### Corregido

- Corregido un problema de codificación (BOM/mojibake) introducido al reescribir archivos, que provocaba un fallo en la prueba de scripts en línea de la web.

### Cambios

- Renombrada la aplicación a Local Server Manager en el nombre visible y metadatos de empaquetado: productName, artifactName, nombre de acceso directo NSIS, appx.applicationId y appx.displayName (package.json), además de títulos/textos en ventana, UI, HTML, correos, notificaciones, README/docs/web y scripts.
- Actualizadas las referencias del repositorio al nuevo nombre hugoaldaa/local-server-manager (URLs de GitHub, clonación, issues/releases/wiki y dominio de docs local-server-manager.vercel.app) en código, documentación, web y scripts.
- Actualizados el nombre interno del paquete, el User-Agent HTTP y el nombre por defecto del archivo de exportación a local-server-manager.
- Actualizado el remoto origin de git a https://github.com/hugoaldaa/local-server-manager.git.
- Se mantiene build.appx.identityName (hugoaldaa.MinecraftLocalServerManager) sin cambios para conservar la identidad del paquete en Microsoft Store.

### Otros

- Verificación: node --test test/db.test.js test/website.test.js test/checksums.test.js → 15 pruebas OK.
- Las referencias restantes a minecraft-local-server-app son intencionales: compatibilidad de formato/ruta legacy en main/db.js y menciones históricas en CHANGELOG.md.
- No se pudo renombrar la carpeta local (D:\GITHUB\minecraft-local-server-app → local-server-manager) porque está en uso por la sesión actual. Para aplicarlo, cierra la sesión y ejecuta en PowerShell (desde D:\GITHUB): Rename-Item -Path '.\minecraft-local-server-app' -NewName 'local-server-manager' (el remoto git ya quedó apuntando al repo nuevo).
- Para Microsoft Store (mismo envío de app): reserva/establece “Local Server Manager” como Product name en todos los idiomas listados, genera un paquete nuevo con estos cambios y crea un nuevo envío de certificación (no hace falta eliminar la app ni cambiar identityName).

## v2.7.4 - Harden Java path validation and backup import handling (2026-12-14)

### AÃ±adido

- ValidaciÃ³n estricta de ejecutable Java (java, javaw, java.exe, javaw.exe) para rutas/comandos de Java, con rechazo de binarios no relacionados.
- ConfirmaciÃ³n explÃ­cita en la importaciÃ³n de datos desde archivo antes de reemplazar la informaciÃ³n actual de la aplicaciÃ³n.
- Saneado de datos importados (copia de seguridad) con lista permitida de claves de settings/meta y normalizaciÃ³n de rutas Java invÃ¡lidas en ajustes y servidores.
- Prueba automatizada que verifica el saneado de ajustes peligrosos durante la importaciÃ³n y la conservaciÃ³n de ajustes vÃ¡lidos.

### Corregido

- Vulnerabilidad de ejecuciÃ³n local de binarios arbitrarios al permitir rutas javaPath no vÃ¡lidas (por configuraciÃ³n o datos importados) en comprobaciÃ³n/arranque/instalaciÃ³n.
- Riesgo de inyecciÃ³n de configuraciÃ³n maliciosa mediante archivos de importaciÃ³n (p. ej. rutas Java peligrosas o endpoint remoto de analÃ­tica).
- Falta de confirmaciÃ³n de seguridad al importar un archivo de datos que reemplaza el estado actual de la aplicaciÃ³n.

### Cambios

- La comprobaciÃ³n/arranque de servidores y la instalaciÃ³n de Forge ahora validan la ruta de Java antes de ejecutar procesos.
- La preferencia defaultJava ahora se valida al guardarse desde ajustes.
- La importaciÃ³n de copias de seguridad ahora ignora claves no permitidas (incluyendo endpoint remoto de analÃ­tica) y limpia rutas Java invÃ¡lidas en defaultJava, configuraciones por servidor y registros de servidores.
- La analÃ­tica pasa a guardarse solo en local cuando hay consentimiento; se elimina el uso de un endpoint remoto configurable desde datos/configuraciÃ³n.

### Otros

- VerificaciÃ³n ejecutada: npm test -- test/validate.test.js test/db.test.js (15 pruebas aprobadas), npm run lint (sin errores) y node --test (119 pruebas aprobadas, 0 fallos).
- Recomendaciones pendientes (no implementadas en este cambio): restringir mÃ¡s la apertura de .zip en shell:openPath a nombres/patrones de backups generados por la app, y revisar si se mantiene la IPC de diagnÃ³stico notificaciones:insert en builds de producciÃ³n.

## v2.7.3 - Fix mojibake in UI by restoring UTF-8 encoding (2026-12-11)

### Corregido

- Corregidos los caracteres raros en la barra de tÃ­tulo y en botones/controles (minimizar, maximizar, cerrar, ajustes, aviso de actualizaciÃ³n).
- Corregidos los textos en espaÃ±ol con tildes, eÃ±es y signos de apertura (Â¿/Â¡) que aparecÃ­an corruptos en toda la aplicaciÃ³n.

### Cambios

- Restaurada la codificaciÃ³n correcta (UTF-8) de los textos y sÃ­mbolos de la interfaz en src/index.html.

### Otros

- Verificada la restauraciÃ³n de los iconos de ventana y de los textos acentuados en src/index.html.
- Revisados src/renderer/*.js y src/css/*.css: no presentaban mojibake (las coincidencias encontradas eran operadores ?? de JavaScript).

## v2.7.2 - Harden gitignore and core app security flows (2026-12-09)

### AÃ±adido

- ValidaciÃ³n de seguridad en descargas HTTP: solo HTTPS, bloqueo de hosts locales/privados, allowlist por proveedor (Mojang/Paper/Fabric/Forge), validaciÃ³n de redirecciones, timeouts de conexiÃ³n/lectura y lÃ­mites de tamaÃ±o de descarga.
- Validaciones de entrada en instalaciÃ³n de servidores: proveedor/versiÃ³n permitidos, token de cancelaciÃ³n vÃ¡lido y comprobaciÃ³n de ruta de destino segura dentro del directorio base.
- Protecciones en importaciÃ³n/exportaciÃ³n de datos: lÃ­mite de tamaÃ±o al importar, validaciÃ³n de estructura/tipos/filas del backup y confirmaciÃ³n explÃ­cita antes de exportar incluyendo secretos.
- API interna de estado de seguridad (security:status) y opciÃ³n para exportar con/sin secretos desde preload (exportAllDataToFile(opts)).
- Tests de seguridad para URL/hosts permitidos y para redacciÃ³n/validaciÃ³n de backups; auditorÃ­a de dependencias (npm audit --omit=dev --audit-level=high) en CI.

### Corregido

- Riesgo de filtraciÃ³n al repositorio por .gitignore incompleto y por archivos locales/herramientas trackeados.
- ExposiciÃ³n innecesaria de permisos/navegaciÃ³n del renderer en Electron.
- Riesgo de descargas desde destinos no confiables o redirecciones no controladas en el flujo de instalaciÃ³n de servidores.
- Riesgo de importar backups malformados/excesivos y de exportar secretos sin advertencia.

### Cambios

- .gitignore reorganizado y ampliado para excluir secretos/entorno, certificados/llaves, build/logs, temporales, cobertura y carpetas de editor/SO.
- MEJORAS.md se mantiene ignorado como nota local; AGENTS.md, .prettierrc y .prettierignore se aÃ±adieron al .gitignore y se retiraron del seguimiento de Git (siguen en local).
- Endurecimiento de Electron: BrowserWindow con sandbox, contextIsolation, webSecurity y sin integraciÃ³n Node; bloqueo por defecto de permisos de sesiÃ³n y de navegaciÃ³n/window.open.
- CSP reforzada en src/index.html (base-uri, object-src, frame-ancestors, form-action, connect-src).
- ExportaciÃ³n de datos (exportAll) ahora redacta secretos por defecto (emailPass); la inclusiÃ³n de secretos queda limitada a una acciÃ³n explÃ­cita.

### Otros

- VerificaciÃ³n: npm run lint OK.
- VerificaciÃ³n: node --test test/http.test.js test/db.test.js OK (11/11).
- VerificaciÃ³n: npm test OK (113/113).
- VerificaciÃ³n: git status confirma AGENTS.md, .prettierrc y .prettierignore retirados del Ã­ndice (D) y .gitignore actualizado; MEJORAS.md sigue ignorado.

## v2.7.1 - Delay dead-hours shutdown until the last player disconnects (2026-12-08)

### AÃ±adido

- DetecciÃ³n de jugadores conectados por servidor mediante las lÃ­neas de conexiÃ³n y desconexiÃ³n.
- Aviso por chat al entrar en una hora muerta con jugadores: el servidor se apagarÃ¡ cuando se desconecte el Ãºltimo.
- Estado Â«esperando a que se desconecten los jugadoresÂ» en la pestaÃ±a Horas muertas.
- Entrada en el historial de notificaciones al iniciar la espera.
- Prueba de humo que verifica que no se apaga con jugadores y sÃ­ al irse el Ãºltimo.

### Corregido

- El servidor ya no se apaga mientras haya jugadores dentro de una hora muerta.
- Se cancela la espera si la franja termina, se desactiva o el servidor se detiene por otra causa.
- Se reintenta el apagado si hay un mantenimiento en curso en el momento de quedarse vacÃ­o.

### Cambios

- Sustituida la prÃ³rroga por Â«extiendeÂ» por la espera a que el servidor se quede vacÃ­o.
- Eliminados los avisos previos de Â«se apagarÃ¡ en X minutosÂ», que ya no aplican.
- Actualizados los textos de ayuda en espaÃ±ol e inglÃ©s.
- El programador de horas muertas ya no comparte los avisos de mantenimiento.

### Otros

- Verificado con npm test (109 tests), npm run lint y npm run format:check, todo en verde.
- Sigue aplicando la limitaciÃ³n conocida: apagado, espera y encendido automÃ¡tico solo ocurren mientras la app estÃ¡ abierta.
- El seguimiento de jugadores usa los mensajes estÃ¡ndar del servidor (joined the game / left the game).

## v2.7.0 - Add per-server dead hours scheduling with auto stop and start (2026-12-08)

### AÃ±adido

- PestaÃ±a Horas muertas por servidor, situada antes de Backups, para configurar hasta 8 franjas diarias con inicio, fin y activaciÃ³n independiente.
- Programador que apaga el servidor al inicio de cada franja y lo vuelve a encender al terminar, con soporte de franjas que cruzan medianoche y de franjas solapadas.
- Avisos por chat antes del apagado reutilizando los minutos configurados en Backups (por defecto 5 y 1).
- Notificaciones de app y email propias para el apagado y el encendido automÃ¡ticos (dead_hours_stopped / dead_hours_started).
- Tipo de historial deadhours con icono ðŸŒ™ para cada parada y arranque automÃ¡ticos.
- Estado visible en la pestaÃ±a: franja en curso y prÃ³xima franja programada.
- Tests de lÃ³gica pura y pruebas de humo para apagado/encendido y cancelaciÃ³n por arranque manual.

### Corregido

- Los avisos de mantenimiento y los de horas muertas ya no se cancelan entre sÃ­.
- Se evita duplicar Â«Servidor detenidoÂ» / Â«Servidor encendidoÂ» cuando la acciÃ³n la provoca horas muertas.
- Un arranque manual fallido ya no cancela la franja activa: el override solo se aplica si el arranque se acepta.

### Cambios

- Los avisos por chat se extraen a main/warnings.js con claves por propietario (<id>:maintenance y <id>:deadhours).
- startServer y stopServer aceptan un origen interno para distinguir las acciones de horas muertas.
- settings:set normaliza y ordena deadHours, y reprograma las horas muertas al guardar.
- La pestaÃ±a se integra con i18n (es/en), estilos y el resto de pestaÃ±as del detalle del servidor.

### Otros

- Verificado con npm test (108 tests), npm run lint y npm run format:check, todo en verde.
- LimitaciÃ³n conocida: el encendido automÃ¡tico al terminar una franja solo ocurre mientras la app estÃ¡ abierta.
- El override de un arranque manual se mantiene solo durante la ejecuciÃ³n actual de la app.

## v2.6.4 - Add startup progress screen and startup log for slow Linux boots (2026-11-29)

### AÃ±adido

- Pantalla de carga que aparece antes de abrir la base de datos, para evitar la ventana negra sin respuesta durante migraciones lentas.
- Nuevo archivo startup.log que registra cada paso del arranque con marcas de tiempo para diagnosticar bloqueos.

### Corregido

- Evita que el escritorio de Linux reporte "no responde" cuando el arranque se bloquea en la migraciÃ³n de la base de datos u otra operaciÃ³n sÃ­ncrona del hilo principal.

### Cambios

- La ventana principal se crea antes de initDb(); la interfaz definitiva (index.html) se carga tras terminar las migraciones.
- Los sondeos de estadÃ­sticas y logs se inician 1 segundo despuÃ©s de mostrar la interfaz, sin competir con el primer pintado.
- Las lecturas de ajustes usan valores seguros mientras la base de datos aÃºn no estÃ¡ lista.
- Los fallos de arranque muestran un diÃ¡logo de error en vez de fallar en silencio.

### Otros

- Verificado con npm run lint: sin errores.
- Verificado con npm test: 98 pruebas pasadas, 0 fallos.
- Verificado con npm run format:check: formato correcto.

## v2.6.3 - Show startup progress and log slow Linux boots (2026-11-29)

### AÃ±adido

- Nueva pantalla de carga que aparece nada mÃ¡s abrir la app, antes de tocar la base de datos.
- Nuevo archivo startup.log con marcas de tiempo de cada paso del arranque y de los errores.

### Corregido

- Se evita que el usuario vea una ventana negra sin respuesta durante migraciones lentas o bloqueos de arranque.
- Los fallos de arranque ahora muestran un diÃ¡logo y quedan registrados en startup.log en lugar de fallar silenciosamente.

### Cambios

- La ventana principal se crea antes de initDb() y carga la interfaz definitiva cuando las migraciones terminan.
- Los sondeos de estadÃ­sticas y logs se inician 1 segundo despuÃ©s de cargar la interfaz, para no competir con el primer pintado.
- Las lecturas de ajustes usan valores seguros mientras la base de datos aÃºn no estÃ¡ lista.

### Otros

- Verificado con npm run lint: sin errores.
- Verificado con npm test: 98 pruebas pasadas, 0 fallos.
- Verificado con npm run format:check: formato correcto.
- Los cambios estÃ¡n en el working tree; hay que generar una nueva versiÃ³n para probarlos en Linux.

## v2.6.2 - Fix CI tests for email translations and website download links (2026-11-29)

### AÃ±adido

- AÃ±adidas las siete claves settings.emailSave* que faltaban en el diccionario inglÃ©s de src/i18n.js.

### Corregido

- Corregidos los dos fallos de test/i18n.test.js: ahora los diccionarios espaÃ±ol e inglÃ©s tienen las mismas claves y todas las claves usadas existen en ambos.

### Cambios

- El test de la web acepta comillas simples o dobles y espacios alrededor de var EXE, compatible con el formato actual de web/index.html.

### Otros

- Verificado con npm run lint: sin errores.
- Verificado con npm test: 98 pruebas pasadas, 0 fallos.
- Verificado con npm run smoke: 7 pruebas pasadas, 0 fallos.
- Verificado con npm run format:check: formato correcto.
- Los cambios estÃ¡n en el working tree (src/i18n.js y test/website.test.js); hay que commitearlos y empujarlos para que el workflow de GitHub vuelva a pasar.

## v2.6.1 - Show current server session uptime in statistics (2026-11-29)

### AÃ±adido

- Se muestra la duraciÃ³n de la sesiÃ³n actual en la tarjeta â€œHoras encendidoâ€ de la pestaÃ±a EstadÃ­sticas, como subtÃ­tulo bajo el total acumulado, visible solo cuando el servidor estÃ¡ en marcha.
- Nuevo campo currentSessionMs en el resumen de estadÃ­sticas (estadisticas:resumen) para exponer el tiempo de la sesiÃ³n en curso.
- Nuevos campos de exportaciÃ³n: horas_sesion_actual_ms en el CSV y horasSesionActualMs en el JSON.
- Clave de traducciÃ³n stats.currentSession en espaÃ±ol e inglÃ©s.

### Corregido

- Sin correcciones.

### Cambios

- computeUptimeMs se mantiene como tiempo total acumulado; se aÃ±adiÃ³ computeCurrentSessionMs para calcular Ãºnicamente la sesiÃ³n actual a partir de currentSessionStart.
- getServerMetrics, buildServerCsv y buildServerJson incluyen ahora la duraciÃ³n de la sesiÃ³n actual.

### Otros

- Se verificÃ³ con node --test test/estadisticas.test.js: 25 pruebas pasadas, 0 fallos. No se ejecutÃ³ el resto de la suite de tests.

## v2.6.0 - Add email settings save button and encrypt SMTP password with safeStorage (2026-11-28)

### AÃ±adido

- Nuevo mÃ³dulo main/email.js con configuraciÃ³n SMTP, construcciÃ³n de contenido y envÃ­o de correos de notificaciÃ³n/prueba mediante nodemailer.
- Nuevas preferencias globales de correo: activaciÃ³n, host, puerto, SSL/TLS, usuario, contraseÃ±a, remitente, destinatario y categorÃ­as emailNotifyServer, emailNotifyPlayers, emailNotifyBackups.
- Nueva secciÃ³n â€œNotificaciones por correoâ€ en Ajustes con formulario SMTP, toggles por categorÃ­a y botÃ³n de envÃ­o de prueba.
- Nuevo IPC email:test y puente window.api.testEmail() para validar la configuraciÃ³n SMTP desde la UI.
- Caso de smoke test para verificar que shouldEmailNotify respeta las preferencias de correo.
- BotÃ³n â€œGuardar datosâ€ en la secciÃ³n de notificaciones por correo para guardar explÃ­citamente la configuraciÃ³n SMTP y los toggles de email.
- Cifrado de la contraseÃ±a SMTP con safeStorage de Electron al persistir emailPass.
- MigraciÃ³n de arranque para cifrar contraseÃ±as SMTP previamente guardadas en texto plano.

### Corregido

- Se evitÃ³ acoplar el envÃ­o de correo al historial persistente en espaÃ±ol: el email usa el payload localizado generado por el sistema de notificaciones existente.
- Se evita dejar la contraseÃ±a SMTP en texto plano cuando Electron safeStorage estÃ¡ disponible.

### Cambios

- main/notifications.js ahora soporta despacho opcional por email ademÃ¡s del toast/notificaciÃ³n nativa, reutilizando buildNotification() para el contenido.
- main/index.js amplÃ­a PREF_KEYS y la validaciÃ³n de prefs:set para las nuevas opciones de correo.
- preload.js, src/index.html, src/renderer/settings.js y src/i18n.js se actualizaron para exponer, mostrar y traducir la configuraciÃ³n de notificaciones por correo.
- package.json y package-lock.json incluyen la dependencia nodemailer.
- src/renderer/settings.js ahora guarda la configuraciÃ³n de correo mediante una acciÃ³n explÃ­cita y muestra confirmaciÃ³n visual.
- main/stores.js maneja emailPass como secreto cifrado (__safe: v1) con fallback cuando el cifrado no estÃ¡ disponible.
- main/index.js ejecuta migrateEmailPass() tras inicializar la base de datos.
- src/index.html y src/i18n.js incluyen el nuevo botÃ³n/textos ES/EN.

### Otros

- VerificaciÃ³n: node --check main/email.js; node --check main/notifications.js; node --check main/index.js; node --check preload.js; node --check src/renderer/settings.js; node --check src/renderer/events.js.
- VerificaciÃ³n: npm.cmd test -- test/smoke.test.js (7 pruebas, 0 fallos).
- VerificaciÃ³n: npm.cmd install --ignore-scripts para actualizar lockfile con nodemailer.
- Nota: la contraseÃ±a SMTP queda almacenada en settings/SQLite; considerar safeStorage en una mejora futura.
- VerificaciÃ³n: node --check main/stores.js; node --check main/index.js; node --check src/renderer/settings.js.
- Nota: si safeStorage no estÃ¡ disponible en el entorno, la app usa fallback a texto plano para no impedir el guardado; en entornos normales de Electron deberÃ­a cifrarse.

## v2.5.3 - Configure per-server maintenance warning minutes (2026-11-27)

### AÃ±adido

- Campo Â«Minutos de avisoÂ» en la pestaÃ±a Â«BackupsÂ» para configurar varios avisos antes del backup o reinicio.
- Acepta minutos separados por comas, por ejemplo 10, 5, 1, con un mÃ¡ximo de 6 avisos y valores entre 1 y 120 minutos.
- Valor por defecto [5, 1] para servidores sin configuraciÃ³n previa o exportaciones antiguas.
- Traducciones en espaÃ±ol e inglÃ©s para el campo, la pista y el error de validaciÃ³n.
- Pruebas de normalizaciÃ³n de minutos y de envÃ­o de varios avisos por chat.

### Corregido

- El lÃ­mite de avisos ya no descarta el aviso mÃ¡s prÃ³ximo al mantenimiento.
- Los minutos duplicados, fuera de rango o no vÃ¡lidos se ignoran sin romper la programaciÃ³n.

### Cambios

- main/maintenance.js sustituye los avisos fijos de 5 y 1 minuto por una lista configurable de trabajos y conserva elrecordatorio Â«Â¡Guardad vuestro progreso!Â» en el aviso final.
- src/renderer/backups.js carga, valida y guarda maintenanceWarnMinutes junto al resto de ajustes de backup y reinicio.
- src/index.html, src/css/screens.css y src/i18n.js incorporan el nuevo campo en la interfaz.
- Si se introducen mÃ¡s de 6 minutos, se conservan los mÃ¡s cercanos al mantenimiento.

### Otros

- No se ampliÃ³ la base de datos: settings ya almacena el JSON por servidor y exportAll / importAll ya lo incluyen.
- Linter limpio: npx eslint . sin errores ni advertencias.
- Pruebas pasando: 96 tests correctos con node --test.
- Los cambios siguen pendientes en el Ã¡rbol de trabajo; no se ha creado el commit.

## v2.5.2 - Add maintenance chat warnings and per-server notification history (2026-11-27)

### AÃ±adido

- Avisos automÃ¡ticos por chat del servidor de Minecraft 5 minutos y 1 minuto antes del mantenimiento programado, tanto para backup como para reinicio.
- Tabla notificaciones en SQLite con server_id, tipo, mensaje y ts, con Ã­ndice por servidor y fecha.
- Registro automÃ¡tico de eventos de encendido, apagado, reinicio y backup; cada evento se guarda una sola vez.
- Nueva pestaÃ±a Â«NotificacionesÂ» entre Â«BackupsÂ» y Â«AjustesÂ», con historial por servidor, botÃ³n de actualizar y botÃ³n de limpiar.
- Traducciones completas en espaÃ±ol e inglÃ©s para la nueva pestaÃ±a y sus textos.

### Corregido

- Se eliminaron las entradas duplicadas de apagado, encendido y backup que podÃ­an generarse al programar backup y reinicio a la misma hora.
- Los avisos de chat ahora se envÃ­an realmente con el comando say del servidor y se reflejan tambiÃ©n en la consola de la app.

### Cambios

- main/maintenance.js programa los avisos de chat junto al trabajo de mantenimiento y adapta el mensaje segÃºn se vaya a apagar el servidor o solo a crear el backup.
- main/backups.js guarda la notificaciÃ³n de backup en un Ãºnico punto, incluidos los backups manuales.
- main/servers.js guarda encendido y apagado, y elimina las notificaciones del servidor cuando este se borra.
- main/notificaciones.js expone la lectura, limpieza e inserciÃ³n de notificaciones mediante IPC.
- main/db.js sube el esquema a la versiÃ³n 2, mantiene compatibilidad con exportaciones antiguas y evita repetir la migraciÃ³n en cada arranque.
- preload.js, src/index.html, src/renderer/detail.js, src/renderer/servers-ui.js y src/css/screens.css integran la nueva pestaÃ±a en la interfaz.

### Otros

- Linter limpio: npx eslint . sin errores ni advertencias.
- Pruebas pasando: 95 tests correctos con node --test.
- Se aÃ±adieron pruebas de persistencia, export/import, historial por servidor y avisos de 5 y 1 minuto.

## v2.5.1 - Unify backup and restart scheduling into a single maintenance scheduler v2 (2026-11-27)

### AÃ±adido

- Nuevo programador unificado main/maintenance.js que ejecuta backup automÃ¡tico y reinicio programado en un solo trabajo por servidor con node-schedule, soportando intervalos (1h/6h/12h) y diario.
- ExportaciÃ³n de stopServer y startServer desde main/servers.js.

### Corregido

- Error stopServer is not a function al ejecutar el mantenimiento programado.

### Cambios

- main/backups.js y main/restart.js: se eliminÃ³ la programaciÃ³n antigua (se unificÃ³ en maintenance.js); backups.js conserva createBackup, restoreBackup, resolveBackupDir e IPC.
- main/index.js usa initMaintenance(), scheduleServerMaintenance() y cancelAllServerMaintenance(); al guardar ajustes y al cambiar la carpeta de backups se reprograma el mantenimiento.
- main/servers.js: ya no cancela el backup al eliminar un servidor (lo hace maintenance desde el evento delete).
- test/smoke.test.js adaptado a la nueva API de mantenimiento.
- scripts/release.mjs: el commit de release empieza ahora con v2.x.x - nombre de la release como primera lÃ­nea.
- scripts/release.mjs: se eliminÃ³ la pregunta interactiva "Â¿Usar la propuesta de commits como notas? (s/N):" (se usa automÃ¡ticamente si hay commits pendientes).

### Otros

- Linter limpio y pruebas pasando (91 tests).

## v2.5.0 - Add daily time picker and unified backup+restart scheduling with server-off backup (2026-11-27)

### AÃ±adido

- Selector de hora (<input type="time">) con la etiqueta "A las" para el backup automÃ¡tico y para el reinicio programado; solo se muestra cuando se elige "Una vez al dÃ­a" en cada uno.
- Ajustes persistentes autoBackupTime y autoRestartTime (HH:MM) por servidor.
- Nuevo programador unificado main/maintenance.js que ejecuta backup y/o reinicio en un solo trabajo por servidor con node-schedule, soportando intervalos (1h/6h/12h) y diario a hora fija.
- Cuando backup y reinicio coinciden a la misma hora: detiene el servidor, hace el backup con el servidor apagado y lo vuelve a encender.

### Corregido

- La falta de espacio entre el texto de "Backup automÃ¡tico" / "Reinicio programado" y sus botones.
- Posibilidad de elegir la hora exacta cuando se selecciona "Una vez al dÃ­a" en backup y reinicio.
- Prioridad y orden cuando ambas tareas coinciden: el backup se hace primero con el servidor parado, y luego se reinicia (se vuelve a encender).

### Cambios

- Se aumentÃ³ el espacio (gap: 16px) entre el texto y los botones/selectores en ambas filas de la pestaÃ±a Backups, y se aÃ±adieron estilos para el selector de hora y la etiqueta "A las".
- main/backups.js y main/restart.js: se eliminÃ³ la programaciÃ³n antigua (se unificÃ³ en maintenance.js); backups.js conserva createBackup, restoreBackup, resolveBackupDir e IPC.
- main/index.js usa initMaintenance(), scheduleServerMaintenance() y cancelAllServerMaintenance(); al guardar ajustes y al cambiar la carpeta de backups se reprograma el mantenimiento.
- main/servers.js: ya no cancela el backup al eliminar un servidor (lo hace maintenance desde el evento delete).
- test/smoke.test.js adaptado a la nueva API de mantenimiento.

### Otros

- Se verificÃ³ que funcionan ambas opciones (backup y reinicio), incluida la combinada con el servidor apagado â†’ backup â†’ encendido.
- Linter limpio y las 91 pruebas del suite pasan, incluida la de consistencia de claves es/en de las nuevas traducciones.

## v2.4.2 - Fix GitHub release publishing race and release notes path (2026-11-25)

### AÃ±adido

- AÃ±adido el job prepare-release, que crea la release en GitHub antes de que empiecen los builds en paralelo.
- AÃ±adido scripts/upload-release-assets.mjs para subir los ficheros de dist/ con gh release upload --clobber.
- AÃ±adidos los scripts build:win:local y build:linux:ci para compilar sin publicar desde electron-builder.

### Corregido

- Corregida la carrera entre Windows y Linux al crear la misma release, que causaba Unexpected end of JSON input al publicar.
- Corregida la ruta de las notas: release-notes.md â†’ build/release-notes.md. Desaparece el aviso ENOENT y los instaladores vuelven a incluir las notas.
- Corregidos los reintentos cuando la release ya tenÃ­a assets parciales: ahora se sobrescriben con --clobber.

### Cambios

- build:ci ya no usa --publish always; la subida la hace gh.
- Los jobs de compilaciÃ³n ya no reciben GH_TOKEN para publicar; solo lo reciben los jobs de subida y notas.
- RELEASE_GUIDE.md documenta el nuevo flujo y releaseInfo.releaseNotesFile.

### Otros

- Verificado en local: lint, 91 tests y build de Windows sin avisos; latest.yml contiene releaseNotes.

## v2.4.1 - Improve backups tab spacing and item layout (2026-11-25)

### AÃ±adido

- Estado :hover en .backup-item (fondo y borde mÃ¡s claros al pasar el mouse).
- TransiciÃ³n suave (background, border-color) en los Ã­tems de backup.
- flex: 1 y min-width: 0 en .backup-info para que los nombres largos se recorten con puntos suspensivos en lugar de desbordarse.

### Corregido

- Ãtems de lista de backups muy pegados entre sÃ­ y con poco espacio interno.
- Controles de "Backup automÃ¡tico" y "Reinicio programado" demasiado juntos (checkbox, select y botÃ³n "Guardar").
- Nombres de archivos de backup largos que se salÃ­an del contenedor.

### Cambios

- .backup-item: padding interno 12px 14px â†’ 14px 16px
- .backups-list: padding 14px 20px â†’ 16px 20px y gap entre backups 8px â†’ 12px
- .auto-backup-row: gap entre controles 10px â†’ 14px
- .backup-auto-config: padding inferior 18px â†’ 22px
- .backup-info .bname: fuente 12px â†’ 13px, color de texto y recorte por puntos suspensivos
- .backup-actions: gap entre iconos 8px â†’ 10px
- Ajustes proporcionales en media queries (â‰¤1300px y â‰¤1100px) para pantallas estrechas.

### Otros

- Solo se modificaron archivos CSS (src/css/screens.css y src/css/responsive.css). No se tocÃ³ HTML ni JavaScript.

## v2.4.0 - Add bilingual release notes with free Gemini translation & Improve consent dialog spacing and button layout (2026-11-25)

### AÃ±adido

- Notas de release bilingÃ¼es en GitHub: cada secciÃ³n en espaÃ±ol se reproduce justo debajo en inglÃ©s (AÃ±adido/Added, Corregido/Fixed, Cambios/Changed, Otros/Other) y el aviso de verificaciÃ³n aparece en ambos idiomas.
- TraducciÃ³n automÃ¡tica de las viÃ±etas con Gemini, en el tier gratuito de Google AI Studio: sin coste mientras el proyecto no tenga facturaciÃ³n vinculada. Si falta GEMINI_API_KEY o la API falla, la release se publica igualmente solo en espaÃ±ol y el workflow avisa sin bloquearse.
- ValidaciÃ³n de la traducciÃ³n: se comprueba que el nÃºmero y el orden de las viÃ±etas se conserven antes de publicar.
- Secreto GEMINI_API_KEY en el workflow y procedimiento de configuraciÃ³n documentado en RELEASE_GUIDE.md.

### Corregido

- El workflow de CI instala el binario de Electron antes de ejecutar los tests en paralelo, evitando el error resources.pak: File exists en GitHub Actions.

### Cambios

- Se sustituye OpenAI por Gemini como proveedor de traducciÃ³n para que la traducciÃ³n no tenga coste.
- El cuerpo de la release se genera en build/release-notes-bilingual.md; build/release-notes.md sigue alimentando el banner de actualizaciÃ³n de la app en espaÃ±ol.
- Ajuste de espaciado y botones del diÃ¡logo de consentimiento.

### Otros

- AÃ±adidos 4 tests: formato bilingÃ¼e, orden de viÃ±etas, llamada a Gemini simulada y ausencia de clave. npm run lint y npm test (91/91) pasan.
- El banner de actualizaciÃ³n de la app continÃºa en espaÃ±ol; la traducciÃ³n afecta solo al cuerpo de la release de GitHub.

## v2.3.0 - Migrate app data from JSON to SQLite (better-sqlite3 13.2.0) (2026-11-25)

### AÃ±adido

- MigraciÃ³n automÃ¡tica desde los cinco JSON anteriores: se importan en una transacciÃ³n, se verifica el contenido contra los archivos de origen y solo entonces se eliminan. Se conserva app.db.bak como copia de seguridad en SQLite.
- ExportaciÃ³n e importaciÃ³n global de todos los datos (data:export / data:import), con diÃ¡logos de archivo y validaciÃ³n del formato, sin sustituir los formatos CSV/JSON de estadÃ­sticas ya existentes.
- Botones para exportar e importar los datos en Ajustes â†’ Privacidad y datos.
- Tests de migraciÃ³n, rollback, exportaciÃ³n e importaciÃ³n de la base de datos, incluido el caso en que la migraciÃ³n falla y debe conservar los JSON.

### Corregido

- logCrash ya no intenta usar la base de datos antes de inicializarla, por lo que no oculta el error real si falla la migraciÃ³n.
- Al eliminar un servidor, saveServerMap() ahora borra tambiÃ©n sus filas antiguas; antes INSERT OR REPLACE dejaba registros huÃ©rfanos.
- Tema e idioma se migran desde localStorage y la clave antigua se elimina siempre, incluso cuando ya existÃ­a la preferencia en la base de datos.
- La importaciÃ³n solo acepta columnas conocidas, evitando que un JSON manipulado pueda construir SQL arbitrario.
- El mÃ³dulo nativo se recompila para Electron en npm start/npm run dev y para Node en npm test/npm run smoke; antes fallaba por incompatibilidad de ABI.

### Cambios

- Toda la persistencia local pasa de electron-store a SQLite (app.db): servidores, ajustes, estadÃ­sticas, analytics y errores. La app ya no escribe datos en JSON salvo exportaciÃ³n explÃ­cita del usuario, y electron-store se elimina de las dependencias.
- Las muestras de CPU/RAM y los eventos de jugadores se insertan en lotes y se podan con consultas por rango, en lugar de reescribir un array completo cada 15 segundos.
- better-sqlite3 se actualiza a v13 para soportar la V8 de Electron 45, se desempaqueta del ASAR y se documenta la reconstrucciÃ³n del nativo.
- PRIVACY.md, README.md, CONTRIBUTING.md y CHANGELOG.md se actualizan para describir app.db, WAL y app.db.bak.

### Otros

- Si no hay prebuild disponible, hace falta un toolchain de C++ (Visual Studio Build Tools en Windows) para compilar better-sqlite3; electron-builder ya hace el rebuild al empaquetar.

## Sin publicar

### Cambios

- Toda la persistencia local pasa de `electron-store` a una base de datos SQLite (`app.db`): servidores, ajustes, estadÃ­sticas, analytics y errores. Ya no se escriben datos de la app en JSON; `electron-store` se elimina de las dependencias.
- Las muestras de CPU/RAM y los eventos de jugadores se insertan en transacciones y se podan con consultas por rango, en lugar de reescribir un array completo cada 15 segundos.
- Tema e idioma se guardan en la base de datos; los valores antiguos de `localStorage` se migran una sola vez y se eliminan.
- La configuraciÃ³n de empaquetado desempaqueta `better-sqlite3` del ASAR para asegurar que el mÃ³dulo nativo funcione en la app instalada. La dependencia se actualiza a v13 para soportar la V8 de Electron 45; `npm start`/`npm run dev` recompilan el mÃ³dulo para Electron y `npm test`/`npm run smoke` para Node.

### AÃ±adido

- MigraciÃ³n automÃ¡tica desde los cinco JSON anteriores: se importan en una transacciÃ³n, se verifica el contenido y solo entonces se eliminan. Se conserva `app.db.bak` como copia de seguridad en SQLite.
- ExportaciÃ³n e importaciÃ³n global de todos los datos (`data:export` / `data:import`), sin sustituir los formatos CSV/JSON de estadÃ­sticas ya existentes.
- Tests de migraciÃ³n, exportaciÃ³n e importaciÃ³n de la base de datos.

## v2.2.2 - Release fix (2026-11-24)

### Corregido

- Release fix.

## v2.2.1 - Logo background fix (2026-11-24)

### AÃ±adido

- New app icon.

### Corregido

- Old app icon.

### Cambios

- Assets icon for Win & Linux builds.

## v2.2.0 - Upgrade Electron 28 â†’ 45 (2026-11-24)

### AÃ±adido

- Nuevo script npm run build:linux:local para generar AppImage/.deb sin publicar en GitHub (build:linux sigue publicando).
- Entrada de changelog para esta actualizaciÃ³n.

### Corregido

- Resueltos los avisos de severidad alta de systeminformation y brace-expansion.
- Eliminado el error de validaciÃ³n de configuraciÃ³n al empaquetar con electron-builder 26.

### Cambios

- ActualizaciÃ³n de runtime: Electron 28.3.3 â†’ 45.4.1, electron-builder 24.13.3 â†’ 26.18.1 y electron-updater â†’ 6.8.11.
- Seguridad: systeminformation actualizado a 5.33.26 y brace-expansion fijado a 5.1.0 mediante overrides.
- Build/Linux: la configuraciÃ³n antigua linux.desktop no es vÃ¡lida en electron-builder 26; se sustituye por desktopName + linux.syncDesktopName para mantener la asociaciÃ³n de la ventana con el archivo .desktop.
- CI: Node 20 â†’ 22 en los workflows de lint y release.
- DocumentaciÃ³n: se actualizan los requisitos de desarrollo en README.md.

### Otros

- No hay migraciÃ³n de datos ni borrado: los JSON de %APPDATA%\minecraft-local-server-app (servers.json, settings.json, serverStats.json, analytics.json, crashes.json) se leen igual.
- Ãšnico cambio para desarrolladores: hace falta Node 22+.
- Quedan 6 avisos moderados en la cadena de dependencias de desarrollo de electron-builder; corregirlos exige bajar a electron-builder 25.1.0, asÃ­ que se dejaron.

## Sin publicar

### Cambios

- Actualizado Electron de 28.3.3 a 45.4.1, electron-builder de 24.13.3 a 26.18.1 y electron-updater a 6.8.11. La configuraciÃ³n Linux usa `desktopName`/`syncDesktopName` en lugar del antiguo bloque `desktop`, y CI pasa a Node 22.
- Actualizado `systeminformation` a 5.33.26 y fijada `brace-expansion` 5.1.0 mediante `overrides` para resolver avisos de seguridad.
- AÃ±adido `npm run build:linux:local` para builds Linux sin publicaciÃ³n (el script `build:linux` publica en GitHub).

### Otros

- No se borra ni se migra ningÃºn dato del usuario: los JSON de `userData` se leen igual con la nueva versiÃ³n.

## v2.1.0 - Privacy Features (2026-11-24)

### AÃ±adido

- Selector â€œPerÃ­odo de jugadoresâ€ en EstadÃ­sticas â†’ Jugadores (por defecto Todo), independiente del perÃ­odo del grÃ¡fico.
- El selector superior ahora se identifica como â€œPerÃ­odo del grÃ¡ficoâ€ y solo afecta a Jugadores por dÃ­a y a su lista de conexiones diarias.
- PolÃ­tica de privacidad en PRIVACY.md, en espaÃ±ol e inglÃ©s.

### Corregido

- La grÃ¡fica de jugadores por dÃ­a ya no se corta: se eliminÃ³ el <svg> anidado y ahora se dibuja directamente en el contenedor con overflow-x, por lo que aparece la barra horizontal.
- El perÃ­odo superior ya no filtra las tarjetas de resumen (horas encendido, picos CPU/RAM) ni los momentos con mÃ¡s jugadores.
- README de privacidad actualizado: faltaban los eventos backup_restored y server_downloaded, y no se avisaba de que los stack traces pueden incluir rutas locales.

### Cambios

- El nuevo perÃ­odo de jugadores afecta solo a tiempo jugado y dÃ­as activos; Ãšltima vez visto sigue siendo absoluto.
- El encabezado de Ajustes admite ì—¬ëŸ¬ lÃ­neas para acomodar los nuevos controles.
- La exportaciÃ³n refleja lo que se ve en pantalla: grÃ¡fica con su perÃ­odo, jugadores con el suyo y el resto sin filtrar.

### Otros

- No se borra ningÃºn archivo ni dato del usuario.
- Se quitÃ³ el <svg> estÃ¡tico que habÃ­a dentro de .stats-chart-body.
- Se eliminÃ³ el comportamiento anterior de un Ãºnico perÃ­odo global que afectaba a toda la pestaÃ±a de estadÃ­sticas.

## v2.0.0 - Major release v2.0.0 (2026-11-24)

### AÃ±adido

- ## v2.0.0 - Estabilidad y control total
- ### AÃ±adido
- SelecciÃ³n automÃ¡tica de Java 8/17/21 segÃºn la versiÃ³n de Minecraft del servidor (la versiÃ³n queda guardada al instalar).
- `SHA256SUMS` publicado en cada release y enlazado desde la web para verificar la descarga.
- ### Corregido
- Aviso antes de arrancar si el puerto del servidor ya estÃ¡ ocupado.
- Los fallos que no se arreglan solos (Java incompatible, EULA sin aceptar, puerto ocupado) ya no se reintentan.
- El temporizador de 10 s para forzar la parada se cancela cuando el proceso sale.- Los botones de descarga de la web apuntaban a nombres de archivo con espacios que no existÃ­an.
- ### Cambios
- VersiÃ³n mayor por el alcance del trabajo: no rompe servidores, ajustes ni backups existentes.
- El renderer se ha dividido en 19 mÃ³dulos y se han aÃ±adido smoke tests del proceso principal (sin cambios visibles).
- Las notas de release mantienen sus secciones desde el tag hasta GitHub y se muestran con markdown seguro dentro de la app.
- CHANGELOG histÃ³rico normalizado: cabeceras uniformes y viÃ±etas `- -` corregidas.
- Web de descarga actualizada con las funciones nuevas y compatibilidad corregida (Vanilla, Paper, Fabric y Forge).
- ### Otros
- Licencia MIT aÃ±adida al proyecto.
- La firma de Windows con SignPath sigue en trÃ¡mites; mientras tanto, verifica el instalador con `SHA256SUMS`.

## v1.9.7 - Statistics patch v3 (2026-11-10)

- Statistics patch v3

## v1.9.6 - Statistics patch v2 (2026-11-10)

- Statistics patch v2.

## v1.9.5 - Statistics patch (2026-11-09)

- 1. Columnas siempre rellenas (renderer)
- Antes, si un jugador no tenÃ­a tiempo acumulado, las celdas se veÃ­an vacÃ­as. Ahora renderStatsPlayers siempre muestra:
- Tiempo jugado: 0 min en vez de vacÃ­o.
- DÃ­as activos: 0 en vez de vacÃ­o.
- Ãšltima vez visto: fecha/hora si hay eventos, o â€” si no.
- 2. Nueva columna "Ãšltima vez visto" (main + renderer)
- getPlayerList ahora calcula el Ãºltimo evento (join/leave) de cada jugador y lo devuelve como lastSeen. La tabla lo muestra como fecha legible. AsÃ­, aunque el tiempo jugado sea 0, se ve cuÃ¡ndo entrÃ³ por Ãºltima vez.
- 3. Filtro rÃ¡pido por perÃ­odo (HTML + renderer)
- Se aÃ±adiÃ³ un selector en la pestaÃ±a EstadÃ­sticas: Todo / Ãšltimos 7 dÃ­as / Ãšltimos 30 dÃ­as. Al elegir uno, se vuelve a cargar filtrando por ese rango. El filtro se envÃ­a al IPC estadisticas:jugadores (ya soportado).
- 4. Auto-refresco mientras el servidor estÃ¡ activo (renderer)
- Las estadÃ­sticas ahora se recargan solas cada 10 segundos si:
- EstÃ¡s en la pestaÃ±a EstadÃ­sticas, y
- El servidor estÃ¡ en marcha.
- AsÃ­ no hace falta pulsar "Actualizar" para ver los datos mientras juegan. Se detiene al cambiar de pestaÃ±a.
- 5. ExportaciÃ³n completa
- CSV y JSON ahora incluyen la columna de Ãºltima vez visto.

## v1.9.4 - White-list patch (2026-10-18)

- White-list patch

## v1.9.3 - Linux patch (2026-10-18)

- Linux patch.

## v1.9.2 - Nuevo icono Linux (2026-10-17)

- Nuevo icono Linux

## v1.9.1 - Jar patch (2026-10-17)

- Ahora ya puedes seleccionar bien el jar a la hora de aÃ±adir un servidor.

## v1.9.0 - Statistics panel (2026-10-17)

- **EstadÃ­sticas por servidor completas** (Fases 1â€“4): historial persistente de muestras CPU/RAM, eventos de jugadores del log (`joined`/`left`) con retenciÃ³n configurable, horas encendido, picos de CPU/RAM, jugadores por dÃ­a (conexiones incluidas), momentos con mÃ¡s jugadores, tiempo jugado por jugador, y una pestaÃ±a Â«EstadÃ­sticasÂ» en el detalle del servidor.
- **ExportaciÃ³n de estadÃ­sticas**: a CSV o JSON, elegible en la pestaÃ±a Â«EstadÃ­sticasÂ» (`estadisticas:export` devuelve ambos formatos).
- **Filtros por rango** en las consultas de estadÃ­sticas (`desde`/`hasta` opcionales en `estadisticas:resumen` y `estadisticas:jugadores`); la interfaz todavÃ­a no los usa.
- **RetenciÃ³n configurable** en Ajustes: `retentionSamples` (muestras, 30 dÃ­as por defecto, mÃ¡ximo 365) y `retentionEvents` (eventos y totales, 730 dÃ­as por defecto, mÃ¡ximo 3650).
- **Pico destacado y conexiones por dÃ­a** en la pestaÃ±a Â«EstadÃ­sticasÂ»: tarjeta con el mÃ¡ximo de jugadores concurrentes y listado de conexiones por dÃ­a debajo de la grÃ¡fica de jugadores.

## v1.8.1 - Debug creating servers (2026-10-13)

- Now it works when you download and install a server version.

## v1.8.0 - New server/jar implementations (2026-10-12)

- `webContents.send` sobre ventana destruida | `sendToRenderer()` en `main/state.js` (guarda `isDestroyed` en ventana y webContents); usado en servers/crash/updater/window/stats.
- Escritura a stdin de un proceso muerto | `writeStdin()` en `main/state.js` (guarda `writable`/`destroyed`/`writableEnded`) + handler `stdin.on('error')`.
- Argumentos JVM con comillas partidos mal | `splitArgs()` en `main/validate.js` (respeta comillas simples/dobles).
- Backups sin flush de mundo | `quiesce()`/`resume()` en `main/backups.js` (`save-off` + `save-all flush` + `save-on`).
- Servidores iniciados fuera de la app indistinguibles | DetecciÃ³n por PID (`isJarRunning`) expuesta en tarjetas/barra + banner `#servers-banner` y `status.external*`.
- Sin suite de tests | `test/*.test.js` con `node:test` (29 pruebas: validate, properties, servers, i18n, versions, http) y script `npm test`.
- CI solo lint | `.github/workflows/lint.yml` ejecuta `npm test` tras ESLint.
- Sin instalador de servidores | `main/downloader.js`: descarga **Vanilla** (manifest de Mojang) y **Paper** (API v3 `fill.papermc.io`, verificado con SHA-256).
- Riesgo de Java incompatible | `minJavaFor()` (`main/versions.js`) + aviso en vivo del wizard vÃ­a `javaCheck`.
- Descargas sin cancelar | `downloads:cancel` con `AbortController`; progreso por evento `downloads:progress`.
- Sin proveedor Fabric | `server/jar` de `meta.fabricmc.net` (loader/installer estables mÃ¡s recientes); nuevo `parseFabricGameVersions()`.
- Sin proveedor Forge | `promotions_slim.json` + instalador Maven `--installServer`; arranque args-based (`@user_jvm_args.txt` + `win_args.txt`/`unix_args.txt`), con `parseForgePromotions()`/`forgeArgsRelPath()`.
- Modal sin semÃ¡ntica ni teclado | `role="dialog"`/`aria-modal`/`aria-labelledby`, `aria-label` traducible (`data-i18n-aria`), `aria-selected` en pestaÃ±as, Escape para cerrar y foco al abrir.
- `downloader.js` mezclaba red y lÃ³gica | Capa HTTP extraÃ­da a `main/http.js` (redirecciones, `fetchText`/`fetchJson`, `sha256File`, `downloadToFile`) con test propio.
- Versiones en `undefined` al elegir (Paper) | `parsePaperProjects` devolvÃ­a strings y el renderer leÃ­a `v.id`; `normalizeVersions()` unifica el contrato `{id}` en el IPC + renderer defensivo y etiqueta de Forge (`1.20.1 (Forge 47.4.10)`).
- Modal de servidor con estilos incoherentes | `#ms-pick-dir` recibe estilo de botÃ³n, selects a ancho completo con foco, `.btn-primary` ya no lo pisa `.modal-actions button`, modal con scroll (`max-height:90vh`) y ancho adaptativo; botÃ³n de instalar deshabilitado hasta elegir versiÃ³n; correcciÃ³n de la cachÃ© de versiones al cambiar de proveedor (`shownProvider`).

## Unreleased

- **Instalador de servidores integrado** en Â«AÃ±adir servidorÂ» (pestaÃ±a *Descargar servidor*): Vanilla (manifest de Mojang), Paper (API v3 `fill.papermc.io`, verificado con SHA-256), Fabric (`server/jar` de `meta.fabricmc.net`) y Forge (`promotions_slim.json` + instalador Maven `--installServer`, 1.17â€“1.20.1). Progreso y cancelaciÃ³n vÃ­a `downloads:progress`/`downloads:cancel`.
- **Robustez**: `sendToRenderer()`/`writeStdin()` protegen el envÃ­o al renderer y la escritura al stdin de procesos muertos; `splitArgs()` respeta comillas; los backups hacen `save-all flush` antes de comprimir.
- **Tests y CI**: suite con `node:test` (`test/*.test.js`, `npm test`) y paso de tests en el workflow de lint.
- **Accesibilidad del modal**: `role="dialog"`, `aria-modal`, `aria-label` traducible, `aria-selected` en pestaÃ±as, cierre con Escape y gestiÃ³n de foco.
- **Arquitectura**: capa HTTP extraÃ­da a `main/http.js`; helpers de versiones en `main/versions.js`.
- **Correcciones del modal Â«AÃ±adir servidorÂ»**: Paper mostraba las versiones como `undefined` (contrato `{id}` unificado con `normalizeVersions`), la lista no se refrescaba al cambiar de variante ya cacheada, y se unificÃ³ el estilo (botÃ³n de carpeta, selects a ancho completo, botÃ³n primario correcto, modal con scroll y ancho adaptativo).
- **EstadÃ­sticas por servidor completas** (Fases 1â€“4): historial persistente de muestras CPU/RAM, eventos de jugadores del log (`joined`/`left`) con retenciÃ³n configurable, horas encendido, picos de CPU/RAM, jugadores por dÃ­a (conexiones incluidas), momentos con mÃ¡s jugadores, tiempo jugado por jugador, y una pestaÃ±a Â«EstadÃ­sticasÂ» en el detalle del servidor.
- **ExportaciÃ³n de estadÃ­sticas**: a CSV o JSON, elegible en la pestaÃ±a Â«EstadÃ­sticasÂ» (`estadisticas:export` devuelve ambos formatos).
- **Filtros por rango** en las consultas de estadÃ­sticas (`desde`/`hasta` opcionales en `estadisticas:resumen` y `estadisticas:jugadores`); la interfaz todavÃ­a no los usa.
- **RetenciÃ³n configurable** en Ajustes: `retentionSamples` (muestras, 30 dÃ­as por defecto, mÃ¡ximo 365) y `retentionEvents` (eventos y totales, 730 dÃ­as por defecto, mÃ¡ximo 3650).
- **Pico destacado y conexiones por dÃ­a** en la pestaÃ±a Â«EstadÃ­sticasÂ»: tarjeta con el mÃ¡ximo de jugadores concurrentes y listado de conexiones por dÃ­a debajo de la grÃ¡fica de jugadores.

## v1.7.1 - Toogle styles (2026-10-09)

- New toogle styles.

## v1.7.0 - New implementations (2026-10-07)

- Fila Â«PrÃ³ximamenteÂ» de carpeta de servidores, cerrar en bandeja, inicio con el sistema e idioma en un solo sitio | **General**: idioma en su propia fila (segmented ES/EN persistido y usado por el menÃº de bandeja); `defaultServerDir` como `defaultPath` del diÃ¡logo de selecciÃ³n del .jar; `closeToTray` (âœ• siempre esconde a la bandeja, se sale desde Â«SalirÂ») y `startOnBoot` (solo registra app empaquetada) con validaciÃ³n bool estricta; `main/tray.js` nuevo (icono, menÃº Abrir/Salir, clic restaura, `syncTray`/`updateTrayLang`); `window:close` â†’ `win.hide()` (`main/window.js`, `main/index.js`).
- Fila Â«PrÃ³ximamenteÂ» de escala de interfaz | **Apariencia**: segmented 100/125/150 % (`uiScale`, `webContents.setZoomFactor` al guardar y en `did-finish-load`), 0 px de overflow a 150 % en ventana mÃ­nima.
- Filas Â«PrÃ³ximamenteÂ» de retenciÃ³n y compresiÃ³n de copias | **Copias de seguridad**: segmented Sin lÃ­mite/5/10/20/50 (`backupKeep`) y RÃ¡pida/Normal/MÃ¡xima (`backupLevel` 1/6/9); `pruneOldBackups` borra solo `^backup-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.zip$` del directorio global al terminar cada copia; nivel aplicado en `archiver('zip', {zlib:{level}})` (`main/backups.js`).
- Filas Â«PrÃ³ximamenteÂ» de RAM/Java/JVM/EULA por defecto | **Servidores**: `defaultRam` (512-65536), `defaultJava`, `defaultJvmArgs` (â‰¤512 chars) y `autoEula`; `openServerModal` precarga las prefs; `servers:create` usa los fallbacks si el modal no envÃ­a valor; `startServer` escribe `eula.txt` directo con `autoEula` (`main/servers.js`, `src/renderer.js`).
- Fila Â«PrÃ³ximamenteÂ» de borrar eventos + recuentos de analytics como datos sensibles | **Privacidad y datos**: se eliminan los recuentos y el bloque `.set-row-data`; botÃ³n **Borrar eventos de uso** (IPC `analytics:clearEvents` â†’ `analyticsStore.delete('events')`, conserva `analyticsEnabled`).
- Â«Acerca deÂ» con datos de analytics y errores mezclados | **InformaciÃ³n**: Â«Acerca deÂ» â†’ Â«InformaciÃ³nÂ» (es/en); la secciÃ³n muestra solo VersiÃ³n, Java y Plataforma (sin Analytics, eventos registrados, ID de instalaciÃ³n ni primer uso); retirados `getAnalyticsStats`/`getAnalyticsEvents` (main + preload + renderer) y las claves i18n huÃ©rfanas.

## v1.6.6 - Language fixed (2026-10-07)

- Language moved into general settings.

## v1.6.5 - Analytics styles fixed (2026-10-07)

- .set-row-data â†’ flex-direction: column con gap: 12px: el bloque de analytics queda debajo del tÃ­tulo Â«Analytics anÃ³nimosÂ», no a la derecha pegado.
- .set-row-text dentro de esa fila â†’ flex: 0 0 auto (si no, la flex-basis: 240px le daba 240 px de alto en columna y la fila medÃ­a 388 px; ahora 185).
- .set-row-counts â†’ width: 100%; max-width: 100%; margin-left: 0, y la caja .diag-rows a todo el ancho del contenedor (1012 px = 1044 âˆ’ 2Ã—16 de padding de fila), sin desbordes (huecos de 16/14 px iguales al del resto de filas).
- Los eventos pasan a rejilla auto-fill minmax(230px, 1fr) â†’ 3 columnas de 308 px en vez de filas de 974 px con la cifra pegada al borde derecho; con scroll a 200 px.

## v1.6.4 - Styles fixed (2026-10-07)

- Margenes de tanto el botÃ³n de descargar actualizaciÃ³n como instalarla ajustados.

## v1.6.3 - Navigation fixed (2026-10-07)

- PestaÃ±a de Actualizaciones. VerificaciÃ³n: ESLint 0 errores, `npm run build` (instalador NSIS), paridad i18n (0 claves usadas sin definir, 0 `upd.*` sin usar, es/en idÃ©nticos) y smoke por CDP: sin banner, badge â¬‡ con punto de 7 px y animaciÃ³n `update-pulse`, estados simulados (available â†’ downloading 42% â†’ ready â†’ latest) con botones/progreso/notas correctos, clic en el badge abre Ajustes â†’ Actualizaciones, sin `<missing:>` ni excepciones; mÃ©tricas en oscuro y claro sin desbordamiento y con los tokens de color correctos.

## v1.6.2 - Updates fixed (2026-10-07)

- Aviso de actualizaciÃ³n en un banner que tapa la pantalla | Icono **â¬‡** en la titlebar pegado a âš™ (`#btn-update-notify`) con punto verde pulsante (`.update-btn::after` + `@keyframes update-pulse`, respetando `prefers-reduced-motion`), sin tooltip, visible solo cuando hay versiÃ³n nueva; el clic abre Ajustes â†’ Actualizaciones; se eliminan `#update-banner` y sus estilos (`src/index.html`, `src/css/screens.css`).
- Sin pestaÃ±a de actualizaciones ni dÃ³nde ver los detalles | 7.Âª secciÃ³n del raÃ­l **Actualizaciones**: Â«VersiÃ³n instaladaÂ», Â«Ãšltima comprobaciÃ³nÂ», Â«Buscar actualizacionesÂ» (movido de Acerca de), fila de Estado con color por fase y tarjeta Â«Nueva versiÃ³nÂ» con pÃ­ldora, barra de progreso, botones y notas (`data-set-panel="updates"`, `renderUpdateState`, `setSettingsSection`).
- Descarga automÃ¡tica sin que el usuario decida | `autoDownload=false`/`autoInstallOnAppQuit=false`: avisar con las notas â†’ botÃ³n **Descargar** (nuevo IPC `update:download` + `preload.downloadUpdate`) â†’ progreso â†’ **Instalar y reiniciar**; Â«EstÃ¡s en la Ãºltima versiÃ³nÂ» cuando no hay novedad; errores solo si habÃ­a comprobaciÃ³n o descarga en marcha y timeout de 20 s en la comprobaciÃ³n manual (`main/updater.js`, `src/renderer.js`).
- ComprobaciÃ³n opaca y notas de versiÃ³n en un solo formato | `update:check` devuelve `dev` en desarrollo, listener `update-not-available` â†’ estado `latest`, estado de la app instalada; notas admiten string y `[{version, note}]` de electron-updater; i18n es/en con 24 claves `upd.*` + `settings.updates` y retiro de las claves del banner (`src/i18n.js`).

## v1.6.1 - Re-styling Config (2026-10-07)

- Ajustes como 4 tarjetas sueltas en una rejilla de 2 columnas | RaÃ­l lateral con 6 secciones (General, Apariencia, Copias de seguridad, Servidores, Privacidad y datos, Acerca de) + panel derecho con filas `label` + pista + control (`.settings-layout`, `.set-nav`, `.set-panel`); un solo panel visible por vez (`data-set-section`/`data-set-panel`) (`src/index.html`, `src/renderer.js:initSettings`).
- Control segmentado del tema/idioma a ancho de columna | Compacto al ancho de su contenido y alineado a la derecha de la fila (`.seg-options { width: fit-content }`, `.set-row-control`); carpeta de backups en su propia fila con input + ðŸ“ (`src/css/components.css`, `src/css/screens.css`).
- Sin mapa de ajustes futuros ni sitio para ellos | Filas atenuadas con pÃ­ldora Â«PrÃ³ximamenteÂ» (carpeta de servidores, cerrar en bandeja, inicio con el sistema, escala de interfaz, retenciÃ³n/compresiÃ³n de copias, RAM/Java/JVM/EULA por defecto, borrar eventos); filas reales nuevas: **Buscar actualizaciones** (`update:check`) y **Limpiar errores** movido de la cabecera a Acerca de; recuento de eventos y toggle de analytics en Privacidad.
- Ajustes sin comportamiento responsive propio | â‰¤1300px: raÃ­l mÃ¡s estrecho y paneles con menos padding; â‰¤1100px: el raÃ­l pasa a barra horizontal con scroll, filas apiladas e input de carpeta a ancho completo (reglas `.diag-grid` muertas sustituidas en `src/css/responsive.css`).

## v1.6.0 - Config Implementation (2026-10-07)

- Perfiles locales para una sola cuenta (pantalla de selecciÃ³n + `main/auth.js`) | Eliminados: `#screen-profiles`, `main/auth.js` y los canales `users:*`/`auth:*`; arranque directo a consentimiento o servidores; `servers:list`/`servers:create` dejan de recibir `userId`; evento `profile_created` retirado (cierra tambiÃ©n el Ã­tem 38, `deleteUser` en cascada, ya sin sujeto).
- DiagnÃ³stico como pantalla aparte con su botÃ³n | Integrado como secciÃ³n de **Ajustes** (informaciÃ³n de la app, toggle de analytics, Ãºltimos errores + "Limpiar errores"); se retiran `#screen-diagnostics` y `#btn-diagnostics` (`src/index.html`, `src/renderer.js:initSettings`).
- Sin pantalla de Ajustes (no habÃ­a dÃ³nde cambiar preferencias) | Nueva pantalla `#screen-settings` con tarjetas General/InformaciÃ³n/Analytics/Errores, accesible desde âš™ en la titlebar (`initTitlebar` â†’ `showScreen('settings')`, `loadSettings()` al entrar).
- Carpeta de backups distinta por servidor (`server_<id>.autoBackupDir`) | Clave global `backupDir` en `settingsStore` vÃ­a IPC `prefs:get`/`prefs:set` con allowlist `['backupDir','theme']`; migraciÃ³n en el arranque (`migrateGlobalBackupDir` adopta la primera `autoBackupDir` y la retira); `resolveBackupDir` = `autoBackupDir` â†’ global â†’ `<jar>/backups` y canal `backup:dir`; la pestaÃ±a Copias solo la muestra en solo lectura y al cambiar la global se reprograman los auto-backups (`main/index.js`, `main/backups.js`, `main/validate.js:getBackupDirs`).
- Tema fijo oscuro | Tema claro/oscuro con `:root[data-theme='light']` (paleta pergamino/hierba de la web) + `color-scheme` en `tokens.css`; persistido en `localStorage['app-theme']` y reflejado en el fondo de la ventana (`THEME_BG`/`applyWindowTheme`) al guardar la preferencia (`src/renderer.js:setTheme`, `main/window.js`).
- Selector ES/EN en la titlebar; CSS/i18n/docs huÃ©rfanos | Selector movido a Ajustes (segmented control `#lang-options`/`#theme-options`); borrados estilos de perfiles/auth (`profiles-*`, `profile-card`, `auth-tabs`, `avatar-picker`, `user-chip`, `btn-logout`, `#btn-backup-dir`, `#auth-version-label`) y claves muertas (`profiles.*`, `nav.profiles`, `nav.diagnostics`, `servers.titleOf`, `run.*Profile`); `users.json` sobrante eliminado de `%APPDATA%`; README/CONTRIBUTING/CHANGELOG actualizados.

## Sin publicar (2026-10-07)

- Aviso de actualizaciÃ³n como banner de pantalla | el banner `#update-banner` se elimina y el aviso pasa a la titlebar: icono **â¬‡** pegado a âš™ (`#btn-update-notify`) con punto verde pulsante (`.update-btn::after` + `@keyframes update-pulse`), visible solo cuando hay versiÃ³n nueva y sin tooltip; el clic abre Ajustes â†’ Actualizaciones (`src/index.html`, `src/renderer.js:initUpdates`).
- Sin sitio donde ver los detalles de la actualizaciÃ³n | nueva secciÃ³n **Actualizaciones** en el raÃ­l de Ajustes (7.Âª entrada): versiÃ³n instalada, Ãºltima comprobaciÃ³n, "Buscar actualizaciones", fila de Estado con color por fase (sin comprobar/comprobando/Ãºltima versiÃ³n/disponible/descargando/lista/error/solo app instalada) y tarjeta Â«Nueva versiÃ³nÂ» con versiÃ³n, pÃ­ldora, progreso y notas (`data-set-panel="updates"`, `renderUpdateState`).
- Descarga automÃ¡tica sin control del usuario | `autoDownload=false`: al detectar la versiÃ³n nueva solo se avisa con sus notas â†’ botÃ³n **Descargar** (IPC `update:download`) â†’ barra de progreso â†’ **Instalar y reiniciar**; si no hay nada nuevo, "EstÃ¡s en la Ãºltima versiÃ³n" (`main/updater.js`, `src/renderer.js`).
- Comprobaciones opacas (dev / sin novedad / error) | `update:check` devuelve `status:'dev'` en desarrollo, el nuevo listener `update-not-available` envÃ­a `latest`, los errores solo se notifican si habÃ­a una comprobaciÃ³n o descarga en curso, y la comprobaciÃ³n manual tiene timeout de 20 s; las notas admiten string y `[{version, note}]`; i18n es/en con 24 claves `upd.*` nuevas (+ `settings.updates`) y las claves del banner retiradas (`main/updater.js`, `src/i18n.js`).

## Sin publicar (2026-10-07) â€” Ajustes completos

- **General**: idioma movido a su fila (segmented ES/EN persistido y usado por el menÃº de bandeja); carpetas de servidores por defecto (`defaultServerDir`, `defaultPath` del diÃ¡logo de selecciÃ³n del .jar); cerrar en bandeja (`closeToTray`: âœ• siempre esconde a la bandeja en vez de salir, sin avisos, se sale desde Â«SalirÂ» del menÃº); inicio con el sistema (`startOnBoot`, solo registra cuando la app estÃ¡ empaquetada). `main/tray.js` nuevo (icono, menÃº Abrir/Salir, clic restaura la ventana, `syncTray`/`updateTrayLang`); `window:close` â†’ `win.hide()` (`main/window.js`, `src/index.html`, `src/renderer.js`).
- **Apariencia**: escala de interfaz 100/125/150 % (`uiScale`, `webContents.setZoomFactor` aplicado al guardar y en `did-finish-load`) con segmented `#uiscale-options`.
- **Copias de seguridad**: retenciÃ³n Â«Sin lÃ­miteÂ»/5/10/20/50 y compresiÃ³n RÃ¡pida/Normal/MÃ¡xima (`backupKeep`/`backupLevel`); `pruneOldBackups` borra solo los `backup-*.zip` globales al terminar cada copia y el nivel va a `archiver('zip', {zlib:{level}})` (`main/backups.js`).
- **Servidores**: RAM por defecto (256-65536 MB) y Java/JVM/EULA por defecto (precargados en el modal de servidor; `servers:create` usa los fallbacks si el modal no envÃ­a valor); `autoEula` escribe `eula.txt` directo al arrancar (`main/servers.js`, `main/validate.js`).
- **Privacidad y datos**: se eliminan los recuentos analÃ­ticos y el bloque `.set-row-data`; botÃ³n **Borrar eventos de uso** (IPC `analytics:clearEvents` â†’ `analyticsStore.delete('events')`, conserva el consentimiento).
- **InformaciÃ³n**: Â«Acerca deÂ» â†’ Â«InformaciÃ³nÂ» (es/en); la secciÃ³n muestra solo VersiÃ³n, Java y Plataforma (sin Analytics, eventos registrados, ID de instalaciÃ³n ni primer uso); retirados los IPC/API `getAnalyticsStats`/`getAnalyticsEvents` y las claves i18n huÃ©rfanas.

## v1.5.3 - Logo Fixed (2026-10-07)

- New logo fixed.

## v1.5.2 - Logo Fix (2026-10-07)

- Logo fixed.

## v1.5.1 - Nuevo Icono (2026-10-06)

- Nuevo icono para la aplicaciÃ³n.

## v1.5.0 - Mejoras de Errores y SintÃ¡xis (2026-10-06)

- `server.properties` pierde comentarios y orden al guardar | `writeProperties` fusiona con el archivo original: preserva comentarios/orden/claves desconocidas y solo sustituye valores o aÃ±ade nuevas (`main/properties.js`).
- Doble escritura whitelist/banlist + `uuid: ''` invÃ¡lidos | `listWrite()`: vÃ­a Ãºnica por estado â€” servidor en marcha â†’ solo comando de consola (vanilla resuelve UUID y persiste); detenido â†’ solo archivo, con el UUID offline (mismo algoritmo `OfflinePlayer:`) completado por el main (`main/properties.js`, `src/renderer.js:878`).
- Borrado de listas por Ã­ndice | `removeFromList` identifica por `data-name`/`data-uuid` (identidad de la entrada, nunca Ã­ndice de render).
- Analytics consentidos por defecto | `analyticsEnabled` default `false`; `app_launch` solo tras consentir; `setConsent(false)` purga los eventos locales (`main/analytics.js`).
- `setInterval` del updater sin limpiar | `stopUpdater()` invocado en `will-quit` (`main/updater.js`).
- Hex hardcodeados fuera de `:root` | 0 hex fuera de tokens; nuevos `--text-inverse`, `--danger-deep`, `--shadow-hover` (`src/css/tokens.css`).
- Cero media queries | Breakpoints 1300px/1100px con modo compacto (`src/css/responsive.css`).
- CSS monolÃ­tico de 2.000+ lÃ­neas | Dividido en 6 mÃ³dulos: `tokens/base/layout/components/screens/responsive`; concatenaciÃ³n verifiicada byte-idÃ©ntica al original.
- Sin estados hover/focus ni `prefers-reduced-motion` | `:focus-visible` en todos los controles + animaciones reducidas/desactivadas con `prefers-reduced-motion`.
- Sombras/offsets inlineados | ExtraÃ­dos a tokens reutilizables (`--shadow`, offsets de bloque).
- Landing con Google Fonts CDN y colores propios | `@font-face` local con las mismas fuentes (Silkscreen, IBM Plex Sans/Mono) desde `assets/fonts/`; sin CDN, variables compartidas.
- UI con template strings + `innerHTML` (18 sitios) | 0 `innerHTML` en `src/`; constructor DOM `h()`/`fill()`/`textContent`; `esc()` ya no es necesario.
- Falta `eula.txt` en el primer arranque | `startServer` detecta y devuelve `{ok:false, code:'eula'}`; el renderer confirma al usuario y reintenta con `acceptEula:true` que crea el archivo (`main/servers.js`, `src/renderer.js:679`).
- Sin validaciÃ³n de Java 17+ | `detectJavaVersion` (spawn `java -version`, parsea `version "x.y"`, cache solo resultados vÃ¡lidos); arranque bloqueado si no detecta o <17; canal `java:check`; fila "Java" en DiagnÃ³stico.
- EstadÃ­sticas del sistema, no del servidor | `main/stats.js` reescrito: CPU/RAM por proceso (suma de `cpu`/`memRss` de los PIDs activos de servidores) con `scope: 'server'\|'system'`.
- i18n inconsistente | `src/i18n.js` (diccionario es/en de 194 claves con paridad verificada), `T()` en el renderer (107 usos), `data-i18n*` en el HTML (92), selector ES/EN en la titlebar, idioma por navegador/localStorage.
- Borrar perfil deja huÃ©rfanos | `deleteUser` en cascada: cancela auto-backups, borra `server_<id>`, elimina backups del directorio por defecto (nunca dirs custom) (`main/auth.js`).`getStatusAll` costoso con varios servidores | `Promise.all` + cachÃ© de 3 s; `detectExternalServers` eliminado (`main/servers.js`).
- Build con sintaxis Windows | `cross-env@^7` + `CSC_IDENTITY_AUTO_DISCOVERY=false` por script; portable POSIX/Windows (`package.json`).
- README sin dev/privacidad | Secciones Development, Architecture y Privacy aÃ±adidas.
- Higiene de git inconsistente | `.gitignore` coherente (`node_modules/`, `dist/`, `build/`, logs); auto-ignores retirados.
- `installer.nsh` muerto y destructivo | Eliminado: su `customUnInstall` borraba `%APPDATA%\minecraft-local-server-app`.
- Docs con "Sin descripciÃ³n" y sin `CONTRIBUTING.md` | CHANGELOG reconstruido desde los 34 tags de git, `RELEASE_GUIDE.md` completado, `CONTRIBUTING.md` creado.

## v1.4.0 - Mejoras de Seguridad y Funcionamiento (2026-10-06)

- AuditorÃ­a de la aplicaciÃ³n con el listado de mejoras (`MEJORAS.md`).
- ESLint 9 con configuraciÃ³n plana (`eslint.config.js`), Prettier (`.prettierrc`)
- Backups automÃ¡ticos de verdad: `scheduleAutoBackup`/`initAutoBackups` en
- ValidaciÃ³n de IPC en `main/validate.js`: allow-lists de directorios de
- Guardas de navegaciÃ³n: `setWindowOpenHandler` deniega ventanas nuevas y
- Recorte del bÃºfer de consola (`MAX_LINES`) para que no crezca sin lÃ­mite en
- `onUpdateAvailable`/`onUpdateDownloaded` no existÃ­an y provocaban un
- La app seguÃ­a viva despuÃ©s de cerrar la ventana con servidores en marcha
- La consola ignoraba las respuestas `{ ok: false }` de los IPC al usar
- La lista de jugadores era global y se mezclaba entre servidores
- XSS por `innerHTML` sin escapar: `esc()`/`safeColor()` en todas las
- CSP con `'unsafe-inline'`: ahora `default-src 'self'` sin scripts ni estilos
- Endpoint de analytics sin validar ni timeout: ahora solo `https:`, timeout de
- `servers:update` extendÃ­a ciegamente los datos que manda el renderer
- Handlers de sistema de archivos sin `try/catch` en el proceso principal: ya
- CÃ³digo roto o muerto eliminado: `auth:login` (bcrypt), `server:takeover`
- `main.js` (572 lÃ­neas, 44 canales IPC) dividido en `main/index.js` + 12
- `src/renderer.js` reescrito con delegaciÃ³n de eventos por contenedor
- Mostrar/ocultar elementos pasa de asignaciones `.style.*` a la clase
- Icono de la pÃ¡gina web (`web/`).

## v1.3.1 - Nuevo Icono y Estilos (2026-10-05)

- Nuevo icono de la aplicaciÃ³n (`assets/icon.ico` y `assets/icon.png`).
- Ajustes puntuales de estilos de la interfaz y de la pÃ¡gina web.

## v1.3.0 - Fresh Styles (2026-10-05)

- PÃ¡gina web informativa en `web/index.html` con su configuraciÃ³n de despliegue
- RediseÃ±o completo de los estilos de la app (`src/styles.css`), alineado con
- README actualizado tras el nuevo diseÃ±o.

## v1.2.0 - Descarga en Linux (2026-10-05)

- Builds de Linux: AppImage y paquete `.deb`, con icono PNG y targets en el
- SecciÃ³n de Linux en el README (AppImage y `apt install` del `.deb`).
- El auto-update solo se activa cuando la app corre como AppImage
- DetecciÃ³n del proceso del servidor con PowerShell/CIM en Windows y `pgrep` en
- Icono de la ventana segÃºn plataforma (`icon.ico` en Windows, `icon.png` en el

## v1.1.15 - Changelog + Fix Release (2026-10-05)

- `scripts/release.mjs`, el flujo de release interactivo (`npm run release` y
- Notas de la release dentro del banner de actualizaciÃ³n: la lista de cambios
- El workflow de release prepara el nombre y las notas desde el tag
- `releaseInfo.releaseNotesFile` en `package.json`: `release-notes.md` viaja en

## v1.1.14 (2026-04-25)

- TÃ­tulo de la ventana restaurado a "Local Server Manager" (se habÃ­a

## v1.1.13 (2026-04-25)

- Solo actualizaciÃ³n de versiÃ³n en `package.json`/`package-lock.json`; sin

## v1.1.12 (2026-04-25)

- AlineaciÃ³n del campo `version` de `package.json` (1.1.9 â†’ 1.1.11) tras los

## v1.1.11 (2026-04-25)

- Solo actualizaciÃ³n de versiÃ³n. Este tag estÃ¡ en una rama paralela que nunca

## v1.1.10 (2026-04-25)

- Solo actualizaciÃ³n de versiÃ³n. Este tag estÃ¡ en una rama paralela que nunca

## v1.1.9 (2026-04-25)

- Revert del experimento de detecciÃ³n de servidores en ejecuciÃ³n introducido

## v1.1.8 (2026-04-25)

- DetecciÃ³n de servidores que ya estaban en ejecuciÃ³n fuera de la app (PID por

## v1.1.7 (2026-04-24)

- DetecciÃ³n de procesos Java externos que ejecutan el JAR de un servidor

## v1.1.6 (2026-04-23)

- Cambio puntual del tÃ­tulo de la ventana (texto de prueba, revertido en

## v1.1.5 (2026-04-22)

- Ajuste de los parÃ¡metros de `quitAndInstall` al instalar una actualizaciÃ³n

## v1.1.4 (2026-04-22)

- InstalaciÃ³n de actualizaciones: se pasÃ³ de `app.quit()` a

## v1.1.3 (2026-04-21)

- SincronizaciÃ³n del estado de ventana maximizada con la UI (evento

## v1.1.2 (2026-04-20)

- El build de CI pasa de portable a instalador NSIS x64 y `publish.releaseType`
- Artefactos con la versiÃ³n en el nombre (`${productName}-${version}.${ext}`).
- Opciones NSIS: instalaciÃ³n sin privilegios elevados, carpeta elegible por el

## v1.1.1 (2026-04-20)

- El binario de CI vuelve a ser portable: se retira la configuraciÃ³n NSIS y
- La instalaciÃ³n de actualizaciones se hace al cerrar la app

## v1.1.0 (2026-04-20)

- Nueva interfaz: `rework ui styles`, `visual patch v2` y `new ui v1`

## v1.0.14 (2026-04-20)

- Instalador NSIS por usuario (`perMachine: false`), sin elevaciÃ³n, sin acceso

## v1.0.13 (2026-04-20)

- InstalaciÃ³n de actualizaciones con `quitAndInstall(true, true)`.

## v1.0.12 (2026-04-20)

- ActualizaciÃ³n automÃ¡tica: la versiÃ³n descargada se instala al cerrar la app

## v1.0.11 (2026-04-20)

- Botones de la barra de tÃ­tulo (minimizar/maximizar/cerrar) con iconos SVG.
- Las actualizaciones se instalan automÃ¡ticamente al salir de la app.

## v1.0.10 (2026-04-20)

- ConfirmaciÃ³n en dos pasos al cerrar la aplicaciÃ³n con servidores en

## v1.0.9 (2026-04-20)

- Al cerrar la ventana, la app sale enseguida si no hay servidores activos y

## v1.0.8 (2026-04-20)

- Las actualizaciones dejan de instalarse solas al cerrar

## v1.0.7 (2026-04-20)

- RediseÃ±o de la barra de tÃ­tulo.

## v1.0.6 (2026-04-20)

- El banner de actualizaciÃ³n se moviÃ³ fuera de la barra de tÃ­tulo y se

## v1.0.5 (2026-04-20)

- Ajustes visuales de la interfaz (`visuals v2`).

## v1.0.4 (2026-04-20)

- Workflow de GitHub Actions para compilar y publicar la release
- Nuevos estilos (`src/styles.css`) y ajustes en el proceso principal y el

## v1.0.3 (2026-04-19)

- Scripts de publicaciÃ³n por tag en `package.json`
- Los errores del auto-updater dejan de llegarse al banner: solo se registran
- Gran rediseÃ±o de estilos e interfaz (HTML/CSS/renderer).
- `author` del paquete cambiado a "FixItNow" y `server/**/*` fuera de los

## v1.0.1 (2026-04-19)

- Primera versiÃ³n publicada: app Electron completa (proceso principal
- Auto-update con `electron-updater` y publicaciÃ³n de releases en GitHub
- Cambio de nombre del paquete y de la aplicaciÃ³n a "Minecraft Local Server
