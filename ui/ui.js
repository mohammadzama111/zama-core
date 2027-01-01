// Zama Core - naya UI (UI_V2 flag ke peeche). Plain HTML/CSS/JS, koi framework nahi, koi CDN nahi.
// Icons inline SVG hain (offline chalte hain). Motion halka hai: route change 160ms fade+slide.

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/>',
  box: '<path d="M21 8.2 12 3 3 8.2v7.6L12 21l9-5.2z"/><path d="M3 8.2 12 13.4l9-5.2"/><path d="M12 13.4V21"/>',
  tool: '<path d="M14.7 6.3a4.5 4.5 0 0 0 5.9 5.9L21 12l-9 9-3-3 9-9z"/><path d="M6 18 3 21"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7.1-7.1L11 4.9"/><path d="M14 11a5 5 0 0 0-7.1 0L4.5 13.4a5 5 0 0 0 7.1 7.1L13 19.1"/>',
  game: '<rect x="2.5" y="7" width="19" height="10" rx="4"/><path d="M7 10.5v3M5.5 12h3"/><circle cx="16" cy="11.5" r="1"/><circle cx="18" cy="13.5" r="1"/>',
  site: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.5 2.3 2.5 14.7 0 17-2.5-2.3-2.5-14.7 0-17z"/>',
  channel: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M10 9.5l5 2.5-5 2.5z"/>',
  app: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 18.5h3"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  arrow: '<path d="M5 12h13"/><path d="m12.5 6 6 6-6 6"/>',
  check: '<path d="m4 12.5 5 5 11-11"/>',
  alert: '<path d="M12 3.5 22 20H2z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".6"/>'
};

const svg = (name, cls) =>
  '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.grid) + '</svg>';

const CSS = `
:root{
  --bg:#060B14; --bg2:#0A1220; --card:#0E1727; --card2:#111C2F; --line:#1D2A42; --line2:#27374F;
  --txt:#EDF2FB; --dim:#93A3BD; --dim2:#6E7F9B;
  --ok:#2FD77B; --okbg:rgba(47,215,123,.13);
  --wait:#F5C24B; --waitbg:rgba(245,194,75,.13);
  --bad:#FF6B6B; --badbg:rgba(255,107,107,.13);
  --accent:#5B8CFF; --accent2:#9B6BFF;
  --r:16px;
}
*{box-sizing:border-box}
html,body{margin:0;background:var(--bg);color:var(--txt);
  font:15px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
body::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:0;
  background:radial-gradient(900px 420px at 12% -10%,rgba(91,140,255,.16),transparent 60%),
             radial-gradient(700px 380px at 92% 0%,rgba(155,107,255,.13),transparent 60%)}
.ic{width:18px;height:18px;flex:0 0 auto}

header{position:sticky;top:0;z-index:10;background:rgba(6,11,20,.86);backdrop-filter:blur(14px);
  border-bottom:1px solid var(--line)}
.hwrap{max-width:1180px;margin:0 auto;padding:16px 20px 0}
.brand{display:flex;align-items:center;gap:12px}
.mark{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-weight:800;font-size:18px;
  background:linear-gradient(140deg,var(--accent),var(--accent2));color:#fff;
  box-shadow:0 6px 18px rgba(91,140,255,.32)}
.brand h1{margin:0;font-size:19px;font-weight:700;letter-spacing:-.2px}
.brand p{margin:1px 0 0;font-size:12.5px;color:var(--dim)}
nav{display:flex;gap:6px;margin-top:14px;overflow-x:auto;scrollbar-width:none}
nav::-webkit-scrollbar{display:none}
nav a{display:flex;align-items:center;gap:7px;padding:10px 14px;border-radius:12px 12px 0 0;
  color:var(--dim);text-decoration:none;font-size:14px;font-weight:500;white-space:nowrap;
  border-bottom:2px solid transparent;transition:color .16s,border-color .16s,background .16s}
nav a:hover{color:var(--txt);background:rgba(255,255,255,.03)}
nav a.on{color:var(--txt);border-bottom-color:var(--accent);background:rgba(91,140,255,.10)}

main{position:relative;z-index:1;max-width:1180px;margin:0 auto;padding:22px 20px 60px}
.head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px}
.head h2{margin:0;font-size:17px;font-weight:650;letter-spacing:-.2px}
.head p{margin:3px 0 0;font-size:13px;color:var(--dim)}
.stats{display:flex;gap:8px;flex-wrap:wrap}
.stat{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--dim);
  background:var(--card);border:1px solid var(--line);border-radius:999px;padding:6px 12px}

.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(272px,1fr))}
.card{position:relative;display:flex;flex-direction:column;background:linear-gradient(180deg,var(--card),var(--card2));
  border:1px solid var(--line);border-radius:var(--r);padding:16px 16px 14px;
  transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease}
.card:hover{transform:translateY(-2px);border-color:var(--line2);box-shadow:0 12px 28px rgba(0,0,0,.34)}
.card:active{transform:translateY(0)}
.ctop{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.cname{display:flex;align-items:center;gap:9px;min-width:0}
.cname .cic{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;
  background:rgba(91,140,255,.12);color:#BBD0FF;flex:0 0 auto}
.cname h3{margin:0;font-size:15px;font-weight:650;letter-spacing:-.1px;line-height:1.3;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pill{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;
  padding:4px 9px;border-radius:999px;white-space:nowrap;border:1px solid transparent}
.pill .dt{width:6px;height:6px;border-radius:50%;background:currentColor}
.pill.ok{color:var(--ok);background:var(--okbg);border-color:rgba(47,215,123,.28)}
.pill.wait{color:var(--wait);background:var(--waitbg);border-color:rgba(245,194,75,.28)}
.pill.bad{color:var(--bad);background:var(--badbg);border-color:rgba(255,107,107,.28)}
.pill.unk{color:var(--dim);background:rgba(147,163,189,.10);border-color:rgba(147,163,189,.22)}
.meta{margin:10px 0 0;font-size:12.5px;color:var(--dim);line-height:1.5;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;
  padding-top:12px;border-top:1px solid var(--line)}
.foot .time{font-size:11.5px;color:var(--dim2)}
.go{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#C7D8FF;
  text-decoration:none;padding:7px 11px;border-radius:10px;background:rgba(91,140,255,.12);
  border:1px solid rgba(91,140,255,.24);transition:background .16s,transform .16s}
.go:hover{background:rgba(91,140,255,.2);transform:translateX(1px)}
.go .ic{width:15px;height:15px}
.nolink{font-size:12px;color:var(--dim2);padding:7px 11px;border-radius:10px;border:1px dashed var(--line2)}
.btn{display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:#C7D8FF;
  padding:8px 12px;border-radius:10px;background:rgba(91,140,255,.12);border:1px solid rgba(91,140,255,.24);
  cursor:pointer;font-family:inherit;transition:background .16s}
.btn:hover{background:rgba(91,140,255,.2)}
.btn[disabled]{opacity:.55;cursor:default}
.btn.ghost{background:transparent;border-color:var(--line2);color:var(--dim)}
.kv{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}
.kv .card{padding:14px}
.kv .k{font-size:12px;color:var(--dim2);margin-bottom:4px;word-break:break-all}
.kv .v{font-size:14px;word-break:break-word}
.ask{display:flex;gap:10px;margin-bottom:16px}
.ask input{flex:1;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--txt);font:inherit}
.ans{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:16px;font-size:14.5px;white-space:pre-wrap}

.note{color:var(--dim);font-size:13px;margin:0 0 14px}
.empty{background:var(--card);border:1px dashed var(--line2);border-radius:var(--r);
  padding:26px;text-align:center;color:var(--dim);font-size:13.5px}
.err{display:flex;gap:10px;align-items:flex-start;background:rgba(255,107,107,.07);
  border:1px solid rgba(255,107,107,.34);border-radius:var(--r);padding:14px 16px;color:#FFD9D9;font-size:13.5px}
.err .ic{color:var(--bad);margin-top:1px}
.search{position:relative;max-width:420px;margin-bottom:16px}
.search .ic{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--dim2)}
.search input{width:100%;padding:11px 13px 11px 38px;border-radius:12px;border:1px solid var(--line);
  background:var(--card);color:var(--txt);font:inherit;outline:none;transition:border-color .16s}
.search input:focus{border-color:var(--accent)}
.skel{height:96px;border-radius:var(--r);background:linear-gradient(90deg,var(--card),var(--card2),var(--card));
  background-size:200% 100%;animation:sh 1.1s linear infinite;border:1px solid var(--line)}
@keyframes sh{0%{background-position:0 0}100%{background-position:-200% 0}}
.view{animation:in .18s ease-out both}
@keyframes in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.view{animation:none}.card{transition:none}}
@media (max-width:520px){.hwrap,main{padding-left:14px;padding-right:14px}.brand h1{font-size:17px}}
`;

const JS = `
const $ = (s, r) => (r || document).querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICO = window.__ICO;
const LABEL = { ok: 'chalu', wait: 'rukha', bad: 'band' };
const cls = (s) => LABEL[s] ? s : 'unk';
const pill = (s) => '<span class="pill ' + cls(s) + '"><span class="dt"></span>' + (LABEL[s] || 'pata nahi') + '</span>';
const when = (ts) => { try { return new Date(ts).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
const clean = (v) => (v === 0 || v === '0' || v === null || v === undefined || v === '' ? '' : v);

async function api(path) {
  const r = await fetch(path, { credentials: 'include' });
  if (r.status === 401) throw new Error('login');
  if (!r.ok) throw new Error('http ' + r.status);
  return r.json();
}
const skel = (n) => '<div class="grid">' + Array(n || 6).fill('<div class="skel"></div>').join('') + '</div>';
function fail(box, e) {
  const msg = e && e.message === 'login' ? 'Login khatam ho gaya - dobara login karo.'
    : 'Data nahi aaya (' + ((e && e.message) || 'error') + '). Ye jhooth nahi bolunga.';
  box.innerHTML = '<div class="err">' + ICO('alert') + '<div>' + esc(msg) + '</div></div>';
}
const head = (title, sub, extra) =>
  '<div class="head"><div><h2>' + esc(title) + '</h2><p>' + esc(sub) + '</p></div>' + (extra || '') + '</div>';

function card(o) {
  const icon = o.icon || 'grid';
  const bits = [];
  if (clean(o.line1)) bits.push(esc(o.line1));
  if (clean(o.http)) bits.push('http ' + esc(o.http));
  if (clean(o.ms)) bits.push(esc(o.ms) + ' ms');
  const meta = bits.length ? bits.join(' · ') : '';
  return '<article class="card">' +
    '<div class="ctop"><div class="cname"><span class="cic">' + ICO(icon) + '</span><h3>' + esc(o.name || '(benaam)') + '</h3></div>' +
    (o.state === false ? '' : pill(o.state)) + '</div>' +
    (meta ? '<p class="meta">' + meta + '</p>' : '') +
    (o.note ? '<p class="meta">' + esc(o.note) + '</p>' : '') +
    '<div class="foot"><span class="time">' + esc(o.time || '') + '</span>' +
    (o.url
      ? '<a class="go" href="' + esc(o.url) + '" target="_blank" rel="noopener">kholo ' + ICO('arrow') + '</a>'
      : (o.action || '<span class="nolink">link nahi</span>')) +
    '</div></article>';
}

function launcher(box) {
  box.innerHTML = head('Launcher', 'har tile ka asli status - http check se') + '<div id="lg">' + skel(6) + '</div>';
  api('/api/launcher').then(j => {
    const items = j.items || [];
    const c = j.states || {};
    const stats = '<div class="stats">' +
      '<span class="stat">kul ' + items.length + '</span>' +
      '<span class="stat"><span class="pill ok" style="padding:0;background:none;border:0"><span class="dt"></span></span>' + (c.ok || 0) + ' chalu</span>' +
      '<span class="stat"><span class="pill wait" style="padding:0;background:none;border:0"><span class="dt"></span></span>' + (c.wait || 0) + ' rukha</span>' +
      '<span class="stat"><span class="pill bad" style="padding:0;background:none;border:0"><span class="dt"></span></span>' + (c.bad || 0) + ' band</span></div>';
    box.innerHTML = head('Launcher', 'har tile ka asli status - http check se', stats) +
      '<div class="grid" id="lg">' + items.map(i => card({
        name: i.name, state: i.state, http: i.http, ms: i.ms, url: i.url, note: i.note,
        icon: i.cat === 'Games' ? 'game' : i.cat === 'Channels' ? 'channel' : i.lock ? 'lock' : 'site',
        line1: i.cat
      })).join('') + '</div>';
    if (!items.length) $('#lg').outerHTML = '<div class="empty">Koi tile nahi.</div>';
  }).catch(e => fail(box, e));
}

function works(box) {
  box.innerHTML = head('Works', 'runtime list - har card par asli check ka waqt') + '<div id="wg">' + skel(6) + '</div>';
  api('/api/works').then(j => {
    const w = j.works || [];
    box.innerHTML = head('Works', 'runtime list - har card par asli check ka waqt') +
      '<div class="grid" id="wg">' + w.map(x => card({
        name: x.name, state: x.state, http: x.http, ms: x.ms, url: x.url, note: x.note,
        icon: /game/i.test(x.kind || '') ? 'game' : /app|apk/i.test(x.kind || '') ? 'app' : 'site',
        line1: x.kind, time: x.checkedAt ? 'check: ' + when(x.checkedAt) : ''
      })).join('') + '</div>';
    if (!w.length) $('#wg').outerHTML = '<div class="empty">Koi kaam nahi.</div>';
  }).catch(e => fail(box, e));
}

function store(box) {
  box.innerHTML = head('Store', 'apps ki list - APK feed se') + '<div id="sg">' + skel(4) + '</div>';
  api('/api/store/apps').then(j => {
    const apps = j.apps || j.items || [];
    box.innerHTML = head('Store', 'apps ki list - APK feed se') +
      '<div class="grid" id="sg">' + apps.map(a => card({
        name: a.name || a.id, state: 'ok', icon: 'app',
        line1: [clean(a.version) || clean(a.versionName), clean(a.size) ? Math.round(a.size / 1048576) + ' MB' : ''].filter(Boolean).join(' · '),
        note: a.note, url: a.url || a.apk
      })).join('') + '</div>';
    if (!apps.length) $('#sg').outerHTML = '<div class="empty">Store me abhi kuch nahi.</div>';
  }).catch(e => fail(box, e));
}

function tools(box) {
  box.innerHTML = head('Tools', 'sab tools - naam se search') +
    '<div class="search">' + ICO('search') + '<input id="tq" placeholder="search..." autocomplete="off"></div><div id="tg">' + skel(6) + '</div>';
  let all = [];
  const draw = (q) => {
    const s = String(q || '').toLowerCase();
    const list = all.filter(t => !s || String(t.name || t.id || '').toLowerCase().includes(s));
    $('#tg').innerHTML = '<div class="grid">' + list.slice(0, 200).map(t => card({
      name: t.name || t.id, state: 'ok', icon: 'tool', line1: t.cat || t.kind, note: t.note, url: t.url
    })).join('') + '</div>';
    if (!list.length) $('#tg').innerHTML = '<div class="empty">Kuch nahi mila.</div>';
  };
  api('/api/tools').then(j => {
    all = j.items || j.tools || [];
    $('#tq').addEventListener('input', e => draw(e.target.value));
    draw('');
  }).catch(e => fail(box, e));
}


function automations(box) {
  box.innerHTML = head('Automations', 'roz ke kaam - aakhri run ka asli natija') + '<div id="ag">' + skel(4) + '</div>';
  const draw = () => api('/api/automations').then(j => {
    const list = j.automations || [];
    $('#ag').innerHTML = '<div class="grid">' + list.map(a => {
      const st = a.last ? (a.last.status === 'ok' ? 'ok' : 'bad') : 'unk';
      const t = a.last && a.last.ts ? when(a.last.ts) : '';
      return '<article class="card"><div class="ctop"><div class="cname"><span class="cic">' + ICO('check') + '</span><h3>' + esc(a.name) + '</h3></div>' + pill(st) + '</div>' +
        (a.note ? '<p class="meta">' + esc(a.note) + '</p>' : '') +
        (a.last && a.last.result ? '<p class="meta">' + esc(String(a.last.result).slice(0, 140)) + '</p>' : '') +
        '<div class="foot"><span class="time">' + esc(t ? 'last: ' + t : 'kabhi nahi chala') + '</span>' +
        '<button class="btn" data-run="' + esc(a.id) + '">chalao</button></div></article>';
    }).join('') + '</div>';
    if (!list.length) $('#ag').innerHTML = '<div class="empty">Koi automation nahi.</div>';
    box.querySelectorAll('[data-run]').forEach(b => b.addEventListener('click', () => {
      const id = b.getAttribute('data-run');
      confirmSheet('Automation chalao?', 'Ye abhi chal kar apna kaam karega.', () => {
        b.disabled = true; b.textContent = 'chal raha...';
        fetch('/api/automations/run', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) })
          .then(r => r.json()).then(j => { toast(j && j.ok ? 'Chal gaya.' : 'Nahi chala - jawab dekho.'); draw(); })
          .catch(() => { toast('Nahi chala.'); b.disabled = false; b.textContent = 'chalao'; });
      });
    }));
  }).catch(e => fail(box, e));
  draw();
}

function settings(box) {
  box.innerHTML = head('Settings', 'server-side settings - jo yahan bachaoge wahi rahega') + '<div id="sg">' + skel(4) + '</div>';
  api('/api/settings').then(j => {
    const o = j.settings || {};
    const keys = Object.keys(o);
    box.innerHTML = head('Settings', 'server-side settings - jo yahan bachaoge wahi rahega') +
      (keys.length ? '<div class="kv">' + keys.map(k =>
        '<div class="card"><div class="k">' + esc(k) + '</div>' +
        '<input class="v" data-k="' + esc(k) + '" value="' + esc(o[k]) + '" style="width:100%;background:transparent;border:0;color:inherit;font:inherit;outline:none">' +
        '</div>').join('') + '</div><div style="margin-top:14px"><button class="btn" id="ssave">sab save karo</button></div>'
        : '<div class="empty">Koi setting save nahi hai.</div>');
    const save = $('#ssave');
    if (save) save.addEventListener('click', () => {
      const rows = Array.from(box.querySelectorAll('input[data-k]'));
      save.disabled = true;
      Promise.all(rows.map(i => fetch('/api/settings', {
        method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ k: i.getAttribute('data-k'), v: i.value })
      }).then(r => r.ok))).then(ok => {
        save.disabled = false;
        toast(ok.every(Boolean) ? 'Save ho gaya.' : 'Kuch save nahi hue.');
      }).catch(() => { save.disabled = false; toast('Save nahi hua.'); });
    });
  }).catch(e => fail(box, e));
}

function master(box) {
  box.innerHTML = head('Master', 'poora master data - counts, works, agents') + '<div id="mg">' + skel(3) + '</div>';
  api('/api/master').then(j => {
    const c = j.counts || {};
    const stats = '<div class="stats">' + Object.keys(c).map(k => '<span class="stat">' + esc(k) + ': ' + esc(c[k]) + '</span>').join('') + '</div>';
    const works = (j.works || []).slice(0, 60);
    box.innerHTML = head('Master', 'poora master data - counts, works, agents', stats) +
      '<div class="grid">' + works.map(w => card({
        name: w.name || w.id, state: w.state || false, icon: 'grid',
        line1: w.kind || w.cat, note: w.note || w.desc, url: w.url
      })).join('') + '</div>';
    if (!works.length) $('#mg').innerHTML = '<div class="empty">Master me kuch nahi.</div>';
  }).catch(e => fail(box, e));
}

function library(box) {
  box.innerHTML = head('Library', 'kitabein - naam se search') +
    '<div class="search">' + ICO('search') + '<input id="lq" placeholder="kitaab ya musannif..." autocomplete="off"></div><div id="lg">' + skel(6) + '</div>';
  const draw = (q) => api('/api/library?limit=40' + (q ? '&q=' + encodeURIComponent(q) : '')).then(j => {
    const books = j.books || j.items || j.results || [];
    $('#lg').innerHTML = '<div class="grid">' + books.map(b => card({
      name: b.title || b.name, state: false, icon: 'box',
      line1: b.author || b.musannif, note: b.cat || b.category, url: b.url || b.link
    })).join('') + '</div>';
    if (!books.length) $('#lg').innerHTML = '<div class="empty">Kuch nahi mila.</div>';
  }).catch(e => fail(box, e));
  draw('');
  let t = null;
  $('#lq').addEventListener('input', e => { clearTimeout(t); const v = e.target.value; t = setTimeout(() => draw(v), 350); });
}

function ask(box) {
  box.innerHTML = head('Ask', 'sawaal poochho - jawab data se aata hai') +
    '<div class="ask"><input id="aq" placeholder="jaise: zama city ka status" autocomplete="off"><button class="btn" id="ab">poochho</button></div>' +
    '<div id="aa"></div>';
  const go = () => {
    const q = $('#aq').value.trim();
    if (!q) return;
    $('#aa').innerHTML = '<div class="ans">jawab aa raha hai...</div>';
    fetch('/api/ask', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q }) })
      .then(r => r.json()).then(j => {
        const txt = j.answer || j.reply || j.text || (j.ok ? JSON.stringify(j) : 'Jawab nahi aaya.');
        $('#aa').innerHTML = '<div class="ans">' + esc(txt) + '</div>';
      }).catch(() => { $('#aa').innerHTML = '<div class="err">' + ICO('alert') + '<div>Jawab nahi aaya. Ye jhooth nahi bolunga.</div></div>'; });
  };
  $('#ab').addEventListener('click', go);
  $('#aq').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
}

function repos(box) {
  box.innerHTML = head('Repos', 'GitHub ke saare repo - note code se') + '<div id="rg">' + skel(6) + '</div>';
  api('/api/repos').then(j => {
    const rs = j.repos || [];
    box.innerHTML = head('Repos', 'GitHub ke saare repo - note code se',
      '<div class="stats"><span class="stat">' + rs.length + ' repo</span>' + (j.synced_at ? '<span class="stat">sync: ' + esc(when(j.synced_at)) + '</span>' : '') + '</div>') +
      '<div class="grid">' + rs.map(r => card({
        name: r.name, state: 'ok', icon: 'app', line1: r.lang + (r.private ? ' · private' : ''),
        note: r.what || r.desc, url: r.html_url, time: r.pushed_at ? 'push: ' + when(r.pushed_at) : ''
      })).join('') + '</div>';
    if (!rs.length) $('#rg').innerHTML = '<div class="empty">Koi repo nahi.</div>';
  }).catch(e => fail(box, e));
}

function confirmSheet(title, body, onYes) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);display:grid;place-items:center;z-index:99;padding:20px';
  d.innerHTML = '<div style="max-width:360px;width:100%;background:var(--card2);border:1px solid var(--line2);border-radius:16px;padding:18px">' +
    '<h3 style="margin:0 0 6px;font-size:16px">' + esc(title) + '</h3>' +
    '<p style="margin:0 0 16px;color:var(--dim);font-size:13.5px">' + esc(body) + '</p>' +
    '<div style="display:flex;gap:10px;justify-content:flex-end"><button class="btn ghost" data-no>ruko</button><button class="btn" data-yes>haan</button></div></div>';
  d.addEventListener('click', e => {
    if (e.target === d || e.target.hasAttribute('data-no')) d.remove();
    if (e.target.hasAttribute('data-yes')) { d.remove(); if (onYes) onYes(); }
  });
  document.body.appendChild(d);
}

function toast(msg) {
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--card2);border:1px solid var(--line2);color:var(--txt);padding:10px 16px;border-radius:12px;font-size:13.5px;z-index:120';
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

const ROUTES = { launcher, works, store, tools, automations, settings, master, library, ask, repos };
const TABS = [['launcher','home','Launcher'],['works','grid','Works'],['store','box','Store'],['tools','tool','Tools'],['automations','check','Automations'],['settings','link','Settings'],['master','lock','Master'],['library','box','Library'],['ask','search','Ask'],['repos','app','Repos']];
function route() {
  const name = (location.hash || '#launcher').slice(1);
  const fn = ROUTES[name] || launcher;
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + name));
  const box = $('#view');
  box.classList.remove('view');
  void box.offsetWidth;
  box.classList.add('view');
  fn(box);
}
$('#tabs').innerHTML = TABS.map(([id, ic, label]) => '<a href="#' + id + '">' + ICO(ic) + label + '</a>').join('');
window.addEventListener('hashchange', route);
route();
`;

const HTML = `<!DOCTYPE html>
<html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#060B14"><title>Zama Core</title>
<style>${CSS}</style></head>
<body>
<header><div class="hwrap">
  <div class="brand"><div class="mark">Z</div><div><h1>Zama Core</h1><p>sab kaam ek jagah</p></div></div>
  <nav id="tabs"></nav>
</div></header>
<main id="view"></main>
<script>
window.__PATHS=${JSON.stringify(ICONS)};
window.__ICO=function(n,c){return '<svg class="ic '+(c||'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(window.__PATHS[n]||window.__PATHS.grid)+'</svg>'};
${JS}</script>
</body></html>`;

module.exports = { html: HTML, icons: ICONS };
