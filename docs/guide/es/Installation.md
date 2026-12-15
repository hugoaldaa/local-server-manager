# InstalaciÃ³n

## Requisitos

- **Sistema operativo:** Windows 10 o superior de 64 bits, o una distribuciÃ³n de
  Linux de 64 bits.
- **Java (JRE):** necesario para ejecutar servidores de Minecraft. La app puede
  arrancar sin Java, pero los servidores no funcionarÃ¡n hasta que instales un
  JRE compatible.

| VersiÃ³n de Minecraft | Java mÃ­nimo |
| --- | --- |
| 1.16.5 y anteriores | Java 8 |
| 1.17 â€“ 1.20.4 | Java 17 |
| 1.20.5 y posteriores | Java 21 |

Puedes usar un Java distinto por servidor desde **ConfiguraciÃ³n â†’ Ruta de Java**.
Si la dejas vacÃ­a, la app usa el Java predeterminado configurado en **Ajustes â†’
Servidores** o el que estÃ© disponible en tu `PATH`.

## Windows

1. Descarga `Local-Server-Manager.exe` desde la
   [Ãºltima versiÃ³n](https://github.com/hugoaldaa/local-server-manager/releases/latest).
2. Ejecuta el instalador y elige la carpeta de instalaciÃ³n si quieres.
3. Abre **Local Server Manager** desde el menÃº Inicio o el acceso directo del
   escritorio.

El instalador **aÃºn no estÃ¡ firmado digitalmente**, asÃ­ que Windows SmartScreen
puede mostrar un aviso. Puedes verificar la descarga antes de ejecutarla (consulta
[Verificar la descarga](#verificar-la-descarga)) y leer las notas de firma en
[`FIRMADO_SIGNPATH.md`](https://github.com/hugoaldaa/local-server-manager/blob/main/FIRMADO_SIGNPATH.md).

## Linux

### AppImage (recomendado)

```bash
chmod +x Local-Server-Manager.AppImage
./Local-Server-Manager.AppImage
```

El AppImage es autocontenido. En el primer arranque se registra como aplicaciÃ³n
instalada, asÃ­ que aparece en el menÃº de aplicaciones con su propio icono. TambiÃ©n
puede actualizarse desde dentro de la app.

### Debian / Ubuntu (.deb)

```bash
sudo apt install ./Local-Server-Manager.deb
```

Las actualizaciones del `.deb` llegan desde tu gestor de paquetes, no desde la
app.

## DÃ³nde guarda los datos la app

| Plataforma | Carpeta |
| --- | --- |
| Windows | `%APPDATA%\local-server-manager` |
| Linux | `~/.config/local-server-manager` |

Esa carpeta contiene `app.db` (SQLite) con tus servidores, ajustes y
estadÃ­sticas, ademÃ¡s de la copia `app.db.bak` que se crea al migrar desde una
versiÃ³n anterior. **Los mundos de los servidores, `server.properties` y las
copias de seguridad viven en las carpetas que tÃº elijas**, no en esta carpeta de
datos de la app.

Desinstalar la app no borra tus servidores ni tus copias de seguridad. Para
eliminarlo todo, borra tambiÃ©n la carpeta de datos de la app y las carpetas de
servidores que hayas creado.

## Verificar la descarga

Cada versiÃ³n publica un archivo `SHA256SUMS` con el hash de cada instalador.
Mientras se prepara la versiÃ³n tambiÃ©n existen archivos por plataforma
(`SHA256SUMS-win.txt`, `SHA256SUMS-linux.txt`).

En Linux, coloca `SHA256SUMS` junto al archivo que has descargado y ejecuta:

```bash
sha256sum -c SHA256SUMS --ignore-missing
```

En Windows, compara el hash que imprime PowerShell con la lÃ­nea del `.exe` en
`SHA256SUMS`:

```powershell
Get-Content SHA256SUMS | Select-String '\.exe'
Get-FileHash .\Local-Server-Manager.exe -Algorithm SHA256
```

Los dos hashes deben coincidir exactamente. Esto es especialmente importante
mientras el instalador de Windows no estÃ© firmado digitalmente.

## Primer arranque

En el primer inicio la app puede mostrar una pantalla de consentimiento sobre los
datos de uso anÃ³nimos opcionales. La telemetrÃ­a estÃ¡ **desactivada por defecto** y
si la rechazas se borran los eventos guardados en local. Puedes cambiar tu
elecciÃ³n mÃ¡s adelante en **Ajustes â†’ Privacidad y datos**.

DespuÃ©s llegarÃ¡s a **Mis servidores**. ContinÃºa con
[Inicio rÃ¡pido](Quick-Start).
