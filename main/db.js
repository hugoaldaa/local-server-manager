// Persistencia local en SQLite. Toda la estado de la app se guarda en app.db;
// los antiguos JSON de electron-store solo se leen una vez durante la migraciÃ³n.
const fs = require('fs')
const path = require('path')
const os = require('os')
const crypto = require('crypto')
const Database = require('better-sqlite3')

const SCHEMA_VERSION = 2
const LEGACY_FILES = ['servers', 'settings', 'serverStats', 'analytics', 'crashes']

let db = null
let dataDir = null

function dataPath() {
  if (dataDir) return dataDir
  if (process.env.MCLSM_TEST_DATA_DIR) {
    dataDir = process.env.MCLSM_TEST_DATA_DIR
    return dataDir
  }
  const appName = 'local-server-manager'
  const legacyAppName = 'minecraft-local-server-app'
  // En Electron se usa app.getPath('userData'); en tests (Node) un directorio
  // temporal para no tocar los datos reales del usuario.
  try {
    const electron = require('electron')
    if (electron && electron.app && electron.app.getPath) {
      const next = electron.app.getPath('userData')
      const legacy = path.join(path.dirname(next), legacyAppName)
      // Migra datos desde la carpeta anterior a la nueva (copia, sin borrar el origen).
      try {
        migrateLegacyDataDir(next, legacy)
      } catch (_) {}
      dataDir = next
      return dataDir
    }
  } catch (_) {}
  dataDir = path.join(os.tmpdir(), appName + '-db-test')
  return dataDir
}

function safeDbScore(dbFile) {
  try {
    const d = new Database(dbFile, { readonly: true, fileMustExist: true })
    try {
      const count = table => {
        try {
          return d.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n
        } catch (_) {
          return 0
        }
      }
      return (
        count('servers') * 1000 +
        count('settings') +
        count('samples') +
        count('player_events') +
        count('player_totals') +
        count('server_runs') +
        count('analytics_events') +
        count('crashes')
      )
    } finally {
      d.close()
    }
  } catch (_) {
    return 0
  }
}

function resolveDataDir(next, legacy) {
  const nextDb = path.join(next, 'app.db')
  const legacyDb = path.join(legacy, 'app.db')
  const legacyHasJson = LEGACY_FILES.some(name => fs.existsSync(path.join(legacy, `${name}.json`)))
  const hasLegacyData = fs.existsSync(legacyDb) || legacyHasJson
  if (!hasLegacyData) return next
  if (!fs.existsSync(nextDb)) return legacy

  // Ambos existen (p. ej. la versión renombrada creó una BD vacía en la carpeta nueva).
  // Elegimos la que contiene datos reales para no "perder" la información del usuario.
  const nextScore = safeDbScore(nextDb)
  const legacyScore = fs.existsSync(legacyDb) ? safeDbScore(legacyDb) : 0
  if (legacyScore > nextScore) return legacy
  // Legacy solo tiene JSONs (sin BD) y la BD nueva está vacía: conservar legacy para migrar.
  if (legacyHasJson && !fs.existsSync(legacyDb) && nextScore === 0) return legacy
  return next
}

function backupConflict(filePath) {
  if (!fs.existsSync(filePath)) return
  const backup = filePath + '.before-migration'
  try {
    if (fs.existsSync(backup)) fs.unlinkSync(backup)
  } catch (_) {}
  fs.renameSync(filePath, backup)
}

function migrateLegacyDataDir(next, legacy) {
  const nextDb = path.join(next, 'app.db')
  const legacyDb = path.join(legacy, 'app.db')
  const legacyHasJson = LEGACY_FILES.some(name => fs.existsSync(path.join(legacy, `${name}.json`)))
  const hasLegacyData = fs.existsSync(legacyDb) || legacyHasJson
  if (!hasLegacyData) return

  fs.mkdirSync(next, { recursive: true })

  const nextScore = fs.existsSync(nextDb) ? safeDbScore(nextDb) : 0
  const legacyScore = fs.existsSync(legacyDb) ? safeDbScore(legacyDb) : 0

  // Migra la BD legacy cuando la nueva no existe o está vacía/tiene menos datos.
  const shouldMigrateDb = fs.existsSync(legacyDb) && (legacyScore > nextScore || !fs.existsSync(nextDb))
  // Si solo hay JSONs legacy y la BD nueva está vacía, copia los JSONs para que initDb() los importe.
  const shouldMigrateJson = legacyHasJson && (!fs.existsSync(nextDb) || nextScore === 0)

  if (!shouldMigrateDb && !shouldMigrateJson) return

  if (shouldMigrateDb) {
    for (const suffix of ['', '-wal', '-shm']) {
      const src = legacyDb + suffix
      const dest = nextDb + suffix
      if (fs.existsSync(dest)) backupConflict(dest)
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest)
      } else {
        try {
          if (fs.existsSync(dest)) fs.unlinkSync(dest)
        } catch (_) {}
      }
    }
  }

  if (shouldMigrateJson) {
    for (const name of LEGACY_FILES) {
      const src = path.join(legacy, `${name}.json`)
      const dest = path.join(next, `${name}.json`)
      if (fs.existsSync(src) && !fs.existsSync(dest)) {
        fs.copyFileSync(src, dest)
      }
    }
  }
}

function dbPath() {
  return path.join(dataPath(), 'app.db')
}

function legacyPath(name) {
  return path.join(dataPath(), `${name}.json`)
}

function jsonOrNull(name) {
  const file = legacyPath(name)
  if (!fs.existsSync(file)) return null
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (_) {
    return null
  }
}

function createSchema(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );
    CREATE TABLE IF NOT EXISTS servers (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      created_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
    CREATE TABLE IF NOT EXISTS samples (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      server_id TEXT NOT NULL,
      ts INTEGER NOT NULL,
      cpu REAL NOT NULL,
      ram_used_mb REAL NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_samples_server_ts ON samples(server_id, ts);
    CREATE TABLE IF NOT EXISTS player_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      server_id TEXT NOT NULL,
      ts INTEGER NOT NULL,
      type TEXT NOT NULL,
      player TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_events_server_ts ON player_events(server_id, ts);
    CREATE TABLE IF NOT EXISTS player_totals (
      server_id TEXT NOT NULL,
      player TEXT NOT NULL,
      total_ms INTEGER NOT NULL DEFAULT 0,
      last_seen INTEGER,
      days_json TEXT NOT NULL DEFAULT '{}',
      PRIMARY KEY (server_id, player)
    );
    CREATE TABLE IF NOT EXISTS server_runs (
      server_id TEXT PRIMARY KEY,
      started_at INTEGER,
      stopped_at INTEGER,
      total_ms INTEGER NOT NULL DEFAULT 0,
      current_session_start INTEGER
    );
    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      payload TEXT NOT NULL,
      ts INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS crashes (
      id TEXT PRIMARY KEY,
      type TEXT,
      message TEXT,
      stack TEXT,
      app_version TEXT,
      platform TEXT,
      os_version TEXT,
      ts INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notificaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      server_id TEXT NOT NULL,
      tipo TEXT NOT NULL,
      mensaje TEXT,
      ts INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_notificaciones_server_ts ON notificaciones(server_id, ts);
  `)
}

function metaGet(key) {
  const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(key)
  if (!row) return undefined
  try {
    return JSON.parse(row.value)
  } catch (_) {
    return row.value
  }
}

function metaSet(key, value) {
  db.prepare('INSERT INTO meta(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(
    key,
    JSON.stringify(value)
  )
}

function countAll() {
  return {
    servers: db.prepare('SELECT COUNT(*) AS n FROM servers').get().n,
    settings: db.prepare('SELECT COUNT(*) AS n FROM settings').get().n,
    samples: db.prepare('SELECT COUNT(*) AS n FROM samples').get().n,
    events: db.prepare('SELECT COUNT(*) AS n FROM player_events').get().n,
    totals: db.prepare('SELECT COUNT(*) AS n FROM player_totals').get().n,
    runs: db.prepare('SELECT COUNT(*) AS n FROM server_runs').get().n,
    analytics: db.prepare('SELECT COUNT(*) AS n FROM analytics_events').get().n,
    crashes: db.prepare('SELECT COUNT(*) AS n FROM crashes').get().n,
    notificaciones: db.prepare('SELECT COUNT(*) AS n FROM notificaciones').get().n
  }
}

// Cuenta las entradas de los JSON para poder comprobar que la migraciÃ³n no
// pierde nada antes de borrarlos.
function countLegacy() {
  const servers = jsonOrNull('servers')
  const settings = jsonOrNull('settings')
  const stats = jsonOrNull('serverStats')
  const analytics = jsonOrNull('analytics')
  const crashes = jsonOrNull('crashes')
  const sum = prefix =>
    Object.entries(stats || {}).reduce((n, [key, value]) => {
      if (!key.startsWith(prefix)) return n
      if (Array.isArray(value)) return n + value.length
      if (value && typeof value === 'object') return n + Object.keys(value).length
      return n
    }, 0)
  const runs = Object.keys(stats || {}).filter(key => key.startsWith('run_')).length
  return {
    servers: Object.keys((servers && servers.servers) || {}).length,
    settings: Object.keys(settings || {}).length,
    samples: sum('samples_'),
    events: sum('playerEvents_'),
    totals: sum('playerTotals_'),
    runs,
    analytics: ((analytics && analytics.events) || []).length,
    crashes: ((crashes && crashes.crashes) || []).length
  }
}

function importLegacy() {
  const servers = jsonOrNull('servers')
  const settings = jsonOrNull('settings')
  const stats = jsonOrNull('serverStats')
  const analytics = jsonOrNull('analytics')
  const crashes = jsonOrNull('crashes')
  if (!servers && !settings && !stats && !analytics && !crashes) return countAll()
  const legacyCounts = countLegacy()

  const insertServer = db.prepare('INSERT OR REPLACE INTO servers(id, data, created_at) VALUES (?, ?, ?)')
  const insertSetting = db.prepare('INSERT OR REPLACE INTO settings(key, value) VALUES (?, ?)')
  const insertSample = db.prepare('INSERT INTO samples(server_id, ts, cpu, ram_used_mb) VALUES (?, ?, ?, ?)')
  const insertEvent = db.prepare('INSERT INTO player_events(server_id, ts, type, player) VALUES (?, ?, ?, ?)')
  const insertTotal = db.prepare(
    'INSERT OR REPLACE INTO player_totals(server_id, player, total_ms, last_seen, days_json) VALUES (?, ?, ?, ?, ?)'
  )
  const insertRun = db.prepare(
    'INSERT OR REPLACE INTO server_runs(server_id, started_at, stopped_at, total_ms, current_session_start) VALUES (?, ?, ?, ?, ?)'
  )
  const insertAnalytics = db.prepare('INSERT INTO analytics_events(payload, ts) VALUES (?, ?)')
  const insertCrash = db.prepare(
    'INSERT OR REPLACE INTO crashes(id, type, message, stack, app_version, platform, os_version, ts) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )

  const migrate = db.transaction(() => {
    for (const [id, server] of Object.entries(servers && servers.servers ? servers.servers : {})) {
      insertServer.run(id, JSON.stringify(server), server.createdAt || null)
    }
    for (const [key, value] of Object.entries(settings || {})) {
      insertSetting.run(key, JSON.stringify(value))
    }
    for (const [key, value] of Object.entries(stats || {})) {
      if (key.startsWith('samples_')) {
        const id = key.slice('samples_'.length)
        for (const s of value || []) insertSample.run(id, s.ts, s.cpu || 0, s.ramUsed || 0)
      } else if (key.startsWith('playerEvents_')) {
        const id = key.slice('playerEvents_'.length)
        for (const e of value || []) insertEvent.run(id, e.ts, e.type, e.player)
      } else if (key.startsWith('playerTotals_')) {
        const id = key.slice('playerTotals_'.length)
        for (const [player, total] of Object.entries(value || {})) {
          insertTotal.run(id, player, total.totalMs || 0, total.lastSeen || null, JSON.stringify(total.days || {}))
        }
      } else if (key.startsWith('run_')) {
        const id = key.slice('run_'.length)
        insertRun.run(id, value.startedAt || null, value.stoppedAt || null, value.totalMs || 0, value.currentSessionStart || null)
      }
    }
    for (const event of (analytics && analytics.events) || []) {
      insertAnalytics.run(JSON.stringify(event), event.timestamp || Date.now())
    }
    for (const [key, value] of Object.entries(analytics || {})) {
      if (['installId', 'firstSeen', 'analyticsEnabled'].includes(key)) metaSet(key, value)
    }
    for (const crash of (crashes && crashes.crashes) || []) {
      insertCrash.run(
        crash.id || crypto.randomUUID(),
        crash.type || '',
        crash.message || '',
        crash.stack || '',
        crash.appVersion || '',
        crash.platform || '',
        crash.osVersion || '',
        crash.timestamp || Date.now()
      )
    }
    if (crashes && crashes.lastCrash) metaSet('lastCrash', crashes.lastCrash)
    metaSet('schemaVersion', SCHEMA_VERSION)
  })
  migrate()
  return legacyCounts
}

function verifyMigration(before) {
  const after = countAll()
  for (const key of Object.keys(before)) {
    if (after[key] < before[key]) {
      throw new Error(`MigraciÃ³n incompleta: ${key} (${before[key]} â†’ ${after[key]})`)
    }
  }
}

function removeLegacyFiles() {
  for (const name of LEGACY_FILES) {
    const file = legacyPath(name)
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file)
    } catch (_) {}
  }
}

function removeDbFiles() {
  for (const suffix of ['', '-wal', '-shm']) {
    try {
      if (fs.existsSync(dbPath() + suffix)) fs.unlinkSync(dbPath() + suffix)
    } catch (_) {}
  }
}

function initDb() {
  if (db) return db
  fs.mkdirSync(dataPath(), { recursive: true })
  db = new Database(dbPath())
  db.pragma('journal_mode = WAL')
  db.pragma('synchronous = NORMAL')
  db.pragma('foreign_keys = ON')
  createSchema(db)

  const version = metaGet('schemaVersion')
  if (version !== SCHEMA_VERSION) {
    if (version !== undefined) {
      // BD ya migrada de una versiÃ³n anterior: createSchema ya aÃ±adiÃ³ las
      // tablas nuevas, asÃ­ que solo hay que marcar la versiÃ³n actual.
      metaSet('schemaVersion', SCHEMA_VERSION)
    } else {
      // Primera creaciÃ³n: importa los JSON legacy en una transacciÃ³n; si algo
      // falla se descarta la BD reciÃ©n creada y los JSON quedan intactos.
      const backupFile = dbPath() + '.bak'
      try {
        const counts = importLegacy()
        verifyMigration(counts)
        if (fs.existsSync(backupFile)) fs.unlinkSync(backupFile)
        db.close()
        db = null
        fs.copyFileSync(dbPath(), backupFile)
        db = new Database(dbPath())
        db.pragma('journal_mode = WAL')
        db.pragma('synchronous = NORMAL')
        removeLegacyFiles()
      } catch (err) {
        if (db) {
          try {
            db.close()
          } catch (_) {}
          db = null
        }
        removeDbFiles()
        throw new Error(`No se pudo migrar la persistencia a SQLite: ${err.message}`)
      }
    }
  }
  metaSet('schemaVersion', SCHEMA_VERSION)
  return db
}

function getDb() {
  if (!db) throw new Error('La base de datos no estÃ¡ inicializada')
  return db
}

function closeDb() {
  if (!db) return
  try {
    db.pragma('wal_checkpoint(TRUNCATE)')
  } catch (_) {}
  db.close()
  db = null
}

function resetDbForTests() {
  closeDb()
  dataDir = null
}

// Volcado completo para el usuario (portabilidad manual). La app nunca lo usa
// para persistir; es solo un archivo que el usuario descarga o importa.
const SENSITIVE_SETTING_KEYS = new Set(['emailPass'])

function redactExportValue(table, row) {
  if (table === 'settings' && row && SENSITIVE_SETTING_KEYS.has(row.key)) {
    return { ...row, value: JSON.stringify('') }
  }
  return row
}

function exportAll(options = {}) {
  const database = getDb()
  const includeSecrets = options.includeSecrets === true
  const tables = [
    'meta',
    'servers',
    'settings',
    'samples',
    'player_events',
    'player_totals',
    'server_runs',
    'analytics_events',
    'crashes',
    'notificaciones'
  ]
  const result = {
    format: 'local-server-manager',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: Date.now(),
    includesSecrets: includeSecrets
  }
  for (const table of tables) {
    const rows = database.prepare(`SELECT * FROM ${table}`).all()
    result[table] = includeSecrets ? rows : rows.map(row => redactExportValue(table, row))
  }
  return result
}

function isAllowedImportSettingKey(key) {
  if (typeof key !== 'string' || !key) return false
  if (key.startsWith('server_')) return true
  const allowed = new Set([
    'backupDir','backupKeep','backupLevel','theme','lang','defaultServerDir','closeToTray','startOnBoot','uiScale',
    'defaultRam','defaultJava','defaultJvmArgs','autoEula','retentionSamples','retentionEvents',
    'notifyServer','notifyPlayers','notifyBackups',
    'emailEnabled','emailHost','emailPort','emailSecure','emailUser','emailPass','emailFrom','emailTo',
    'emailNotifyServer','emailNotifyBackups','emailNotifyPlayers'
  ])
  return allowed.has(key)
}

function sanitizeImportSettingsRows(rows) {
  const { isValidJavaPath } = require('./validate')
  return rows
    .filter(row => row && typeof row.key === 'string' && isAllowedImportSettingKey(row.key))
    .map(row => {
      if (row.key === 'defaultJava') {
        let v = ''
        try { v = JSON.parse(row.value) } catch (_) { v = '' }
        if (typeof v !== 'string' || (v && !isValidJavaPath(v))) return { ...row, value: JSON.stringify('') }
        return { ...row, value: JSON.stringify(v) }
      }
      if (row.key.startsWith('server_')) {
        try {
          const obj = JSON.parse(row.value)
          if (obj && typeof obj === 'object' && !Array.isArray(obj) && typeof obj.javaPath === 'string' && obj.javaPath && !isValidJavaPath(obj.javaPath)) {
            obj.javaPath = null
            return { ...row, value: JSON.stringify(obj) }
          }
        } catch (_) {}
      }
      return row
    })
}

function importAll(payload) {
  // Se aceptan exportaciones v1 (sin tabla notificaciones): las filas ausentes
  // simplemente se omiten y la tabla queda vac?a.
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Archivo de backup no compatible')
  }
  const validFormats = ['local-server-manager', 'minecraft-local-server-app']
  if (!validFormats.includes(payload.format) || ![1, SCHEMA_VERSION].includes(payload.schemaVersion)) {
    throw new Error('Archivo de backup no compatible')
  }
  const database = getDb()
  const tables = [
    'meta',
    'servers',
    'settings',
    'samples',
    'player_events',
    'player_totals',
    'server_runs',
    'analytics_events',
    'crashes',
    'notificaciones'
  ]
  const maxRowsByTable = {
    meta: 200,
    servers: 500,
    settings: 1000,
    samples: 300000,
    player_events: 300000,
    player_totals: 100000,
    server_runs: 1000,
    analytics_events: 200000,
    crashes: 20000,
    notificaciones: 100000
  }
  // Solo columnas conocidas: el payload viene de un archivo y no debe poder
  // construir SQL arbitrario a partir de sus claves.
  const columnsByTable = {
    meta: ['key', 'value'],
    servers: ['id', 'data', 'created_at'],
    settings: ['key', 'value'],
    samples: ['id', 'server_id', 'ts', 'cpu', 'ram_used_mb'],
    player_events: ['id', 'server_id', 'ts', 'type', 'player'],
    player_totals: ['server_id', 'player', 'total_ms', 'last_seen', 'days_json'],
    server_runs: ['server_id', 'started_at', 'stopped_at', 'total_ms', 'current_session_start'],
    analytics_events: ['id', 'payload', 'ts'],
    crashes: ['id', 'type', 'message', 'stack', 'app_version', 'platform', 'os_version', 'ts'],
    notificaciones: ['id', 'server_id', 'tipo', 'mensaje', 'ts']
  }
  for (const table of tables) {
    const rows = payload[table]
    if (rows === undefined) continue
    if (!Array.isArray(rows)) throw new Error('Archivo de backup no compatible')
    if (rows.length > maxRowsByTable[table]) throw new Error('Archivo de backup no compatible')
    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('Archivo de backup no compatible')
    }
  }
  if (Array.isArray(payload.settings)) payload = { ...payload, settings: sanitizeImportSettingsRows(payload.settings) }
  if (Array.isArray(payload.meta)) {
    const allowedMeta = new Set(['schemaVersion', 'installId', 'firstSeen', 'analyticsEnabled', 'lastCrash'])
    payload = { ...payload, meta: payload.meta.filter(r => r && typeof r.key === 'string' && allowedMeta.has(r.key)) }
  }
  if (Array.isArray(payload.servers)) {
    const { isValidJavaPath } = require('./validate')
    payload = {
      ...payload,
      servers: payload.servers.map(row => {
        if (!row || typeof row.data !== 'string') return row
        try {
          const data = JSON.parse(row.data)
          if (data && typeof data === 'object' && !Array.isArray(data) && typeof data.javaPath === 'string' && data.javaPath && !isValidJavaPath(data.javaPath)) {
            data.javaPath = null
            return { ...row, data: JSON.stringify(data) }
          }
        } catch (_) {}
        return row
      })
    }
  }
  const backupFile = dbPath() + '.import-backup'
  database.pragma('wal_checkpoint(TRUNCATE)')
  database.close()
  db = null
  fs.copyFileSync(dbPath(), backupFile)
  db = new Database(dbPath())
  db.pragma('journal_mode = WAL')
  db.pragma('synchronous = NORMAL')
  try {
    db.transaction(() => {
      for (const table of tables) db.prepare(`DELETE FROM ${table}`).run()
      for (const table of tables) {
        const rows = Array.isArray(payload[table]) ? payload[table] : []
        if (rows.length === 0) continue
        const columns = Object.keys(rows[0]).filter(c => columnsByTable[table].includes(c))
        if (columns.length === 0) continue
        const sql = `INSERT INTO ${table}(${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`
        const insert = db.prepare(sql)
        for (const row of rows) insert.run(...columns.map(c => (row[c] === undefined ? null : row[c])))
      }
    })()
    fs.unlinkSync(backupFile)
  } catch (err) {
    db.close()
    db = null
    fs.copyFileSync(backupFile, dbPath())
    fs.unlinkSync(backupFile)
    db = new Database(dbPath())
    db.pragma('journal_mode = WAL')
    throw err
  }
}

function insertNotificacion(serverId, tipo, mensaje = '') {
  const database = getDb()
  const insert = database.prepare('INSERT INTO notificaciones(server_id, tipo, mensaje, ts) VALUES (?, ?, ?, ?)')
  return insert.run(serverId, tipo, mensaje, Date.now())
}

function listNotificaciones(serverId, limit = 100) {
  const database = getDb()
  return database.prepare('SELECT * FROM notificaciones WHERE server_id = ? ORDER BY ts DESC LIMIT ?').all(serverId, limit)
}

module.exports = {
  initDb,
  getDb,
  closeDb,
  metaGet,
  metaSet,
  dbPath,
  exportAll,
  importAll,
  resetDbForTests,
  SCHEMA_VERSION,
  insertNotificacion,
  listNotificaciones
}
