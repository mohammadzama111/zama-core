// Zama Core - naya UI (UI_V2 flag ke peeche). Plain HTML/CSS/JS, koi framework nahi.
// Purana shell.enc tab tak chalta rahega jab tak ye verify na ho jaye.

const CSS = `
:root{--bg:#050B14;--card:#0D1626;--line:#1B2740;--txt:#E8EEF9;--dim:#93A3BD;--ok:#37D67A;--wait:#F2C14E;--bad:#FF6B6B;--accent:#4C8DFF}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--txt);font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}
header{position:sticky;top:0;z-index:5;background:rgba(5,11,20,.92);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);padding:12px 16px 0}
.hd{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.logo{width:30px;height:30px;border-radius:8px;background:linear-gradient(135deg,var(--accent),#8B5CF6);display:grid;place-items:center;font-weight:700}
h1{font-size:16px;margin:0;font-weight:600}
.sub{color:var(--dim);font-size:12px}
nav{display:flex;gap:4px;overflow-x:auto;padding-bottom:2px}
nav a{padding:8px 14px;border-radius:10px 10px 0 0;color:var(--dim);text-decoration:none;font-size:14px;white-space:nowrap}
nav a.on{color:var(--txt);background:var(--card);box-shadow:inset 0 -2px 0 var(--accent)}
main{padding:16px;max-width:1100px;margin:0 auto}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px}
.card h3{margin:0 0 6px;font-size:15px;font-weight:600}
.card .m{color:var(--dim);font-size:12px}
.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dot{width:8px;height:8px;border-radius:50%;display:inline-block}
.ok{background:var(--ok)}.wait{background:var(--wait)}.bad{background:var(--bad)}.unk{background:var(--dim)}
a{color:var(--accent)}
.note{color:var(--dim);font-size:13px;margin:10px 0}
.err{border-color:var(--bad);color:#FFD5D5}
button{background:var(--card);color:var(--txt);border:1px solid var(--line);border-radius:10px;padding:8px 12px;font:inherit;cursor:pointer}
input{background:var(--card);color:var(--txt);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font:inherit;width:100%}
.stats{display:flex;gap:14px;color:var(--dim);font-size:13px;margin-bottom:14px;flex-wrap:wrap}
`;

const JS = `
const $ = (s, r) => (r || document).querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stateClass = (s) => s === 'ok' ? 'ok' : s === 'wait' ? 'wait' : s === 'bad' ? 'bad' : 'unk';
const when = (ts) => { try { return new Date(ts).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };

async function api(path) {
  const r = await fetch(path, { credentials: 'include' });
  if (r.status === 401) throw new Error('login');
  if (!r.ok) throw new Error('http ' + r.status);
  return r.json();
}

function fail(box, e) {
  const msg = e && e.message === 'login' ? 'Login khatam ho gaya - dobara login karo.' : ('Data nahi aaya (' + (e && e.message || 'error') + '). Ye jhooth nahi bolunga.');
  box.innerHTML = '<div class="card err">' + esc(msg) + '</div>';
}

function launcher(box) {
  box.innerHTML = '<p class="note">Launcher: har tile ka asli status (http check).</p><div class="stats" id="lst"></div><div class="grid" id="lg"></div>';
  api('/api/launcher').then(j => {
    const items = j.items || [];
    const c = j.states || {};
    $('#lst').innerHTML = 'kul ' + items.length + ' | <span class="dot ok"></span> ' + (c.ok || 0) + ' chalu | <span class="dot wait"></span> ' + (c.wait || 0) + ' rukha | <span class="dot bad"></span> ' + (c.bad || 0) + ' band';
    $('#lg').innerHTML = items.map(i =>
      '<div class="card"><h3><span class="dot ' + stateClass(i.state) + '"></span> ' + esc(i.name) + (i.lock ? ' 🔒' : '') + '</h3>' +
      '<div class="m">' + esc(i.cat || '') + (i.http ? ' · http ' + i.http : '') + (i.ms ? ' · ' + i.ms + ' ms' : '') + '</div>' +
      (i.note ? '<div class="m">' + esc(i.note) + '</div>' : '') +
      (i.url ? '<div style="margin-top:8px"><a href="' + esc(i.url) + '" target="_blank" rel="noopener">kholo</a></div>' : '') +
      '</div>').join('') || '<p class="note">Koi tile nahi.</p>';
  }).catch(e => fail(box, e));
}

function works(box) {
  box.innerHTML = '<p class="note">Works: asli check ka waqt (runtime list).</p><div class="grid" id="wg"></div>';
  api('/api/works').then(j => {
    const w = j.works || [];
    $('#wg').innerHTML = w.map(x =>
      '<div class="card"><h3><span class="dot ' + stateClass(x.state) + '"></span> ' + esc(x.name) + '</h3>' +
      '<div class="m">' + esc(x.kind || '') + (x.http ? ' · http ' + x.http : '') + (x.ms ? ' · ' + x.ms + ' ms' : '') + '</div>' +
      (x.checkedAt ? '<div class="m">check: ' + esc(when(x.checkedAt)) + '</div>' : '') +
      (x.note ? '<div class="m">' + esc(x.note) + '</div>' : '') +
      (x.url ? '<div style="margin-top:8px"><a href="' + esc(x.url) + '" target="_blank" rel="noopener">kholo</a></div>' : '') +
      '</div>').join('') || '<p class="note">Koi kaam nahi.</p>';
  }).catch(e => fail(box, e));
}

function store(box) {
  box.innerHTML = '<p class="note">Store: apps ki list (APK feed).</p><div class="grid" id="sg"></div>';
  api('/api/store/apps').then(j => {
    const apps = j.apps || j.items || [];
    $('#sg').innerHTML = apps.map(a =>
      '<div class="card"><h3>' + esc(a.name || a.id || 'app') + '</h3>' +
      '<div class="m">' + esc(a.version || a.versionName || '') + (a.size ? ' · ' + Math.round(a.size / 1048576) + ' MB' : '') + '</div>' +
      (a.url || a.apk ? '<div style="margin-top:8px"><a href="' + esc(a.url || a.apk) + '" target="_blank" rel="noopener">download</a></div>' : '') +
      '</div>').join('') || '<p class="note">Store me abhi kuch nahi.</p>';
  }).catch(e => fail(box, e));
}

function tools(box) {
  box.innerHTML = '<p class="note">Tools: sab tools, naam se search.</p><input id="tq" placeholder="search..."><div class="grid" id="tg" style="margin-top:12px"></div>';
  let all = [];
  const draw = (q) => {
    const s = String(q || '').toLowerCase();
    const list = all.filter(t => !s || String(t.name || t.id || '').toLowerCase().includes(s));
    $('#tg').innerHTML = list.slice(0, 200).map(t =>
      '<div class="card"><h3>' + esc(t.name || t.id) + '</h3><div class="m">' + esc(t.cat || t.kind || '') + '</div>' +
      (t.note ? '<div class="m">' + esc(t.note) + '</div>' : '') + '</div>').join('') || '<p class="note">Kuch nahi mila.</p>';
  };
  api('/api/tools').then(j => {
    all = j.items || j.tools || [];
    $('#tq').addEventListener('input', e => draw(e.target.value));
    draw('');
  }).catch(e => fail(box, e));
}

const ROUTES = { launcher, works, store, tools };
function route() {
  const name = (location.hash || '#launcher').slice(1);
  const fn = ROUTES[name] || launcher;
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + name));
  const box = $('#view');
  box.innerHTML = '<p class="note">load ho raha hai...</p>';
  fn(box);
}
window.addEventListener('hashchange', route);
route();
`;

const HTML = `<!DOCTYPE html>
<html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#050B14"><title>Zama Core</title>
<style>${CSS}</style></head>
<body>
<header>
  <div class="hd"><div class="logo">Z</div><div><h1>Zama Core</h1><div class="sub">naya UI (UI_V2)</div></div></div>
  <nav>
    <a href="#launcher">Launcher</a>
    <a href="#works">Works</a>
    <a href="#store">Store</a>
    <a href="#tools">Tools</a>
  </nav>
</header>
<main id="view"></main>
<script>${JS}</script>
</body></html>`;

module.exports = { html: HTML };
