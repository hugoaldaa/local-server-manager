# Actualizaciones

## Comprobaciones automÃ¡ticas

Las compilaciones empaquetadas buscan actualizaciones poco despuÃ©s de arrancar y
despuÃ©s cada **4 horas**. Cuando existe una versiÃ³n nueva, aparece un icono de
descarga en la barra de tÃ­tulo y **Ajustes â†’ Actualizaciones** muestra la versiÃ³n
nueva y sus notas.

La app **no descarga ni instala nada por sÃ­ sola**. TÃº decides cuÃ¡ndo.

## Instalar una actualizaciÃ³n

1. Abre **Ajustes â†’ Actualizaciones** (o pulsa el icono de descarga).
2. Pulsa **Descargar** y espera a la barra de progreso.
3. Pulsa **Instalar y reiniciar** para aplicarla.

La app se cierra, instala la versiÃ³n nueva y vuelve a arrancar.

## Â¿QuÃ© compilaciones pueden actualizarse solas?

| CompilaciÃ³n | Actualizaciones desde la app |
| --- | --- |
| Instalador de Windows (`.exe`) | SÃ­ |
| AppImage de Linux | SÃ­ |
| Debian / Ubuntu `.deb` | No: actualiza con `sudo apt update && sudo apt upgrade` |
| CompilaciÃ³n de desarrollo (`npm start`) | No: la comprobaciÃ³n indica Â«solo funciona en la app instaladaÂ» |

## InstalaciÃ³n manual

Descarga el instalador mÃ¡s reciente desde la
[pÃ¡gina de versiones](https://github.com/hugoaldaa/local-server-manager/releases/latest)
e instÃ¡lalo sobre la versiÃ³n actual. Tus servidores, ajustes y estadÃ­sticas
siguen en la carpeta de datos de la app.

## Verificar una actualizaciÃ³n

Cada versiÃ³n publica `SHA256SUMS` con los hashes de los instaladores. Verifica el
archivo antes de ejecutarlo, especialmente mientras la compilaciÃ³n de Windows no
estÃ© firmada digitalmente:

```bash
sha256sum -c SHA256SUMS --ignore-missing
```

```powershell
Get-FileHash .\Local-Server-Manager.exe -Algorithm SHA256
```

Consulta [InstalaciÃ³n â†’ Verificar la descarga](Installation#verificar-la-descarga)
para ver el procedimiento completo.

## SoluciÃ³n de problemas

- **Â«AÃºn no comprobadoÂ»**: pulsa **Buscar actualizaciones**. Algunas
  compilaciones solo comprueban automÃ¡ticamente cuando estÃ¡n empaquetadas.
- **La comprobaciÃ³n falla**: revisa tu conexiÃ³n a internet e intÃ©ntalo de nuevo.
  Una comprobaciÃ³n automÃ¡tica fallida es silenciosa por diseÃ±o; una manual
  muestra un error.
- **La descarga falla**: vuelve a intentar la descarga. Siempre puedes instalar
  la versiÃ³n manualmente desde la pÃ¡gina de versiones.
- **Aviso de Windows SmartScreen**: el instalador aÃºn no estÃ¡ firmado
  digitalmente. Verifica el hash SHA-256 antes de ejecutarlo.
