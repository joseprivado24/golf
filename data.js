// ============================================================
// DATA.JS — Modelos + LocalStorage
// ============================================================

const DB = {
  keys: {
    groups:    'golf_groups',
    players:   'golf_players',
    transport: 'golf_transport',
    machines:  'golf_machines',
    incidents: 'golf_incidents',
    infractions:'golf_infractions',
    infTypes:  'golf_infraction_types',
    members:   'golf_members',
    vehicles:  'golf_vehicles',
    settings:  'golf_settings',
  },

  get(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch { return []; }
  },

  getOne(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  },

  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },

  push(key, item) {
    const arr = this.get(key);
    arr.push(item);
    this.set(key, arr);
    return item;
  },

  update(key, id, changes) {
    const arr = this.get(key);
    const idx = arr.findIndex(x => x.id === id);
    if (idx !== -1) { arr[idx] = { ...arr[idx], ...changes }; this.set(key, arr); }
    return arr[idx];
  },

  remove(key, id) {
    const arr = this.get(key).filter(x => x.id !== id);
    this.set(key, arr);
  },

  nextId(key) {
    const arr = this.get(key);
    return arr.length ? Math.max(...arr.map(x => x.id)) + 1 : 1;
  }
};

// ── Settings ─────────────────────────────────────────────────
const Settings = {
  defaults: { lang: 'es', units: 'meters' },

  get() {
    const stored = DB.getOne(DB.keys.settings);
    return { ...this.defaults, ...stored };
  },

  save(changes) {
    DB.set(DB.keys.settings, { ...this.get(), ...changes });
  }
};

// ── Groups ────────────────────────────────────────────────────
const Groups = {
  getAll()      { return DB.get(DB.keys.groups); },
  getById(id)   { return this.getAll().find(g => g.id === id); },

  create({ teeTime, hole = 1, players = [] }) {
    return DB.push(DB.keys.groups, {
      id: DB.nextId(DB.keys.groups),
      teeTime,      // "08:30"
      hole,
      players,      // [{ name, transport, transportNum }]
      status: 'pending',   // pending | active | finished
      marshalLog: [],      // [{ hole, time, recordedAt }]
      createdAt: Date.now()
    });
  },

  update(id, changes) { return DB.update(DB.keys.groups, id, changes); },
  remove(id)          { DB.remove(DB.keys.groups, id); },

  addMarshalEntry(id, { hole, time }) {
    const group = this.getById(id);
    if (!group) return;
    group.marshalLog.push({ hole, time, recordedAt: new Date().toISOString() });
    this.update(id, { marshalLog: group.marshalLog, hole, status: 'active' });
  }
};

// ── Vehicles ─────────────────────────────────────────────────
const Vehicles = {
  getAll()    { return DB.get(DB.keys.vehicles); },
  getById(id) { return this.getAll().find(v => v.id === id); },

  create({ name, type, number }) {
    return DB.push(DB.keys.vehicles, {
      id: DB.nextId(DB.keys.vehicles),
      name, type, number,
      status: 'ok',   // ok | warning | critical
      incidents: [],
      createdAt: Date.now()
    });
  },

  addIncident(id, { description, severity }) {
    const v = this.getById(id);
    if (!v) return;
    v.incidents.push({ description, severity, date: new Date().toISOString() });
    const status = severity === 'high' ? 'critical' : severity === 'medium' ? 'warning' : v.status;
    DB.update(DB.keys.vehicles, id, { incidents: v.incidents, status });
  },

  update(id, changes) { return DB.update(DB.keys.vehicles, id, changes); },
  remove(id)          { DB.remove(DB.keys.vehicles, id); }
};

// ── Members ───────────────────────────────────────────────────
const Members = {
  getAll()    { return DB.get(DB.keys.members); },
  getById(id) { return this.getAll().find(m => m.id === id); },

  create({ name, memberNum }) {
    return DB.push(DB.keys.members, {
      id: DB.nextId(DB.keys.members),
      name, memberNum,
      infractions: [],
      createdAt: Date.now()
    });
  },

  remove(id) { DB.remove(DB.keys.members, id); }
};

// ── Infraction Types ──────────────────────────────────────────
const InfTypes = {
  getAll()    { return DB.get(DB.keys.infTypes); },

  create({ name, points, description }) {
    return DB.push(DB.keys.infTypes, {
      id: DB.nextId(DB.keys.infTypes),
      name, points, description
    });
  },

  remove(id) { DB.remove(DB.keys.infTypes, id); }
};

// ── Infractions ───────────────────────────────────────────────
const Infractions = {
  getAll()    { return DB.get(DB.keys.infractions); },

  create({ memberId, typeId, hole, note }) {
    return DB.push(DB.keys.infractions, {
      id: DB.nextId(DB.keys.infractions),
      memberId, typeId, hole, note,
      date: new Date().toISOString()
    });
  },

  remove(id) { DB.remove(DB.keys.infractions, id); }
};

// ── Machines ──────────────────────────────────────────────────
const Machines = {
  getAll()    { return DB.get(DB.keys.machines); },
  getById(id) { return this.getAll().find(m => m.id === id); },

  create({ name, type, purchaseDate, totalHours = 0, costPerHour = 0, maxHours = 2000 }) {
    return DB.push(DB.keys.machines, {
      id: DB.nextId(DB.keys.machines),
      name, type, purchaseDate,
      totalHours, costPerHour, maxHours,
      usageLog: [],
      maintenanceLog: [],
      createdAt: Date.now()
    });
  },

  addUsage(id, { hours, date, operator }) {
    const m = this.getById(id);
    if (!m) return;
    m.usageLog.push({ hours, date, operator });
    m.totalHours = (m.totalHours || 0) + hours;
    DB.update(DB.keys.machines, id, { usageLog: m.usageLog, totalHours: m.totalHours });
  },

  addMaintenance(id, { description, cost, date }) {
    const m = this.getById(id);
    if (!m) return;
    m.maintenanceLog.push({ description, cost, date });
    DB.update(DB.keys.machines, id, { maintenanceLog: m.maintenanceLog });
  },

  update(id, changes) { return DB.update(DB.keys.machines, id, changes); },
  remove(id)          { DB.remove(DB.keys.machines, id); }
};

// ── Seed Data ─────────────────────────────────────────────────
function seedIfEmpty() {
  if (Groups.getAll().length === 0) {
    Groups.create({ teeTime: '08:00', hole: 3, players: [
      { name: 'García', transport: 'buggy_shared', transportNum: 12 },
      { name: 'López',  transport: 'buggy_shared', transportNum: 12 }
    ]});
    Groups.create({ teeTime: '08:10', hole: 1, players: [
      { name: 'Martín',  transport: 'buggy_solo',   transportNum: 7  },
      { name: 'Pérez',   transport: 'walking',       transportNum: null },
      { name: 'Ruiz',    transport: 'electric_cart', transportNum: 5  },
      { name: 'Sánchez', transport: 'buggy_solo',   transportNum: 9  }
    ]});
    Groups.create({ teeTime: '08:20', hole: 1, players: [
      { name: 'Fernández', transport: 'walking',     transportNum: null },
      { name: 'Torres',    transport: 'buggy_shared',transportNum: 3   }
    ]});
  }

  if (Vehicles.getAll().length === 0) {
    const v1 = Vehicles.create({ name: 'Buggy A', type: 'buggy', number: '12' });
    Vehicles.addIncident(v1.id, { description: 'Frenos desgastados', severity: 'medium' });
    Vehicles.create({ name: 'Buggy B', type: 'buggy', number: '7' });
    Vehicles.create({ name: 'Carro Eléctrico 5', type: 'electric', number: '5' });
  }

  if (Members.getAll().length === 0) {
    Members.create({ name: 'García Ruiz, Antonio', memberNum: '1042' });
    Members.create({ name: 'López Vega, Carmen',   memberNum: '0873' });
    Members.create({ name: 'Martín Díaz, Pedro',   memberNum: '2201' });
  }

  if (InfTypes.getAll().length === 0) {
    InfTypes.create({ name: 'Ritmo lento', points: 1, description: 'Grupo más de 14 min sobre par' });
    InfTypes.create({ name: 'Zona prohibida', points: 2, description: 'Acceso con vehículo a zona vedada' });
    InfTypes.create({ name: 'Conducta antideportiva', points: 3, description: 'Comportamiento incorrecto en campo' });
  }

  if (Machines.getAll().length === 0) {
    const m1 = Machines.create({ name: 'Cortacésped Reel 1', type: 'mower', purchaseDate: '2021-03-01', totalHours: 1450, costPerHour: 12, maxHours: 2000 });
    Machines.addUsage(m1.id, { hours: 4, date: '2024-06-01', operator: 'Juan' });
    Machines.create({ name: 'Tractor John Deere', type: 'tractor', purchaseDate: '2020-01-15', totalHours: 870, costPerHour: 25, maxHours: 3000 });
    Machines.create({ name: 'Aerificador', type: 'aerifier', purchaseDate: '2022-06-10', totalHours: 200, costPerHour: 8, maxHours: 1500 });
  }
}
