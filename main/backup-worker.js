const { parentPort, workerData } = require('worker_threads')
const fs = require('fs')
const path = require('path')
const archiver = require('archiver')

// ─── Worker de compresión de backups ──────────────────────────────────────────
// Se ejecuta en un hilo separado para no bloquear el hilo principal de Electron
// mientras se crea el zip del mundo del servidor.

const { srcDir, outFile, level, dirs } = workerData || {}

if (!srcDir || !outFile) {
  parentPort.postMessage({ ok: false, error: 'Faltan parámetros al worker de backup' })
  process.exit(1)
}

const output = fs.createWriteStream(outFile)
const archive = archiver('zip', { zlib: { level: Number.isInteger(level) && level >= 1 && level <= 9 ? level : 6 } })

let finished = false
const finish = result => {
  if (finished) return
  finished = true
  parentPort.postMessage(result)
  process.exit(0)
}

output.on('close', () => {
  finish({ ok: true, file: outFile, size: archive.pointer() })
})

output.on('error', err => {
  finish({ ok: false, error: err.message })
})

archive.on('error', err => {
  finish({ ok: false, error: err.message })
})

archive.pipe(output)

for (const dir of dirs || []) {
  const full = path.join(srcDir, dir)
  if (fs.existsSync(full)) archive.directory(full, dir)
}

archive.finalize()
