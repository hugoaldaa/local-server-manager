# SoluciÃ³n de problemas

## El servidor no arranca

Comprueba, en este orden:

1. **Java**: la versiÃ³n debe coincidir con la de Minecraft â€” Java 8 para 1.16.5
   y anteriores, Java 17 para 1.17â€“1.20.4 y Java 21 para 1.20.5 y posteriores.
   Instala el JRE correcto y, si hace falta, indica su ruta en **ConfiguraciÃ³n â†’
   Ruta de Java**.
2. **EULA**: Vanilla y Paper se niegan a arrancar hasta que existe `eula.txt`.
   Acepta el aviso en el primer arranque o activa **Ajustes â†’ Servidores â†’
   Aceptar el EULA automÃ¡ticamente**.
3. **Puerto ocupado**: otro servidor o programa ya usa el puerto. Cambia
   `server-port` en **Propiedades** o detÃ©n el otro proceso. La app lo comprueba
   antes de arrancar y se niega con un mensaje claro.
4. **Memoria**: si el servidor se cae inmediatamente con un error de memoria,
   sube la **RAM mÃ¡xima** en **ConfiguraciÃ³n** (y asegÃºrate de que el equipo tiene
   memoria libre suficiente).
5. **Ruta del JAR**: puede que el archivo se haya movido o borrado. ActualÃ­zala en
   **ConfiguraciÃ³n**.

La app escribe un diagnÃ³stico en lenguaje claro para las caÃ­das habituales e
intenta hasta 3 reinicios automÃ¡ticos.

## La tarjeta del servidor dice Â«ExternoÂ»

El JAR se arrancÃ³ fuera de la app, asÃ­ que la app ve el proceso pero no puede
conectarse a su consola. Detenlo desde su terminal y arrÃ¡ncalo desde la app.

## La consola no muestra nada

- AsegÃºrate de que el servidor estÃ¡ **En lÃ­nea**, no arrancando todavÃ­a.
- Si estÃ¡ **Externo**, la consola estÃ¡ desconectada a propÃ³sito.
- Algunos servidores tardan en imprimir las primeras lÃ­neas; mira la pestaÃ±a
  **Consola**.

## El primer arranque pregunta por el EULA cada vez

AcÃ©ptalo una vez o activa **Ajustes â†’ Servidores â†’ Aceptar el EULA
automÃ¡ticamente**. Si la carpeta del servidor es de solo lectura, la app no puede
crear `eula.txt`.

## Los jugadores no pueden conectarse

- Usa `localhost` o `127.0.0.1` en el mismo equipo.
- En una red local, usa la IP local del host y permite el puerto en el
  cortafuegos.
- Revisa `server-port`, `online-mode` y `white-list` en **Propiedades**.
- Una whitelist activada pero vacÃ­a bloquea a todo el mundo.

## FallÃ³ una restauraciÃ³n de copia

- DetÃ©n primero el servidor: restaurar sobrescribe los archivos actuales.
- La app rechaza los archivos con rutas inseguras (zip-slip) y conserva los
  archivos actuales si la extracciÃ³n falla.
- Si el ZIP estÃ¡ daÃ±ado, prueba otra copia. Las copias estÃ¡n en la carpeta que se
  muestra en **Copias de seguridad** / **Ajustes â†’ Copias de seguridad**.

## No aparecen las notificaciones de escritorio

- Revisa los interruptores globales en **Ajustes â†’ General â†’ Notificaciones**.
- Revisa los ajustes de notificaciones de tu sistema y el modo No molestar.
- En Linux, el entorno de escritorio necesita un servicio de notificaciones (el
  `.deb` depende de `libnotify4`).

## Falla la prueba de correo

- Verifica el host y el puerto SMTP: normalmente `587` con STARTTLS o `465` con
  SSL/TLS.
- Activa **SSL/TLS seguro** para `465` y desactÃ­valo para `587`.
- Muchos proveedores exigen una **contraseÃ±a especÃ­fica de la aplicaciÃ³n**.
- Algunas redes y proveedores bloquean el SMTP; prueba otra red.

## Actualizaciones

- Â«Las comprobaciones automÃ¡ticas solo funcionan en la app instaladaÂ»: ejecuta la
  compilaciÃ³n empaquetada, no `npm start`.
- El `.deb` no se actualiza solo; usa tu gestor de paquetes.
- Siempre puedes instalar la Ãºltima versiÃ³n manualmente desde la
  [pÃ¡gina de versiones](https://github.com/hugoaldaa/local-server-manager/releases/latest).
- El instalador de Windows aÃºn no estÃ¡ firmado digitalmente; verifica el hash
  SHA-256 antes de ejecutarlo.

## Â¿DÃ³nde estÃ¡n los registros?

- PestaÃ±a **Consola**: salida del servidor en vivo.
- **Ajustes â†’ InformaciÃ³n â†’ Errores**: informes de caÃ­das recientes de la app.
- Carpeta del servidor: `logs/latest.log` es el registro del servidor de
  Minecraft.
- Carpeta de datos de la app:
  - Windows: `%APPDATA%\local-server-manager`
  - Linux: `~/.config/local-server-manager`

## Reiniciar la app sin perder los servidores

Usa primero **Ajustes â†’ Privacidad y datos â†’ Exportar todos los datos**. Para
empezar con una base de datos limpia, cierra la app y renombra `app.db` (y sus
archivos `-wal`/`-shm`) en la carpeta de datos. La app crearÃ¡ una nueva en el
siguiente arranque. Las carpetas de servidores y las copias de seguridad no se
tocan, pero la app dejarÃ¡ de listarlas hasta que las vuelvas a aÃ±adir.

## Â¿Sigues atascado?

Abre una incidencia en
<https://github.com/hugoaldaa/local-server-manager/issues> con:

- VersiÃ³n de la app (**Ajustes â†’ InformaciÃ³n**).
- Sistema operativo y versiÃ³n, y versiÃ³n de Java.
- Pasos para reproducirlo, resultado esperado y resultado real.
- Salida de consola o texto de error relevante, **sin datos personales**.

Para problemas de seguridad, sigue la
[polÃ­tica de seguridad](https://github.com/hugoaldaa/local-server-manager/blob/main/SECURITY.md)
en lugar de abrir una incidencia pÃºblica.
