// ─── Server list ──────────────────────────────────────────────────────────────
let serverSearchTimer = null
let serverView = 'cards' // 'cards' | 'list'

// Mapeo de startType a texto legible (i18n)
function serverTypeText(server) {
  const startType = server.startType
  if (!startType) return ''
  const typeMap = {
    vanilla: T('servers.title'), // usamos title genérico, se identifica por falta de startType
    forge: T('modal.providerForge'),
    fabric: T('modal.providerFabric'),
    paper: T('modal.providerPaper'),
  }
  return typeMap[startType] || startType
}

function getKnownServerCount() {
  if (Array.isArray(state.servers) && state.servers.length > 0) return state.servers.length
  try {
    if (typeof localStorage !== 'undefined') {
      const v = parseInt(localStorage.getItem('lsm_servers_count') || '', 10)
      if (Number.isFinite(v) && v > 0) return v
    }
  } catch (_) {}
  return 0
}

function rememberServerCount(n) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem('lsm_servers_count', String(Math.max(0, n | 0)))
  } catch (_) {}
}

function renderServersSkeleton(view, count) {
  const skeleton = document.getElementById('servers-skeleton')
  skeleton.classList.toggle('list-view', view === 'list')
  fill(skeleton)

  const n = Number.isFinite(Number(count)) ? Math.max(0, Math.min(Number(count), 12)) : 0
  // Si no hay cantidad conocida, mostrar pocas (1-2) para no inventar tarjetas
  const total = n > 0 ? n : (view === 'list' ? 2 : 2)

  if (view === 'list') {
    for (let i = 0; i < total; i++) {
      skeleton.appendChild(
        h('div', { class: 'server-list-item skeleton-card', 'aria-hidden': 'true' },
          h('div', { class: 'server-list-item-content' },
            h('div', { class: 'server-list-item-name' }, h('span', { class: 'skeleton-line skeleton-name' })),
            h('div', { class: 'server-list-item-address' }, h('span', { class: 'skeleton-line skeleton-addr-value' }))
          ),
          h('div', { class: 'server-list-item-status skeleton-status' },
            h('span', { class: 'skeleton-dot' }),
            h('span', { class: 'skeleton-line skeleton-status-text' })
          )
        )
      )
    }
    return
  }

  for (let i = 0; i < total; i++) {
    skeleton.appendChild(
      h('div', { class: 'server-card skeleton-card', 'aria-hidden': 'true' },
        h('div', { class: 'server-card-header' },
          h('div', { class: 'server-card-name' }, h('span', { class: 'skeleton-line skeleton-name' })),
          h('div', { class: 'server-card-status skeleton-status' },
            h('span', { class: 'skeleton-dot' }),
            h('span', { class: 'skeleton-line skeleton-status-text' })
          )
        ),
        h('div', { class: 'server-card-address' },
          h('span', { class: 'skeleton-line skeleton-addr-label' }),
          h('span', { class: 'skeleton-line skeleton-addr-value' })
        )
      )
    )
  }
}

async function refreshServersGrid() {
  const skeleton = document.getElementById('servers-skeleton')
  const grid = document.getElementById('servers-grid')
  const searchInput = document.getElementById('server-search')

  // Mostrar esqueleto inmediatamente (usar cantidad real conocida si existe; si no, pocas)
  const knownCount = getKnownServerCount()
  renderServersSkeleton(serverView, knownCount)
  skeleton.classList.remove('hidden')
  grid.classList.add('hidden')

  // Cargar preferencia de vista guardada y ajustar el esqueleto si hace falta
  try {
    const saved = await run(T('run.settings'), () => window.api.getPref('serverView'), null)
    if (saved === 'cards' || saved === 'list') {
      const changed = serverView !== saved
      serverView = saved
      if (changed) renderServersSkeleton(serverView, knownCount)
    }
  } catch (_) {}

  const servers = await run(T('run.loadServers'), () => window.api.listServers(), [])

  // Ajustar skeleton al número real en cuanto lo sabemos (evita mostrar 2 cuando hay 3, etc.)
  if (servers.length !== knownCount) {
    renderServersSkeleton(serverView, servers.length)
  }
  rememberServerCount(servers.length)

  const statusAll = (await run(T('run.serversStatus'), () => window.api.getStatusAll(), {})) || {}
  state.servers = servers
  state.serverStatusAll = statusAll

  skeleton.classList.add('hidden')
  grid.classList.remove('hidden')

  const active = Object.keys(statusAll).length
  const externalCount = Object.values(statusAll).filter(s => s && s.external).length
  const banner = document.getElementById('servers-banner')
  banner.classList.toggle('hidden', externalCount === 0)
  banner.textContent = T('servers.externalNote', { count: externalCount })
  document.getElementById('servers-title').textContent = T('servers.title')
  document.getElementById('servers-sub').textContent = T('servers.sub', { count: state.servers.length, active })

  // Configurar buscador (una sola vez)
  if (searchInput && !searchInput.dataset.searchInit) {
    searchInput.dataset.searchInit = '1'
    searchInput.addEventListener('input', () => {
      clearTimeout(serverSearchTimer)
      serverSearchTimer = setTimeout(() => renderServers(state.serverStatusAll || {}), 150)
    })
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        searchInput.value = ''
        renderServers(state.serverStatusAll || {})
      }
    })
  }

  // Configurar toggle de vista (una sola vez)
  setupViewToggle()

  renderServers(statusAll)
}

function setupViewToggle() {
  const buttons = document.querySelectorAll('.view-btn')
  buttons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === serverView)
    btn.onclick = () => {
      if (btn.dataset.view === serverView) return
      serverView = btn.dataset.view
      buttons.forEach(b => b.classList.toggle('active', b.dataset.view === serverView))
      try {
        window.api.setPref('serverView', serverView)
      } catch (_) {}
      renderServersSkeleton(serverView, getKnownServerCount())
      renderServers(state.serverStatusAll || {})
    }
  })
  // Aplicar clase de vista al grid
  const grid = document.getElementById('servers-grid')
  if (grid) {
    grid.classList.toggle('list-view', serverView === 'list')
  }
}

function renderServers(statusAll) {
  const grid = document.getElementById('servers-grid')
  const searchInput = document.getElementById('server-search')
  const query = (searchInput ? searchInput.value : '').toLowerCase().trim()

  const servers = query
    ? state.servers.filter(s => s.name.toLowerCase().includes(query))
    : state.servers

  // Aplicar clase de vista
  grid.classList.toggle('list-view', serverView === 'list')

  if (!servers.length) {
    fill(
      grid,
      h(
        'div',
        { class: 'server-empty' },
        h('div', { class: 'big-icon', text: query ? '🔍' : '🗂️' }),
        h('p', { text: query ? T('servers.emptySearch') : T('servers.empty') }),
        h('p', { class: 'server-empty-sub', text: query ? T('servers.emptySearchHint') : T('servers.emptyHint') })
      )
    )
    return
  }

  if (serverView === 'list') {
    renderServersList(servers, statusAll)
  } else {
    renderServersCards(servers, statusAll)
  }
}

function renderServersCards(servers, statusAll) {
  const grid = document.getElementById('servers-grid')
  fill(
    grid,
    ...servers.map(s => {
      const st = statusAll[s.id]
      const running = !!st
      const external = !!(st && st.external)
      const statusAttrs = { class: `server-card-status${external ? ' is-external' : ''}` }
      if (external) statusAttrs.title = T('status.externalHint', { pid: st.pid || '?' })

      // Indicador de ping
      let pingEl = null
      if (running && !external && st && st.pingMs !== undefined) {
        const pingClass = st.pingMs < 100 ? 'good' : st.pingMs < 300 ? 'med' : 'bad'
        pingEl = h('span', { class: `ping-badge ${pingClass}`, title: T('servers.pingLabel', { ms: st.pingMs }) }, `${st.pingMs} ms`)
      } else if (running && !external) {
        pingEl = h('span', { class: 'ping-badge', title: T('servers.pingChecking') }, '…')
      }

      // Tipo de servidor (Fabric/Forge/Paper/Vanilla)
      const serverTypeEl = h('span', { class: 'server-type-badge' }, serverTypeText(s))

      return h(
        'div',
        { class: 'server-card', 'data-server-id': s.id, 'data-color': s.color || SERVER_COLORS[0] },
        h(
          'div',
          { class: 'server-card-header' },
          h('div', { class: 'server-card-name', text: s.name }),
          serverTypeEl,
          pingEl ? h('div', { class: 'server-card-ping' }, pingEl) : null,
          h(
            'div',
            statusAttrs,
            h('span', { class: `dot ${external ? 'external' : running ? 'on' : 'off'}` }),
            h('span', { text: external ? T('status.external') : running ? T('status.online') : T('status.stopped') })
          )
        ),
        // Dirección IP visible debajo del nombre (sin botón copiar)
        h('div', { class: 'server-card-address' },
          h('span', { class: 'addr-label', text: T('servers.addressLabel') }),
          h('span', { class: 'addr-value', text: `${s.address || 'localhost'}:${s.port || 25565}` })
        )
      )
    })
  )

  grid.querySelectorAll('.server-card').forEach(card => {
    card.style.setProperty('--card-color', safeColor(card.dataset.color))
  })
}

function renderServersList(servers, statusAll) {
  const grid = document.getElementById('servers-grid')
  fill(
    grid,
    ...servers.map(s => {
      const st = statusAll[s.id]
      const running = !!st
      const external = !!(st && st.external)

      let pingEl = null
      if (running && !external && st && st.pingMs !== undefined) {
        const pingClass = st.pingMs < 100 ? 'good' : st.pingMs < 300 ? 'med' : 'bad'
        pingEl = h('span', { class: `ping-badge ${pingClass}` }, `${st.pingMs} ms`)
      } else if (running && !external) {
        pingEl = h('span', { class: 'ping-badge' }, '…')
      }

      // Tipo de servidor
      const serverTypeEl = h('span', { class: 'server-type-badge-list' }, serverTypeText(s))

      return h(
        'div',
        { class: 'server-list-item', 'data-server-id': s.id },
        h(
          'div',
          { class: 'server-list-item-content' },
          h('div', { class: 'server-list-item-name', text: s.name }),
          serverTypeEl,
          h('div', { class: 'server-list-item-address', text: `${s.address || 'localhost'}:${s.port || 25565}` })
        ),
        h(
          'div',
          { class: 'server-list-item-status' },
          h('span', { class: `dot ${external ? 'external' : running ? 'on' : 'off'}` }),
          h('span', { class: 'server-list-item-ping', text: pingEl ? pingEl.textContent : external ? T('status.external') : running ? T('status.online') : T('status.stopped') })
        )
      )
    })
  )

  grid.querySelectorAll('.server-list-item').forEach(card => {
    card.style.setProperty('--card-color', safeColor(card.dataset.color))
    card.onclick = () => openServer(card.dataset.serverId)
  })
}

function showToast(title, body, type = 'info') {
  const container = document.getElementById('toast-container')
  if (!container) return
  const toast = h('div', {
    class: `toast toast-${type}`,
    'data-type': type
  },
    h('div', { class: 'toast-title', text: title }),
    h('div', { class: 'toast-body', text: body })
  )
  container.appendChild(toast)
  setTimeout(() => {
    toast.classList.add('toast-fade-out')
    setTimeout(() => toast.remove(), 200)
  }, 4000)
}

async function openServer(serverId) {
  state.currentServerId = serverId
  const server = state.servers.find(s => s.id === serverId) || (await run(T('run.openServer'), () => window.api.getServer(serverId)))
  if (!server) return
  state.currentServerDir = serverDirOf(server)
  state.currentServer = server

  document.getElementById('sbar-server-name').textContent = server.name
  document.getElementById('sbar-server-name').style.color = safeColor(server.color)

  // Mostrar dirección IP y puerto en la barra de detalle
  const addrEl = document.getElementById('sbar-server-address')
  const portEl = document.getElementById('sbar-server-port')
  if (addrEl) addrEl.textContent = T('servers.addressLabel')
  if (portEl) portEl.textContent = `${server.address || 'localhost'}:${server.port || 25565}`

  const console_ = document.getElementById('console')
  console_.textContent = ''
  state.consoleLines = 0
  ;(state.consoleLogs[serverId] || []).slice(-CONSOLE_DOM_LINES).forEach(l => appendLog(l.text, l.type))

  const status = await run(T('run.serverStatus'), () => window.api.getStatus(serverId), { running: false })
  const external = !!(status && status.external)
  state.isRunning = !!(status && status.running && !external)
  updateDetailBar(state.isRunning, false, external)
  if (external) appendLog(T('status.externalHint', { pid: (status && status.pid) || '?' }), 'warn')

  const settings = await run(T('run.settings'), () => window.api.getSettings(serverId), {})
  loadConfigTab(server, settings || {})
  loadPropertiesTab(server)
  loadListsTab(server)
  loadBackupsTab(server, settings || {})
  loadDeadHoursTab(server, settings || {})
  loadNotificacionesTab()
  renderPlayers()
  loadServerStats()

  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'))
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'))
  document.querySelector('.nav-item[data-tab="console"]').classList.add('active')
  document.getElementById('tab-console').classList.add('active')

  showScreen('detail')
  initDetailNav()
  initConsole()
  initStats()
  initPlayers()
  initLists(server)
}
