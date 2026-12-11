'use strict';
/* =========================================================
   Đi Biển – PWA xem khoảng cách ra bờ & lịch sử chuyến đi
   Mọi tính toán chạy offline trên máy.
   ========================================================= */

const NM = 1.852;                       // 1 hải lý = 1.852 km
const $ = (id) => document.getElementById(id);
const R_EARTH = 6371.0088;
const toRad = (d) => d * Math.PI / 180, toDeg = (r) => r * 180 / Math.PI;

function haversine(lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R_EARTH * Math.asin(Math.min(1, Math.sqrt(a)));
}
function bearing(lat1, lon1, lat2, lon2) {
  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}
const DIRS = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];
const dirName = (b) => DIRS[Math.round(b / 45) % 8];

function fmtNum(x, d = 1) { return x.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); }
function fmtDMS(v, pos, neg) {
  const s = v >= 0 ? pos : neg; v = Math.abs(v);
  const ts = Math.round(v * 36000);                 // đơn vị 0,1 giây
  const d = Math.floor(ts / 36000), m = Math.floor((ts % 36000) / 600), sec = (ts % 600) / 10;
  return `${d}°${String(m).padStart(2, '0')}'${sec.toFixed(1).padStart(4, '0')}"${s}`;
}
const fmtCoord = (lat, lon) => `${fmtDMS(lat, 'N', 'S')} ${fmtDMS(lon, 'E', 'W')}`;
function fmtDur(ms) {
  const m = Math.round(ms / 60000), h = Math.floor(m / 60);
  return h ? `${h} giờ ${m % 60} phút` : `${m} phút`;
}
const WD = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const fmtDate = (t) => { const d = new Date(t); return `${WD[d.getDay()]}, ${d.toLocaleDateString('vi-VN')}`; };
const fmtTime = (t) => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

/* ---------------- Coastline / distance to shore ---------------- */
const Coast = (() => {
  const [bx0, by0, bx1, by1] = window.COAST_BBOX;
  const rings = [];
  for (const [kind, f] of window.COAST) {
    const segs = [];
    let minX = 999, minY = 999, maxX = -999, maxY = -999;
    for (let i = 0; i + 3 < f.length; i += 2) {
      const x1 = f[i], y1 = f[i + 1], x2 = f[i + 2], y2 = f[i + 3];
      // bỏ các cạnh giả do cắt vùng dữ liệu (nằm trên biên khung)
      if ((x1 === bx0 && x2 === bx0) || (x1 === bx1 && x2 === bx1) || (y1 === by0 && y2 === by0) || (y1 === by1 && y2 === by1)) continue;
      segs.push(x1, y1, x2, y2);
      minX = Math.min(minX, x1, x2); maxX = Math.max(maxX, x1, x2);
      minY = Math.min(minY, y1, y2); maxY = Math.max(maxY, y1, y2);
    }
    if (segs.length) rings.push({ kind, segs: new Float64Array(segs), minX, minY, maxX, maxY });
  }

  // Tìm điểm bờ gần nhất. maxKind: 1 = chỉ đất liền/đảo lớn, 2 = mọi đảo
  function nearest(lat, lon, maxKind) {
    const kx = 111.32 * Math.cos(toRad(lat)), ky = 110.57;
    let best = Infinity, bx = 0, by = 0;
    for (const r of rings) {
      if (r.kind > maxKind) continue;
      const dx = Math.max(r.minX - lon, 0, lon - r.maxX) * kx * 0.9;
      const dy = Math.max(r.minY - lat, 0, lat - r.maxY) * ky;
      if (dx * dx + dy * dy > best) continue;
      const s = r.segs;
      for (let i = 0; i < s.length; i += 4) {
        const ax = (s[i] - lon) * kx, ay = (s[i + 1] - lat) * ky;
        const vx = (s[i + 2] - s[i]) * kx, vy = (s[i + 3] - s[i + 1]) * ky;
        const vv = vx * vx + vy * vy;
        let t = vv > 0 ? -(ax * vx + ay * vy) / vv : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = ax + t * vx, py = ay + t * vy, d = px * px + py * py;
        if (d < best) { best = d; bx = s[i] + t * (s[i + 2] - s[i]); by = s[i + 1] + t * (s[i + 3] - s[i + 1]); }
      }
    }
    if (best === Infinity) return null;
    return { km: haversine(lat, lon, by, bx), lat: by, lon: bx };
  }
  const inArea = (lat, lon) => lon >= bx0 && lon <= bx1 && lat >= by0 && lat <= by1;
  // Điểm có nằm trên đất liền / đảo không (đếm số lần tia cắt đường bờ)
  const polys = window.COAST.map(([, f]) => {
    let minX = 999, minY = 999, maxX = -999, maxY = -999;
    for (let i = 0; i < f.length; i += 2) { minX = Math.min(minX, f[i]); maxX = Math.max(maxX, f[i]); minY = Math.min(minY, f[i + 1]); maxY = Math.max(maxY, f[i + 1]); }
    return { f, minX, minY, maxX, maxY };
  });
  function onLand(lat, lon) {
    for (const p of polys) {
      if (lon < p.minX || lon > p.maxX || lat < p.minY || lat > p.maxY) continue;
      const f = p.f; let inside = false;
      for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) {
        const yi = f[i + 1], yj = f[j + 1];
        if ((yi > lat) !== (yj > lat) && lon < (f[j] - f[i]) * (lat - yi) / (yj - yi) + f[i]) inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  }
  return { nearest, inArea, onLand };
})();

/* ---------------- IndexedDB ---------------- */
const DB = (() => {
  let dbp;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open('dibien', 1);
      r.onupgradeneeded = () => {
        const db = r.result;
        db.createObjectStore('trips', { keyPath: 'id' });
        db.createObjectStore('points', { autoIncrement: true }).createIndex('trip', 'trip');
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode);
      let out;
      Promise.resolve(fn(t)).then((v) => (out = v));
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
    });
  }
  const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return {
    putTrip: (trip) => tx('trips', 'readwrite', (t) => { t.objectStore('trips').put(trip); }),
    getTrip: (id) => tx('trips', 'readonly', (t) => req(t.objectStore('trips').get(id))),
    trips: () => tx('trips', 'readonly', (t) => req(t.objectStore('trips').getAll())),
    addPoint: (p) => tx('points', 'readwrite', (t) => { t.objectStore('points').add(p); }),
    points: (trip) => tx('points', 'readonly', (t) => req(t.objectStore('points').index('trip').getAll(trip))),
    allPoints: () => tx('points', 'readonly', (t) => req(t.objectStore('points').getAll())),
    deleteTrip: (id) => tx(['trips', 'points'], 'readwrite', (t) => {
      t.objectStore('trips').delete(id);
      const idx = t.objectStore('points').index('trip');
      idx.openKeyCursor(IDBKeyRange.only(id)).onsuccess = (e) => {
        const c = e.target.result; if (c) { t.objectStore('points').delete(c.primaryKey); c.continue(); }
      };
    }),
  };
})();

/* ---------------- Settings ---------------- */
const S = Object.assign({ interval: 30, wake: true, alertNm: 0, theme: 'auto', startNm: 1, endNm: 0.5, endMin: 20 }, JSON.parse(localStorage.getItem('settings') || '{}'));
const saveSettings = () => localStorage.setItem('settings', JSON.stringify(S));

/* ---------------- Theme ---------------- */
const mq = matchMedia('(prefers-color-scheme: dark)');
const probe = document.createElement('i'); probe.style.display = 'none'; document.body.appendChild(probe);
function cssColor(v) { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; }
const maps = [];
function applyTheme() {
  const r = document.documentElement;
  if (S.theme === 'auto') r.removeAttribute('data-theme'); else r.dataset.theme = S.theme;
  const night = S.theme === 'dark' || (S.theme === 'auto' && mq.matches);
  r.toggleAttribute('data-night', night);
  document.querySelectorAll('meta[name=theme-color]').forEach((m) => m.setAttribute('content', cssColor('--sea')));
  document.querySelectorAll('#sTheme button').forEach((b) => b.classList.toggle('on', b.dataset.v === S.theme));
  for (const m of maps) m._land.setStyle({ color: cssColor('--coast'), fillColor: cssColor('--land') });
}
mq.addEventListener('change', applyTheme);

/* ---------------- Map helpers ---------------- */
const ZONES = [0, 3, 6, 12, 24, 48];
const zoneVar = (nm) => nm < 3 ? '--z0' : nm < 6 ? '--z1' : nm < 12 ? '--z2' : nm < 24 ? '--z3' : '--z4';
const zoneColor = (nm) => cssColor(zoneVar(nm));
function rulerPos(nm) {                       // 0..1, mỗi dải màu rộng bằng nhau
  for (let i = 0; i < ZONES.length - 1; i++) if (nm < ZONES[i + 1]) return (i + (nm - ZONES[i]) / (ZONES[i + 1] - ZONES[i])) / 5;
  return 1;
}

function makeMap(el) {
  const m = L.map(el, { zoomControl: false, attributionControl: true, preferCanvas: true, zoomSnap: 0.5, fadeAnimation: true })
    .setView([14.5, 109], 5);
  m.attributionControl.setPrefix(false);
  // Đất liền vẽ từ dữ liệu cài sẵn → luôn có khi mất mạng
  m.createPane('landPane').style.zIndex = 150;
  const rings = window.COAST.map(([, f]) => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i + 1], f[i]]); return r; });
  m._land = L.polygon(rings, { pane: 'landPane', weight: 1, fillOpacity: 1, interactive: false, smoothFactor: 0.6,
    color: cssColor('--coast'), fillColor: cssColor('--land'), renderer: L.canvas({ pane: 'landPane' }) }).addTo(m);
  // Bản đồ chi tiết khi phóng to (có mạng thì tải, đã xem thì lưu lại cho lúc offline)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { minZoom: 9, maxZoom: 18, attribution: '© OpenStreetMap', crossOrigin: true }).addTo(m);
  maps.push(m);
  return m;
}
const boatHtml = '<div class="boat"><svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="var(--mag)" opacity=".18"/><path d="M17 5 25 27 17 22 9 27z" fill="var(--mag)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg></div>';
const pin = (color, label) => L.divIcon({ className: '', iconSize: [20, 20], iconAnchor: [10, 10],
  html: `<svg width="20" height="20" viewBox="0 0 20 20" aria-label="${label}"><circle cx="10" cy="10" r="7.5" fill="${color}" stroke="#fff" stroke-width="3"/></svg>` });

/* ---------------- Small UI helpers ---------------- */
function tween(el, to, dec) {
  const from = el._v ?? to, t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650;
  cancelAnimationFrame(el._raf); el._v = to;
  const step = (now) => {
    const k = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - (1 - k) ** 3;
    el.textContent = fmtNum(from + (to - from) * e, dec);
    if (k < 1) el._raf = requestAnimationFrame(step);
  };
  el._raf = requestAnimationFrame(step);
}
function setChip(id, cls, text) { const c = $(id); c.className = 'chip ' + cls; c.lastElementChild.textContent = text; }
function ask(title, text, ok, danger) {
  return new Promise((res) => {
    const d = document.createElement('dialog');
    d.className = 'dlg';
    d.innerHTML = `<h3></h3><p></p><div class="dbtns"><button class="btn" value="0">Huỷ</button><button class="btn ${danger ? 'danger' : 'primary'}" value="1"></button></div>`;
    d.querySelector('h3').textContent = title; d.querySelector('p').textContent = text; d.querySelector('[value="1"]').textContent = ok;
    d.querySelectorAll('button').forEach((b) => b.onclick = () => { d.close(); res(b.value === '1'); });
    d.addEventListener('close', () => setTimeout(() => d.remove(), 300)); d.oncancel = () => res(false);
    document.body.appendChild(d); d.showModal();
  });
}
function toast(text) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = text;
  document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
}
const clock = (ms) => { const m = Math.floor(ms / 60000); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

/* ---------------- Live view ---------------- */
applyTheme();
const map = makeMap('map');
let boat, accCircle, shoreLine, shoreDot, trackLine, follow = true, firstFix = true, needleAngle = 0;
map.on('dragstart', () => { follow = false; $('btnLocate').classList.remove('on'); });

let lastPosSaved = 0, wxTried = false;
let last = null, lastSaved = null, activeTrip = null, alerted = false, wakeLock = null;

function updateNet() { setChip('netChip', navigator.onLine ? 'ok' : 'warn', navigator.onLine ? 'Có mạng' : 'Mất mạng'); }
addEventListener('online', updateNet); addEventListener('offline', updateNet); updateNet();

function onPos(pos) {
  const c = pos.coords, now = pos.timestamp || Date.now();
  const lat = c.latitude, lon = c.longitude;
  setChip('gpsChip', c.accuracy <= 50 ? 'ok' : 'warn', `GPS ±${Math.round(c.accuracy)} m`);

  let spdKn = c.speed != null && !isNaN(c.speed) ? c.speed * 1.943844 : null;
  let hdg = c.heading != null && !isNaN(c.heading) ? c.heading : null;
  if (last && (spdKn == null || hdg == null)) {
    const dk = haversine(last.lat, last.lon, lat, lon), dt = (now - last.t) / 3600000;
    if (dk > 0.02 && dt > 3 / 3600) { if (spdKn == null) spdKn = dk / NM / dt; if (hdg == null) hdg = bearing(last.lat, last.lon, lat, lon); }
  }
  const land = Coast.onLand(lat, lon);
  const main = land ? null : Coast.nearest(lat, lon, 1), any = land ? null : Coast.nearest(lat, lon, 2);
  last = { t: now, lat, lon, acc: c.accuracy, main, any, hdg, onLand: land };
  if (!lastPosSaved || now - lastPosSaved > 60000) { lastPosSaved = now; localStorage.setItem('lastPos', JSON.stringify({ lat, lon })); }
  if (!wxTried && navigator.onLine && typeof Weather !== 'undefined') { wxTried = true; Weather.refresh(); }   // tải sẵn dự báo khi còn mạng

  if (land) {
    cancelAnimationFrame($('dNm')._raf); $('dNm')._v = 0;
    $('dNm').textContent = '0'; $('dNm').style.color = 'var(--z0)';
    $('dKm').textContent = 'Bạn đang ở trên bờ';
    $('dDir').textContent = 'Trên bờ';
    $('needle').style.opacity = .2;
    $('rMark').style.left = '0%';
  }
  if (main) {
    const nm = main.km / NM, b = bearing(lat, lon, main.lat, main.lon);
    tween($('dNm'), nm, nm < 10 ? 2 : 1);
    $('dNm').style.color = `var(${zoneVar(nm)})`;
    $('dKm').textContent = `${fmtNum(main.km, main.km < 10 ? 2 : 1)} km tới bờ gần nhất`;
    $('dDir').textContent = `Bờ: ${dirName(b)}`;
    $('needle').style.opacity = 1;
    needleAngle += ((b - needleAngle) % 360 + 540) % 360 - 180;      // quay theo đường ngắn nhất
    $('needle').style.transform = `rotate(${needleAngle}deg)`;
    $('rMark').style.left = (rulerPos(nm) * 100) + '%';
  }
  $('dLand').textContent = any ? `${fmtNum(any.km / NM, 1)} hl` : '–';
  $('spd').textContent = spdKn != null ? `${fmtNum(spdKn, 1)} kn` : '–';
  $('hdg').textContent = hdg != null ? `${Math.round(hdg)}° ${dirName(hdg)}` : '–';
  $('coord').textContent = fmtCoord(lat, lon);
  $('acc').textContent = `±${Math.round(c.accuracy)} m`;
  $('liveMsg').textContent = Coast.inArea(lat, lon) ? '' : 'Bạn đang ở ngoài vùng dữ liệu bờ biển (99°–121°E, 3°–25°N), khoảng cách có thể không chính xác.';

  const ll = [lat, lon];
  if (!boat) {
    accCircle = L.circle(ll, { radius: c.accuracy, color: cssColor('--mag'), weight: 1, opacity: .4, fillOpacity: .06, interactive: false }).addTo(map);
    shoreLine = L.polyline([], { color: cssColor('--mag'), weight: 2.5, dashArray: '2 7', lineCap: 'round', interactive: false }).addTo(map);
    shoreDot = L.circleMarker(ll, { radius: 5, color: '#fff', weight: 2, fillColor: cssColor('--mag'), fillOpacity: 1, interactive: false }).addTo(map);
    boat = L.marker(ll, { icon: L.divIcon({ className: '', html: boatHtml, iconSize: [34, 34], iconAnchor: [17, 17] }), zIndexOffset: 1000, interactive: false }).addTo(map);
  }
  boat.setLatLng(ll); accCircle.setLatLng(ll).setRadius(c.accuracy);
  const bEl = boat.getElement()?.querySelector('.boat');
  if (bEl) bEl.style.transform = `rotate(${hdg ?? 0}deg)`;
  if (land) { shoreLine.setLatLngs([]); shoreLine.unbindTooltip(); shoreDot.setLatLng(ll); }
  if (main) {
    shoreLine.setLatLngs([ll, [main.lat, main.lon]]); shoreDot.setLatLng([main.lat, main.lon]);
    shoreLine.unbindTooltip().bindTooltip(`${fmtNum(main.km / NM, 1)} hl`, { permanent: true, direction: 'center', className: 'tip' });
  }
  if (firstFix) {
    firstFix = false;
    if (main) map.flyToBounds(L.latLngBounds([ll, [main.lat, main.lon]]).pad(0.5), { maxZoom: 13, duration: 1.2 });
    else map.flyTo(ll, 11);
  } else if (follow) map.panTo(ll, { animate: true, duration: 0.6 });

  if (S.alertNm > 0 && main) {
    const far = main.km / NM > S.alertNm;
    $('alertTxt').textContent = `Đã ra xa bờ hơn ${S.alertNm} hải lý`;
    $('alertBox').classList.toggle('show', far);
    if (far && !alerted && navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 400]);
    alerted = far;
  } else $('alertBox').classList.remove('show');

  autoTrip({ t: now, lat, lon, acc: c.accuracy, spd: spdKn, shore: main ? main.km : 0, land: any ? any.km : 0 }, any ? any.km / NM : 0, land);
}
function onPosErr(e) {
  setChip('gpsChip', 'warn', 'Chưa có GPS');
  $('liveMsg').textContent = e.code === 1
    ? 'Chưa được cấp quyền vị trí. Vào Cài đặt điện thoại, cho phép trình duyệt hoặc app truy cập Vị trí.'
    : 'Chưa bắt được GPS. Ra chỗ thoáng, nhìn thấy trời để bắt sóng vệ tinh.';
}
if ('geolocation' in navigator) navigator.geolocation.watchPosition(onPos, onPosErr, { enableHighAccuracy: true, maximumAge: 5000, timeout: 60000 });
else $('liveMsg').textContent = 'Thiết bị không hỗ trợ GPS.';

$('btnLocate').onclick = () => {
  follow = true; $('btnLocate').classList.add('on');
  if (last) map.flyTo([last.lat, last.lon], Math.max(map.getZoom(), 12), { duration: 0.8 });
};

/* ---------------- Tự động ghi chuyến đi ----------------
   Ra xa đất (kể cả đảo) hơn S.startNm hải lý → bắt đầu chuyến.
   Về sát bờ (dưới S.endNm hải lý, hoặc lên bờ, hoặc về lại bến xuất phát)
   liên tục S.endMin phút → kết thúc và lưu vào lịch sử.            */
const recent = [];                 // các vị trí gần đây khi chưa có chuyến (để chuyến có cả đoạn rời bến)
let queue = Promise.resolve();
const autoTrip = (p, nearLandNm, onLand) => (queue = queue.then(() => autoStep(p, nearLandNm, onLand)).catch((e) => console.error(e)));

async function autoStep(p, nearLandNm, onLand) {
  if (p.acc > 200) return;
  if (!activeTrip) {
    if (!recent.length || p.t - recent[recent.length - 1].t >= S.interval * 1000) recent.push(p);
    while (recent.length && p.t - recent[0].t > 30 * 60000) recent.shift();
    if (!onLand && nearLandNm > S.startNm && p.acc <= 100) await startTrip(p);
    else refreshTripUi();
    return;
  }
  const port = activeTrip.port;
  const atShore = onLand || nearLandNm < S.endNm || (port && haversine(port.lat, port.lon, p.lat, p.lon) < 1);
  const gap = lastSaved ? p.t - lastSaved.t : 0;
  if (atShore) {
    if (!activeTrip.shoreSince) { activeTrip.shoreSince = p.t; await DB.putTrip(activeTrip); }
    if (p.t - activeTrip.shoreSince >= S.endMin * 60000 || gap >= S.endMin * 60000) {
      await addToTrip(p);
      return endTrip();
    }
  } else if (activeTrip.shoreSince) { activeTrip.shoreSince = null; await DB.putTrip(activeTrip); }
  await maybeSave(p);
  refreshTripUi();
}

async function maybeSave(p) {
  const moved = lastSaved ? haversine(lastSaved.lat, lastSaved.lon, p.lat, p.lon) : Infinity;
  if (lastSaved && p.t - lastSaved.t < S.interval * 1000 && moved < 0.5) return;
  if (lastSaved && moved * 1000 < Math.max(15, p.acc) && p.t - lastSaved.t < 300000) return;
  await addToTrip(p);
}
async function addToTrip(p) {
  p = Object.assign({}, p, { trip: activeTrip.id });
  if (lastSaved) activeTrip.dist += haversine(lastSaved.lat, lastSaved.lon, p.lat, p.lon);
  lastSaved = p;
  activeTrip.end = p.t; activeTrip.count++;
  if (p.shore != null && p.shore > (activeTrip.maxShore || 0)) activeTrip.maxShore = p.shore;
  await DB.addPoint(p);
  await DB.putTrip(activeTrip);
  if (trackLine) trackLine.addLatLng([p.lat, p.lon]);
}
function newTrack(lls) { return L.polyline(lls, { color: cssColor('--ink'), weight: 3, opacity: .55, lineJoin: 'round', interactive: false }).addTo(map); }

async function startTrip(p) {
  const before = recent.splice(0);
  const first = before[0] || p;
  activeTrip = { id: 't' + first.t, start: first.t, end: p.t, dist: 0, count: 0, maxShore: 0, active: true, shoreSince: null,
    port: before.length && (before[0].land ?? 99) / NM < S.startNm ? { lat: before[0].lat, lon: before[0].lon } : null };
  lastSaved = null;
  localStorage.setItem('activeTrip', activeTrip.id);
  trackLine = newTrack([]);
  for (const q of before) await addToTrip(q);
  await addToTrip(p);
  refreshTripUi(); toast('Đã ra khơi: bắt đầu ghi chuyến đi');
  if (navigator.vibrate) navigator.vibrate(60);
}
async function endTrip() {
  const t = activeTrip;
  t.active = false; t.profile = null; t.shoreSince = null;
  activeTrip = null; lastSaved = null;
  localStorage.removeItem('activeTrip');
  if (trackLine) { map.removeLayer(trackLine); trackLine = null; }
  if (t.count < 3 || (t.maxShore || 0) / NM < S.startNm * 0.8) { await DB.deleteTrip(t.id); refreshTripUi(); return; }  // nhiễu GPS, không phải chuyến thật
  await DB.putTrip(t);
  refreshTripUi(); toast('Đã vào bờ: chuyến đi đã được lưu');
  if (navigator.vibrate) navigator.vibrate([60, 80, 60]);
}

function refreshTripUi() {
  const box = $('autoBox');
  $('recChip').hidden = !activeTrip;
  if (!activeTrip) {
    box.className = 'auto';
    $('autoT').textContent = last && last.onLand ? 'Đang ở trên bờ' : 'Chưa ra khơi';
    $('autoS').textContent = `Tự ghi chuyến đi khi ra xa bờ hơn ${fmtNum(S.startNm, S.startNm % 1 ? 1 : 0)} hải lý`;
    return;
  }
  const t = activeTrip, dur = Date.now() - t.start;
  $('recTxt').textContent = clock(dur);
  if (t.shoreSince) {
    const left = Math.max(1, Math.ceil(S.endMin - (Date.now() - t.shoreSince) / 60000));
    box.className = 'auto near';
    $('autoT').textContent = 'Đã về gần bờ';
    $('autoS').textContent = `Tự lưu chuyến đi sau ${left} phút nếu vẫn ở gần bờ`;
  } else {
    box.className = 'auto sea';
    $('autoT').textContent = 'Đang đi biển';
    $('autoS').textContent = `Từ ${fmtTime(t.start)} · ${fmtDur(dur)} · đã đi ${fmtNum(t.dist / NM, 1)} hl`;
  }
}
setInterval(refreshTripUi, 20000);

async function resumeTrip() {
  const id = localStorage.getItem('activeTrip');
  if (id) activeTrip = await DB.getTrip(id);
  if (id && !activeTrip) localStorage.removeItem('activeTrip');
  if (activeTrip) {
    const pts = await DB.points(id);
    lastSaved = pts[pts.length - 1] || null;
    trackLine = newTrack(pts.map((p) => [p.lat, p.lon]));
  }
  refreshTripUi();
}

async function requestWake() {
  if (!S.wake || !('wakeLock' in navigator) || wakeLock) return;
  try { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => (wakeLock = null)); } catch (e) { /* bỏ qua */ }
}
function releaseWake() { if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') requestWake(); });

/* ---------------- Tabs ---------------- */
document.querySelectorAll('nav button').forEach((b) => b.onclick = () => {
  document.querySelectorAll('nav button').forEach((x) => x.classList.toggle('active', x === b));
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === b.dataset.v));
  if (b.dataset.v === 'v-live') setTimeout(() => map.invalidateSize(), 60);
  if (b.dataset.v === 'v-hist') showList();
  if (b.dataset.v === 'v-set') showStorage();
  if (b.dataset.v === 'v-wx') Weather.refresh();
  if (navigator.vibrate) navigator.vibrate(8);
});

/* ---------------- Lịch sử ---------------- */
function makeProfile(pts, n = 48) {
  if (!pts.length) return [];
  const t0 = pts[0].t, span = Math.max(1, pts[pts.length - 1].t - t0), out = new Array(n).fill(null);
  for (const p of pts) { const i = Math.min(n - 1, Math.floor((p.t - t0) / span * n)); out[i] = Math.max(out[i] ?? 0, (p.shore || 0) / NM); }
  for (let i = 0; i < n; i++) if (out[i] == null) out[i] = i ? out[i - 1] : 0;
  return out.map((v) => Math.round(v * 10) / 10);
}
function sparkSvg(prof) {
  const max = Math.max(3, ...prof), n = prof.length, pts = prof.map((v, i) => `${(i / (n - 1) * 100).toFixed(2)},${(42 - v / max * 38).toFixed(2)}`);
  const top = zoneVar(Math.max(...prof));
  return `<svg class="spark" viewBox="0 0 100 44" preserveAspectRatio="none" width="100%" height="44">
    <path d="M0,44 L${pts.join(' L')} L100,44Z" fill="var(${top})" opacity=".16"/>
    <polyline points="${pts.join(' ')}" fill="none" stroke="var(${top})" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}

async function showList() {
  const trips = (await DB.trips()).sort((a, b) => b.start - a.start);
  const el = $('tripList');
  if (!trips.length) {
    $('histLede').textContent = 'Đường đi và khoảng cách ra bờ của từng chuyến.';
    el.innerHTML = `<div class="empty"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>
      Chưa có chuyến đi nào.<br>Mở app trước khi rời bến và để app mở.<br>Khi ra xa bờ, app tự ghi chuyến đi; vào bờ thì tự lưu lại, kể cả khi mất mạng.</div>`;
    return;
  }
  for (const t of trips) if (!t.profile || t.active) {
    t.profile = makeProfile(await DB.points(t.id));
    if (!t.active) DB.putTrip(t);
  }
  const far = Math.max(...trips.map((t) => t.maxShore || 0));
  $('histLede').textContent = `${trips.length} chuyến · xa bờ nhất ${fmtNum(far / NM, 1)} hải lý`;
  let html = '', lastDay = '';
  for (const t of trips) {
    const day = fmtDate(t.start), nm = (t.maxShore || 0) / NM;
    if (day !== lastDay) { html += `<div class="day">${day}</div>`; lastDay = day; }
    html += `<button class="trip" data-id="${t.id}">
      <div class="top"><div><div class="when tnum">${fmtTime(t.start)} – ${t.active ? '<span class="live">đang ghi</span>' : fmtTime(t.end)}</div>
        <div class="dur">${fmtDur(t.end - t.start)}${new Date(t.end).toDateString() !== new Date(t.start).toDateString() ? ', về ' + new Date(t.end).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' }) : ''}</div></div>
        <div class="max"><b style="color:var(${zoneVar(nm)})">${fmtNum(nm, 1)}</b><small>hl xa bờ nhất</small></div></div>
      ${t.profile.length > 1 ? sparkSvg(t.profile) : ''}
      <div class="foot"><span>Đi ${fmtNum(t.dist / NM, 1)} hl (${fmtNum(t.dist, 1)} km)</span><span>Xa nhất ${fmtNum(t.maxShore || 0, 1)} km</span></div></button>`;
  }
  el.innerHTML = html;
  el.querySelectorAll('.trip').forEach((d) => d.onclick = () => showTrip(d.dataset.id));
}

let hmap = null, hLayer = null, hMark = null, cur = null, profRO = null;
async function showTrip(id) {
  const t = await DB.getTrip(id), pts = await DB.points(id);
  cur = { t, pts, sel: null };
  $('detail').classList.add('open');
  if (!hmap) hmap = makeMap('hmap');
  if (hLayer) hmap.removeLayer(hLayer);
  hLayer = L.layerGroup().addTo(hmap);

  // đường đi tô màu theo khoảng cách ra bờ (gộp các đoạn cùng màu)
  let run = [], col = null;
  const flush = () => { if (run.length > 1) L.polyline(run, { color: col, weight: 5, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(hLayer); };
  for (const p of pts) {
    const c = zoneColor((p.shore || 0) / NM), ll = [p.lat, p.lon];
    if (c !== col) { if (run.length) run.push(ll); flush(); run = run.length ? [run[run.length - 1]] : []; col = c; }
    run.push(ll);
  }
  flush();
  let far = null;
  if (pts.length) {
    L.marker([pts[0].lat, pts[0].lon], { icon: pin(cssColor('--z0'), 'Xuất phát') }).bindPopup(`<b>Xuất phát</b><br>${fmtTime(pts[0].t)}`).addTo(hLayer);
    const e = pts[pts.length - 1];
    L.marker([e.lat, e.lon], { icon: pin(cssColor('--ink'), 'Kết thúc') }).bindPopup(`<b>${t.active ? 'Vị trí mới nhất' : 'Kết thúc'}</b><br>${fmtTime(e.t)}`).addTo(hLayer);
    far = pts.reduce((a, p) => ((p.shore || 0) > (a.shore || 0) ? p : a), pts[0]);
    const near = Coast.nearest(far.lat, far.lon, 1);
    if (near) L.polyline([[far.lat, far.lon], [near.lat, near.lon]], { color: cssColor('--mag'), weight: 2.5, dashArray: '2 7', lineCap: 'round', interactive: false })
      .bindTooltip(`xa nhất ${fmtNum(far.shore / NM, 1)} hl`, { permanent: true, direction: 'center', className: 'tip' }).addTo(hLayer);
  }
  hMark = L.circleMarker([0, 0], { radius: 8, color: '#fff', weight: 3, fillColor: cssColor('--mag'), fillOpacity: 1, interactive: false });

  $('dTitle').textContent = fmtDate(t.start);
  $('dSub').textContent = `${fmtTime(t.start)} – ${t.active ? 'đang ghi' : fmtTime(t.end)} · ${fmtDur(t.end - t.start)} · ${t.count} điểm`;
  const nm = (t.maxShore || 0) / NM;
  $('kMax').innerHTML = `<span style="color:var(${zoneVar(nm)})">${fmtNum(nm, 1)}</span> hl`;
  $('kDist').textContent = `${fmtNum(t.dist / NM, 1)} hl`;
  $('kAvg').textContent = `${fmtNum(t.end > t.start ? (t.dist / NM) / ((t.end - t.start) / 3600000) : 0, 1)} kn`;

  const box = $('profile');
  if (!profRO) { profRO = new ResizeObserver(() => drawProfile()); profRO.observe(box); }
  setTimeout(() => {
    hmap.invalidateSize();
    if (pts.length) hmap.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lon])).pad(0.25), { maxZoom: 14, animate: false });
    drawProfile(); if (far) select(far);
  }, 340);
}

function drawProfile() {
  const box = $('profile');
  if (!cur || !box.clientWidth) return;
  const { pts } = cur, W = box.clientWidth, H = box.clientHeight, L0 = 30, R0 = 8, T0 = 8, B0 = 20;
  if (pts.length < 2) { box.innerHTML = '<p class="help">Chưa đủ điểm để vẽ biểu đồ.</p>'; return; }
  const maxNm = Math.max(...pts.map((p) => (p.shore || 0) / NM));
  const top = [3, 6, 12, 24, 48, 96, 200, 400].find((v) => v >= maxNm * 1.1) || Math.ceil(maxNm);
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t, X = (t) => L0 + (t - t0) / Math.max(1, t1 - t0) * (W - L0 - R0), Y = (nm) => T0 + (1 - nm / top) * (H - T0 - B0);
  cur.X = X; cur.Y = Y; cur.W = W;
  const line = pts.map((p) => `${X(p.t).toFixed(1)},${Y((p.shore || 0) / NM).toFixed(1)}`).join(' L');
  const stops = [0, 3, 6, 12, 24].filter((z) => z < top).map((z, i, a) => {
    const v = ['--z0', '--z1', '--z2', '--z3', '--z4'][[0, 3, 6, 12, 24].indexOf(z)], next = a[i + 1] ?? top;
    return `<stop offset="${(1 - next / top) * 100}%" stop-color="var(${v})"/><stop offset="${(1 - z / top) * 100}%" stop-color="var(${v})"/>`;
  }).reverse().join('');
  let lastY = Y(0);
  const grid = [3, 6, 12, 24, 48, 96, 200].filter((v) => v <= top)
    .filter((v) => { if (lastY - Y(v) < 16) return false; lastY = Y(v); return true; })
    .map((v) => `<line x1="${L0}" x2="${W - R0}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--rule)"/><text x="${L0 - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('');
  const tl = [t0, (t0 + t1) / 2, t1].map((t, i) => `<text x="${X(t)}" y="${H - 4}" text-anchor="${['start', 'middle', 'end'][i]}">${fmtTime(t)}</text>`).join('');
  box.innerHTML = `<svg width="${W}" height="${H}">
    <defs><linearGradient id="zg" x1="0" y1="${T0}" x2="0" y2="${H - B0}" gradientUnits="userSpaceOnUse">${stops}</linearGradient></defs>
    ${grid}<line x1="${L0}" x2="${W - R0}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--mute)"/>
    <text x="${L0 - 6}" y="${Y(0) + 4}" text-anchor="end">0</text><text x="${L0 - 6}" y="${T0 + 2}" text-anchor="end" opacity="0">.</text>
    <path d="M${X(t0)},${Y(0)} L${line} L${X(t1)},${Y(0)}Z" fill="url(#zg)" opacity=".28"/>
    <path d="M${line}" fill="none" stroke="url(#zg)" stroke-width="2.5" stroke-linejoin="round"/>
    ${tl}
    <g id="cursor" style="display:none"><line id="cl" y1="${T0}" y2="${Y(0)}" stroke="var(--ink)" stroke-width="1"/><circle id="cc" r="5" fill="var(--mag)" stroke="var(--sheet)" stroke-width="2.5"/></g></svg>`;
  if (cur.sel) select(cur.sel, true);
}
function select(p, quiet) {
  cur.sel = p;
  const g = document.getElementById('cursor');
  if (g && cur.X) {
    const x = cur.X(p.t), y = cur.Y((p.shore || 0) / NM);
    g.style.display = ''; $('cl').setAttribute('x1', x); $('cl').setAttribute('x2', x); $('cc').setAttribute('cx', x); $('cc').setAttribute('cy', y);
  }
  $('readout').innerHTML = `<span><b>${fmtTime(p.t)}</b> · cách bờ <b>${fmtNum((p.shore || 0) / NM, 1)} hl</b> (${fmtNum(p.shore || 0, 1)} km)</span><span>${p.spd != null ? fmtNum(p.spd, 1) + ' kn' : ''}</span>`;
  hMark.setLatLng([p.lat, p.lon]); if (!hmap.hasLayer(hMark)) hMark.addTo(hmap);
  if (!quiet && !hmap.getBounds().pad(-0.1).contains([p.lat, p.lon])) hmap.panTo([p.lat, p.lon], { animate: true });
}
function scrub(e) {
  if (!cur || !cur.X || cur.pts.length < 2) return;
  const r = $('profile').getBoundingClientRect(), x = e.clientX - r.left;
  let best = cur.pts[0], bd = Infinity;
  for (const p of cur.pts) { const d = Math.abs(cur.X(p.t) - x); if (d < bd) { bd = d; best = p; } }
  if (best !== cur.sel) { select(best); if (navigator.vibrate && e.type === 'pointermove') navigator.vibrate(3); }
}
$('profile').addEventListener('pointerdown', (e) => { e.currentTarget.setPointerCapture(e.pointerId); scrub(e); });
$('profile').addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') scrub(e); });

$('btnBack').onclick = () => { $('detail').classList.remove('open'); showList(); };
$('btnDel').onclick = async () => {
  if (!cur) return;
  if (cur.t.active) return toast('Chuyến này đang ghi. Chuyến sẽ tự kết thúc khi bạn vào bờ.');
  if (!await ask('Xoá chuyến đi này?', 'Đường đi và số liệu của chuyến sẽ bị xoá vĩnh viễn.', 'Xoá', true)) return;
  await DB.deleteTrip(cur.t.id); $('detail').classList.remove('open'); showList(); toast('Đã xoá chuyến đi');
};
$('btnGpx').onclick = () => {
  const { t, pts } = cur;
  const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Di Bien" xmlns="http://www.topografix.com/GPX/1/1">
<trk><name>Chuyen di ${new Date(t.start).toLocaleString('vi-VN')}</name><trkseg>
${pts.map((p) => `<trkpt lat="${p.lat}" lon="${p.lon}"><time>${new Date(p.t).toISOString()}</time></trkpt>`).join('\n')}
</trkseg></trk></gpx>`;
  const d = new Date(t.start);
  download(`chuyen-di-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.gpx`, gpx, 'application/gpx+xml');
};
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}

/* ---------------- Cài đặt ---------------- */
$('sInterval').value = String(S.interval);
$('sWake').checked = S.wake;
$('sAlert').value = S.alertNm;
$('sStart').value = S.startNm; $('sEndMin').value = String(S.endMin);
$('sStart').onchange = (e) => { S.startNm = Math.max(0.3, +e.target.value || 1); e.target.value = S.startNm; S.endNm = Math.min(0.5, S.startNm / 2); saveSettings(); refreshTripUi(); };
$('sEndMin').onchange = (e) => { S.endMin = +e.target.value; saveSettings(); refreshTripUi(); };
$('sInterval').onchange = (e) => { S.interval = +e.target.value; saveSettings(); };
$('sWake').onchange = (e) => { S.wake = e.target.checked; saveSettings(); S.wake ? requestWake() : releaseWake(); };
$('sAlert').onchange = (e) => { S.alertNm = Math.max(0, +e.target.value || 0); saveSettings(); alerted = false; };
document.querySelectorAll('#sTheme button').forEach((b) => b.onclick = () => { S.theme = b.dataset.v; saveSettings(); applyTheme(); });

async function showStorage() {
  const trips = await DB.trips();
  let s = `${trips.length} chuyến đi đã lưu.`;
  if (navigator.storage && navigator.storage.estimate) {
    const e = await navigator.storage.estimate();
    s += ` Đang dùng ${fmtNum((e.usage || 0) / 1048576, 1)} MB.`;
  }
  $('storageInfo').textContent = s + ' Nên sao lưu định kỳ để không mất dữ liệu khi đổi máy hoặc xoá trình duyệt.';
}
$('btnExport').onclick = async () => {
  const data = { app: 'dibien', v: 1, trips: await DB.trips(), points: await DB.allPoints() };
  const d = new Date();
  download(`di-bien-saoluu-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`, JSON.stringify(data), 'application/json');
};
$('btnImport').onclick = () => $('fileImport').click();
$('fileImport').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (data.app !== 'dibien') throw new Error('file không đúng định dạng');
    const have = new Set((await DB.trips()).map((t) => t.id));
    let n = 0;
    for (const t of data.trips) {
      if (have.has(t.id)) continue;
      t.active = false; await DB.putTrip(t); n++;
      for (const p of data.points.filter((p) => p.trip === t.id)) await DB.addPoint(p);
    }
    toast(`Đã khôi phục ${n} chuyến đi`); showStorage();
  } catch (err) { toast('Không đọc được file: ' + err.message); }
  e.target.value = '';
};

/* ---------------- Khởi động ---------------- */
resumeTrip(); requestWake();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
