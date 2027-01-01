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
  loop: '<path d="M20 11a8 8 0 0 0-13.7-5.3L3 9"/><path d="M3 4.5V9h4.5"/><path d="M4 13a8 8 0 0 0 13.7 5.3L21 15"/><path d="M21 19.5V15h-4.5"/>',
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
html,body{margin:0;max-width:100%;overflow-x:hidden;background:var(--bg);color:var(--txt);
  font:15px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Devanagari","Noto Nastaliq Urdu","Nirmala UI","Mangal",sans-serif;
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
[dir="rtl"] .go .ic{transform:scaleX(-1)}
[dir="rtl"] .foot{flex-direction:row-reverse}
[dir="rtl"] .ctop{flex-direction:row-reverse}
[dir="rtl"] nav a{flex-direction:column}
.nolink{font-size:12px;color:var(--dim2);padding:7px 11px;border-radius:10px;border:1px dashed var(--line2)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;font-size:13px;font-weight:600;color:#C7D8FF;
  padding:9px 14px;line-height:1.35;min-width:76px;border-radius:10px;background:rgba(91,140,255,.12);border:1px solid rgba(91,140,255,.24);
  cursor:pointer;font-family:inherit;transition:background .16s}
.btn:hover{background:rgba(91,140,255,.2)}
.btn[disabled]{opacity:.55;cursor:default}
.btn.ghost{background:transparent;border-color:var(--line2);color:var(--dim)}
.kv{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}
.kv .card{padding:14px}
.kv .k{font-size:12px;color:var(--dim2);margin-bottom:4px;word-break:break-all}
.kv .v{font-size:13.5px;word-break:break-all;overflow-x:auto;white-space:nowrap;text-overflow:clip}
.kv input.v:focus{white-space:normal;word-break:break-all}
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
/* Phone (360px tak): brand upar fixed, tabs neeche fixed bar me, cards ek column, 44px touch targets */
@media (max-width:640px){
  .hwrap{padding:10px 14px 8px}
  /* header par backdrop-filter hataana zaroori hai: wo fixed children ke liye containing block
     ban jaata hai, aur tab bar page ke neeche ke bajaye header ke neeche chipak jaata tha. */
  header{position:sticky;top:0;left:0;right:0;z-index:20;background:rgba(6,11,20,.96);backdrop-filter:none;-webkit-backdrop-filter:none}
  .brand p{display:none}
  .brand h1{font-size:16px}
  .mark{width:32px;height:32px;border-radius:10px;font-size:16px}
  nav{position:fixed;left:0;right:0;bottom:0;z-index:21;margin:0;
    padding:6px 8px calc(6px + env(safe-area-inset-bottom));gap:4px;overflow-x:auto;overflow-y:hidden;
    background:rgba(8,14,24,.97);backdrop-filter:blur(14px);border-top:1px solid var(--line);
    -webkit-overflow-scrolling:touch}
  nav a{flex:0 0 auto;min-width:64px;min-height:48px;flex-direction:column;gap:3px;justify-content:center;
    border-radius:12px;border-bottom:0;font-size:11px;line-height:1.3;letter-spacing:-.2px;padding:6px 8px;text-align:center;white-space:nowrap}
  nav a.on{background:rgba(91,140,255,.16);color:#DCE7FF}
  nav a .ic{width:20px;height:20px}
  main{padding:18px 14px calc(84px + env(safe-area-inset-bottom))}
  .grid{grid-template-columns:1fr}
  .card{padding:14px}
  .head h2{font-size:16px}
  .stat{padding:6px 10px;font-size:12px}
  .go,.btn,.nolink{min-height:44px;display:inline-flex;align-items:center}
  .ask{flex-direction:column}
  .ask .btn{width:100%;justify-content:center}
  .search{max-width:none}
  input{font-size:16px}
  .kv input.v{font-size:12.5px;letter-spacing:-.1px}
}
`;

const JS = `
const $ = (s, r) => (r || document).querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICO = window.__ICO;
const LABEL = { get ok(){return t('ok')}, get wait(){return t('wait')}, get bad(){return t('bad')} };
const cls = (s) => LABEL[s] ? s : 'unk';
const pill = (s) => '<span class="pill ' + cls(s) + '"><span class="dt"></span>' + (LABEL[s] || t('unk')) + '</span>';
const LOCALE = () => (LANG === 'ur' ? 'ur-PK' : LANG === 'en' ? 'en-IN' : 'hi-IN');
const when = (ts) => { try { return new Date(ts).toLocaleString(LOCALE(), { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
const clean = (v) => (v === 0 || v === '0' || v === null || v === undefined || v === '' ? '' : v);

async function api(path) {
  // Vercel par /api/* sirf kuch paths ke liye rewrite hai; baaki /r/* se api/app tak pahunchte hain
  // (server.js: '/r/x' -> '/api/x'). Is liye sab calls /r/ se jaati hain.
  const u = path.indexOf('/api/') === 0 ? ('/r/' + path.slice(5)) : path;
  const r = await fetch(u, { credentials: 'include' });
  if (r.status === 401) throw new Error('login');
  if (!r.ok) throw new Error('http ' + r.status);
  return r.json();
}
const skel = (n) => '<div class="grid">' + Array(n || 6).fill('<div class="skel"></div>').join('') + '</div>';
function fail(box, e) {
  const msg = e && e.message === 'login' ? t('login_lost')
    : t('no_data') + ' (' + ((e && e.message) || 'error') + '). ' + t('truth');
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
      ? '<a class="go" href="' + esc(o.url) + '" target="_blank" rel="noopener">' + t('open') + ' ' + ICO('arrow') + '</a>'
      : (o.action || '<span class="nolink">' + t('nolink') + '</span>')) +
    '</div></article>';
}

function launcher(box) {
  box.innerHTML = head(t('launcher'), t('sub_launcher')) + '<div id="lg">' + skel(6) + '</div>';
  api('/api/launcher').then(j => {
    const items = j.items || [];
    const c = j.states || {};
    const stats = '<div class="stats">' +
      '<span class="stat">' + t('total') + ' ' + items.length + '</span>' +
      '<span class="stat"><span class="dt ok" style="background:var(--ok)"></span>' + (c.ok || 0) + ' ' + t('ok') + '</span>' +
      '<span class="stat"><span class="dt ok" style="background:var(--wait)"></span>' + (c.wait || 0) + ' ' + t('wait') + '</span>' +
      '<span class="stat"><span class="dt ok" style="background:var(--bad)"></span>' + (c.bad || 0) + ' ' + t('bad') + '</span></div>';
    box.innerHTML = head(t('launcher'), t('sub_launcher'), stats) +
      '<div class="grid" id="lg">' + items.map(i => card({
        name: i.name, state: i.state, http: i.http, ms: i.ms, url: i.url, note: i.note,
        icon: i.cat === 'Games' ? 'game' : i.cat === 'Channels' ? 'channel' : i.lock ? 'lock' : 'site',
        line1: i.cat
      })).join('') + '</div>';
    if (!items.length) $('#lg').outerHTML = '<div class="empty">' + t('empty_tiles') + '</div>';
  }).catch(e => fail(box, e));
}

function works(box) {
  box.innerHTML = head(t('works'), t('sub_works')) + '<div id="wg">' + skel(6) + '</div>';
  api('/api/works').then(j => {
    const w = j.works || [];
    box.innerHTML = head(t('works'), t('sub_works')) +
      '<div class="grid" id="wg">' + w.map(x => card({
        name: x.name, state: x.state, http: x.http, ms: x.ms, url: x.url, note: x.note,
        icon: /game/i.test(x.kind || '') ? 'game' : /app|apk/i.test(x.kind || '') ? 'app' : 'site',
        line1: x.kind, time: x.checkedAt ? t('check') + ' ' + when(x.checkedAt) : ''
      })).join('') + '</div>';
    if (!w.length) $('#wg').outerHTML = '<div class="empty">' + t('empty_works') + '</div>';
  }).catch(e => fail(box, e));
}

function store(box) {
  box.innerHTML = head(t('store'), t('sub_store')) + '<div id="sg">' + skel(4) + '</div>';
  api('/api/store/apps').then(j => {
    const apps = j.apps || j.items || [];
    box.innerHTML = head(t('store'), t('sub_store')) +
      '<div class="grid" id="sg">' + apps.map(a => card({
        name: a.name || a.id, state: 'ok', icon: 'app',
        line1: [clean(a.version) || clean(a.versionName), clean(a.size) ? Math.round(a.size / 1048576) + ' MB' : ''].filter(Boolean).join(' · '),
        note: a.note, url: a.url || a.apk
      })).join('') + '</div>';
    if (!apps.length) $('#sg').outerHTML = '<div class="empty">' + t('empty_store') + '</div>';
  }).catch(e => fail(box, e));
}

function tools(box) {
  box.innerHTML = head(t('tools'), t('sub_tools')) +
    '<div class="search">' + ICO('search') + '<input id="tq" placeholder="search..." autocomplete="off"></div><div id="tg">' + skel(6) + '</div>';
  let all = [];
  const draw = (q) => {
    const s = String(q || '').toLowerCase();
    const list = all.filter(t => !s || String(t.name || t.id || '').toLowerCase().includes(s));
    $('#tg').innerHTML = '<div class="grid">' + list.slice(0, 200).map(t => card({
      name: t.name || t.id, state: 'ok', icon: 'tool', line1: t.cat || t.kind, note: t.note, url: t.url
    })).join('') + '</div>';
    if (!list.length) $('#tg').innerHTML = '<div class="empty">' + t('empty_tools') + '</div>';
  };
  api('/api/tools').then(j => {
    all = j.items || j.tools || [];
    $('#tq').addEventListener('input', e => draw(e.target.value));
    draw('');
  }).catch(e => fail(box, e));
}


function automations(box) {
  box.innerHTML = head(t('automations'), t('sub_auto')) + '<div id="ag">' + skel(4) + '</div>';
  const draw = () => api('/api/automations').then(j => {
    const list = j.automations || [];
    $('#ag').innerHTML = '<div class="grid">' + list.map(a => {
      const st = a.last ? (a.last.status === 'ok' ? 'ok' : 'bad') : 'unk';
      const lastTs = a.last && a.last.ts ? when(a.last.ts) : '';
      return '<article class="card"><div class="ctop"><div class="cname"><span class="cic">' + ICO('loop') + '</span><h3>' + esc(a.name) + '</h3></div>' + pill(st) + '</div>' +
        (a.note ? '<p class="meta">' + esc(a.note) + '</p>' : '') +
        (a.last && (a.last.summary || a.last.result) ? '<p class="meta">' + esc(String(a.last.summary || a.last.result).slice(0, 160)) + '</p>' : '') +
        '<div class="foot"><span class="time">' + esc(lastTs ? t('last') + ' ' + lastTs : t('never')) + '</span>' +
        '<button class="btn" data-run="' + esc(a.id) + '">'+t('run')+'</button></div></article>';
    }).join('') + '</div>';
    if (!list.length) $('#ag').innerHTML = '<div class="empty">' + t('empty_auto') + '</div>';
    box.querySelectorAll('[data-run]').forEach(b => b.addEventListener('click', () => {
      const id = b.getAttribute('data-run');
      confirmSheet(t('confirm_run_t'), t('confirm_run_b'), () => {
        b.disabled = true; b.textContent = 'chal raha...';
        fetch('/api/automations/run', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) })
          .then(r => r.json()).then(j => { toast(j && j.ok ? t('ran_ok') : t('ran_fail')); draw(); })
          .catch(() => { toast(t('ran_fail')); b.disabled = false; b.textContent = t('run'); });
      });
    }));
  }).catch(e => fail(box, e));
  draw();
}

function settings(box) {
  box.innerHTML = head(t('settings'), t('sub_set')) + '<div id="sg">' + skel(4) + '</div>';
  api('/api/settings').then(j => {
    const o = j.settings || {};
    const keys = Object.keys(o);
    box.innerHTML = head(t('settings'), t('sub_set')) +
      (keys.length ? '<div class="kv">' + keys.map(k =>
        '<div class="card"><div class="k">' + esc(fld(k)) + ' <span style="opacity:.55">(' + esc(k) + ')</span></div>' +
        '<input class="v" data-k="' + esc(k) + '" value="' + esc(o[k]) + '" title="' + esc(o[k]) + '" style="width:100%;background:transparent;border:0;color:inherit;font:inherit;outline:none">' +
        '</div>').join('') + '</div><div style="margin-top:14px"><button class="btn" id="ssave">' + t('save') + '</button></div>'
        : '<div class="empty">' + t('empty_settings') + '</div>');
    // bhasha ka control (hi / ur RTL / en) - Settings me, sabse upar
    const langBox = document.createElement('div');
    langBox.innerHTML = '<div class="head" style="margin:0 0 10px"><div><h2 style="font-size:15px">' + t('lang') + '</h2></div></div>' +
      '<div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">' +
      [['hi', 'हिन्दी'], ['ur', 'اردو'], ['en', 'English']].map(([code, label]) =>
        '<button class="btn' + (LANG === code ? '' : ' ghost') + '" data-lang="' + code + '" style="min-height:50px;min-width:100px;font-size:14.5px;line-height:2.1;padding:12px 18px">' + label + '</button>').join('') + '</div>';
    box.insertBefore(langBox, box.querySelector('.head').nextSibling);
    langBox.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.getAttribute('data-lang'))));

    const save = $('#ssave');
    if (save) save.addEventListener('click', () => {
      const rows = Array.from(box.querySelectorAll('input[data-k]'));
      save.disabled = true;
      Promise.all(rows.map(i => fetch('/api/settings', {
        method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ k: i.getAttribute('data-k'), v: i.value })
      }).then(r => r.ok))).then(ok => {
        save.disabled = false;
        toast(ok.every(Boolean) ? t('saved') : t('save_fail'));
      }).catch(() => { save.disabled = false; toast(t('save_fail')); });
    });
  }).catch(e => fail(box, e));
}

function master(box) {
  box.innerHTML = head(t('master'), t('sub_master')) + '<div id="mg">' + skel(3) + '</div>';
  api('/api/master').then(j => {
    const c = j.counts || {};
    const stats = '<div class="stats">' + Object.keys(c).map(k => '<span class="stat">' + esc(k) + ': ' + esc(c[k]) + '</span>').join('') + '</div>';
    const works = (j.works || []).slice(0, 60);
    box.innerHTML = head(t('master'), t('sub_master'), stats) +
      '<div class="grid">' + works.map(w => card({
        name: w.name || w.id, state: w.state || false, icon: 'grid',
        line1: w.kind || w.cat, note: w.note || w.desc, url: w.url
      })).join('') + '</div>';
    if (!works.length) $('#mg').innerHTML = '<div class="empty">' + t('empty_master') + '</div>';
  }).catch(e => fail(box, e));
}

function library(box) {
  box.innerHTML = head(t('library'), t('sub_lib')) +
    '<div class="search">' + ICO('search') + '<input id="lq" placeholder="' + t('lib_ph') + '" autocomplete="off"></div><div id="lg">' + skel(6) + '</div>';
  const draw = (q) => api('/api/library?limit=40' + (q ? '&q=' + encodeURIComponent(q) : '')).then(j => {
    const books = j.books || j.items || j.results || [];
    $('#lg').innerHTML = '<div class="grid">' + books.map(b => card({
      name: b.title || b.name, state: false, icon: 'box',
      line1: b.author || b.musannif, note: b.cat || b.category, url: b.url || b.link
    })).join('') + '</div>';
    if (!books.length) $('#lg').innerHTML = '<div class="empty">' + t('empty_tools') + '</div>';
  }).catch(e => fail(box, e));
  draw('');
  let t = null;
  $('#lq').addEventListener('input', e => { clearTimeout(t); const v = e.target.value; t = setTimeout(() => draw(v), 350); });
}

function ask(box) {
  box.innerHTML = head(t('ask'), t('sub_ask')) +
    '<div class="ask"><input id="aq" placeholder="' + t('ask_ph') + '" autocomplete="off"><button class="btn" id="ab">'+t('ask_btn')+'</button></div>' +
    '<div id="aa"></div>';
  const go = () => {
    const q = $('#aq').value.trim();
    if (!q) return;
    $('#aa').innerHTML = '<div class="ans">jawab aa raha hai...</div>';
    fetch('/api/ask', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q }) })
      .then(r => r.json()).then(j => {
        const txt = j.answer || j.reply || j.text || (j.ok ? JSON.stringify(j) : t('no_data'));
        $('#aa').innerHTML = '<div class="ans">' + esc(txt) + '</div>';
      }).catch(() => { $('#aa').innerHTML = '<div class="err">' + ICO('alert') + '<div>' + t('no_data') + '. ' + t('truth') + '</div></div>'; });
  };
  $('#ab').addEventListener('click', go);
  $('#aq').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
}

function repos(box) {
  box.innerHTML = head(t('repos'), t('sub_repos')) + '<div id="rg">' + skel(6) + '</div>';
  api('/api/repos').then(j => {
    const rs = j.repos || [];
    box.innerHTML = head(t('repos'), t('sub_repos'),
      '<div class="stats"><span class="stat">' + rs.length + ' ' + t('repo') + '</span>' + (j.synced_at ? '<span class="stat">sync: ' + esc(when(j.synced_at)) + '</span>' : '') + '</div>') +
      '<div class="grid">' + rs.map(r => card({
        name: r.name, state: 'ok', icon: 'app', line1: r.lang + (r.private ? ' · private' : ''),
        note: r.what || r.desc, url: r.html_url, time: r.pushed_at ? t('push') + ' ' + when(r.pushed_at) : ''
      })).join('') + '</div>';
    if (!rs.length) $('#rg').innerHTML = '<div class="empty">' + t('empty_repos') + '</div>';
  }).catch(e => fail(box, e));
}

function confirmSheet(title, body, onYes) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);display:grid;place-items:center;z-index:99;padding:20px';
  d.innerHTML = '<div style="max-width:360px;width:100%;background:var(--card2);border:1px solid var(--line2);border-radius:16px;padding:18px">' +
    '<h3 style="margin:0 0 6px;font-size:16px">' + esc(title) + '</h3>' +
    '<p style="margin:0 0 16px;color:var(--dim);font-size:13.5px">' + esc(body) + '</p>' +
    '<div style="display:flex;gap:10px;justify-content:flex-end"><button class="btn ghost" data-no>' + t('cancel') + '</button><button class="btn" data-yes>' + t('yes') + '</button></div></div>';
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


/* ---- bhasha: hi / ur (RTL) / en ---- */
const DICT = {
  hi: {
    launcher:'लॉन्चर', works:'काम', store:'स्टोर', tools:'टूल्स',
    automations:'ऑटोमेशन', settings:'सेटिंग्स', master:'मास्टर', library:'लाइब्रेरी',
    ask:'सवाल', repos:'रिपो', sub_launcher:'हर टाइल की असली हालत - http चेक से', sub_works:'रनटाइम सूची - हर कार्ड पर असली चेक का वक्त',
    sub_store:'ऐप्स की सूची - APK फीड से', sub_tools:'सारे टूल्स - नाम से खोज', sub_auto:'रोज़ के काम - आखिरी रन का असली नतीजा', sub_set:'सर्वर सेटिंग्स - जो यहां सेव करोगे वही रहेगा',
    sub_master:'पूरा मास्टर डेटा - गिनती, काम, एजेंट', sub_lib:'किताबें - नाम से खोज', sub_ask:'सवाल पूछो - जवाब डेटा से आता है', sub_repos:'गिटहब के सारे रिपो - कोड से नोट',
    open:'खोलो', nolink:'लिंक नहीं', run:'चलाओ', save:'सब सेव करो',
    search:'खोज...', ask_btn:'पूछो', ok:'चालू', wait:'रुका',
    bad:'बंद', unk:'पता नहीं', loading:'लोड हो रहा है...', no_data:'डेटा नहीं आया',
    no_net:'इंटरनेट नहीं है - पुराना डेटा दिखा रहे हैं', lang:'भाषा', refresh:'रीफ्रेश', total:'कुल',
    empty_tiles:'कोई टाइल नहीं।', empty_works:'कोई काम नहीं।', empty_store:'स्टोर में अभी कुछ नहीं।', empty_tools:'कुछ नहीं मिला।',
    empty_auto:'कोई ऑटोमेशन नहीं।', empty_settings:'कोई सेटिंग सेव नहीं है।', empty_master:'मास्टर में कुछ नहीं।', empty_repos:'कोई रिपो नहीं।',
    last:'आखिरी:', never:'कभी नहीं चला', check:'चेक:', push:'पुश:',
    sync:'सिंक:', asking:'जवाब आ रहा है...', login_lost:'लॉगिन खत्म हो गया - दोबारा लॉगिन करो।', truth:'मैं बना कर नहीं बोलूंगा।',
    ran_ok:'चल गया।', ran_fail:'नहीं चला - जवाब देखो।', saved:'सेव हो गया।', save_fail:'सेव नहीं हुआ।',
    confirm_run_t:'ऑटोमेशन चलाओ?', confirm_run_b:'ये अभी अपना काम करेगा।', cancel:'रुको', yes:'हाँ',
    ask_ph:'जैसे: zama city की हालत', lib_ph:'किताब या लेखक...', repo:'रिपो',
  },
  en: {
    launcher:'Launcher', works:'Works', store:'Store', tools:'Tools',
    automations:'Automations', settings:'Settings', master:'Master', library:'Library',
    ask:'Ask', repos:'Repos', sub_launcher:'real status of every tile - from the http check', sub_works:'runtime list - real check time on every card',
    sub_store:'app list - from the APK feed', sub_tools:'all tools - search by name', sub_auto:'daily jobs - real result of the last run', sub_set:'server-side settings - what you save here stays here',
    sub_master:'full master data - counts, works, agents', sub_lib:'books - search by name', sub_ask:'ask a question - the answer comes from the data', sub_repos:'all GitHub repos - notes from the code',
    open:'open', nolink:'no link', run:'run', save:'save all',
    search:'search...', ask_btn:'ask', ok:'running', wait:'waiting',
    bad:'down', unk:'unknown', loading:'loading...', no_data:'No data',
    no_net:'no internet - showing the old data', lang:'language', refresh:'refresh', total:'total',
    empty_tiles:'No tiles.', empty_works:'No works.', empty_store:'Nothing in the store yet.', empty_tools:'Nothing found.',
    empty_auto:'No automations.', empty_settings:'No settings saved.', empty_master:'Nothing in master.', empty_repos:'No repos.',
    last:'last:', never:'never run', check:'check:', push:'push:',
    sync:'sync:', asking:'getting the answer...', login_lost:'Session ended - log in again.', truth:'I will not make it up.',
    ran_ok:'Ran fine.', ran_fail:'Did not run - see the answer.', saved:'Saved.', save_fail:'Not saved.',
    confirm_run_t:'Run this automation?', confirm_run_b:'It will do its work now.', cancel:'cancel', yes:'yes',
    ask_ph:'e.g. status of zama city', lib_ph:'book or author...', repo:'repos',
  },
  ur: {
    launcher:'لانچر', works:'کام', store:'اسٹور', tools:'ٹولز',
    automations:'آٹومیشن', settings:'سیٹنگز', master:'ماسٹر', library:'لائبریری',
    ask:'سوال', repos:'ریپو', sub_launcher:'ہر ٹائل کی اصل حالت - http چیک سے', sub_works:'رن ٹائم فہرست - ہر کارڈ پر اصل چیک کا وقت',
    sub_store:'ایپس کی فہرست - APK فیڈ سے', sub_tools:'سب ٹولز - نام سے تلاش', sub_auto:'روز کے کام - آخری رن کا اصل نتیجہ', sub_set:'سرور سیٹنگز - جو یہاں محفوظ ہو وہی رہے گا',
    sub_master:'پورا ماسٹر ڈیٹا - گنتی، کام، ایجنٹس', sub_lib:'کتابیں - نام سے تلاش', sub_ask:'سوال پوچھیں - جواب ڈیٹا سے آتا ہے', sub_repos:'گٹ ہب کے سب ریپو - کوڈ سے نوٹ',
    open:'کھولو', nolink:'لنک نہیں', run:'چلاؤ', save:'سب محفوظ کرو',
    search:'تلاش...', ask_btn:'پوچھو', ok:'چالو', wait:'رکا',
    bad:'بند', unk:'پتہ نہیں', loading:'لوڈ ہو رہا ہے...', no_data:'ڈیٹا نہیں آیا',
    no_net:'انٹرنیٹ نہیں ہے - پرانا ڈیٹا دکھا رہے ہیں', lang:'زبان', refresh:'ریفریش', total:'کل',
    empty_tiles:'کوئی ٹائل نہیں۔', empty_works:'کوئی کام نہیں۔', empty_store:'اسٹور میں ابھی کچھ نہیں۔', empty_tools:'کچھ نہیں ملا۔',
    empty_auto:'کوئی آٹومیشن نہیں۔', empty_settings:'کوئی سیٹنگ محفوظ نہیں۔', empty_master:'ماسٹر میں کچھ نہیں۔', empty_repos:'کوئی ریپو نہیں۔',
    last:'آخری:', never:'کبھی نہیں چلا', check:'چیک:', push:'پش:',
    sync:'سنک:', asking:'جواب آ رہا ہے...', login_lost:'سیشن ختم ہو گیا - دوبارہ لاگ ان کریں۔', truth:'میں بنا کر نہیں بتاؤں گا۔',
    ran_ok:'چل گیا۔', ran_fail:'نہیں چلا - جواب دیکھیں۔', saved:'محفوظ ہو گیا۔', save_fail:'محفوظ نہیں ہوا۔',
    confirm_run_t:'آٹومیشن چلائیں؟', confirm_run_b:'یہ ابھی اپنا کام کرے گا۔', cancel:'رکو', yes:'ہاں',
    ask_ph:'جیسے: زاما سٹی کی حالت', lib_ph:'کتاب یا مصنف...', repo:'ریپو',
  },
};
let LANG = (localStorage.getItem('zlang') || 'hi');
if (!DICT[LANG]) LANG = 'hi';
const t = (k) => (DICT[LANG] && DICT[LANG][k]) || DICT.hi[k] || k;
const NAV_SHORT = { automations: { hi:'ऑटो', en:'Auto', ur:'آٹو' }, settings: { hi:'सेटिंग', en:'Set', ur:'سیٹنگ' } };
const navLabel = (id) => (NAV_SHORT[id] && NAV_SHORT[id][LANG]) || t(id);
const FIELD = {
  hi: { library_url:'लाइब्रेरी का पता', daily_budget:'रोज़ का बजट', language:'भाषा', timezone:'समय क्षेत्र', lang:'भाषा' },
  en: { library_url:'library URL', daily_budget:'daily budget', language:'language', timezone:'timezone', lang:'language' },
  ur: { library_url:'لائبریری کا پتہ', daily_budget:'روزانہ بجٹ', language:'زبان', timezone:'ٹائم زون', lang:'زبان' }
};
const fld = (k) => (FIELD[LANG] && FIELD[LANG][k]) || k;
function applyLang() {
  document.documentElement.lang = LANG === 'ur' ? 'ur' : LANG === 'en' ? 'en' : 'hi';
  document.documentElement.dir = LANG === 'ur' ? 'rtl' : 'ltr';
  document.body.setAttribute('data-lang', LANG);
}
function setLang(l) {
  LANG = DICT[l] ? l : 'hi';
  localStorage.setItem('zlang', LANG);
  applyLang();
  buildTabs();
  route();
  fetch('/api/settings', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' 
        }, body: JSON.stringify({ k: 'language', v: LANG }) }).catch(() => {});
  haptic();
}

/* ---- haptics ---- */
function haptic(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} }

/* ---- offline banner ---- */
function netBar() {
  let b = document.getElementById('netbar');
  if (navigator.onLine) { if (b) b.remove(); return; }
  if (b) return;
  b = document.createElement('div');
  b.id = 'netbar';
  b.textContent = t('no_net');
  b.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:40;background:#7a5b12;color:#FFF4D6;' +
    'font:600 12.5px/1.4 system-ui;padding:8px 14px;text-align:center';
  document.body.appendChild(b);
}
window.addEventListener('online', () => { netBar(); toast(t('refresh')); });
window.addEventListener('offline', netBar);

/* ---- pull to refresh ---- */
(function ptr() {
  let y0 = null, pulling = false, el = null;
  const ind = () => {
    if (el) return el;
    el = document.createElement('div');
    el.textContent = '↓';
    el.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:30;width:38px;height:38px;' +
      'border-radius:50%;display:grid;place-items:center;background:var(--card2);border:1px solid var(--line2);' +
      'font-size:17px;opacity:0;transition:opacity .15s,transform .15s;pointer-events:none';
    document.body.appendChild(el);
    return el;
  };
  document.addEventListener('touchstart', (e) => {
    if (window.scrollY > 0 || e.touches.length !== 1) { y0 = null; return; }
    y0 = e.touches[0].clientY; pulling = true;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!pulling || y0 === null) return;
    const d = e.touches[0].clientY - y0;
    if (d > 8 && window.scrollY === 0) {
      const i = ind();
      i.style.opacity = String(Math.min(1, d / 80));
      i.style.transform = 'translateX(-50%) rotate(' + Math.min(180, d * 2) + 'deg)';
      i.textContent = d > 70 ? '↑' : '↓';
    }
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!pulling) return;
    pulling = false;
    const d = y0 === null ? 0 : (e.changedTouches[0].clientY - y0);
    y0 = null;
    if (el) { el.style.opacity = '0'; }
    if (d > 70) { haptic(12); route(); toast(t('refresh')); }
  }, { passive: true });
})();

const ROUTES = { launcher, works, store, tools, automations, settings, master, library, ask, repos };
const TABS = [['launcher','home'],['works','grid'],['store','box'],['tools','tool'],['automations','loop'],['settings','link'],['master','lock'],['library','box'],['ask','search'],['repos','app']];
function buildTabs(){
  $('#tabs').innerHTML = TABS.map(([id, ic]) => '<a href="#' + id + '" title="' + t(id) + '">' + ICO(ic) + navLabel(id) + '</a>').join('');
  $('#tabs').querySelectorAll('a').forEach(a => a.addEventListener('click', () => haptic()));
}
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
applyLang();
buildTabs();
netBar();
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
