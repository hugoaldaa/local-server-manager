# Ajustes

Abre **Ajustes** con el icono de engranaje de la barra de tÃ­tulo. Las preferencias
se guardan en la base de datos local `app.db`.

## General

- **Carpeta de servidores predeterminada**: dÃ³nde empieza el selector de carpetas
  cuando creas un servidor.
- **Cerrar en lugar de minimizar**: el botÃ³n âœ• oculta la app en la bandeja del
  sistema. Sal desde el menÃº de la bandeja.
- **Iniciar con el sistema**: abre la app al encender el equipo. Solo se registra
  en las compilaciones instaladas.
- **Notificaciones**: interruptores de escritorio para servidores, jugadores y
  copias de seguridad, mÃ¡s la configuraciÃ³n de correo. Consulta
  [Notificaciones](Notifications).

## Apariencia

- **Tema**: oscuro o claro.
- **Idioma**: EspaÃ±ol o English. La app sigue el idioma del sistema en el primer
  arranque.
- **TamaÃ±o de la interfaz**: 100 %, 125 % o 150 %.

## Copias de seguridad

- **Carpeta de copias de seguridad**: destino que usan los servidores sin carpeta
  propia.
- **Conservar solo las Ãºltimas copias**: sin lÃ­mite, 5, 10, 20 o 50.
- **Nivel de compresiÃ³n**: RÃ¡pida, Normal o MÃ¡xima.

Consulta [Copias de seguridad](Backups).

## Servidores

Valores predeterminados que se aplican a los servidores nuevos:

- **RAM predeterminada (MB)**.
- **Java predeterminado**: ruta que se usa cuando un servidor no tiene un Java
  propio.
- **Argumentos JVM predeterminados**: se aplican cuando un servidor no tiene
  ninguno.
- **Aceptar el EULA automÃ¡ticamente**: crea `eula.txt` en el primer arranque en
  lugar de preguntar.

Ajustes del historial:

- **RetenciÃ³n de muestras (dÃ­as)**: historial de CPU/RAM por servidor (30 por
  defecto).
- **RetenciÃ³n de eventos (dÃ­as)**: eventos y totales de jugadores (730 por
  defecto).

## Privacidad y datos

- **Enviar datos anÃ³nimos**: interruptor de telemetrÃ­a. Desactivado por defecto.
- **Borrar eventos de uso**: elimina los eventos guardados sin cambiar el
  interruptor.
- **Exportar todos los datos**: guarda servidores, ajustes y estadÃ­sticas en un
  archivo JSON. Los secretos como la contraseÃ±a SMTP se ocultan salvo que
  confirmes explÃ­citamente que quieres incluirlos.
- **Importar datos**: sustituye los datos actuales por una copia exportada por
  esta app. El archivo se valida y primero se crea una copia de los datos
  actuales.
- **Ver polÃ­tica de privacidad**: abre el resumen dentro de la app de
  [`PRIVACY.md`](https://github.com/hugoaldaa/local-server-manager/blob/main/PRIVACY.md).

## InformaciÃ³n

- **VersiÃ³n instalada**, **Java** y **plataforma**.
- **Buscar actualizaciones** y el panel **Actualizaciones**.
- **Errores**: los Ãºltimos informes de error locales y **Borrar errores**.

Consulta [Actualizaciones](Updates) y [Privacidad y datos](Privacy-and-Data).

## DÃ³nde viven los ajustes

Todas las preferencias son filas de `app.db`:

| Plataforma | UbicaciÃ³n |
| --- | --- |
| Windows | `%APPDATA%\local-server-manager\app.db` |
| Linux | `~/.config/local-server-manager/app.db` |

Usa **Exportar todos los datos** antes de cambiar de equipo y despuÃ©s **Importar
datos** en el nuevo.
