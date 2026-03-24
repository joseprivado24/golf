// ============================================================
// LOGIC.JS — Cálculos, métricas, alertas
// ============================================================

const TRANSPORT_ICON = {
  buggy_solo:    '🚗',
  buggy_shared:  '🚗',
  electric_cart: '⚡',
  walking:       '🚶'
};

const TRANSPORT_LABEL = {
  es: {
    buggy_solo:    'Buggy individual',
    buggy_shared:  'Buggy compartido',
    electric_cart: 'Carro eléctrico',
    walking:       'Caminando'
  },
  en: {
    buggy_solo:    'Solo buggy',
    buggy_shared:  'Shared buggy',
    electric_cart: 'Electric cart',
    walking:       'Walking'
  }
};

// Minutos ideales por hoyo según formato
const IDEAL_MIN_PER_HOLE = {
  par3: 12,
  par4: 14,
  par5: 16,
  default: 14
};

// ── Tiempo ────────────────────────────────────────────────────
function timeToMinutes(timeStr) {
  // "08:30" → 510
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(mins) {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function minutesDiff(timeA, timeB) {
  return timeToMinutes(timeB) - timeToMinutes(timeA);
}

function nowTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
}

// ── Ritmo de juego ────────────────────────────────────────────
/**
 * idealTime: hora ideal en que un grupo debería estar en el hoyo N
 * basado en teeTime y minutos por hoyo
 */
function idealTimeAtHole(teeTime, hole, minsPerHole = IDEAL_MIN_PER_HOLE.default) {
  const start = timeToMinutes(teeTime);
  const elapsed = (hole - 1) * minsPerHole;
  return minutesToTime(start + elapsed);
}

/**
 * Retraso en minutos (positivo = tarde, negativo = adelantado)
 */
function calcDelay(teeTime, hole, actualTime, minsPerHole = IDEAL_MIN_PER_HOLE.default) {
  const ideal = idealTimeAtHole(teeTime, hole, minsPerHole);
  return minutesDiff(ideal, actualTime);
}

/**
 * Calcula ritmo promedio de un grupo a partir de su marshalLog
 */
function calcGroupPace(group) {
  if (!group.marshalLog || group.marshalLog.length < 2) return null;
  const log = group.marshalLog;
  const totalHoles = log[log.length - 1].hole - log[0].hole;
  if (totalHoles <= 0) return null;
  const totalMins = minutesDiff(log[0].time, log[log.length - 1].time);
  return totalMins / totalHoles; // minutos por hoyo
}

/**
 * Estado de ritmo: 'ok' | 'warning' | 'slow'
 */
function paceStatus(delay) {
  if (delay <= 5)  return 'ok';
  if (delay <= 12) return 'warning';
  return 'slow';
}

// ── Transporte ────────────────────────────────────────────────
/**
 * Cuenta usos de transporte de todos los grupos
 * Buggy compartido = 1 uso (no multiplicar por jugadores)
 */
function countTransportUsage(groups) {
  const usage = { buggy_solo: 0, buggy_shared: 0, electric_cart: 0, walking: 0 };
  const sharedCounted = new Set();  // key: `groupId_transportNum`

  groups.forEach(group => {
    (group.players || []).forEach(player => {
      const t = player.transport;
      if (!usage[t] && usage[t] !== 0) return;
      if (t === 'buggy_shared') {
        const key = `${group.id}_${player.transportNum}`;
        if (!sharedCounted.has(key)) {
          sharedCounted.add(key);
          usage.buggy_shared++;
        }
      } else {
        usage[t]++;
      }
    });
  });

  return usage;
}

// ── Máquinas ──────────────────────────────────────────────────
/**
 * Estado de vida útil: 'ok' | 'plan' | 'replace'
 */
function machineStatus(machine) {
  const pct = (machine.totalHours / machine.maxHours) * 100;
  if (pct < 75) return 'ok';
  if (pct < 90) return 'plan';
  return 'replace';
}

function machineStatusLabel(status, lang = 'es') {
  const labels = {
    es: { ok: 'OK', plan: 'PLAN MANT.', replace: 'CAMBIAR' },
    en: { ok: 'OK', plan: 'MAINT. DUE', replace: 'REPLACE' }
  };
  return labels[lang][status];
}

function totalMaintenanceCost(machine) {
  return (machine.maintenanceLog || []).reduce((s, l) => s + (Number(l.cost) || 0), 0);
}

function costPerHourCalc(machine) {
  return machine.costPerHour || 0;
}

function lifePercent(machine) {
  return Math.min(100, Math.round((machine.totalHours / machine.maxHours) * 100));
}

// ── Reports ───────────────────────────────────────────────────
function buildReportStats(groups) {
  let totalDelay = 0, delayCount = 0, slowCount = 0;
  const transportDelays = { buggy_solo: [], buggy_shared: [], electric_cart: [], walking: [] };

  groups.forEach(group => {
    const log = group.marshalLog || [];
    log.forEach(entry => {
      const delay = calcDelay(group.teeTime, entry.hole, entry.time);
      totalDelay += delay;
      delayCount++;
      if (paceStatus(delay) === 'slow') slowCount++;

      // agrupar delay por transporte más común del grupo
      const transports = (group.players || []).map(p => p.transport);
      const mainTransport = mode(transports);
      if (transportDelays[mainTransport]) transportDelays[mainTransport].push(delay);
    });
  });

  const avgDelay    = delayCount ? (totalDelay / delayCount).toFixed(1) : 0;
  const pctSlow     = delayCount ? Math.round((slowCount / delayCount) * 100) : 0;
  const transportAvg = {};
  Object.keys(transportDelays).forEach(k => {
    const arr = transportDelays[k];
    transportAvg[k] = arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : '-';
  });

  return { avgDelay, pctSlow, delayCount, slowCount, transportAvg };
}

function mode(arr) {
  const freq = {};
  arr.forEach(v => { freq[v] = (freq[v] || 0) + 1; });
  return Object.keys(freq).sort((a, b) => freq[b] - freq[a])[0];
}

// ── Exportaciones globales ────────────────────────────────────
window.Logic = {
  TRANSPORT_ICON,
  TRANSPORT_LABEL,
  IDEAL_MIN_PER_HOLE,
  timeToMinutes,
  minutesToTime,
  minutesDiff,
  nowTime,
  idealTimeAtHole,
  calcDelay,
  calcGroupPace,
  paceStatus,
  countTransportUsage,
  machineStatus,
  machineStatusLabel,
  totalMaintenanceCost,
  costPerHourCalc,
  lifePercent,
  buildReportStats
};
