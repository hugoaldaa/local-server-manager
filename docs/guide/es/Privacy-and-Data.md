# Privacidad y datos

La app es **local-first**: no hay cuentas, ni almacenamiento en la nube, ni datos
de servidores subidos a ningÃºn sitio. La polÃ­tica completa estÃ¡ en
[`PRIVACY.md`](https://github.com/hugoaldaa/local-server-manager/blob/main/PRIVACY.md).

## QuÃ© se guarda en tu dispositivo

`app.db` (SQLite) en la carpeta de datos de la app contiene:

- Servidores: nombre, rutas absolutas al JAR y a Java, RAM, argumentos JVM,
  versiÃ³n de Minecraft, color y fecha de creaciÃ³n.
- Preferencias: idioma, tema, escala, notificaciones, carpetas y retenciÃ³n.
- Ajustes por servidor, muestras de CPU/RAM, eventos de entrada y salida con
  **nombre de jugador** y marca de tiempo, tiempo en lÃ­nea y tiempo jugado por
  jugador.
- Eventos tÃ©cnicos y hasta **100 errores** con mensaje y traza de pila. Una traza
  puede incluir rutas de archivos locales.

Las copias de seguridad y los archivos de configuraciÃ³n de Minecraft
(`server.properties`, whitelist, banlist, ops) viven en las carpetas que elijas.
La app nunca los sube.

RetenciÃ³n predeterminada:

| Dato | Valor por defecto |
| --- | --- |
| Muestras de CPU/RAM | 30 dÃ­as |
| Eventos y totales de jugadores | 730 dÃ­as |
| Errores | 100 entradas |

La retenciÃ³n de muestras y eventos se puede cambiar en **Ajustes â†’ Servidores**.

## QuÃ© se envÃ­a y cuÃ¡ndo

**Por defecto no se envÃ­a nada.** La app no incluye analÃ­tica ni un endpoint de
caÃ­das.

Los datos salen de tu dispositivo solo en estos casos:

- Si se configura manualmente un `analyticsEndpoint`, se envÃ­an por HTTPS los
  eventos tÃ©cnicos aceptados: `app_launch`, `server_created`, `server_started`,
  `server_stopped`, `backup_created`, `backup_restored`, `server_downloaded` y
  `analytics_enabled`, con valores pequeÃ±os como tiempo de arranque, tiempo en
  lÃ­nea, tamaÃ±o de la copia, proveedor/versiÃ³n o nombre del archivo de copia.
- Si se configura manualmente un `crashEndpoint`, se envÃ­an informes de caÃ­das.
  La app no tiene interfaz para configurarlo.
- La app contacta con **GitHub** para comprobar actualizaciones y con **Mojang,
  PaperMC, FabricMC o Forge** para descargar servidores. Esos servicios pueden ver
  tu direcciÃ³n IP, pero no reciben tus datos de servidores ni de jugadores.

Los nombres de jugadores, las IP, las contraseÃ±as y los datos de los servidores
nunca se envÃ­an a los endpoints de analÃ­tica o de caÃ­das.

## Consentimiento de telemetrÃ­a

- La telemetrÃ­a estÃ¡ **desactivada por defecto**. En el primer arranque aparece
  una pantalla de consentimiento.
- No se registra, guarda ni envÃ­a ningÃºn evento antes de que la aceptes.
- Si la rechazas, se borran los eventos de analÃ­tica guardados en local.
- Puedes cambiar tu elecciÃ³n en cualquier momento en **Ajustes â†’ Privacidad y
  datos**.
- Sin un endpoint configurado, los eventos se quedan en `app.db` (hasta 500) y
  nunca se transmiten.

## Tus controles

En **Ajustes â†’ Privacidad y datos**:

- **Enviar datos anÃ³nimos**: activa o desactiva la telemetrÃ­a.
- **Borrar eventos de uso**: elimina los eventos guardados sin cambiar el
  interruptor.
- **Exportar todos los datos**: escribe servidores, ajustes y estadÃ­sticas en un
  archivo JSON. Los secretos como la contraseÃ±a SMTP se **ocultan por defecto**;
  incluirlos requiere una confirmaciÃ³n explÃ­cita.
- **Importar datos**: sustituye los datos actuales por una copia exportada por
  esta app. El archivo se valida, primero se crea una copia y se rechazan las
  copias demasiado grandes o mal formadas.

Eliminar un servidor tambiÃ©n borra sus estadÃ­sticas. Borra los errores en
**Ajustes â†’ InformaciÃ³n â†’ Errores**.

## Informes de caÃ­das

Los informes de caÃ­das siempre se escriben **en local** para que puedas
diagnosticar problemas. Solo se envÃ­an si hay configurado un `crashEndpoint`
aparte, y la app no ofrece interfaz para ese ajuste. BÃ³rralos desde **Ajustes â†’
InformaciÃ³n**.

## Cambiar de equipo

1. **Ajustes â†’ Privacidad y datos â†’ Exportar todos los datos**.
2. Mueve el archivo JSON y tus carpetas de servidores.
3. En el equipo nuevo, instala la app y usa **Importar datos**.
4. Corrige las rutas de los servidores en la **ConfiguraciÃ³n** de cada uno si las
   carpetas se han movido.
