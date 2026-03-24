// ============================================================
// UI.JS — Renderizado de vistas
// ============================================================

const UI = {

  // ── i18n ───────────────────────────────────────────────────
  T: {
    es: {
      starter:'Starter', marshall:'Marshall', reports:'Informes',
      transport:'Transporte', incidents:'Incidencias', infractions:'Infracciones',
      machinery:'Maquinaria',
      newGroup:'Nuevo Grupo', addGroup:'Añadir Grupo', cancel:'Cancelar',
      teeTime:'Hora de salida', players:'Jugadores', hole:'Hoyo',
      transport_type:'Transporte', vehicle_num:'Nº vehículo',
      status:'Estado', delay:'Retraso', ideal:'Ideal',
      actual:'Real', pace:'Ritmo', save:'Guardar',
      select:'Seleccionar', group:'Grupo', name:'Nombre',
      addVehicle:'Añadir Vehículo', addIncident:'Añadir Incidencia',
      addMember:'Añadir Socio', addInfraction:'Añadir Infracción',
      addType:'Añadir Tipo', addMachine:'Añadir Máquina',
      addUsage:'Registrar Uso', addMaintenance:'Registrar Mantenimiento',
      avgDelay:'Retraso medio', pctSlow:'% grupos lentos',
      noData:'Sin datos', confirm:'Confirmar', delete:'Eliminar',
      hours:'horas', cost:'Coste', maxHours:'Horas máx.',
      life:'Vida útil', totalHours:'Horas totales', operator:'Operador',
      description:'Descripción', severity:'Gravedad',
      low:'Baja', medium:'Media', high:'Alta',
      member:'Socio', type:'Tipo', note:'Nota',
      points:'Puntos', memberNum:'Nº socio',
      settings:'Ajustes', lang:'Idioma', units:'Unidades',
      meters:'Metros', yards:'Yardas', apply:'Aplicar',
      costPerHour:'€/hora', purchaseDate:'Fecha compra',
      maintenance:'Mantenimiento', usage:'Uso',
      today:"Hoy", groups:"Grupos",
    },
    en: {
      starter:'Starter', marshall:'Marshall', reports:'Reports',
      transport:'Transport', incidents:'Incidents', infractions:'Infractions',
      machinery:'Machinery',
      newGroup:'New Group', addGroup:'Add Group', cancel:'Cancel',
      teeTime:'Tee Time', players:'Players', hole:'Hole',
      transport_type:'Transport', vehicle_num:'Vehicle #',
      status:'Status', delay:'Delay', ideal:'Ideal',
      actual:'Actual', pace:'Pace', save:'Save',
      select:'Select', group:'Group', name:'Name',
      addVehicle:'Add Vehicle', addIncident:'Add Incident',
      addMember:'Add Member', addInfraction:'Add Infraction',
      addType:'Add Type', addMachine:'Add Machine',
      addUsage:'Log Usage', addMaintenance:'Log Maintenance',
      avgDelay:'Avg Delay', pctSlow:'% slow groups',
      noData:'No data', confirm:'Confirm', delete:'Delete',
      hours:'hours', cost:'Cost', maxHours:'Max hours',
      life:'Lifespan', totalHours:'Total hours', operator:'Operator',
      description:'Description', severity:'Severity',
      low:'Low', medium:'Medium', high:'High',
      member:'Member', type:'Type', note:'Note',
      points:'Points', memberNum:'Member #',
      settings:'Settings', lang:'Language', units:'Units',
      meters:'Meters', yards:'Yards', apply:'Apply',
      costPerHour:'€/hour', purchaseDate:'Purchase date',
      maintenance:'Maintenance', usage:'Usage',
      today:"Today", groups:"Groups",
    }
  },

  lang: 'es',

  t(key) { return (this.T[this.lang] || this.T.es)[key] || key; },

  // ── Helpers ────────────────────────────────────────────────
  statusBadge(status) {
    const map = {
      ok: ['badge-ok','🟢'],
      warning: ['badge-warn','🟡'],
      critical: ['badge-crit','🔴'],
      slow: ['badge-crit','🔴'],
      pending: ['badge-warn','⏳'],
      active: ['badge-ok','▶']
    };
    const [cls, icon] = map[status] || ['badge-warn','❓'];
    return `<span class="badge ${cls}">${icon} ${status.toUpperCase()}</span>`;
  },

  transportChip(player) {
    const icon = Logic.TRANSPORT_ICON[player.transport] || '?';
    const num  = player.transportNum ? player.transportNum : '';
    return `<span class="chip">${icon}${num}</span>`;
  },

  confirm(msg, cb) {
    if (window.confirm(msg)) cb();
  },

  showToast(msg, type = 'ok') {
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2500);
  },

  modal(title, bodyHTML, onSave) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHTML;
    document.getElementById('modal-overlay').classList.remove('hidden');
    document.getElementById('modal-save').onclick = onSave;
  },

  closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
  },

  // ── STARTER VIEW ───────────────────────────────────────────
  renderStarter() {
    const groups = Groups.getAll().sort((a, b) => a.teeTime.localeCompare(b.teeTime));
    const t = this.t.bind(this);
    const lang = this.lang;

    let html = `
      <div class="view-header">
        <h2>${t('starter')}</h2>
        <button class="btn btn-primary" onclick="App.starter.openNewGroup()">+ ${t('newGroup')}</button>
      </div>
      <div class="cards-grid">`;

    if (!groups.length) {
      html += `<p class="empty">${t('noData')}</p>`;
    }

    groups.forEach(g => {
      const delay = g.marshalLog?.length
        ? Logic.calcDelay(g.teeTime, g.hole, g.marshalLog[g.marshalLog.length - 1].time)
        : null;
      const st = delay !== null ? Logic.paceStatus(delay) : g.status;
      const playersChips = (g.players || []).map(p =>
        `<span class="player-chip">${p.name} ${this.transportChip(p)}</span>`
      ).join('');

      html += `
        <div class="card">
          <div class="card-head">
            <span class="tee-time">⛳ ${g.teeTime}</span>
            ${this.statusBadge(st)}
            <button class="btn-icon" onclick="App.starter.deleteGroup(${g.id})">🗑</button>
          </div>
          <div class="players-row">${playersChips}</div>
          ${delay !== null ? `<div class="delay-info">${t('delay')}: <b class="col-${Logic.paceStatus(delay)}">${delay > 0 ? '+' : ''}${delay} min</b></div>` : ''}
        </div>`;
    });

    html += `</div>`;
    return html;
  },

  starterNewGroupForm() {
    const t = this.t.bind(this);
    const lang = this.lang;
    return `
      <div class="form-group">
        <label>${t('teeTime')}</label>
        <input type="time" id="f-teeTime" value="${Logic.nowTime()}">
      </div>
      <div class="form-group">
        <label>${t('players')} (2–4)</label>
        <select id="f-numPlayers" onchange="UI.updatePlayerFields()">
          <option value="2">2</option><option value="3">3</option><option value="4">4</option>
        </select>
      </div>
      <div id="player-fields"></div>`;
  },

  updatePlayerFields() {
    const n = parseInt(document.getElementById('f-numPlayers').value);
    const container = document.getElementById('player-fields');
    const t = this.t.bind(this);
    const lang = this.lang;
    let html = '';
    for (let i = 1; i <= n; i++) {
      html += `
        <div class="player-form-block">
          <b>J${i}</b>
          <input type="text" id="f-pname-${i}" placeholder="${t('name')} J${i}">
          <select id="f-ptrans-${i}" onchange="UI.toggleVehicleNum(${i})">
            <option value="buggy_solo">🚗 ${Logic.TRANSPORT_LABEL[lang].buggy_solo}</option>
            <option value="buggy_shared">🚗 ${Logic.TRANSPORT_LABEL[lang].buggy_shared}</option>
            <option value="electric_cart">⚡ ${Logic.TRANSPORT_LABEL[lang].electric_cart}</option>
            <option value="walking">🚶 ${Logic.TRANSPORT_LABEL[lang].walking}</option>
          </select>
          <input type="number" id="f-pnum-${i}" placeholder="${t('vehicle_num')}" min="1" max="99">
        </div>`;
    }
    container.innerHTML = html;
  },

  toggleVehicleNum(i) {
    const t = document.getElementById(`f-ptrans-${i}`).value;
    const numInput = document.getElementById(`f-pnum-${i}`);
    numInput.style.display = t === 'walking' ? 'none' : '';
  },

  collectGroupData() {
    const teeTime = document.getElementById('f-teeTime').value;
    const n = parseInt(document.getElementById('f-numPlayers').value);
    const players = [];
    for (let i = 1; i <= n; i++) {
      players.push({
        name: document.getElementById(`f-pname-${i}`).value || `J${i}`,
        transport: document.getElementById(`f-ptrans-${i}`).value,
        transportNum: document.getElementById(`f-pnum-${i}`)?.value || null
      });
    }
    return { teeTime, players };
  },

  // ── MARSHALL VIEW ──────────────────────────────────────────
  renderMarshall() {
    const groups = Groups.getAll().filter(g => g.status !== 'finished');
    const t = this.t.bind(this);
    let html = `
      <div class="view-header">
        <h2>${t('marshall')}</h2>
      </div>
      <div class="cards-grid">`;

    groups.forEach(g => {
      const lastLog = g.marshalLog?.[g.marshalLog.length - 1];
      const ideal   = Logic.idealTimeAtHole(g.teeTime, g.hole);
      const delay   = lastLog ? Logic.calcDelay(g.teeTime, g.hole, lastLog.time) : 0;
      const status  = Logic.paceStatus(delay);

      html += `
        <div class="card card-marshall">
          <div class="card-head">
            <span class="tee-time">⛳ ${g.teeTime}</span>
            ${this.statusBadge(status)}
          </div>
          <div class="marshall-info">
            <div class="mi-row"><span>${t('hole')}</span><b>${g.hole}</b></div>
            <div class="mi-row"><span>${t('ideal')}</span><b>${ideal}</b></div>
            ${lastLog ? `<div class="mi-row"><span>${t('actual')}</span><b>${lastLog.time}</b></div>` : ''}
            ${lastLog ? `<div class="mi-row"><span>${t('delay')}</span><b class="col-${status}">${delay > 0 ? '+' : ''}${delay} min</b></div>` : ''}
          </div>
          <div class="marshall-actions">
            <input type="number" id="mh-${g.id}" placeholder="${t('hole')}" min="1" max="18" value="${g.hole}">
            <input type="time"   id="mt-${g.id}" value="${Logic.nowTime()}">
            <button class="btn btn-primary" onclick="App.marshall.log(${g.id})">📍 ${t('save')}</button>
          </div>
        </div>`;
    });

    html += `</div>`;
    return html;
  },

  // ── REPORTS VIEW ───────────────────────────────────────────
  renderReports() {
    const groups = Groups.getAll();
    const stats  = Logic.buildReportStats(groups);
    const usage  = Logic.countTransportUsage(groups);
    const t      = this.t.bind(this);
    const lang   = this.lang;

    const transportRows = Object.entries(usage).map(([type, count]) => `
      <tr>
        <td>${Logic.TRANSPORT_ICON[type]} ${Logic.TRANSPORT_LABEL[lang][type]}</td>
        <td><b>${count}</b></td>
        <td>${stats.transportAvg[type]} min</td>
      </tr>`).join('');

    return `
      <div class="view-header"><h2>${t('reports')}</h2></div>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-val">${stats.avgDelay}<span>min</span></div>
          <div class="stat-label">${t('avgDelay')}</div>
        </div>
        <div class="stat-card ${stats.pctSlow > 30 ? 'stat-warn' : ''}">
          <div class="stat-val">${stats.pctSlow}<span>%</span></div>
          <div class="stat-label">${t('pctSlow')}</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">${groups.length}</div>
          <div class="stat-label">${t('groups')}</div>
        </div>
      </div>
      <div class="section-title">${t('transport')}</div>
      <table class="data-table">
        <thead><tr><th>${t('type')}</th><th>${t('usage')}</th><th>${t('avgDelay')}</th></tr></thead>
        <tbody>${transportRows}</tbody>
      </table>`;
  },

  // ── TRANSPORT VIEW ─────────────────────────────────────────
  renderTransport() {
    const groups = Groups.getAll();
    const usage  = Logic.countTransportUsage(groups);
    const t      = this.t.bind(this);
    const lang   = this.lang;
    const total  = Object.values(usage).reduce((a, b) => a + b, 0) || 1;

    const bars = Object.entries(usage).map(([type, count]) => {
      const pct = Math.round((count / total) * 100);
      return `
        <div class="transport-bar-wrap">
          <div class="transport-bar-label">${Logic.TRANSPORT_ICON[type]} ${Logic.TRANSPORT_LABEL[lang][type]}</div>
          <div class="bar-track">
            <div class="bar-fill bar-${type}" style="width:${pct}%">${count}</div>
          </div>
        </div>`;
    }).join('');

    return `
      <div class="view-header"><h2>${t('transport')}</h2></div>
      <div class="transport-bars">${bars}</div>
      <div class="section-title">${t('today')}: ${total} vehículos activos</div>`;
  },

  // ── INCIDENTS VIEW ─────────────────────────────────────────
  renderIncidents() {
    const vehicles = Vehicles.getAll();
    const t = this.t.bind(this);

    let html = `
      <div class="view-header">
        <h2>${t('incidents')}</h2>
        <button class="btn btn-primary" onclick="App.incidents.openNew()">+ ${t('addVehicle')}</button>
      </div>
      <div class="cards-grid">`;

    vehicles.forEach(v => {
      const incs = v.incidents || [];
      const incRows = incs.map(i => `
        <div class="incident-row sev-${i.severity}">
          <span>${i.severity === 'high' ? '🔴' : i.severity === 'medium' ? '🟡' : '🟢'}</span>
          <span>${i.description}</span>
          <small>${i.date?.slice(0,10)}</small>
        </div>`).join('');

      html += `
        <div class="card">
          <div class="card-head">
            <b>${v.name} #${v.number}</b>
            ${this.statusBadge(v.status)}
            <button class="btn-icon" onclick="App.incidents.deleteVehicle(${v.id})">🗑</button>
          </div>
          <div class="incidents-list">${incRows || `<i>${t('noData')}</i>`}</div>
          <button class="btn btn-sm" onclick="App.incidents.openAddIncident(${v.id})">+ ${t('addIncident')}</button>
        </div>`;
    });

    html += `</div>`;
    return html;
  },

  // ── INFRACTIONS VIEW ───────────────────────────────────────
  renderInfractions() {
    const members    = Members.getAll();
    const types      = InfTypes.getAll();
    const infractions= Infractions.getAll();
    const t = this.t.bind(this);

    const memberOptions = members.map(m => `<option value="${m.id}">${m.name}</option>`).join('');
    const typeOptions   = types.map(tp => `<option value="${tp.id}">${tp.name} (${tp.points}pt)</option>`).join('');

    // Tabla de infracciones
    const rows = infractions.map(inf => {
      const m  = members.find(m => m.id === inf.memberId);
      const tp = types.find(t => t.id === inf.typeId);
      return `
        <tr>
          <td>${m?.name || '-'}</td>
          <td>${tp?.name || '-'}</td>
          <td>${inf.hole || '-'}</td>
          <td>${inf.date?.slice(0,10)}</td>
          <td><button class="btn-icon" onclick="App.infractions.delete(${inf.id})">🗑</button></td>
        </tr>`;
    }).join('');

    return `
      <div class="view-header"><h2>${t('infractions')}</h2></div>
      <div class="inline-actions">
        <button class="btn btn-sm" onclick="App.infractions.openNewMember()">+ ${t('addMember')}</button>
        <button class="btn btn-sm" onclick="App.infractions.openNewType()">+ ${t('addType')}</button>
        <button class="btn btn-primary" onclick="App.infractions.openNew()">+ ${t('addInfraction')}</button>
      </div>
      <table class="data-table">
        <thead><tr><th>${t('member')}</th><th>${t('type')}</th><th>${t('hole')}</th><th>Fecha</th><th></th></tr></thead>
        <tbody>${rows || `<tr><td colspan="5"><i>${t('noData')}</i></td></tr>`}</tbody>
      </table>
      <div class="section-title">${t('type')}s</div>
      <div class="tags-wrap">${types.map(tp => `<span class="tag">${tp.name} — ${tp.points}pt <button class="btn-icon-sm" onclick="App.infractions.deleteType(${tp.id})">✕</button></span>`).join('')}</div>
      <div class="section-title">${t('member')}s</div>
      <div class="tags-wrap">${members.map(m => `<span class="tag">${m.name} #${m.memberNum} <button class="btn-icon-sm" onclick="App.infractions.deleteMember(${m.id})">✕</button></span>`).join('')}</div>`;
  },

  // ── MACHINERY VIEW ─────────────────────────────────────────
  renderMachinery() {
    const machines = Machines.getAll();
    const t = this.t.bind(this);

    let html = `
      <div class="view-header">
        <h2>${t('machinery')}</h2>
        <button class="btn btn-primary" onclick="App.machinery.openNew()">+ ${t('addMachine')}</button>
      </div>
      <div class="cards-grid">`;

    machines.forEach(m => {
      const st  = Logic.machineStatus(m);
      const pct = Logic.lifePercent(m);
      const totalCost = Logic.totalMaintenanceCost(m);
      const stLabel   = Logic.machineStatusLabel(st, this.lang);
      const stClass   = st === 'ok' ? 'badge-ok' : st === 'plan' ? 'badge-warn' : 'badge-crit';

      html += `
        <div class="card">
          <div class="card-head">
            <b>🔧 ${m.name}</b>
            <span class="badge ${stClass}">${stLabel}</span>
            <button class="btn-icon" onclick="App.machinery.deleteMachine(${m.id})">🗑</button>
          </div>
          <div class="machine-stats">
            <div>${t('totalHours')}: <b>${m.totalHours}h</b></div>
            <div>${t('costPerHour')}: <b>${m.costPerHour}€</b></div>
            <div>${t('maintenance')} total: <b>${totalCost}€</b></div>
          </div>
          <div class="life-bar-wrap">
            <div class="life-bar-label">${t('life')}: ${pct}%</div>
            <div class="bar-track">
              <div class="bar-fill bar-life-${st}" style="width:${pct}%">${pct}%</div>
            </div>
          </div>
          <div class="machine-actions">
            <button class="btn btn-sm" onclick="App.machinery.openUsage(${m.id})">+ ${t('usage')}</button>
            <button class="btn btn-sm" onclick="App.machinery.openMaintenance(${m.id})">+ ${t('maintenance')}</button>
          </div>
        </div>`;
    });

    html += `</div>`;
    return html;
  },

  // ── SETTINGS VIEW ──────────────────────────────────────────
  renderSettings() {
    const s = Settings.get();
    const t = this.t.bind(this);
    return `
      <div class="view-header"><h2>${t('settings')}</h2></div>
      <div class="settings-form">
        <div class="form-group">
          <label>${t('lang')}</label>
          <select id="s-lang">
            <option value="es" ${s.lang === 'es' ? 'selected' : ''}>🇪🇸 Español</option>
            <option value="en" ${s.lang === 'en' ? 'selected' : ''}>🇬🇧 English</option>
          </select>
        </div>
        <div class="form-group">
          <label>${t('units')}</label>
          <select id="s-units">
            <option value="meters" ${s.units === 'meters' ? 'selected' : ''}>${t('meters')}</option>
            <option value="yards"  ${s.units === 'yards'  ? 'selected' : ''}>${t('yards')}</option>
          </select>
        </div>
        <button class="btn btn-primary" onclick="App.saveSettings()">${t('apply')}</button>
      </div>`;
  }
};
