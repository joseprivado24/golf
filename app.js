// ============================================================
// APP.JS — Controlador principal
// ============================================================

const App = {

  currentTab: 'starter',

  init() {
    seedIfEmpty();
    const s = Settings.get();
    UI.lang = s.lang;
    this.renderNav();
    this.navigate('starter');
    this.bindModal();
  },

  // ── Navegación ─────────────────────────────────────────────
  renderNav() {
    const tabs = ['starter','marshall','reports','transport','incidents','infractions','machinery','settings'];
    const icons = {
      starter:'⛳', marshall:'📍', reports:'📊', transport:'🚗',
      incidents:'🔧', infractions:'⚠️', machinery:'🚜', settings:'⚙️'
    };
    document.getElementById('nav').innerHTML = tabs.map(tab => `
      <button class="nav-btn ${tab === this.currentTab ? 'active' : ''}"
              onclick="App.navigate('${tab}')">
        <span class="nav-icon">${icons[tab]}</span>
        <span class="nav-label">${UI.t(tab)}</span>
      </button>`).join('');
  },

  navigate(tab) {
    this.currentTab = tab;
    this.renderNav();
    const content = document.getElementById('content');
    const views = {
      starter:     () => UI.renderStarter(),
      marshall:    () => UI.renderMarshall(),
      reports:     () => UI.renderReports(),
      transport:   () => UI.renderTransport(),
      incidents:   () => UI.renderIncidents(),
      infractions: () => UI.renderInfractions(),
      machinery:   () => UI.renderMachinery(),
      settings:    () => UI.renderSettings()
    };
    content.innerHTML = (views[tab] || (() => '<p>Vista no encontrada</p>'))();
  },

  refresh() { this.navigate(this.currentTab); },

  // ── Modal ──────────────────────────────────────────────────
  bindModal() {
    document.getElementById('modal-cancel').onclick = () => UI.closeModal();
    document.getElementById('modal-overlay').addEventListener('click', e => {
      if (e.target === document.getElementById('modal-overlay')) UI.closeModal();
    });
  },

  // ── Settings ───────────────────────────────────────────────
  saveSettings() {
    const lang  = document.getElementById('s-lang').value;
    const units = document.getElementById('s-units').value;
    Settings.save({ lang, units });
    UI.lang = lang;
    UI.showToast('✅ Ajustes guardados');
    this.navigate('settings');
    this.renderNav();
  },

  // ── STARTER ────────────────────────────────────────────────
  starter: {
    openNewGroup() {
      UI.modal(UI.t('newGroup'), UI.starterNewGroupForm(), () => {
        const { teeTime, players } = UI.collectGroupData();
        if (!teeTime) { UI.showToast('⚠️ Indica la hora de salida', 'warn'); return; }
        Groups.create({ teeTime, players });
        UI.closeModal();
        App.refresh();
        UI.showToast('✅ Grupo creado');
      });
      setTimeout(() => UI.updatePlayerFields(), 50);
    },

    deleteGroup(id) {
      UI.confirm('¿Eliminar este grupo?', () => {
        Groups.remove(id);
        App.refresh();
        UI.showToast('🗑 Grupo eliminado');
      });
    }
  },

  // ── MARSHALL ───────────────────────────────────────────────
  marshall: {
    log(groupId) {
      const hole = parseInt(document.getElementById(`mh-${groupId}`).value);
      const time = document.getElementById(`mt-${groupId}`).value;
      if (!hole || !time) { UI.showToast('⚠️ Completa hoyo y hora', 'warn'); return; }
      Groups.addMarshalEntry(groupId, { hole, time });
      App.refresh();
      const group = Groups.getById(groupId);
      const delay = Logic.calcDelay(group.teeTime, hole, time);
      const status= Logic.paceStatus(delay);
      const emoji = status === 'ok' ? '✅' : status === 'warning' ? '⚠️' : '🚨';
      UI.showToast(`${emoji} Hoyo ${hole} — ${delay > 0 ? '+' : ''}${delay} min`);
    }
  },

  // ── INCIDENTS ──────────────────────────────────────────────
  incidents: {
    openNew() {
      const t = UI.t.bind(UI);
      UI.modal(t('addVehicle'), `
        <div class="form-group"><label>${t('name')}</label><input type="text" id="f-vname"></div>
        <div class="form-group"><label>${t('type')}</label>
          <select id="f-vtype">
            <option value="buggy">Buggy</option>
            <option value="electric">Carro eléctrico</option>
            <option value="other">Otro</option>
          </select>
        </div>
        <div class="form-group"><label>${t('vehicle_num')}</label><input type="text" id="f-vnum"></div>
      `, () => {
        const name   = document.getElementById('f-vname').value.trim();
        const type   = document.getElementById('f-vtype').value;
        const number = document.getElementById('f-vnum').value.trim();
        if (!name) { UI.showToast('⚠️ Nombre requerido', 'warn'); return; }
        Vehicles.create({ name, type, number });
        UI.closeModal();
        App.refresh();
        UI.showToast('✅ Vehículo creado');
      });
    },

    openAddIncident(vehicleId) {
      const t = UI.t.bind(UI);
      UI.modal(t('addIncident'), `
        <div class="form-group"><label>${t('description')}</label><input type="text" id="f-idesc"></div>
        <div class="form-group"><label>${t('severity')}</label>
          <select id="f-isev">
            <option value="low">🟢 ${t('low')}</option>
            <option value="medium">🟡 ${t('medium')}</option>
            <option value="high">🔴 ${t('high')}</option>
          </select>
        </div>
      `, () => {
        const description = document.getElementById('f-idesc').value.trim();
        const severity    = document.getElementById('f-isev').value;
        if (!description) { UI.showToast('⚠️ Descripción requerida', 'warn'); return; }
        Vehicles.addIncident(vehicleId, { description, severity });
        UI.closeModal();
        App.refresh();
        UI.showToast('✅ Incidencia registrada');
      });
    },

    deleteVehicle(id) {
      UI.confirm('¿Eliminar vehículo?', () => {
        Vehicles.remove(id);
        App.refresh();
        UI.showToast('🗑 Vehículo eliminado');
      });
    }
  },

  // ── INFRACTIONS ────────────────────────────────────────────
  infractions: {
    openNewMember() {
      const t = UI.t.bind(UI);
      UI.modal(t('addMember'), `
        <div class="form-group"><label>${t('name')}</label><input type="text" id="f-mname"></div>
        <div class="form-group"><label>${t('memberNum')}</label><input type="text" id="f-mnum"></div>
      `, () => {
        const name      = document.getElementById('f-mname').value.trim();
        const memberNum = document.getElementById('f-mnum').value.trim();
        if (!name) { UI.showToast('⚠️ Nombre requerido', 'warn'); return; }
        Members.create({ name, memberNum });
        UI.closeModal();
        App.refresh();
        UI.showToast('✅ Socio creado');
      });
    },

    openNewType() {
      const t = UI.t.bind(UI);
      UI.modal(t('addType'), `
        <div class="form-group"><label>${t('name')}</label><input type="text" id="f-tname"></div>
        <div class="form-group"><label>${t('points')}</label><input type="number" id="f-tpoints" value="1" min="1"></div>
        <div class="form-group"><label>${t('description')}</label><input type="text" id="f-tdesc"></div>
      `, () => {
        const name        = document.getElementById('f-tname').value.trim();
        const points      = parseInt(document.getElementById('f-tpoints').value) || 1;
        const description = document.getElementById('f-tdesc').value.trim();
        if (!name) { UI.showToast('⚠️ Nombre requerido', 'warn'); return; }
        InfTypes.create({ name, points, description });
        UI.closeModal();
        App.refresh();
        UI.showToast('✅ Tipo creado');
      });
    },

    openNew() {
      const t       = UI.t.bind(UI);
      const members = Members.getAll();
      const types   = InfTypes.getAll();
      if (!members.length || !types.length) {
        UI.showToast('⚠️ Crea socios y tipos primero', 'warn'); return;
      }
      UI.modal(t('addInfraction'), `
        <div class="form-group"><label>${t('member')}</label>
          <select id="f-inf-member">${members.map(m => `<option value="${m.id}">${m.name}</option>`).join('')}</select>
        </div>
        <div class="form-group"><label>${t('type')}</label>
          <select id="f-inf-type">${types.map(tp => `<option value="${tp.id}">${tp.name}</option>`).join('')}</select>
        </div>
        <div class="form-group"><label>${t('hole')}</label><input type="number" id="f-inf-hole" min="1" max="18"></div>
        <div class="form-group"><label>${t('note')}</label><input type="text" id="f-inf-note"></div>
      `, () => {
        const memberId = parseInt(document.getElementById('f-inf-member').value);
        const typeId   = parseInt(document.getElementById('f-inf-type').value);
        const hole     = parseInt(document.getElementById('f-inf-hole').value) || null;
        const note     = document.getElementById('f-inf-note').value.trim();
        Infractions.create({ memberId, typeId, hole, note });
        UI.closeModal();
        App.refresh();
        UI.showToast('✅ Infracción registrada');
      });
    },

    delete(id) {
      UI.confirm('¿Eliminar infracción?', () => {
        Infractions.remove(id);
        App.refresh();
        UI.showToast('🗑 Infracción eliminada');
      });
    },

    deleteType(id) {
      UI.confirm('¿Eliminar tipo?', () => {
        InfTypes.remove(id);
        App.refresh();
      });
    },

    deleteMember(id) {
      UI.confirm('¿Eliminar socio?', () => {
        Members.remove(id);
        App.refresh();
      });
    }
  },

  // ── MACHINERY ──────────────────────────────────────────────
  machinery: {
    openNew() {
      const t = UI.t.bind(UI);
      UI.modal(t('addMachine'), `
        <div class="form-group"><label>${t('name')}</label><input type="text" id="f-macname"></div>
        <div class="form-group"><label>${t('type')}</label>
          <select id="f-mactype">
            <option value="mower">Cortacésped</option>
            <option value="tractor">Tractor</option>
            <option value="aerifier">Aerificador</option>
            <option value="other">Otro</option>
          </select>
        </div>
        <div class="form-group"><label>${t('purchaseDate')}</label><input type="date" id="f-macdate"></div>
        <div class="form-group"><label>${t('costPerHour')} (€)</label><input type="number" id="f-maccph" value="10" min="0"></div>
        <div class="form-group"><label>${t('maxHours')}</label><input type="number" id="f-macmax" value="2000" min="100"></div>
      `, () => {
        const name         = document.getElementById('f-macname').value.trim();
        const type         = document.getElementById('f-mactype').value;
        const purchaseDate = document.getElementById('f-macdate').value;
        const costPerHour  = parseFloat(document.getElementById('f-maccph').value) || 0;
        const maxHours     = parseInt(document.getElementById('f-macmax').value) || 2000;
        if (!name) { UI.showToast('⚠️ Nombre requerido', 'warn'); return; }
        Machines.create({ name, type, purchaseDate, costPerHour, maxHours });
        UI.closeModal();
        App.refresh();
        UI.showToast('✅ Máquina creada');
      });
    },

    openUsage(machineId) {
      const t = UI.t.bind(UI);
      UI.modal(t('addUsage'), `
        <div class="form-group"><label>${t('hours')}</label><input type="number" id="f-uhours" min="0.5" step="0.5" value="1"></div>
        <div class="form-group"><label>Fecha</label><input type="date" id="f-udate" value="${new Date().toISOString().slice(0,10)}"></div>
        <div class="form-group"><label>${t('operator')}</label><input type="text" id="f-uop"></div>
      `, () => {
        const hours    = parseFloat(document.getElementById('f-uhours').value) || 0;
        const date     = document.getElementById('f-udate').value;
        const operator = document.getElementById('f-uop').value.trim();
        if (!hours) { UI.showToast('⚠️ Horas requeridas', 'warn'); return; }
        Machines.addUsage(machineId, { hours, date, operator });
        UI.closeModal();
        App.refresh();
        UI.showToast(`✅ +${hours}h registradas`);
      });
    },

    openMaintenance(machineId) {
      const t = UI.t.bind(UI);
      UI.modal(t('addMaintenance'), `
        <div class="form-group"><label>${t('description')}</label><input type="text" id="f-mdesc"></div>
        <div class="form-group"><label>${t('cost')} (€)</label><input type="number" id="f-mcost" min="0" value="0"></div>
        <div class="form-group"><label>Fecha</label><input type="date" id="f-mdate" value="${new Date().toISOString().slice(0,10)}"></div>
      `, () => {
        const description = document.getElementById('f-mdesc').value.trim();
        const cost        = parseFloat(document.getElementById('f-mcost').value) || 0;
        const date        = document.getElementById('f-mdate').value;
        if (!description) { UI.showToast('⚠️ Descripción requerida', 'warn'); return; }
        Machines.addMaintenance(machineId, { description, cost, date });
        UI.closeModal();
        App.refresh();
        UI.showToast('✅ Mantenimiento registrado');
      });
    },

    deleteMachine(id) {
      UI.confirm('¿Eliminar máquina?', () => {
        Machines.remove(id);
        App.refresh();
        UI.showToast('🗑 Máquina eliminada');
      });
    }
  }
};

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => App.init());
