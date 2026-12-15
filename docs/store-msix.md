# Publicar en Microsoft Store como MSIX (sin comprar certificado)

La Store rechaza los instaladores **EXE/MSI sin firmar** con la polÃ­tica
[10.2.9](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies#102-security).
Si publicas como **MSIX/APPX**, Microsoft **re-firma el paquete gratis** durante
la certificaciÃ³n:

> Your MSIX and AppX packages don't have to be signed with a certificate rooted
> in a trusted certificate authority when submitting to the Microsoft Store.
> The Microsoft Store will automatically re-sign your MSIX/AppX packages with a
> Microsoft certificate during the publishing process after your app passes
> certification.

Fuente: [App package requirements for MSIX](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/app-package-requirements).

Por eso este proyecto genera un paquete `.appx` (mismo formato que MSIX para
Desktop Bridge) con `electron-builder` y lo sube a Partner Center. No hace falta
SignPath, certificado OV/EV ni Azure Artifact Signing.

## 1. Requisitos

- Windows 10/11 con el **Windows 10 SDK** instalado (`makeappx.exe` y
  `makepri.exe`). En GitHub Actions, `windows-latest` ya los incluye.
- Node.js y dependencias instaladas (`npm ci`).
- Compilar desde el tag de la versiÃ³n que quieres publicar.

## 2. Crear el producto MSIX en Partner Center

El producto Win32 (EXE) y el producto MSIX son **productos distintos**. Como
avisa Partner Center, para reutilizar el mismo nombre debes eliminar el producto
Win32 actual y crear uno nuevo de tipo **MSIX/APPX**.

1. Partner Center â†’ **Apps and features** â†’ **New product** â†’ **MSIX or PWA app**.
2. Reserva el nombre (puede ser el mismo si borraste el producto Win32).
3. En **Product identity** copia estos valores:
   - **Package/Identity/Name** â†’ `appx.identityName`
   - **Package/Identity/Publisher** â†’ `appx.publisher`
   - **Package/Properties/PublisherDisplayName** â†’ `appx.publisherDisplayName`

Actualiza `package.json` con esos valores exactos. Los valores distinguen
mayÃºsculas y espacios.

```json
"appx": {
  "identityName": "TU_IDENTITY_NAME",
  "publisher": "CN=TU_PUBLISHER",
  "publisherDisplayName": "hugoaldaa"
}
```

> El valor por defecto `CN=ms` solo sirve para compilar en local. Si lo subes
> asÃ­, la validaciÃ³n fallarÃ¡ porque no coincide con tu identidad.

## 3. Generar los assets

Los tiles estÃ¡n en `build/appx/`. Si cambias el icono, regenÃ©ralos:

```powershell
npm run appx:assets
```

Archivos generados:

| Archivo | TamaÃ±o |
| --- | --- |
| `StoreLogo.png` | 50Ã—50 |
| `Square44x44Logo.png` | 44Ã—44 |
| `SmallTile.png` | 71Ã—71 |
| `Square150x150Logo.png` | 150Ã—150 |
| `LargeTile.png` | 310Ã—310 |
| `Wide310x150Logo.png` | 310Ã—150 |
| `SplashScreen.png` | 620Ã—300 |

## 4. Compilar el paquete

```powershell
npm run build:appx
```

Salida:

```
dist/Local-Server-Manager.appx
```

El `artifactName` global (`Local-Server-Manager.${ext}`) hace que el
paquete se llame igual que el EXE pero con extensiÃ³n `.appx`.

No se firma: `CSC_IDENTITY_AUTO_DISCOVERY=false` evita que electron-builder
busque un certificado. Es correcto para la Store.

El paquete incluye `resources.pri` porque `build/appx/` tiene variantes
`.scale-100.png`. Sin ese archivo, el test de recursos del WACK falla con
*"The package is missing a resources.pri file"*.

## 5. Validar antes de subir

```powershell
Get-AppxPackage -Name "*MinecraftLocalServerManager*"
```

Para una prueba local necesitas *sideload* con un certificado de confianza (no
sirve el paquete sin firmar):

- `Add-AppxPackage -AllowUnsigned` **falla** con `0x80073D2C` porque el
  `Publisher` (`CN=ms` o el tuyo) no estÃ¡ en el espacio de nombres sin firmar.
- Firmar con un certificado autofirmado y aÃ±adirlo a
  `Cert:\CurrentUser\TrustedPeople` **no basta**: la instalaciÃ³n exige la raÃ­z
  en `Cert:\LocalMachine\TrustedPeople`, que requiere **consola de
  administrador**.

Por eso, si no puedes elevar, salta la prueba local y valida directamente en
Partner Center, que re-firma el paquete. La prueba funcional de Java y carpetas
puedes hacerla con la versiÃ³n de desarrollo (`npm run dev`) y dejar la prueba
del paquete para despuÃ©s de la certificaciÃ³n.

TambiÃ©n puedes ejecutar el **Windows App Certification Kit** sobre el `.appx`
sin instalarlo. `appcert.exe` **requiere una consola elevada** (si no, falla con
*"La operaciÃ³n solicitada requiere elevaciÃ³n"*):

```powershell
# Abre PowerShell como administrador
& "C:\Program Files (x86)\Windows Kits\10\App Certification Kit\appcert.exe" `
  test -appxpackagepath "dist\Local-Server-Manager.appx" `
  -reportoutputpath "dist\wack-report.xml"
```

Interpreta `dist\wack-report.xml`: debe salir **PASSED**. Si el WACK se queja de
que el paquete no estÃ¡ firmado, ignÃ³ralo: la Store lo firma al certificar. Los
errores que sÃ­ importan son los de manifiesto, identidad o `resources.pri`.

Si no puedes elevar, la validaciÃ³n de Partner Center (**Run package validation**)
hace las mismas comprobaciones bÃ¡sicas cuando subes el paquete.

## 6. Subir a Partner Center

1. **Packages** â†’ **Add package** â†’ sube `Local-Server-Manager.appx`.
2. Comprueba que la arquitectura es **x64** y la versiÃ³n `2.7.3.0`.
3. **Save all** y **Run package validation**.
4. Si pasa, completa la ficha y envÃ­a a certificaciÃ³n.

La Store re-firma el paquete y lo hospeda en su CDN. No necesitas R2 para MSIX.

### ImÃ¡genes de la ficha

Las imÃ¡genes listas para subir estÃ¡n en `store-assets/` (ver
[`store-assets/README.md`](../store-assets/README.md)):

```powershell
npm run store:art          # logos 300x300, 1080x1080, 720x1080 y 1920x1080
npm run store:screenshots  # capturas reales de la app a 1920x1080 (en/es)
```

Lo mÃ­nimo obligatorio para apps MSIX es **una captura de escritorio de
1366Ã—768 o mayor**; se recomiendan de 4 a 10. El **tile icon de 300Ã—300** es la
imagen de logo recomendada. El *poster art* 2:3 y el *box art* 1:1 solo son
obligatorios para juegos.

## 7. QuÃ© cambia respecto al EXE

### Actualizaciones

`electron-updater` **no puede** descargar ni instalar un NSIS desde dentro de un
paquete MSIX. En `main/updater.js` la comprobaciÃ³n se desactiva cuando
`process.windowsStore` es `true` y la UI muestra:

> Las actualizaciones las gestiona Microsoft Store

Para publicar una versiÃ³n nueva: sube un `.appx` con versiÃ³n mayor y crea otra
submission. La Store actualiza a los usuarios automÃ¡ticamente.

### Inicio con el sistema

`app.setLoginItemSettings` no aplica en MSIX. El ajuste "Iniciar con el
sistema" se guarda, pero no registra nada. Para soportarlo de verdad habrÃ­a que
declarar un `windows.startupTask` en el manifiesto (extensiÃ³n `desktop`), lo que
requiere un cambio aparte.

### Rutas de datos

Las escrituras en `%APPDATA%` pueden redirigirse a
`%LOCALAPPDATA%\Packages\<PackageFamilyName>\LocalCache\Roaming\...`. La base de
datos y los ajustes siguen funcionando, pero la ruta fÃ­sica cambia. Las carpetas
de servidores que elija el usuario fuera del contenedor se escriben con
normalidad porque la app es `runFullTrust`.

### Java

La app sigue usando el Java instalado en el sistema. MSIX no incluye JRE. Prueba
crear y arrancar un servidor dentro del paquete antes de enviar.

## 8. Checklist de certificaciÃ³n

- [ ] `appx.identityName` y `appx.publisher` coinciden con Partner Center.
- [ ] `appx.publisherDisplayName` coincide con el de Partner Center.
- [ ] VersiÃ³n del paquete = versiÃ³n de `package.json` + `.0`.
- [ ] Assets de `build/appx/` presentes y con el tamaÃ±o correcto.
- [ ] Capturas de la ficha de al menos 1366Ã—768 (idealmente 1920Ã—1080) para
      cada idioma del listado.
- [ ] Tile icon de 300Ã—300 subido en **Store logos**.
- [ ] `electron-updater` desactivado en modo Store (cÃ³digo ya incluido).
- [ ] Probado crear, arrancar, parar y borrar un servidor desde el paquete.
- [ ] Probado con Java 17 y Java 21.
- [ ] La ficha de Store no promete actualizaciones automÃ¡ticas fuera de la Store.
- [ ] Notas de certificaciÃ³n: indica que la app requiere Java externo y que las
      actualizaciones las gestiona Microsoft Store.

## 9. Por quÃ© no firmar el EXE

Firmar el EXE exigirÃ­a:

- Un certificado OV de una CA (~100â€“300 â‚¬/aÃ±o) para un particular en EspaÃ±a, o
- Azure Artifact Signing (solo **empresas** de la UE; individuos solo EE. UU. y
  CanadÃ¡), o
- SignPath Foundation (gratis, pero exige reputaciÃ³n y tarda semanas).

MSIX evita todo eso y ademÃ¡s da hosting gratis. Es la ruta recomendada por
Microsoft para apps nuevas.
