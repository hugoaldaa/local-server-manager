const fs = require('fs')
const { app, dialog, ipcMain } = require('electron')
const { initDb, closeDb, exportAll, importAll } = require('./db')
const { migrateEmailPass } = require('./stores')
const { settingsStore, getAllServersMap, getSensitiveSettingStatus } = require('./stores')
const { getMainWindow } = require('./state')
const { trackEvent, registerAnalyticsIpc } = require('./analytics')
const { setupCrashReporter, registerCrashIpc } = require('./crash')
const { createWindow, loadAppUi, registerWindowIpc, applyWindowTheme } = require('./window')
const { startupLog } = require('./startup-log')
const { syncTray, updateTrayLang } = require('./tray')
const { registerServersIpc, stopAllServers } = require('./servers')
const { registerPropertiesIpc } = require('./properties')
const { registerBackupsIpc } = require('./backups')
const { registerRestartIpc, initMaintenance, scheduleServerMaintenance, cancelAllServerMaintenance } = require('./maintenance')
const { registerDeadHoursIpc, initDeadHours, scheduleServerDeadHours, cancelAllDeadHours } = require('./deadhours')
const { normalizeDeadHours } = require('./deadhours-core')
const { setupAutoUpdater, stopUpdater, registerUpdaterIpc } = require('./updater')
const { registerDownloadsIpc } = require('./downloader')
const { startStatsPolling, stopStatsPolling } = require('./stats')
const { startLogPolling, stopLogPolling } = require('./logs')
const { registerEstadisticasIpc } = require('./estadisticas')
const { registerNotificacionesIpc } = require('./notificaciones')
const { sendTestEmail } = require('./email')
const { isPlainObject, isStr, cleanText } = require('./validate')

// â”€â”€â”€ Registro de IPC â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
registerServersIpc()
registerPropertiesIpc()
registerBackupsIpc()
registerRestartIpc()
registerDeadHoursIpc()
registerAnalyticsIpc()
registerCrashIpc()
registerWindowIpc()
registerUpdaterIpc()
registerDownloadsIpc()
registerEstadisticasIpc()
registerNotificacionesIpc()

ipcMain.handle('app:version', () => app.getVersion())
ipcMain.handle('app:info', () => ({
  version: app.getVersion(),
  packaged: app.isPackaged,
  windowsStore: !!process.windowsStore,
  platform: process.platform
}))
ipcMain.handle('security:status', () => ({ ok: true, secrets: getSensitiveSettingStatus() }))

// ExportaciÃ³n/importaciÃ³n global: archivos que el usuario descarga o carga
// expresamente. No intervienen en el arranque ni en la persistencia interna.
const MAX_IMPORT_BYTES = 20 * 1024 * 1024

ipcMain.handle('data:export', () => exportAll())
ipcMain.handle('data:import', (_, payload) => {
  try {
    importAll(payload)
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
})
ipcMain.handle('data:exportFile', async (_, opts = {}) => {
  const includeSecrets = !!(opts && opts.includeSecrets === true)
  if (includeSecrets) {
    const confirm = await dialog.showMessageBox(getMainWindow(), {
      type: 'warning',
      buttons: ['Cancelar', 'Exportar con secretos'],
      defaultId: 0,
      cancelId: 0,
      title: 'Exportar datos sensibles',
      message: 'La exportaci?n incluir? credenciales guardadas (por ejemplo, contrase?a de correo).',
      detail: 'Guarda el archivo en un lugar seguro y no lo compartas.'
    })
    if (confirm.response !== 1) return { ok: false, canceled: true }
  }
  const stamp = new Date().toISOString().slice(0, 10)
  const { canceled, filePath } = await dialog.showSaveDialog(getMainWindow(), {
    title: 'Exportar datos de la app',
    defaultPath: `local-server-manager-${stamp}.json`,
    filters: [{ name: 'JSON', extensions: ['json'] }]
  })
  if (canceled || !filePath) return { ok: false, canceled: true }
  try {
    fs.writeFileSync(filePath, JSON.stringify(exportAll({ includeSecrets }), null, 2), 'utf8')
    return { ok: true, filePath, includesSecrets: includeSecrets }
  } catch (err) {
    return { ok: false, error: err.message }
  }
})
ipcMain.handle('data:importFile', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(getMainWindow(), {
    title: 'Importar datos de la app',
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile']
  })
  if (canceled || !filePaths.length) return { ok: false, canceled: true }
  try {
    const filePath = filePaths[0]
    const stat = fs.statSync(filePath)
    if (!stat.isFile()) return { ok: false, error: 'Archivo no v?lido' }
    if (stat.size > MAX_IMPORT_BYTES) return { ok: false, error: 'El archivo de backup es demasiado grande' }

    const confirm = await dialog.showMessageBox(getMainWindow(), {
      type: 'warning',
      buttons: ['Cancelar', 'Importar y reemplazar'],
      defaultId: 0,
      cancelId: 0,
      title: 'Importar datos de la app',
      message: 'Importar reemplazar? los datos actuales de la app.',
      detail: 'Se recomienda exportar antes una copia de seguridad. Solo importa archivos en los que conf?es.'
    })
    if (confirm.response !== 1) return { ok: false, canceled: true }

    const raw = fs.readFileSync(filePath, 'utf8')
    const payload = JSON.parse(raw)
    if (!isPlainObject(payload)) return { ok: false, error: 'Archivo de backup no compatible' }
    importAll(payload)
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
})

// â”€â”€â”€ Preferencias globales (Ajustes) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const PREF_KEYS = [
  'backupDir',
  'backupKeep',
  'backupLevel',
  'theme',
  'lang',
  'defaultServerDir',
  'closeToTray',
  'startOnBoot',
  'uiScale',
  'defaultRam',
  'defaultJava',
  'defaultJvmArgs',
  'autoEula',
  'retentionSamples',
  'retentionEvents',
  'notifyServer',
  'notifyPlayers',
  'notifyBackups',
  'emailEnabled',
  'emailHost',
  'emailPort',
  'emailSecure',
  'emailUser',
  'emailPass',
  'emailFrom',
  'emailTo',
  'emailNotifyServer',
  'emailNotifyBackups',
  'emailNotifyPlayers'
]

ipcMain.handle('prefs:get', (_, key) => (PREF_KEYS.includes(key) ? settingsStore.get(key, null) : null))
ipcMain.handle('prefs:set', (_, { key, value } = {}) => {
  if (!PREF_KEYS.includes(key)) return { ok: false, error: 'Preferencia no permitida' }
  if (key === 'theme') {
    if (value !== 'dark' && value !== 'light') return { ok: false, error: 'Tema no vÃ¡lido' }
    settingsStore.set('theme', value)
    applyWindowTheme()
    return { ok: true }
  }
  if (key === 'lang') {
    if (value !== 'es' && value !== 'en') return { ok: false, error: 'Idioma no vÃ¡lido' }
    settingsStore.set('lang', value)
    updateTrayLang() // el menÃº de bandeja se traduce con el idioma guardado
    return { ok: true }
  }
  if (
    key === 'closeToTray' ||
    key === 'startOnBoot' ||
    key === 'notifyServer' ||
    key === 'notifyPlayers' ||
    key === 'notifyBackups' ||
    key === 'emailEnabled' ||
    key === 'emailSecure' ||
    key === 'emailNotifyServer' ||
    key === 'emailNotifyBackups' ||
    key === 'emailNotifyPlayers'
  ) {
    if (typeof value !== 'boolean') return { ok: false, error: 'Valor no vÃ¡lido' }
    settingsStore.set(key, value)
    if (key === 'closeToTray')
      syncTray() // crea o elimina el icono de bandeja
    else if (key === 'startOnBoot' && app.isPackaged && !process.windowsStore) {
      // En AppX/MSIX el arranque automÃ¡tico se declara en el manifiesto
      // (startupTask), no con la clave Run del registro.
      try {
        app.setLoginItemSettings({ openAtLogin: value, path: process.execPath })
      } catch (err) {
        console.error('No se pudo configurar el inicio automÃ¡tico:', err?.message || err)
      }
    }
    // En desarrollo el ejecutable es electron.exe: no se registra nada
    return { ok: true, ...(key === 'startOnBoot' ? { applied: app.isPackaged && !process.windowsStore } : {}) }
  }
  if (key === 'backupKeep') {
    // 0 = sin lÃ­mite
    if (![0, 5, 10, 20, 50].includes(value)) return { ok: false, error: 'Valor no vÃ¡lido' }
    settingsStore.set('backupKeep', value)
    return { ok: true }
  }
  if (key === 'backupLevel') {
    if (!Number.isInteger(value) || value < 1 || value > 9) return { ok: false, error: 'Nivel no vÃ¡lido' }
    settingsStore.set('backupLevel', value)
    return { ok: true }
  }
  if (key === 'defaultRam') {
    const n = Number.parseInt(value, 10)
    if (!Number.isFinite(n) || n < 512 || n > 65536) return { ok: false, error: 'RAM no vÃ¡lida' }
    settingsStore.set('defaultRam', n)
    return { ok: true }
  }
  if (key === 'defaultJava') {
    if (value !== null && value !== undefined && value !== '' && !isStr(value)) return { ok: false, error: 'Ruta no vÃ¡lida' }
    const v = typeof value === 'string' ? value.trim() : (value || '')
    if (v && !require('./validate').isValidJavaPath(v)) return { ok: false, error: 'La ruta de Java no es vÃ¡lida. Usa "java" o una ruta absoluta a java/java.exe.' }
    settingsStore.set('defaultJava', v)
    return { ok: true }
  }
  if (key === 'defaultJvmArgs') {
    if (value !== null && !isStr(value)) return { ok: false, error: 'Argumentos no vÃ¡lidos' }
    settingsStore.set('defaultJvmArgs', cleanText(value || '', 512))
    return { ok: true }
  }
  if (key === 'autoEula') {
    if (typeof value !== 'boolean') return { ok: false, error: 'Valor no vÃ¡lido' }
    settingsStore.set('autoEula', value)
    return { ok: true }
  }
  if (key === 'retentionSamples' || key === 'retentionEvents') {
    // DÃ­as con retenciÃ³n: cuÃ¡nto tiempo se conservan muestras/eventos.
    const maxDays = key === 'retentionSamples' ? 365 : 3650
    const n = Number.parseInt(value, 10)
    if (!Number.isInteger(n) || n < 1 || n > maxDays) return { ok: false, error: 'Periodo no vÃ¡lido' }
    settingsStore.set(key, n)
    return { ok: true }
  }
  if (key === 'uiScale') {
    if (![1, 1.25, 1.5].includes(value)) return { ok: false, error: 'Escala no vÃ¡lida' }
    settingsStore.set('uiScale', value)
    getMainWindow()?.webContents.setZoomFactor(value)
    return { ok: true }
  }
  if (key === 'defaultServerDir') {
    // backupDir y defaultServerDir solo admiten texto (o vacÃ­o)
    if (value !== null && !isStr(value)) return { ok: false, error: 'Ruta no vÃ¡lida' }
    settingsStore.set('defaultServerDir', value || '')
    return { ok: true }
  }
  if (key === 'emailPort') {
    const n = Number.parseInt(value, 10)
    if (!Number.isInteger(n) || n < 1 || n > 65535) return { ok: false, error: 'Puerto no vÃ¡lido' }
    settingsStore.set('emailPort', n)
    return { ok: true }
  }
  if (key === 'emailHost' || key === 'emailUser' || key === 'emailPass' || key === 'emailFrom' || key === 'emailTo') {
    if (value !== null && !isStr(value)) return { ok: false, error: 'Valor no vÃ¡lido' }
    const max = key === 'emailPass' ? 512 : 320
    settingsStore.set(key, cleanText(value || '', max))
    return { ok: true }
  }
  // backupDir
  if (value !== null && !isStr(value)) return { ok: false, error: 'Ruta no vÃ¡lida' }
  settingsStore.set('backupDir', value || '')
  // La carpeta cambia para todos: se reprograman todos los mantenimientos
  Object.keys(getAllServersMap()).forEach(id => scheduleServerMaintenance(id))
  return { ok: true }
})

ipcMain.handle('email:test', async () => {
  try {
    return await sendTestEmail()
  } catch (err) {
    return { ok: false, error: err.message }
  }
})

ipcMain.handle('settings:get', (_, serverId) => {
  if (!isStr(serverId)) return {}
  return settingsStore.get(`server_${serverId}`) || {}
})
ipcMain.handle('settings:set', (_, { serverId, data } = {}) => {
  if (!isStr(serverId) || !isPlainObject(data)) return { ok: false, error: 'Datos invÃ¡lidos' }
  try {
    const payload = { ...data }
    if ('deadHours' in payload) payload.deadHours = normalizeDeadHours(payload.deadHours)
    // LÃ­mite de seguridad: los settings por servidor son objetos pequeÃ±os
    if (JSON.stringify(payload).length > 100 * 1024) return { ok: false, error: 'Datos demasiado grandes' }
    settingsStore.set(`server_${serverId}`, payload)
    scheduleServerMaintenance(serverId) // reprograma el mantenimiento del servidor
    scheduleServerDeadHours(serverId) // y las horas muertas
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message }
  }
})

// â”€â”€â”€ MigraciÃ³n: carpeta de backups por servidor â†’ global (Ajustes) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// La primera carpeta personalizada encontrada pasa a ser la global y las
// claves por servidor se retiran, asÃ­ todos los servidores usan la misma.
function migrateGlobalBackupDir() {
  if (settingsStore.get('backupDir')) return
  let adopted = ''
  Object.keys(getAllServersMap()).forEach(id => {
    const cfg = settingsStore.get(`server_${id}`)
    if (!isPlainObject(cfg) || !('autoBackupDir' in cfg)) return
    if (!adopted && isStr(cfg.autoBackupDir)) adopted = cfg.autoBackupDir
    delete cfg.autoBackupDir
    settingsStore.set(`server_${id}`, cfg)
  })
  if (adopted) settingsStore.set('backupDir', adopted)
}

// â”€â”€â”€ App lifecycle â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
setupCrashReporter()

// Instancia Ãºnica: solo una ventana de la app a la vez. Si el usuario intenta
// abrir una segunda, se enfoca/restaura la ventana existente en lugar de
// duplicar servidores, backups y stores.
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', (event, argv, cwd) => {
    startupLog('segunda instancia: enfocando la ventana existente')
    const win = getMainWindow()
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })

  app.whenReady().then(async () => {
    const startedAt = Date.now()
    const step = message => startupLog(`${message} (+${Date.now() - startedAt} ms)`)
    startupLog(`arranque v${app.getVersion()} en ${process.platform}`)

    // La ventana de carga se muestra antes de tocar SQLite: si una migraciÃ³n
    // tarda, el usuario ve el estado en vez de una ventana negra sin respuesta.
    createWindow()
    step('ventana de carga creada')

    // Ceder al bucle de eventos para que el navegador empiece a cargar y
    // pintar la ventana de carga antes de bloquear el hilo con SQLite.
    await new Promise(resolve => setImmediate(resolve))
    await new Promise(resolve => setTimeout(resolve, 200))

    try {
      initDb()
      step('base de datos lista')
      migrateGlobalBackupDir()
      step('migraciÃ³n de backups aplicada')
      migrateEmailPass()
      step('migraciÃ³n de correo aplicada')
      await loadAppUi()
      step('interfaz cargada')
      syncTray()
      setupAutoUpdater()
      initMaintenance()
      initDeadHours()
      trackEvent('app_launch', { version: app.getVersion() })
      // Primer sondeo diferido: leer logs y podar SQLite no debe competir con
      // el primer pintado de la interfaz.
      setTimeout(() => {
        try {
          startStatsPolling()
          startLogPolling()
          step('sondeos iniciados')
        } catch (err) {
          step(`ERROR en sondeos: ${err?.message || err}`)
        }
      }, 1000)
      step('arranque completado')
    } catch (err) {
      step(`ERROR: ${err?.stack || err?.message || err}`)
      console.error(err)
      dialog.showErrorBox('No se pudo iniciar la aplicaciÃ³n', err?.message || String(err))
    }
  })
}

app.on('window-all-closed', () => {
  app.quit()
})

app.on('will-quit', () => {
  startupLog('cerrando aplicaciÃ³n')
  closeDb()
  stopUpdater()
  stopStatsPolling()
  stopLogPolling()
  cancelAllServerMaintenance()
  cancelAllDeadHours()
  stopAllServers()
})
