'use strict';
/* =========================================================
   Thời tiết: dự báo theo giờ từ Open-Meteo (gió, giật, mưa, dông, sóng).
   Tải khi có mạng, lưu lại trong máy để xem khi ra khơi mất mạng.
   ========================================================= */
const Weather = (() => {
  const KEY = 'weatherCache';
  // Thang Beaufort (m/s) → cấp gió
  const BF = [0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7, 37.0, 41.5, 46.2, 51.0, 56.1];
  const cap = (ms) => { if (ms == null) return null; let i = 0; while (i < BF.length && ms >= BF[i]) i++; return i; };
  const capVar = (c) => c <= 3 ? '--z0' : c <= 5 ? '--z1' : c <= 7 ? '--z2' : c <= 9 ? '--z3' : '--z4';
  const capName = (c) => c <= 1 ? 'Lặng gió' : c <= 3 ? 'Gió nhẹ' : c <= 5 ? 'Gió vừa' : c <= 7 ? 'Gió mạnh' : c <= 9 ? 'Gió bão' : c <= 11 ? 'Bão mạnh' : 'Siêu bão';
  const WIND_DIRS = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];
  const SHORT = ['B', 'ĐB', 'Đ', 'ĐN', 'N', 'TN', 'T', 'TB'];

  function sky(code, day) {
    if ([95, 96, 99].includes(code)) return { k: 'storm', t: code === 95 ? 'Dông, sấm chớp' : 'Dông kèm mưa đá' };
    if (code >= 80) return { k: 'rain', t: code === 82 ? 'Mưa rào rất to' : code === 81 ? 'Mưa rào' : 'Mưa rào nhẹ' };
    if (code >= 61) return { k: 'rain', t: code >= 65 ? 'Mưa to' : code >= 63 ? 'Mưa vừa' : 'Mưa nhỏ' };
    if (code >= 51) return { k: 'drizzle', t: 'Mưa phùn' };
    if (code >= 45) return { k: 'fog', t: 'Sương mù' };
    if (code === 3) return { k: 'cloud', t: 'Nhiều mây' };
    if (code >= 1) return { k: day ? 'partly' : 'partlyN', t: 'Có mây' };
    return { k: day ? 'sun' : 'moon', t: day ? 'Trời quang' : 'Trời quang' };
  }
  const ICONS = {
    sun: '<circle cx="12" cy="12" r="4.5" fill="#f5b400"/><g stroke="#f5b400" stroke-width="2" stroke-linecap="round"><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g>',
    moon: '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.5 7 7 0 0 1-5-13.5z" fill="#8fa8c8"/>',
    partly: '<circle cx="9" cy="8" r="3.6" fill="#f5b400"/><path d="M7 20h10.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 8.4 12 4 4 0 0 0 7 20z" fill="var(--wcloud)"/>',
    partlyN: '<path d="M11 3.5a5 5 0 1 0 4 7.5 4 4 0 0 1-4-7.5z" fill="#8fa8c8"/><path d="M7 20h10.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 8.4 12 4 4 0 0 0 7 20z" fill="var(--wcloud)"/>',
    cloud: '<path d="M6 19h12a4 4 0 0 0 .5-8A6 6 0 0 0 7 10a4.5 4.5 0 0 0-1 9z" fill="var(--wcloud)"/>',
    fog: '<g stroke="var(--wcloud)" stroke-width="2.4" stroke-linecap="round"><path d="M4 8h16M2 12h18M5 16h14M8 20h10"/></g>',
    drizzle: '<path d="M6 14h12a3.6 3.6 0 0 0 .4-7.2A5.5 5.5 0 0 0 7.6 6 4 4 0 0 0 6 14z" fill="var(--wcloud)"/><g fill="#2f8fd8"><circle cx="8" cy="18" r="1.2"/><circle cx="12" cy="20" r="1.2"/><circle cx="16" cy="18" r="1.2"/></g>',
    rain: '<path d="M6 14h12a3.6 3.6 0 0 0 .4-7.2A5.5 5.5 0 0 0 7.6 6 4 4 0 0 0 6 14z" fill="var(--wcloud)"/><g stroke="#2f8fd8" stroke-width="2" stroke-linecap="round"><path d="M8 16.5 7 20.5M12 16.5l-1 4M16 16.5l-1 4"/></g>',
    storm: '<path d="M6 13h12a3.6 3.6 0 0 0 .4-7.2A5.5 5.5 0 0 0 7.6 5 4 4 0 0 0 6 13z" fill="var(--wstorm)"/><path d="M12.5 12 9 17.5h3l-1.5 5 5-7h-3l1.5-3.5z" fill="#f5b400" stroke="#f5b400" stroke-width=".6" stroke-linejoin="round"/>',
  };
  const icon = (k, s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
  const arrow = (dir, s = 18) => dir == null ? '' : `<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="transform:rotate(${(dir + 180) % 360}deg)" aria-hidden="true"><path d="M12 2 18 20 12 16 6 20z" fill="currentColor"/></svg>`;
  const windFrom = (dir) => dir == null ? '' : 'Gió ' + WIND_DIRS[Math.round(dir / 45) % 8];

  let data = null, dayIdx = 0, loading = false;
  try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { data = null; }
  if (!data || !Array.isArray(data.hours) || !data.hours.length) data = null;   // bản lưu hỏng hoặc rỗng

  async function fetchJson(url) {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  async function load(lat, lon) {
    const q = `latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&timezone=auto`;
    const [f, m] = await Promise.all([
      fetchJson(`https://api.open-meteo.com/v1/forecast?${q}&forecast_days=16&wind_speed_unit=ms&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,visibility,is_day`),
      fetchJson(`https://marine-api.open-meteo.com/v1/marine?${q}&forecast_days=8&hourly=wave_height,wave_direction,wave_period`).catch(() => null),
    ]);
    const H = f.hourly, M = m && m.hourly, hours = [];
    for (let i = 0; i < H.time.length; i++) {
      const j = M ? M.time.indexOf(H.time[i]) : -1;
      hours.push({
        time: H.time[i], temp: H.temperature_2m[i], pop: H.precipitation_probability[i], rain: H.precipitation[i],
        code: H.weather_code[i], wind: H.wind_speed_10m[i], dir: H.wind_direction_10m[i], gust: H.wind_gusts_10m[i],
        vis: H.visibility ? H.visibility[i] : null, day: H.is_day ? !!H.is_day[i] : true,
        wave: j >= 0 ? M.wave_height[j] : null, wdir: j >= 0 ? M.wave_direction[j] : null, wper: j >= 0 ? M.wave_period[j] : null,
      });
    }
    data = { v: 2, at: Date.now(), lat, lon, offset: f.utc_offset_seconds || 0, hours };
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  // giờ địa phương của nơi dự báo, dạng "YYYY-MM-DDTHH:00"
  function nowKey() {
    const d = new Date(Date.now() + (data ? data.offset : 0) * 1000);
    return d.toISOString().slice(0, 13) + ':00';
  }
  const days = () => [...new Set(data.hours.map((h) => h.time.slice(0, 10)))];
  const WDN = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  function dayLabel(ds, i) {
    const today = nowKey().slice(0, 10);
    const d = new Date(ds + 'T00:00:00Z'), dd = `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
    if (ds === today) return ['Hôm nay', dd];
    const diff = Math.round((d - new Date(today + 'T00:00:00Z')) / 86400000);
    return [diff === 1 ? 'Ngày mai' : WDN[d.getUTCDay()], dd];
  }
  const hh = (t) => t.slice(11, 16);
  const f1 = (x) => x == null ? '–' : x.toLocaleString('vi-VN', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${m} phút trước` : m < 1440 ? `${Math.round(m / 60)} giờ trước` : `${Math.round(m / 1440)} ngày trước`; };

  // gộp các giờ liên tiếp thành khoảng "14:00–19:00"
  function spans(list) {
    const out = []; let s = null, p = null;
    for (const h of list) {
      const t = +h.time.slice(11, 13);
      if (s != null && t === p + 1) { p = t; continue; }
      if (s != null) out.push([s, p]); s = p = t;
    }
    if (s != null) out.push([s, p]);
    return out.map(([a, b]) => a === b ? `${String(a).padStart(2, '0')}:00` : `${String(a).padStart(2, '0')}–${String(b + 1).padStart(2, '0')}h`).join(', ');
  }

  function warnings(hours) {
    const w = [];
    const strong = hours.filter((h) => cap(h.wind) >= 6 || cap(h.gust) >= 8);
    if (strong.length) {
      const mx = Math.max(...strong.map((h) => cap(h.wind))), gx = Math.max(...strong.map((h) => cap(h.gust)));
      w.push({ lvl: mx >= 8 ? 3 : 2, t: `Gió mạnh cấp ${mx}, giật cấp ${gx}`, s: spans(strong) });
    }
    const storm = hours.filter((h) => [95, 96, 99].includes(h.code));
    if (storm.length) w.push({ lvl: 3, t: 'Có dông, sấm chớp', s: spans(storm) });
    const waves = hours.filter((h) => h.wave != null && h.wave >= 2.5);
    if (waves.length) w.push({ lvl: Math.max(...waves.map((h) => h.wave)) >= 4 ? 3 : 2, t: `Sóng cao tới ${f1(Math.max(...waves.map((h) => h.wave)))} m`, s: spans(waves) });
    const heavy = hours.filter((h) => h.rain >= 5 && ![95, 96, 99].includes(h.code));
    if (heavy.length) w.push({ lvl: 2, t: 'Mưa to', s: spans(heavy) });
    const fog = hours.filter((h) => h.vis != null && h.vis < 1000);
    if (fog.length) w.push({ lvl: 2, t: 'Tầm nhìn xa dưới 1 km', s: spans(fog) });
    return w;
  }

  function render() {
    const el = $('wxBody');
    $('wxRefresh').classList.toggle('spin', loading);
    if (!data) {
      el.innerHTML = `<div class="empty">${icon('partly', 44)}<br>${loading ? 'Đang tải dự báo…' : navigator.onLine
        ? 'Chưa có dự báo. Đang chờ vị trí GPS để tải.'
        : 'Chưa có dự báo. Cần có mạng để tải lần đầu.<br><b>Hãy mở mục này khi còn sóng, trước khi ra khơi.</b>'}</div>`;
      $('wxWhere').textContent = 'Dự báo 3 ngày, theo từng giờ';
      return;
    }
    const age = Date.now() - data.at;
    $('wxWhere').innerHTML = '';
    $('wxWhere').append(`Tại ${fmtCoord(data.lat, data.lon).replace(/(\d+°\d+')[\d.]+"/g, '$1')} · cập nhật ${ago(data.at)}`);
    const ds = days(); dayIdx = Math.min(dayIdx, ds.length - 1);
    const now = nowKey();
    const dayH = data.hours.filter((h) => h.time.startsWith(ds[dayIdx]) && (dayIdx > 0 || h.time >= now));
    const cur = data.hours.find((h) => h.time === now) || data.hours.find((h) => h.time > now) || data.hours[0];
    const c = cap(cur.wind), g = cap(cur.gust), sk = sky(cur.code, cur.day);
    const stale = age > 6 * 3600e3;

    let html = '';
    if (stale || !navigator.onLine) html += `<div class="wnote">${navigator.onLine ? 'Dự báo đã cũ.' : 'Đang mất mạng: hiển thị dự báo đã lưu'} (tải lúc ${new Date(data.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric' })}).</div>`;

    // ---- bây giờ
    html += `<div class="wnow">
      <div class="wcap" style="--c:var(${capVar(c)})"><small>Gió bây giờ</small><b>Cấp ${c}</b><span>${capName(c)} · giật cấp ${g}</span></div>
      <div class="wnowside">
        <div class="wrow">${arrow(cur.dir, 22)}<span>${windFrom(cur.dir)}, ${f1(cur.wind)} m/s</span></div>
        <div class="wrow">${icon(sk.k, 22)}<span>${sk.t}${cur.pop != null ? ` · mưa ${cur.pop}%` : ''}</span></div>
        <div class="wrow"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 20c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" fill="none" stroke="#2f8fd8" stroke-width="2" stroke-linecap="round"/></svg><span>${cur.wave != null ? `Sóng ${f1(cur.wave)} m` : 'Không có dữ liệu sóng'} · ${Math.round(cur.temp)}°C</span></div>
      </div></div>`;

    // ---- chọn ngày: dải vuốt ngang, mỗi ngày có cấp gió lớn nhất + dông
    const bolt = '<svg width="12" height="14" viewBox="6 9 14 14" aria-label="có dông"><path d="M12.5 9 9 15.5h3l-1.5 6.5 5-8.5h-3l1.5-4.5z" fill="#e0a200"/></svg>';
    html += `<div class="wdhead"><b>Chọn ngày</b><span>${ds.length} ngày · vuốt ngang để xem thêm</span></div><div class="wdays" role="tablist" id="wdays">` + ds.map((d, i) => {
      const hs = data.hours.filter((h) => h.time.startsWith(d)), mx = Math.max(...hs.map((h) => cap(h.wind))), gx = Math.max(...hs.map((h) => cap(h.gust)));
      const st = hs.some((h) => [95, 96, 99].includes(h.code)), rn = hs.some((h) => h.rain >= 1);
      const [a, b] = dayLabel(d, i);
      return `<button role="tab" aria-selected="${i === dayIdx}" data-i="${i}" class="${i === dayIdx ? 'on' : ''}${i >= 7 ? ' far' : ''}">
        <small>${a === 'Hôm nay' || a === 'Ngày mai' ? a : a.replace('Thứ ', 'T').replace('Chủ nhật', 'CN')}</small><span class="wdd">${b}</span>
        <b style="color:var(${capVar(mx)})">${mx}</b><span class="wdg">giật ${gx}</span>
        <span class="wdi">${st ? bolt : rn ? icon('rain', 14) : ''}</span></button>`;
    }).join('') + '</div>';
    if (dayIdx >= 7) html += '<div class="wnote">Dự báo xa hơn 7 ngày kém chính xác, chỉ nên xem để biết xu hướng. Gần ngày đi hãy mở lại để cập nhật.</div>';

    // ---- cảnh báo trong ngày
    const w = warnings(dayH);
    html += w.length
      ? w.map((x) => `<div class="walert l${x.lvl}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17v.5"/></svg><div><b>${x.t}</b><small>${x.s}</small></div></div>`).join('')
      : `<div class="walert ok"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><div><b>Không có gió mạnh hay dông</b><small>${dayIdx ? 'Cả ngày' : 'Từ giờ đến hết ngày'} gió tối đa cấp ${Math.max(0, ...dayH.map((h) => cap(h.wind)))}</small></div></div>`;

    // ---- biểu đồ cấp gió theo giờ
    const top = Math.max(7, ...dayH.map((h) => cap(h.gust)));
    html += `<div class="wchart"><div class="wct"><b>Cấp gió theo giờ</b><span><i class="lg"></i>gió <i class="lg2"></i>giật</span></div><div class="wbars">` + dayH.map((h) => {
      const cc = cap(h.wind), gc = cap(h.gust), s2 = sky(h.code, h.day);
      return `<button class="wbar${h.time === cur.time ? ' now' : ''}" data-t="${h.time}" aria-label="${hh(h.time)} cấp ${cc}">
        <span class="wic">${s2.k === 'storm' ? icon('storm', 16) : s2.k === 'rain' || s2.k === 'drizzle' ? icon('rain', 16) : ''}</span>
        <span class="wcol"><i class="g" style="height:${gc / top * 100}%"></i><i class="v" style="height:${Math.max(4, cc / top * 100)}%;background:var(${capVar(cc)})"></i></span>
        <span class="wn">${cc}</span><span class="wh">${+hh(h.time).slice(0, 2) % 3 === 0 ? hh(h.time).slice(0, 2) : ''}</span></button>`;
    }).join('') + '</div></div>';

    // ---- bảng từng giờ
    html += '<div class="wlist"><div class="whead"><span>Giờ</span><span>Trời</span><span>Gió (cấp)</span><span>Mưa</span><span>Sóng</span></div>' + dayH.map((h) => {
      const cc = cap(h.wind), gc = cap(h.gust), s2 = sky(h.code, h.day), bad = cc >= 6 || gc >= 8 || s2.k === 'storm';
      return `<div class="whr${h.time === cur.time ? ' now' : ''}${bad ? ' bad' : ''}" id="wh-${h.time.slice(11, 13)}">
        <span class="wt">${hh(h.time)}</span>
        <span class="wsky">${icon(s2.k, 26)}<small>${s2.t}</small></span>
        <span class="wwind"><b style="color:var(${capVar(cc)})">${cc}</b><small>giật ${gc}</small><em title="${windFrom(h.dir)}">${arrow(h.dir, 14)}${SHORT[Math.round(h.dir / 45) % 8] || ''}</em></span>
        <span class="wrain">${h.rain > 0 ? `<b>${f1(h.rain)}</b><small>mm</small>` : '<b class="mute">–</b>'}<small>${h.pop != null ? h.pop + '%' : ''}</small></span>
        <span class="wwave">${h.wave != null ? `<b>${f1(h.wave)}</b><small>m</small>` : '<b class="mute">–</b>'}</span></div>`;
    }).join('') + '</div>';
    html += '<p class="help wsrc">Nguồn: Open-Meteo (mô hình dự báo tự động), thời tiết 16 ngày, sóng 8 ngày. Cấp gió theo thang Beaufort. Luôn theo dõi thêm bản tin dự báo thời tiết biển và cảnh báo bão chính thức.</p>';
    el.innerHTML = html;

    el.querySelectorAll('.wdays button').forEach((b) => b.onclick = () => { dayIdx = +b.dataset.i; render(); });
    const on = el.querySelector('.wdays button.on'), strip = $('wdays');
    if (on && strip) strip.scrollLeft = on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2;
    el.querySelectorAll('.wbar').forEach((b) => b.onclick = () => {
      const r = document.getElementById('wh-' + b.dataset.t.slice(11, 13));
      if (r) { r.scrollIntoView({ behavior: 'smooth', block: 'center' }); r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); }
    });
  }

  async function refresh(force) {
    const pos = (typeof last !== 'undefined' && last) || JSON.parse(localStorage.getItem('lastPos') || 'null');
    if (!pos || loading || !navigator.onLine) return render();
    const moved = data ? haversine(data.lat, data.lon, pos.lat, pos.lon) : Infinity;
    if (!force && data && data.v === 2 && Date.now() - data.at < 3600e3 && moved < 20) return render();
    loading = true; render();
    try { await load(pos.lat, pos.lon); if (force) toast('Đã cập nhật dự báo'); }
    catch (e) { if (force || $('v-wx').classList.contains('active')) toast('Không tải được dự báo. Kiểm tra kết nối mạng.'); }
    loading = false; render();
  }
  return { render, refresh };
})();

$('wxRefresh').onclick = () => Weather.refresh(true);
addEventListener('online', () => { if ($('v-wx').classList.contains('active')) Weather.refresh(); });
