'use strict';
const crypto=require('crypto');
const SECRET=process.env.CORE_GATE_SECRET||'';
const CORE_KEY=process.env.CORE_KEY||'';
const SHELL_KEY=Buffer.from(process.env.SHELL_KEY||'','base64');
const SITES=['zama-work-hub.vercel.app','zama-studio.vercel.app','zamaos.vercel.app','jarvis-sigma-lac.vercel.app'];
const HUB_AUTH=process.env.CORE_HUB_AUTH||'https://zama-work-hub.vercel.app/api/hub';
const COOKIE='zc', MAXAGE=60*60*24*30;

const MASTER_TOKEN=process.env.MASTER_TOKEN||'';
const MASTER_MAXAGE=60*60*24*180;
function mSig(exp){return exp+'.'+crypto.createHmac('sha256',SECRET).update('master|'+MASTER_TOKEN+'|'+exp).digest('base64url');}
function mCookie(req){const c=req.headers.cookie||'';const m=c.match(/(?:^|;\s*)zc_master=([^;]+)/);return m?decodeURIComponent(m[1]):'';}
function validMaster(v){
  if(!MASTER_TOKEN||!v)return false;
  const i=v.indexOf('.');if(i<1)return false;
  const exp=v.slice(0,i),sig=v.slice(i+1);
  if(!(Number(exp)>Date.now()))return false;
  const want=crypto.createHmac('sha256',SECRET).update('master|'+MASTER_TOKEN+'|'+exp).digest('base64url');
  const a=Buffer.from(sig),b=Buffer.from(want);
  return a.length===b.length&&crypto.timingSafeEqual(a,b);
}
const MASTER_ONLY_JS='<script>(function(){try{TAB="master";renderNav();render();var n=document.querySelectorAll("[data-tab]");for(var i=0;i<n.length;i++){if(n[i].dataset.tab!=="master"){n[i].style.display="none";}}}catch(e){}})();</script>';

/* /tools - the connection dashboard. The page itself lives in tools-page.js so this file
   stays readable; the data comes through /api/tools below, which proxies the hub registry at /api/connections
   (same-origin, so the browser needs no CORS and the hub key never reaches the page). */
const TOOLS_PAGE=require('./tools-page.js');
const REPOS_PAGE=require('./repos-page.js');
const REPO_NOTES=(function(){try{return require('./repo-notes.json');}catch(e){return {};}})();

const DB=process.env.DATABASE_URL||'';
let CATS=null;
const FLOW=require('./flow.js');
let FLOW_TABLE=false;
let STUDIO_TABLE=false;
async function studioTable(){
  if(STUDIO_TABLE)return;
  await sql('create table if not exists studio(id text primary key, kind text not null, prompt text not null, url text not null, seed int, created timestamptz not null default now())',[]);
  STUDIO_TABLE=true;
}
async function flowTable(){
  if(FLOW_TABLE)return;
  await sql('create table if not exists flows(id text primary key, rule jsonb not null, enabled boolean not null default true, last_run timestamptz, created timestamptz not null default now())',[]);
  await sql('create table if not exists flow_runs(id text primary key, rule_id text, why text, action text, result text, ts timestamptz not null default now())',[]);
  FLOW_TABLE=true;
}

async function sql(query,params){
  if(!DB)throw new Error('no db');
  const host=new URL(DB).host;
  const r=await fetch('https://'+host+'/sql',{method:'POST',headers:{'content-type':'application/json','Neon-Connection-String':DB},body:JSON.stringify({query,params:params||[]})});
  if(!r.ok)throw new Error('db '+r.status);
  return r.json();
}
const sha=v=>crypto.createHash('sha256').update(String(v)).digest('hex');
const rl=new Map();
function rate(id){const t=rl.get(id)||{n:0,ts:Date.now()};if(Date.now()-t.ts>60000){t.n=0;t.ts=Date.now();}t.n++;rl.set(id,t);return t.n<=120;}

async function aiAsk(system,user){
  const tries=[];
  if(process.env.GEMINI_API_KEY)tries.push(async function(){
    const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key='+process.env.GEMINI_API_KEY,
      {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:user}]}],generationConfig:{temperature:0.3,maxOutputTokens:400}})});
    if(!r.ok)throw new Error('gemini '+r.status);
    const j=await r.json();
    const txt=(((j.candidates||[])[0]||{}).content||{}).parts;
    if(!txt||!txt[0]||!txt[0].text)throw new Error('gemini empty');
    return txt[0].text.trim();
  });
  if(process.env.OPENROUTER_API_KEY)tries.push(async function(){
    const r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',
      headers:{'content-type':'application/json','authorization':'Bearer '+process.env.OPENROUTER_API_KEY},
      body:JSON.stringify({model:'google/gemini-2.0-flash-exp:free',messages:[{role:'system',content:system},{role:'user',content:user}],max_tokens:400})});
    if(!r.ok)throw new Error('or '+r.status);
    const j=await r.json();
    const txt=((((j.choices||[])[0]||{}).message)||{}).content;
    if(!txt)throw new Error('or empty');
    return String(txt).trim();
  });
  if(process.env.POLLINATIONS_TOKEN||process.env.ALLOW_POLLINATIONS)tries.push(async function(){
    const r=await fetch('https://text.pollinations.ai/'+encodeURIComponent(system+'\n\n'+user),{headers:process.env.POLLINATIONS_TOKEN?{'authorization':'Bearer '+process.env.POLLINATIONS_TOKEN}:{}});
    if(!r.ok)throw new Error('poll '+r.status);
    const t=await r.text();
    if(!t||t.length<2)throw new Error('poll empty');
    return t.trim();
  });
  for(const f of tries){ try{ const out=await f(); if(out)return out; }catch(e){} }
  return null;
}
async function context(S){
  let agents=[],shares=0,reqs=[];
  try{const a=await sql('select distinct on (agent) agent,work,now,ts from reports order by agent, ts desc',[]);agents=a.rows||[];}catch(e){}
  try{const s=await sql('select count(*) as n from shares where revoked=false and expires>now()',[]);shares=+(s.rows[0]||{}).n||0;}catch(e){}
  try{const q=await sql('select title from requests where status=$1 order by created desc limit 5',['open']);reqs=(q.rows||[]).map(function(x){return x.title;});}catch(e){}
  const P=(S.data.products||[]).map(function(x){return x.name+' ('+x.state+')';});
  const M=S.data.master.counts;
  const NL='\n';
  return 'WORKS: '+P.join(', ')+NL+'MASTER: '+M.total+' tasks, '+M.run+' running, '+M.stuck+' stuck, '+M.open+' open.'+NL+'AGENTS: '+(agents.length?agents.map(function(a){return a.agent+' doing '+(a.work||'?')+' last seen '+a.ts;}).join('; '):'none reporting')+NL+'ACTIVE SHARE LINKS: '+shares+NL+'OPEN REQUESTS: '+(reqs.length?reqs.join(' | '):'none');
}

function sameKey(a,b){
  const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));
  return x.length>0&&x.length===y.length&&crypto.timingSafeEqual(x,y);
}
async function authKey(req){
  const k=String(req.headers['x-core-key']||'');
  if(!k)return null;
  if(k===CORE_KEY)return {name:'admin',scope:'admin',id:'admin'};
  /* Jarvis ki awaaz ke liye ek padhne wali key, env me (CORE_READ_KEY). Scope 'read' hi hai -
     likhne wala koi kaam isse nahi hota. DB ki keys table waisi hi chalti hai. */
  const rk=String(process.env.CORE_READ_KEY||'');
  if(rk&&sameKey(k,rk))return {name:'jarvis-voice',scope:'read',id:'env:jarvis-voice'};
  try{
    const j=await sql('select id,name,scope from keys where hash=$1 and revoked=false limit 1',[sha(k)]);
    if(!j.rows||!j.rows.length)return null;
    const row=j.rows[0];
    await sql('update keys set last_used=now() where id=$1',[row.id]);
    return row;
  }catch(e){return null;}
}
const SCOPE={admin:['admin','report','read','voice','tools'],report:['report'],read:['read'],voice:['voice','read'],tools:['tools','read']};
const can=(k,need)=>k&&(k.scope==='admin'||(SCOPE[k.scope]||[]).indexOf(need)>=0);

let SHELL=null;
function origin(req){
  const h=req.headers['x-forwarded-host']||req.headers.host||process.env.VERCEL_URL||'zama-core.vercel.app';
  const proto=(req.headers['x-forwarded-proto']||'https').split(',')[0];
  return proto+'://'+String(h).split(',')[0];
}
async function shell(req){
  if(SHELL)return SHELL;
  const base=process.env.CORE_SHELL_BASE||origin(req);
  const r=await fetch(base+'/shell.enc',{cache:'no-store'});
  if(!r.ok)throw new Error('shell '+r.status);
  const box=await r.json();
  const keys=[SHELL_KEY];
  if(process.env.SHELL_KEY_OLD)keys.push(Buffer.from(process.env.SHELL_KEY_OLD,'base64'));
  let last=null;
  for(const k of keys){
    try{
      const d=crypto.createDecipheriv('aes-256-gcm',k,Buffer.from(box.iv,'base64'));
      d.setAuthTag(Buffer.from(box.ct,'base64').slice(-16));
      const pt=Buffer.concat([d.update(Buffer.from(box.ct,'base64').slice(0,-16)),d.final()]);
      SHELL=JSON.parse(pt.toString('utf8'));
      /* Shell ke andar baked works list chhoti reh jati hai (shell.enc Master ke pipeline se banta hai).
         Yahan repo ki apni list se missing works jodte hain - master.json ko chhue bina.
         Isse /r/works, launcher aur roz ka site_status check sab me ye works aa jate hain. */
      try{
        const extra=require('./works-extra.json');
        if(Array.isArray(extra)&&SHELL&&SHELL.data){
          SHELL.data.products=SHELL.data.products||[];
          const have=new Set(SHELL.data.products.map(function(p){return String(p&&p.name||'').toLowerCase();}));
          extra.forEach(function(p){ if(p&&p.name&&!have.has(String(p.name).toLowerCase())) SHELL.data.products.push(p); });
        }
      }catch(e){}
      return SHELL;
    }catch(e){ last=e; }
  }
  throw last||new Error('shell key');
}
function sign(exp){return exp+'.'+crypto.createHmac('sha256',SECRET).update(String(exp)).digest('base64url');}
function valid(v){
  if(!v||typeof v!=='string')return false;
  const i=v.indexOf('.');if(i<1)return false;
  const exp=v.slice(0,i),sig=v.slice(i+1);
  if(!/^\d+$/.test(exp)||Number(exp)<Date.now())return false;
  const want=crypto.createHmac('sha256',SECRET).update(exp).digest('base64url');
  const a=Buffer.from(sig),b=Buffer.from(want);
  return a.length===b.length&&crypto.timingSafeEqual(a,b);
}
function sess(req){const c=cookies(req)[COOKIE];if(c)return c;const h=req.headers['x-core-session'];return h?String(h):'';}
function cookies(req){const o={};(req.headers.cookie||'').split(';').forEach(p=>{const i=p.indexOf('=');if(i>0)o[p.slice(0,i).trim()]=decodeURIComponent(p.slice(i+1).trim());});return o;}
function readBody(req){return new Promise(res=>{
  if(req.body&&typeof req.body==='object')return res(req.body);
  let d='';req.on('data',c=>{if(d.length<4096)d+=c;});req.on('end',()=>{
    try{res(JSON.parse(d));}catch(e){const o={};(d||'').split('&').forEach(kv=>{const i=kv.indexOf('=');if(i>0)o[decodeURIComponent(kv.slice(0,i))]=decodeURIComponent(kv.slice(i+1).replace(/\+/g,' '));});res(o);}
  });});}
const tries=new Map();
function blocked(ip){const t=tries.get(ip);if(!t)return false;if(Date.now()-t.ts>600000){tries.delete(ip);return false;}return t.n>=8;}
function noteFail(ip){const t=tries.get(ip)||{n:0,ts:Date.now()};t.n++;t.ts=Date.now();tries.set(ip,t);}
async function hubOk(password){
  try{const ac=new AbortController();const to=setTimeout(()=>ac.abort(),9000);
    const r=await fetch(HUB_AUTH,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password}),signal:ac.signal});
    clearTimeout(to);return r.status===200;
  }catch(e){return false;}
}
function send(res,code,body,headers){res.statusCode=code;res.setHeader('cache-control','no-store');res.setHeader('x-robots-tag','noindex, nofollow');Object.entries(headers||{}).forEach(([k,v])=>res.setHeader(k,v));res.end(body);}

function sharePage(x){
  const css='<style>html,body{margin:0;background:#081712;color:#eef5f1;font:16px/1.55 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif}'
   +'.w{max-width:520px;margin:0 auto;padding:36px 20px}.b{display:inline-grid;place-items:center;width:44px;height:44px;border-radius:13px;background:#0f2b21;border:1px solid #1b3529;color:#e8c06a;font-weight:800}'
   +'h1{font-size:22px;margin:16px 0 6px}p{color:#95ada2;font-size:14px;margin:0 0 14px}'
   +'.c{background:#0d211a;border:1px solid #1b3529;border-radius:16px;padding:16px;margin:14px 0}'
   +'.t{font-weight:650;font-size:17px}.g{color:#8ff0b6;border:1px solid #2b6a4d;background:#0f2a20;border-radius:999px;padding:3px 10px;font-size:12px;display:inline-block;margin-top:8px}'
   +'a{color:#5b8cff}.f{color:#6d8479;font-size:12px;margin-top:22px}</style>';
  if(!x)return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Link band</title>'+css+'</head><body><div class="w"><div class="b">Z</div><h1>Ye link band ho gaya</h1><p>Link ki time poori ho gayi hai ya owner ne band kar diya hai.</p><div class="f">Zama Core</div></div></body></html>';
  const p=x.work||{};
  const st=p.state==='live'?'live':p.state==='password'?'password ke peeche':p.state==='down'?'band':'';
  let body='<div class="c"><div class="t">'+String(p.name||'').replace(/[<>&]/g,'')+'</div>';
  if(x.level>=2&&st)body+='<div class="g">'+st+'</div>';
  if(x.level>=3&&p.url)body+='<div style="margin-top:12px"><a href="'+p.url+'" rel="noopener">'+p.url+'</a></div>';
  body+='</div>';
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+(p.name||'Zama')+'</title><meta name="robots" content="noindex">'+css+'</head><body><div class="w"><div class="b">Z</div><h1>'+(p.name||'Zama')+'</h1><p>Owner ne ye page aapke liye share kiya hai.</p>'+body+'<div class="f">Zama Core | link '+(new Date(x.expires).toLocaleDateString('en-IN'))+' tak</div></div></body></html>';
}

function html(res,code,body,extra){send(res,code,body,Object.assign({'content-type':'text/html; charset=utf-8'},extra||{}));}
let DOORS_CACHE=null,DOORS_AT=0;
async function siteCheck(url,timeoutMs){
  const t=Date.now();
  try{
    const ac=new AbortController();const to=setTimeout(()=>ac.abort(),timeoutMs||6000);
    const r=await fetch(url,{method:'GET',redirect:'manual',signal:ac.signal,cache:'no-store',headers:{'user-agent':'zama-core-status'}});
    clearTimeout(to);
    return {http:r.status,ms:Date.now()-t};
  }catch(e){return {http:0,ms:Date.now()-t};}
}
function siteState(h){
  if(h===200)return 'khula';
  if([301,302,303,307,308].indexOf(h)>=0)return 'gate';
  if(h===401||h===403)return 'password';
  return 'down';
}
async function doorsLive(S,force){
  if(!force&&DOORS_CACHE&&Date.now()-DOORS_AT<60000)return DOORS_CACHE;
  const list=(S.data.gates||[]).map(g=>({name:g.name,host:g.host,url:'https://'+g.host,note:g.note||''}));
  const out=await Promise.all(list.map(async d=>{
    const r=await siteCheck(d.url);
    const st=siteState(r.http);
    const gated=(st==='password'||st==='gate');
    const loginUrl=gated?('/login?next='+encodeURIComponent(d.url+'/')):'';
    return Object.assign({},d,{state:st,http:r.http,ms:r.ms,loginUrl:loginUrl,checkedAt:new Date().toISOString()});
  }));
  DOORS_CACHE=out;DOORS_AT=Date.now();
  return out;
}
let LOCAL_SETTINGS=null;
async function settingsAll(){
  try{
    await sql('create table if not exists settings(k text primary key, v text)',[]);
    const j=await sql('select k,v from settings',[]);
    const o={};(j.rows||[]).forEach(r=>{o[r.k]=r.v;});
    return o;
  }catch(e){
    if(!LOCAL_SETTINGS){try{LOCAL_SETTINGS=JSON.parse(require('fs').readFileSync('/tmp/zama-settings.json','utf8'));}catch(_){LOCAL_SETTINGS={};}}
    return LOCAL_SETTINGS;
  }
}

/* ---- GitHub repos page (/repos) ------------------------------------------
   Data GitHub se aata hai aur Postgres me padta hai (gh_repos). Repo list haath se
   nahi likhi jati: /api/repos/sync par jo bhi aata hai wahi page par dikhta hai.
   "Kya hai / kaise" lines repo-notes.json me hain - wahan sirf padhi hui baat likhi hai. */
let REPOS_TABLE=false;
async function reposTable(){
  if(REPOS_TABLE)return;
  await sql('create table if not exists gh_repos(id text primary key, data jsonb not null, updated_at timestamptz not null default now())',[]);
  await sql('create table if not exists gh_meta(k text primary key, v text not null, ts timestamptz not null default now())',[]);
  REPOS_TABLE=true;
}
async function reposAll(){
  await reposTable();
  const j=await sql('select id,data,updated_at from gh_repos order by id',[]);
  let at=null;
  try{const m=await sql("select ts from gh_meta where k='repos_sync'",[]);const r=(m.rows||[])[0];if(r&&r.ts)at=new Date(r.ts).toISOString();}catch(e){}
  return {rows:(j.rows||[]),at:at};
}
function readBig(req){return new Promise(function(res){
  if(req.body&&typeof req.body==='object')return res(req.body);
  let d='';req.on('data',function(c){d+=c;if(d.length>900000){req.destroy();}});
  req.on('end',function(){try{res(JSON.parse(d));}catch(e){res({});}});});}
async function settingsPut(k,v){
  try{
    await sql('create table if not exists settings(k text primary key, v text)',[]);
    await sql('insert into settings(k,v) values($1,$2) on conflict (k) do update set v=$2',[k,v]);
    return 'db';
  }catch(e){
    const o=await settingsAll();o[k]=v;LOCAL_SETTINGS=o;
    try{require('fs').writeFileSync('/tmp/zama-settings.json',JSON.stringify(o));}catch(_){}
    return 'local';
  }
}
let TOOLS_CACHE=null,TOOLS_AT=0;
async function toolsAll(){
  if(TOOLS_CACHE&&Date.now()-TOOLS_AT<600000)return TOOLS_CACHE;
  const r=await fetch('https://zamaos.vercel.app/tools.json',{cache:'no-store'});
  if(!r.ok)throw new Error('tools '+r.status);
  const arr=await r.json();
  const out=(Array.isArray(arr)?arr:[]).map(x=>Array.isArray(x)
    ?{name:String(x[0]||''),slug:String(x[1]||''),desc:String(x[2]||'')}
    :{name:String(x.name||''),slug:String(x.slug||''),desc:String(x.desc||'')}).filter(t=>t.slug);
  TOOLS_CACHE=out;TOOLS_AT=Date.now();
  return out;
}
let AUTO_FILE='/tmp/zama-automations.json';
function autoFileRead(){try{return JSON.parse(require('fs').readFileSync(AUTO_FILE,'utf8'));}catch(e){return {};}}
function autoFileWrite(o){try{require('fs').writeFileSync(AUTO_FILE,JSON.stringify(o));}catch(e){}}
async function autoSave(id,status,result){
  const ts=new Date().toISOString();
  try{
    await sql('create table if not exists automations(id text primary key, ts timestamptz not null default now(), status text, result text)',[]);
    await sql('insert into automations(id,ts,status,result) values($1,now(),$2,$3) on conflict (id) do update set ts=now(),status=$2,result=$3',[id,status,result]);
    return 'db';
  }catch(e){
    const o=autoFileRead();o[id]={ts:ts,status:status,result:result};autoFileWrite(o);return 'local';
  }
}
async function autoAll(){
  try{
    await sql('create table if not exists automations(id text primary key, ts timestamptz not null default now(), status text, result text)',[]);
    const j=await sql('select id,ts,status,result from automations',[]);
    const o={};(j.rows||[]).forEach(r=>{o[r.id]={ts:r.ts,status:r.status,result:r.result};});
    return {store:'db',rows:o};
  }catch(e){return {store:'local',rows:autoFileRead()};}
}
const AUTO_DEFS=[
 {id:'site_status',name:'Roz site status',note:'Har site ko asli request bhej kar status DB me likhta hai (Works screen yahi dikhata hai).'},
 {id:'backup_check',name:'Roz backup check',note:'Database se judi tables ka count leta hai aur aaj ka record rakhta hai - backup ke liye sab kuch padha ja sakta hai ya nahi.'},
 {id:'daily_report',name:'Roz report',note:'Kaam ka poora hisaab: kitne live, kitne atke, kitne khule, kitne requests - ek line me.'},
 {id:'repo_sync',name:'Repo sync',note:'GitHub se repo list laata hai aur /repos page me likhta hai. Din me 2-3 baar, token ke saath; fail par 15 min backoff.'},
 {id:'repo_notes',name:'Repo notes',note:'Naya repo aane par uska README aur files padh kar "ye kya hai / kaise use karein" line banata hai. Jo samajh na aaye, saaf likhta hai - andaza nahi.'}
];
/* GitHub sync: token ho to usi se, warna anonymous call bhejte hi nahi (limit 60/hour hoti hai).
   Fail hone par asli wajah rakhte hain - 401 token / 403 limit / network - aur 15 min backoff. */
const GH_BACKOFF_MS=15*60*1000;
async function ghMetaGet(k){try{const j=await sql('select v,ts from gh_meta where k=$1',[k]);return (j.rows||[])[0]||null;}catch(e){return null;}}
async function ghMetaSet(k,v){try{await sql("insert into gh_meta(k,v,ts) values($1,$2,now()) on conflict (k) do update set v=$2, ts=now()",[k,String(v)]);}catch(e){}}
async function runRepoSync(){
  await reposTable();
  const t0=Date.now();
  const lastFail=await ghMetaGet('repos_sync_fail');
  if(lastFail&&lastFail.ts){
    const age=Date.now()-new Date(lastFail.ts).getTime();
    if(age<GH_BACKOFF_MS){
      return {skipped:true,reason:'backoff: pichhla try fail hua ('+String(lastFail.v||'').slice(0,70)+'), agla try '+Math.ceil((GH_BACKOFF_MS-age)/60000)+' min baad'};
    }
  }
  const tok=String(process.env.GITHUB_TOKEN_REPO||process.env.GITHUB_TOKEN||'').trim();
  const h={'accept':'application/vnd.github+json','user-agent':'zama-core-sync'};
  if(tok)h.authorization='Bearer '+tok;
  const old={};
  try{const j=await sql('select id,data from gh_repos',[]);(j.rows||[]).forEach(r=>{old[r.id]=r.data||{};});}catch(e){}
  let list=[];
  try{
    for(let page=1;page<=4;page++){
      const r=await fetch('https://api.github.com/users/mohammadzama111/repos?per_page=100&page='+page+'&sort=pushed',{headers:h});
      if(r.status===401)throw new Error('401 token galat ya expire ho gaya'+(tok?'':' - GITHUB_TOKEN env khaali hai, anonymous call nahi bheji'));
      if(r.status===403){
        const rem=r.headers.get('x-ratelimit-remaining'),res=r.headers.get('x-ratelimit-reset');
        if(rem==='0'){const at=res?new Date(Number(res)*1000).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):'pata nahi';throw new Error('403 GitHub limit khatam - reset '+at);}
        throw new Error('403 GitHub ne roka (permission ya secondary limit)');
      }
      if(!r.ok)throw new Error('GitHub ne '+r.status+' bheja');
      const arr=await r.json();
      if(!Array.isArray(arr)||!arr.length)break;
      list=list.concat(arr);
      if(arr.length<100)break;
    }
  }catch(e){
    const msg=String((e&&e.message)||e);
    const why=/^(401|403|GitHub ne)/.test(msg)?msg:('network: '+msg);
    await ghMetaSet('repos_sync_fail',why);
    throw new Error(why);
  }
  if(!list.length){await ghMetaSet('repos_sync_fail','GitHub se khali list aayi');throw new Error('GitHub se khali list aayi');}
  let n=0,priv=0;
  for(const r of list){
    const name=String(r.name||'').slice(0,120);if(!name)continue;
    const prev=old[name]||{};
    const d={name:name,full_name:String(r.full_name||('mohammadzama111/'+name)).slice(0,160),private:!!r.private,
      lang:String(r.language||'').slice(0,40),desc:String(r.description||'').slice(0,300),
      pushed_at:String(r.pushed_at||''),html_url:String(r.html_url||'').slice(0,200),
      has_readme:(typeof prev.has_readme==='boolean'?prev.has_readme:true)};
    await sql('insert into gh_repos(id,data,updated_at) values($1,$2::jsonb,now()) on conflict (id) do update set data=$2::jsonb, updated_at=now()',[name,JSON.stringify(d)]);
    n++;if(d.private)priv++;
  }
  await ghMetaSet('repos_sync',String(Date.now()));
  try{await sql("delete from gh_meta where k='repos_sync_fail'",[]);}catch(e){}
  let notes=null;
  try{notes=await runRepoNotes();}catch(e){notes={error:String((e&&e.message)||e)};}
  return {repos:n,private:priv,token:!!tok,ms:Date.now()-t0,notes:notes};
}
/* Repo notes: jo repo repo-notes.json me nahi hai, uska README aur files padh kar
   "ye kya hai / kaise use karein" line banata hai. Naam se andaza nahi - sirf jo padha
   hai wahi likhta hai, aur samajh na aaye to saaf likhta hai ki samajh nahi aaya. */
const NOTE_BATCH=4;
function ghHead(tok){const h={'accept':'application/vnd.github+json','user-agent':'zama-core-notes'};if(tok)h.authorization='Bearer '+tok;return h;}
async function ghText(url,h){
  try{const r=await fetch(url,{headers:h});if(!r.ok)return '';return (await r.text()).slice(0,20000);}catch(e){return '';}
}
function cleanReadme(md){
  const t=String(md||'').replace(/<!--[\s\S]*?-->/g,'');
  const keep=[];
  for(const ln of t.split(/\r?\n/)){
    const s=ln.trim();
    if(!s)continue;
    if(/^\[!\[|^!\[|^<img|^<p|^<div|^<a |^<\/?picture/.test(s))continue;
    if(/^[=\-]{3,}$/.test(s))continue;
    if(/^#/.test(s)&&keep.length<1)continue;
    keep.push(s);
    if(keep.length>=5)break;
  }
  return keep.join(' ').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/[*_`>#]/g,'').replace(/\s+/g,' ').trim();
}
function readmeHow(md){
  const m=String(md||'').match(/^#{1,4}\s*(install|installation|setup|chalana|chalane|run|usage|use|kaise|quick ?start)[^\n]*\n([\s\S]{0,700})/im);
  if(!m)return '';
  const body=m[2];
  const code=body.match(/```[^\n]*\n([\s\S]{0,320}?)```/);
  const txt=(code?code[1]:(body.split(/\n\s*\n/)[0]||'')).replace(/\s+/g,' ').trim();
  return txt?txt.slice(0,180):'';
}
async function runRepoNotes(){
  const r=await reposAll();
  const tok=String(process.env.GITHUB_TOKEN_REPO||process.env.GITHUB_TOKEN||'').trim();
  const h=ghHead(tok);
  let made=0,unsure=0,left=0,fail=0;
  for(const row of (r.rows||[])){
    const d=row.data||{};
    const name=String(d.name||row.id||'');
    if(!name)continue;
    if(REPO_NOTES[name])continue;              // haath se likha note pehle
    if(d.note_auto&&d.note_auto.what)continue; // pehle bana hua
    if(made+unsure>=NOTE_BATCH){left++;continue;}
    try{
      const full=d.full_name||('mohammadzama111/'+name);
      const raw=Object.assign({},h,{'accept':'application/vnd.github.raw'});
      const readme=await ghText('https://api.github.com/repos/'+full+'/readme',raw);
      let what=cleanReadme(readme), how=readmeHow(readme), src='readme';
      if(!what&&d.desc){what=String(d.desc).slice(0,240);src='desc';}
      if(!how){
        const pkg=await ghText('https://api.github.com/repos/'+full+'/contents/package.json',raw);
        if(pkg){try{const j=JSON.parse(pkg);const sc=j.scripts||{};how=sc.start?'npm install && npm start':(sc.dev?'npm install && npm run dev':'npm install');src=src||'pkg';}catch(e){}}
      }
      if(!how){
        const req=await ghText('https://api.github.com/repos/'+full+'/contents/requirements.txt',raw);
        if(req)how='pip install -r requirements.txt';
      }
      if(!how){
        const dk=await ghText('https://api.github.com/repos/'+full+'/contents/Dockerfile',raw);
        if(dk)how='docker build . && docker run (port Dockerfile me)';
      }
      if(!how)how='README me chalane ka tarika nahi likha';
      if(!what){what='Samajh nahi aaya - README aur description dono me saaf nahi likha';unsure++;}
      else made++;
      const nd=Object.assign({},d,{note_auto:{what:what.slice(0,300),how:how.slice(0,200),src:src,ts:new Date().toISOString()}});
      await sql('insert into gh_repos(id,data,updated_at) values($1,$2::jsonb,now()) on conflict (id) do update set data=$2::jsonb',[name,JSON.stringify(nd)]);
    }catch(e){fail++;}
  }
  const msg=(made+unsure)+' repo ka note bana ('+made+' padh kar, '+unsure+' me samajh nahi aaya)'+(left?(', '+left+' baaki agle run me'):'')+(fail?(', '+fail+' fail'):'');
  await autoSave('repo_notes','ok',JSON.stringify({made:made,unsure:unsure,left:left,fail:fail,msg:msg}));
  return {made:made,unsure:unsure,left:left,fail:fail,msg:msg};
}
function autoSummary(id,r){
  if(r==null||r==='')return '';
  try{
    const o=(typeof r==='string')?JSON.parse(r):r;
    if(o&&o.skipped)return String(o.reason||'skip');
    if(o&&o.error)return String(o.error).slice(0,150);
    if(id==='repo_sync')return (o.repos||0)+' repo ('+(o.private||0)+' private)'+(o.token?'':', token ke bina')+', '+(o.ms||0)+'ms';
    if(id==='site_status')return (o.checked||0)+' site check hui';
    if(id==='backup_check')return (o.readable||0)+'/5 table padhi'+(o.note?' - '+o.note:'');
    if(id==='daily_report')return 'works '+(o.works||0)+', chal rahe '+(o.run||0)+', rukhe '+(o.stuck||0)+', khule '+(o.open||0);
  }catch(e){}
  return String(r).slice(0,150);
}
async function runSiteStatus(S){
  const list=(S.data.gates||[]).map(g=>({name:g.name,host:g.host}));
  const out=[];
  for(const g of list){
    const r=await siteCheck('https://'+g.host);
    out.push({name:g.name,http:r.http,ms:r.ms,state:siteState(r.http)});
    try{await sql('insert into checks(name,status,ms,ts) values($1,$2,$3,now()) on conflict (name) do update set status=$2,ms=$3,ts=now()',[g.name,r.http,r.ms]);}catch(e){}
  }
  return {sites:out,checked:out.length};
}
async function runBackupCheck(){
  const tables=['keys','shares','requests','flows','studio'];
  const counts={};let ok=0,err=null;
  for(const t of tables){
    try{const j=await sql('select count(*)::int as n from '+t,[]);counts[t]=(j.rows&&j.rows[0]&&j.rows[0].n)||0;ok++;}
    catch(e){counts[t]=null;err=err||e.message;}
  }
  return {tables:counts,readable:ok,db:!!DB,note:DB?(err?('kuch table nahi padhi: '+err):'saari tables padhi gayi'):'local mode - DB nahi'};
}
async function runDailyReport(S){
  const works=(S.data.products||[]).map(w=>w.name);
  let open=0,requests=0;
  try{const j=await sql('select count(*)::int as n from requests where status is distinct from $1',['done']);requests=(j.rows&&j.rows[0]&&j.rows[0].n)||0;}catch(e){}
  const m=S.data.master&&S.data.master.counts?S.data.master.counts:{};
  open=(m.open||0);
  return {works:works.length,run:m.run||0,stuck:m.stuck||0,open:open,requests:requests,at:new Date().toISOString()};
}
async function runAuto(id,S){
  if(id==='site_status')return runSiteStatus(S);
  if(id==='backup_check')return runBackupCheck();
  if(id==='daily_report')return runDailyReport(S);
  if(id==='repo_sync')return runRepoSync();
  if(id==='repo_notes')return runRepoNotes();
  throw new Error('unknown automation');
}
const LAUNCH_EXTRA=[
 {id:'street',name:'Street Empire',cat:'Games',url:'https://street-empire.vercel.app',icon:'https://cdn.streetempire.xyz/logo.webp'},
 {id:'directdl',name:'MZ Player',cat:'Sites',url:'https://zama-direct-dl.onrender.com',note:'MZ Player - video download. Package wahi com.zama.directdl, naam ab MZ Player hai'},
 {id:'archive',name:'Zama Archive',cat:'Sites',url:'https://zama-archive.vercel.app'},
 {id:'badmaash',name:'Badmaash Games',cat:'Games',url:'https://badmaash-games.vercel.app'},
 {id:'ustad',name:'Ustad-e-Sheri',cat:'Sites',url:'https://ustad-e-sheri.vercel.app',icon:'https://ustad-e-shayari.vercel.app/og.png'},
 {id:'tools',name:'Zama Tools',cat:'Tools',url:'https://mohammadzama111.github.io/zama-tools/',icon:'https://mohammadzama111.github.io/zama-tools/icon-512.png'},
 {id:'coreapp',name:'Zama Core app',cat:'Apps',apk:'https://zama-core.vercel.app/apk/zamacore-latest.apk',ver:'1.0.0',icon:'/icons/core.png'},
 {id:'studioapp',name:'Studio app',cat:'Apps',apk:'https://zama-studio-app.vercel.app/app/zama-studio-1.1.1.apk',ver:'1.1.1',icon:'/icons/studio.png'},
 {id:'osapp',name:'Zama OS app',cat:'Apps',apk:'https://zamaos.vercel.app/ZamaOS-1.5.apk',ver:'1.5',icon:'/icons/os.png'},
 {id:'caller',name:'Zama Caller',cat:'Apps',apk:'https://huggingface.co/datasets/husainilibrary/husaini-library-books/resolve/main/zama-caller-builds/ZamaCaller-2.2.apk',ver:'2.2',icon:'/icons/caller.png',note:'APK 2.2 - asli call par naam bolta hai ya nahi, ye abhi confirm nahi hua'},
 {id:'zmaster',name:'Zama Master',cat:'Sites',url:'https://zama-work-hub.vercel.app/master.html',lock:true,note:'Do gate ke peeche: Core login + Work Hub password'},
 {id:'zedit',name:'Zama Edit',cat:'Projects',note:'APK banti hai par abhi koi public link nahi - rebuild kar ke upload karna hai'},
 {id:'kahani',name:'Kahani Ka Sabak',cat:'Channels',url:'https://www.youtube.com/@kahani_ka_sabak',note:'YouTube channel - roz 18:30 ek video'},
 {id:'reel',name:'Reel Maker Studio',cat:'Projects',note:'Site 14 Nov 2026 ko delete hui. Code ka backup hai, live kuch nahi',state:'bad'}
];
const PRODUCT_ICONS={'Zama OS':'/icons/zamaos.svg','Zama Studio':'/icons/studio.png','Jarvis':'https://jarvis-sigma-lac.vercel.app/icons/icon.svg','Husaini Library':'https://zama-shai-book-library.edgeone.app/images/icon-512.png','Zama City':'https://zamacity.vercel.app/icons/og.png','Zama Share':'https://zama-share.vercel.app/favicon.ico','Zama Assistant':'https://zama-assistant.vercel.app/icons/android-chrome-512x512.png','The Spice Table':'https://the-spice-table-theta.vercel.app/icons/cafe-512.png','Bio site':'https://mohammadzama111.github.io/1-zama-photo.jpg'};
const CHANNEL_NOTES={'Ahkam Seekho':'YouTube + Instagram shorts','Islam Ki Tareekh':'YouTube animated series','The Moral Story AI':'Instagram reels','Zama Designs':'Account 4 Dec ko permanently disable hua'};
let LAUNCH_CACHE=null,LAUNCH_AT=0;
async function launcherAll(S,force){
  if(!force&&LAUNCH_CACHE&&Date.now()-LAUNCH_AT<60000)return LAUNCH_CACHE;
  const items=[];
  (S.data.products||[]).forEach(p=>{
    const gated=p.state==='password';
    items.push({id:'p_'+p.name.toLowerCase().replace(/[^a-z0-9]+/g,''),name:p.name,cat:/game/i.test(p.kind||'')?'Games':'Sites',url:p.url,icon:PRODUCT_ICONS[p.name]||'',lock:gated,note:p.note||''});
  });
  LAUNCH_EXTRA.forEach(e=>items.push(Object.assign({},e)));
  (S.data.channels||[]).forEach(c=>items.push({id:'c_'+c.name.toLowerCase().replace(/[^a-z0-9]+/g,''),name:c.name,cat:'Channels',note:CHANNEL_NOTES[c.name]||c.note||'',state:(c.name==='Zama Designs'?'bad':(c.state==='chal raha'?'ok':'wait'))}));
  await Promise.all(items.filter(i=>i.url).map(async i=>{
    let r=await siteCheck(i.url,6000);
    if(r.http===0){await new Promise(x=>setTimeout(x,900));r=await siteCheck(i.url,9000);}
    i.http=r.http;i.ms=r.ms;
    if(!i.state){
      if(r.http===200)i.state='ok';
      else if(r.http===401||r.http===403)i.state='ok';
      else if(r.http>=300&&r.http<400)i.state='wait';
      else if(r.http===0)i.state='wait';
      else i.state='bad';
    }
    if(r.http===401||r.http===403)i.lock=true;
  }));
  items.forEach(i=>{if(!i.state)i.state=i.apk?'ok':'wait';});
  LAUNCH_CACHE=items;LAUNCH_AT=Date.now();
  return items;
}
/* works page ke card par asli check ka waqt (shell ke baked build stamp ki jagah). */
const WORKS_LIVE_JS="<script>\n/* Works page par RUNTIME list. Shell ke andar works ki list baked hai, is liye naya kaam add karne par shell.enc dobara banana padta tha. Yahan /api/works se asli list aati hai (core usko DB se banata hai). Jo kaam DOM me hain unko chhua nahi jaata - sirf wo kaam dikhate hain jo baked list me hain hi nahi, ek alag patti me. Fetch fail ho to kuch nahi dikhta (jhooth nahi). */\n(function(){\n  function strip(list){\n    if(!list||!list.length)return;\n    var box=document.createElement('div');\n    box.setAttribute('data-zclive','1');\n    box.style.cssText='margin:14px 0;padding:12px 14px;border:1px solid rgba(255,255,255,.16);border-radius:12px;background:rgba(255,255,255,.04);font:14px/1.5 system-ui,sans-serif;';\n    var h=document.createElement('div');\n    h.textContent='Naye kaam (runtime list se - shell me baked nahi)';\n    h.style.cssText='font-weight:600;margin-bottom:8px;';\n    box.appendChild(h);\n    list.forEach(function(w){\n      var row=document.createElement('div');\n      row.style.cssText='padding:6px 0;border-top:1px solid rgba(255,255,255,.08);';\n      var a=document.createElement(w.url?'a':'span');\n      a.textContent=w.name||'(benaam)';\n      if(w.url){a.href=w.url;a.target='_blank';a.rel='noopener';a.style.color='inherit';}\n      row.appendChild(a);\n      var bits=[];\n      if(w.state)bits.push(w.state);\n      if(w.http)bits.push('http '+w.http);\n      if(w.ms)bits.push(w.ms+' ms');\n      if(bits.length){var m=document.createElement('span');m.textContent=' - '+bits.join(' - ');m.style.opacity='.7';row.appendChild(m);}\n      box.appendChild(row);\n    });\n    var host=document.querySelector('main')||document.body;\n    host.insertBefore(box,host.firstChild);\n  }\n  function run(){\n    if(document.querySelector('[data-zclive]'))return;\n    if(!document.querySelector('[data-chk]'))return;\n    fetch('/api/works',{credentials:'include'}).then(function(r){return r.ok?r.json():null;}).then(function(j){\n      if(!j||!j.works||!j.works.length)return;\n      var dom={};\n      document.querySelectorAll('[data-chk]').forEach(function(el){dom[el.getAttribute('data-chk')]=1;});\n      var missing=j.works.filter(function(w){return w&&w.name&&!dom[w.name];});\n      if(missing.length)strip(missing);\n    }).catch(function(){});\n  }\n  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();\n  setTimeout(run,1500);\n})();\n</script>";

const WORKS_CHK_JS="<script>\n/* Works page: har card par ASLI check ka waqt. Shell ke andar baked \"build: ...\" stamp purana rehta hai\n   (shell.enc rebuild ke bina wo badalta nahi), isliye yahan /r/works se asli checkedAt laa kar card par\n   \"check: <waqt>\" likhte hain. Jab tak jawab na aaye purana stamp jhooth bolta hai, isliye us jagah\n   \"check ho raha hai...\" dikhta hai; check fail ho to wahan kuch nahi (jhootha waqt kabhi nahi).\n   Cards SPA me baad me bante hain, isliye MutationObserver se naye cards bhi pakadte hain. */\n(function(){\n  var baked='';try{baked=(DATA.meta&&DATA.meta.checked)||'';}catch(e){}\n  var RESOLVED=null, FAILED=false, timer=null;\n  function fmt(ts){try{return new Date(ts).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});}catch(e){return '';}}\n  function find(name){var w=(RESOLVED&&RESOLVED.works)||[];for(var i=0;i<w.length;i++){if(w[i].name===name)return w[i];}return null;}\n  function apply(el){\n    if(!el||el.getAttribute('data-zcchk')==='done')return;\n    if(FAILED){el.textContent='';el.setAttribute('data-zcchk','done');return;}\n    if(RESOLVED){var w=find(el.getAttribute('data-chk'));var s=(w&&w.checkedAt)?fmt(w.checkedAt):'';\n      el.textContent=s?('check: '+s):'';el.setAttribute('data-zcchk','done');return;}\n    var tx=el.textContent||'';if(baked&&tx.indexOf(baked)>=0)el.textContent='check ho raha hai...';\n  }\n  function all(){var n=document.querySelectorAll('[data-chk]');for(var i=0;i<n.length;i++)apply(n[i]);}\n  function soon(){if(timer)return;timer=setTimeout(function(){timer=null;},60);all();}\n  all();\n  var mo=null;\n  try{mo=new MutationObserver(soon);mo.observe(document.body,{childList:true,subtree:true,characterData:true});}catch(e){}\n  setTimeout(function(){if(mo){try{mo.disconnect();}catch(e){}mo=null;}all();},600000);\n  fetch('/r/works',{credentials:'include'}).then(function(r){return r.ok?r.json():null;}).then(function(j){\n    if(!j||!j.works){FAILED=true;}else{RESOLVED=j;}\n    all();\n    console.log('works: check ka waqt - '+(RESOLVED?'asli waqt lagaya':'nahi aaya, kuch nahi likha'));\n  }).catch(function(e){FAILED=true;all();console.error('works: check ka waqt nahi aaya: '+e);});\n})();\n</script>";

/* ---- Zama Store (static bundle) ---------------------------------------------
   store/ folder me poora static store hai (index.html, data/apps.json, icons/).
   Core ke andar se /store khulta hai - koi naya server nahi, koi build nahi.
   Bundle ke relative paths hain, is liye /store/ par bhi wahi chalta hai. */
const STORE_DIR=require('path').join(__dirname,'store');
const STORE_TYPES={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png',
  '.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.ico':'image/x-icon'};
function storeFile(rel){
  try{
    const clean=String(rel||'index.html').replace(/\\/g,'/').replace(/\.\./g,'').replace(/^\/+/,'')||'index.html';
    const full=require('path').join(STORE_DIR,clean);
    if(full.indexOf(STORE_DIR)!==0)return null;
    const body=require('fs').readFileSync(full);
    const ext=require('path').extname(full).toLowerCase();
    return {body:body,type:STORE_TYPES[ext]||'application/octet-stream'};
  }catch(e){return null;}
}
/* /api/store/apps - list yahan banti hai: bundle ka apps.json base hai (har number asli APK se
   collect hua tha), aur jis app ki site par /app/version.json hai uske version/size/sha wahan se
   LIVE aate hain. Feed na mile to base hi sach rehta hai - "pata nahi" kabhi nahi. */
const STORE_CACHE={at:0,val:null};
/* Jahan default raasta kaam nahi karta (site ka page alag jagah hai) - wahan feed seedha likha hai. */
const FEED_FIX={
  streetempire:'https://zamacity.vercel.app/apk/version.json',
  assistant:'https://zama-assistant.vercel.app/app/version.json',
  share:'https://zama-share.vercel.app/app/version.json'
};
async function storeApps(){
  if(STORE_CACHE.val&&Date.now()-STORE_CACHE.at<5*60*1000)return STORE_CACHE.val;
  let base=[];
  try{base=JSON.parse(require('fs').readFileSync(require('path').join(STORE_DIR,'data','apps.json'),'utf8'));}catch(e){base=[];}
  const out=[];
  for(const a of base){
    const row=Object.assign({},a);
    row.live=false; row.feed=null; row.feed_error=null;
    /* Feed ka pata har app par ek jaisa nahi hai: kisi ka /app/version.json, kisi ka
       /apk/version.json, aur jinka site ek .html page hai wahan se root nikalna padta hai.
       Isliye upar se neeche koshish hoti hai - pehla jo jawab de wahi sach hai. */
    const site=a.site?String(a.site):'';
    const origin=(function(u){try{return new URL(u).origin;}catch(e){return '';}})(site);
    const cands=[];
    if(FEED_FIX[a.id])cands.push(FEED_FIX[a.id]);
    if(site&&!/\.html?$/i.test(site))cands.push(site.replace(/\/+$/,'')+'/version.json');
    if(origin){cands.push(origin+'/app/version.json');cands.push(origin+'/apk/version.json');}
    if(site&&/\.html?$/i.test(site))cands.unshift(site.replace(/\/[^/]*$/,'')+'/apk/version.json');
    for(const feed of cands){
      try{
        const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),4000);
        const r=await fetch(feed,{signal:ctl.signal,cache:'no-store'});
        clearTimeout(to);
        if(!r.ok){row.feed_error='HTTP '+r.status;continue;}
        const d=await r.json();
        const v=d.versionName||d.version;
        if(!v)continue;
        row.version=String(v);row.live=true;row.feed=feed;row.feed_error=null;
        if(d.versionCode)row.versionCode=d.versionCode;
        if(d.sizeBytes||d.size)row.bytes=d.sizeBytes||d.size;
        if(d.sha256)row.sha256=d.sha256;
        if(d.apkUrl)row.apkUrl=d.apkUrl;
        break;
      }catch(e){row.feed_error=(e&&e.name==='AbortError')?'timeout':String((e&&e.message)||e);}
    }
    out.push(row);
  }
  /* Har app ki "file check" line: jo app apni site par version.json deta hai, uska sha256
     asli APK file se match karta hai ya nahi. Ye wahi check hai jo MZ Player jaisa bug pakadta hai
     (feed ek cheez kehta, file doosri hoti). Badi file (2 MB se zyada) par check nahi karte -
     har page load par 15 APK download karna bewakoofi hai; wahan saaf "bada hai, check nahi hua". */
  const SMALL=2*1024*1024;
  async function health(row){
    const url=row.apkUrl||row.url;
    if(!url)return {state:'no_url'};
    if(row.bytes&&row.bytes>SMALL)return {state:'big'};
    try{
      const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),5000);
      const r=await fetch(url,{signal:ctl.signal,cache:'no-store'});
      clearTimeout(to);
      if(!r.ok)return {state:'unreachable',http:r.status};
      const buf=Buffer.from(await r.arrayBuffer());
      const sha=crypto.createHash('sha256').update(buf).digest('hex');
      const want=String(row.sha256||'').toLowerCase();
      if(!want)return {state:'no_catalogue_sha',sha:sha.slice(0,16)};
      return {state:(sha===want)?'match':'mismatch',sha:sha.slice(0,16),bytes:buf.length};
    }catch(e){return {state:(e&&e.name==='AbortError')?'timeout':'error'};}
  }
  await Promise.all(out.map(async function(row){row.sha=(row.sha256||'').slice(0,16);row.health=await health(row);}));
  /* armv7/universal pehle: purane phone (jaisa user ka) par 64-bit APK install hi nahi hota. */
  out.sort(function(a,b){
    const rank=function(x){
      const abi=(x.abis||[]).join(' ').toLowerCase();
      if(!abi||abi.indexOf('armeabi-v7a')>=0||abi.indexOf('universal')>=0)return 0;
      if(abi.indexOf('arm64')>=0)return 1;
      return 2;
    };
    return rank(a)-rank(b)||String(a.name||'').localeCompare(String(b.name||''));
  });
  const val={ok:true,generated_at:new Date().toISOString(),apps:out,
    count:out.length,live_count:out.filter(function(x){return x.live;}).length,
    health_counts:out.reduce(function(m,x){const k=(x.health&&x.health.state)||'unknown';m[k]=(m[k]||0)+1;return m;},{})};
  STORE_CACHE.at=Date.now();STORE_CACHE.val=val;
  return val;
}

const STORE_JS = '<script>\n' +
'/* Store tab: sirf tab dikhta hai jab store asli me chalta ho.\n' +
'   Pehle /api/store/apps se poochhte hain - jawab na aaye to kuch nahi jodte (adhoora tab nahi).\n' +
'   Nav milta hai to usme link, warna neeche ek pill (shell ka andar ka DOM badal sakta hai). */\n' +
'(function(){\n' +
'  function pill(){\n' +
'    if(document.getElementById("zstore-pill"))return;\n' +
'    var a=document.createElement("a");a.id="zstore-pill";a.href="/store";a.textContent="Store";\n' +
'    a.style.cssText="position:fixed;right:18px;bottom:18px;z-index:2147483000;background:#1f6b4f;color:#fff;font:700 14px/1 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;padding:12px 16px;border-radius:999px;text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,.35);border:1px solid #175640";\n' +
'    document.body.appendChild(a);\n' +
'  }\n' +
'  function nav(){\n' +
'    var c=["nav","[role=navigation]","aside",".nav",".rail",".sidebar",".tabs"];\n' +
'    for(var i=0;i<c.length;i++){var el=document.querySelector(c[i]);if(!el)continue;\n' +
'      if(el.querySelector("[data-zstore]"))return true;\n' +
'      var a=document.createElement("a");a.href="/store";a.setAttribute("data-zstore","1");a.textContent="Store";\n' +
'      a.style.cssText="display:block;padding:10px 14px;margin:6px 8px;border-radius:10px;color:inherit;text-decoration:none;font-weight:600";\n' +
'      el.appendChild(a);return true;}\n' +
'    return false;\n' +
'  }\n' +
'  fetch("/api/store/apps",{credentials:"include"}).then(function(r){return r.ok?r.json():null}).then(function(j){\n' +
'    if(!j||!j.ok||!j.count)return;\n' +
'    if(!nav())pill();\n' +
'  }).catch(function(){});\n' +
'})();\n' +
'</script>';

/* Login page par APK ka seedha raasta. Page ke apne form ke neeche ek chhoti line, taaki jise
   sirf app chahiye use password ke peeche na rukna pade. Naya page nahi - wahi /app/ jo pehle se public hai. */
const LOGIN_APK_JS='<a id="zapk-link" href="/app/" style="display:block;text-align:center;margin:16px auto 0;color:#8fd0b3;font:600 13px/1.5 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;text-decoration:none">APK download karo (bina login) &rarr;</a>';

function appHtml(h){
  h=String(h);
  if(h.indexOf("</body>")<0)return h;
  /* Works ka check sirf un pages par jahan cards hain; Store ka link har page par. */
  var out=h;
  if(h.indexOf("data-chk")>=0){out=out.replace("</body>",WORKS_CHK_JS+"</body>");out=out.replace("</body>",WORKS_LIVE_JS+"</body>");}
  out=out.replace("</body>",STORE_JS+"</body>");
  /* Login page par APK ka raasta: jise password yaad nahi, ya jo sirf app laana chahta hai, wo yahan
     atakta tha. Sirf us page par lagta hai jispar password ka field ho (shell ke andar wale pages par nahi). */
  if(/type=["']?password/i.test(out)){
    var out2=out.replace("</body>",LOGIN_APK_JS+"</body>");
    if(out2===out)out2=out+LOGIN_APK_JS;
    out=out2;
  }
  return out;
}

module.exports=async function(req,res){
  const ip=String(req.headers['x-forwarded-for']||'x').split(',')[0].trim();
  const O=origin(req);
  const url=new URL(req.url,O);
  const p0=url.pathname;
  const p=(p0.indexOf('/r/')===0)?('/api/'+p0.slice(3)):p0;
  /* /version.txt - sirf stamp: site ka naam, build ka waqt, commit sha. Koi raaz nahi, isliye gate ke bahar.
     Waqt BUILD-STAMP.txt se aata hai (build ke waqt scripts/stamp-build.js likhta hai; na chale to commit ke
     waqt scripts/stamp-commit.sh). Vercel function ko build ka waqt nahi milta - bundle ki file mtime 2018
     nikal aati hai - isliye mtime par bharosa nahi; aur stamp na mile to waqt hi nahi likhte, jhoota nahi. */
  if(p==='/version.txt'){
    const fs=require('fs'), path=require('path');
    const shaEnv=String(process.env.VERCEL_GIT_COMMIT_SHA||'').slice(0,12);
    let t='', sha=shaEnv;
    try{
      const raw=fs.readFileSync(path.join(__dirname,'BUILD-STAMP.txt'),'utf8').trim();
      const parts=raw.split(/\s+/);
      const d=new Date(parts[1]||'');
      if(!isNaN(d.getTime()) && d.getUTCFullYear()>=2024) t=d.toISOString().replace(/\.\d+Z$/,'Z');
      if(!sha && parts[2] && parts[2]!=='unknown') sha=parts[2];
    }catch(e){console.error('version.txt: BUILD-STAMP.txt nahi padha: '+(e&&e.message));}
    return send(res,200,'zama-core'+(t?' '+t:'')+(sha?' '+sha:'')+'\n',{'content-type':'text/plain; charset=utf-8','cache-control':'no-store'});
  }
  if(p==='/healthz')return send(res,200,'ok',{'content-type':'text/plain'});
  /* /app/ - app download page, bina login. Sirf app laane ke liye khula hai: yahan koi private data nahi,
     sirf version + APK ka link (jo pehle se /apk/ par public hai). Gate ke baad wala shell yahin nahi khulta.
     Kyun: bina login /app/ kholne wale ko login page dikhta tha, download page nahi. */
  if(p==='/app'||p==='/app/'||p==='/app/index.html'){
    /* APK ka sach ek jagah: APK-STAMP.json build ke waqt banti hai (scripts/stamp-build.js repo ke
       zamacore-latest.apk ko hash karke likhta hai). Env var pehle, phir stamp, phir purana default. */
    let st={};
    try{st=JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'APK-STAMP.json'),'utf8'))||{};}catch(e){}
    const url=process.env.CORE_APK_URL||st.url||'/apk/zamacore-latest.apk';
    const ver=process.env.CORE_APK_VERSION||st.version||'1.0.0';
    const size=parseInt(process.env.CORE_APK_SIZE||st.sizeBytes||'70517',10);
    const sha=process.env.CORE_APK_SHA||st.sha256||'2995f6b13f1a4d0a23478678640c2b029ecdc02b9eb8dcf6148ddd10973cc3e2';
    const kb=(size/1024).toFixed(1);
    const dl='https://'+req.headers.host+url;
    return html(res,200,'<!doctype html><html lang="hi"><head><meta charset="utf-8">'
      +'<meta name="viewport" content="width=device-width,initial-scale=1"><title>Zama Core - APK download</title>'
      +'<style>body{background:#081712;color:#eef5f1;font:16px/1.6 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center}'
      +'.c{max-width:380px}.b{width:56px;height:56px;border-radius:17px;background:#0f2b21;border:1px solid #1b3529;color:#e8c06a;font-weight:800;display:grid;place-items:center;margin:0 auto 16px;font-size:24px}'
      +'h1{font-size:20px;margin:0 0 6px}p{color:#95ada2;font-size:14px;margin:0 0 16px}'
      +'.btn{display:block;text-decoration:none;background:#1f6b4f;color:#fff;font-weight:700;font-size:16px;padding:15px 18px;border-radius:12px;border:1px solid #175640}'
      +'.meta{color:#7f978c;font-size:12.5px;margin:14px 0 0;word-break:break-all}'
      +'.note{color:#7f978c;font-size:12.5px;margin:18px 0 0;border-top:1px solid #1b3529;padding-top:14px}</style></head><body><div class="c">'
      +'<div class="b">Z</div><h1>Zama Core</h1>'
      +'<p>Saari sites ka ek hi darwaza. APK yahin se download karo.</p>'
      +'<a class="btn" href="'+dl+'">APK download karo ('+kb+' KB)</a>'
      +'<div class="meta">version '+ver+' | Android 5+ | sha256 '+sha.slice(0,16)+'...</div>'
      +'<div class="note">App ke andar wahi password chalta hai jo sites par hai. Ye page khula hai sirf app laane ke liye.</div>'
      +'</div></body></html>',{});
  }
  /* Zama Store - naya route, purane route chhue nahi. Bundle na ho to saaf 404. */
  /* /store par trailing slash zaroori hai: store ke andar relative paths hain (data/apps.json,
     icons/...), aur bina slash ke wo /data/apps.json ban jate hain -> "data load nahi hua".
     Isliye /store ko /store/ par bhejte hain. */
  if(p==='/store')return send(res,302,'',{'location':'/store/'});
  if(p==='/store/'||p==='/store/index.html'){
    const f=storeFile('index.html');
    if(!f)return send(res,404,'store bundle nahi mila',{'content-type':'text/plain; charset=utf-8'});
    return send(res,200,f.body,{'content-type':f.type,'cache-control':'public, max-age=60'});
  }
  if(p.indexOf('/store/')===0){
    const f=storeFile(p.slice('/store/'.length));
    if(!f)return send(res,404,'not found',{'content-type':'text/plain; charset=utf-8'});
    return send(res,200,f.body,{'content-type':f.type,'cache-control':'public, max-age=300'});
  }
  if(p==='/api/store/apps'&&req.method==='GET'){
    const j=await storeApps();
    return send(res,200,JSON.stringify(j),{'content-type':'application/json; charset=utf-8'});
  }
  let S;try{S=await shell(req);}catch(e){return send(res,500,'shell load failed',{'content-type':'text/plain'});}
  if(p==='/api/core'){
    const k=req.headers['x-core-key']||'';
    const a=Buffer.from(String(k)),b=Buffer.from(CORE_KEY);
    if(!(a.length===b.length&&crypto.timingSafeEqual(a,b)))return send(res,401,'{"ok":false}',{'content-type':'application/json'});
    const D=S.data;
    const body={ok:true,generated:D.meta.generated,counts:D.master.counts,
      atke:D.master.works.filter(w=>w.state==='atka').map(w=>w.title),
      chalrahe:D.master.works.filter(w=>w.state==='chal raha').length,
      khule:D.master.works.filter(w=>w.state==='khula').length,
      products:D.products.map(x=>({name:x.name,state:x.state,url:x.url}))};
    return send(res,200,JSON.stringify(body),{'content-type':'application/json'});
  }


  if(p.indexOf('/s/')===0){
    const tok=p.slice(3);
    try{
      const j=await sql('select id,work,level,recipient,expires,revoked from shares where token_hash=$1 limit 1',[sha(tok)]);
      const row=(j.rows||[])[0];
      const bad=!row||row.revoked||new Date(row.expires).getTime()<Date.now();
      if(bad)return html(res,410,sharePage(null),{});
      await sql('insert into share_views(share_id,ip) values($1,$2)',[row.id,ip]);
      const prod=(S.data.products||[]).filter(function(x){return x.name===row.work;})[0]||{name:row.work};
      return html(res,200,sharePage({work:prod,level:row.level,expires:row.expires}),{});
    }catch(e){return html(res,410,sharePage(null),{});}
  }




  if(p==='/api/session'&&req.method==='POST'){
    if(blocked(ip))return send(res,429,'{"ok":false,"error":"too many"}','application/json');
    const b=await readBody(req);
    const pw=(b&&b.password)||'';
    if(!pw||typeof pw!=='string'){noteFail(ip);return send(res,400,'{"ok":false,"error":"password"}','application/json');}
    if(!(await hubOk(pw))){noteFail(ip);return send(res,401,'{"ok":false,"error":"wrong"}','application/json');}
    tries.delete(ip);
    const exp=Date.now()+MAXAGE*1000;
    return send(res,200,JSON.stringify({ok:true,token:sign(exp),expires:exp}),'application/json');
  }
  if(p==='/api/works'&&req.method==='GET'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    try{
      const c=await sql('select name,url,status,ms,ts from checks',[]);
      const map={};(c.rows||[]).forEach(function(r){map[r.name]=r;});
      const items=(S.data.products||[]).map(function(x){const k=map[x.name]||{};return {name:x.name,kind:x.kind,url:x.url,state:x.state,note:x.note,checked:x.checked,http:k.status||null,ms:k.ms||null,checkedAt:k.ts||null};});
      return send(res,200,JSON.stringify({ok:true,generated:S.data.meta.generated,works:items,apks:S.data.apks||[]}),'application/json');
    }catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  /* Shell ke andar se aane wale agent-registry calls. Ye do routes Hub par hain
     (zama-work-hub/api/claim.js, api/event.js). Shell core par chalta hai, is liye
     yahan se seedha Hub par bhej dete hain aur jawab jaisa aaya waisa wapas karte hain.
     Isse shell me kuch badalne ki zaroorat nahi padti. */
  if((p==='/api/claim'||p==='/api/event')&&req.method==='POST'){
    const target='https://zama-work-hub.vercel.app'+p;
    try{
      const b=await readBody(req);
      const h={'content-type':'application/json'};
      ['authorization','x-ship-sig','x-agent-token'].forEach(function(k){if(req.headers[k])h[k]=req.headers[k];});
      const ac=new AbortController();const to=setTimeout(function(){ac.abort();},12000);
      const r=await fetch(target,{method:'POST',headers:h,body:JSON.stringify(b||{}),signal:ac.signal});
      clearTimeout(to);
      const t=await r.text();
      return send(res,r.status,t,'application/json');
    }catch(e){
      return send(res,502,JSON.stringify({ok:false,error:'hub tak nahi pahuncha'}),'application/json');
    }
  }
  if(p==='/api/cron'||p==='/api/cron2'){
    const k=String(req.headers['authorization']||'').replace(/^Bearer\s+/i,'')||String(url.searchParams.get('k')||'');
    const want=process.env.CRON_SECRET||'';
    if(!want||k!==want)return send(res,401,'{"ok":false}','application/json');
    try{
      const S2=S;const results={};
      const defs=(p==='/api/cron2')?AUTO_DEFS.filter(d=>d.id==='repo_sync'):AUTO_DEFS;
      for(const d of defs){
        try{const r=await runAuto(d.id,S2);const w=await autoSave(d.id,'ok',JSON.stringify(r));results[d.id]={ok:true,stored:w,result:r};}
        catch(e){await autoSave(d.id,'fail',JSON.stringify({error:e.message}));results[d.id]={ok:false,error:e.message};}
      }
      return send(res,200,JSON.stringify({ok:true,ran:results}),'application/json');
    }catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/automations'&&req.method==='GET'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const a=await autoAll();
    const list=AUTO_DEFS.map(d=>{const r=a.rows[d.id]||null;return {id:d.id,name:d.name,note:d.note,last:r?{ts:r.ts,status:r.status,result:r.result,summary:autoSummary(d.id,r.result)}:null};});
    return send(res,200,JSON.stringify({ok:true,store:a.store,automations:list}),'application/json');
  }
  if(p==='/api/automations/run'&&req.method==='POST'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const b=await readBody(req);
    const id=String(b.id||'');
    if(!AUTO_DEFS.some(d=>d.id===id))return send(res,400,'{"ok":false}','application/json');
    try{
      const r=await runAuto(id,S);
      const w=await autoSave(id,'ok',JSON.stringify(r));
      return send(res,200,JSON.stringify({ok:true,id,stored:w,result:r}),'application/json');
    }catch(e){await autoSave(id,'fail',JSON.stringify({error:e.message}));return send(res,500,JSON.stringify({ok:false,error:e.message}),'application/json');}
  }
  if(p==='/api/launcher'&&req.method==='GET'){
    if(!valid(sess(req))&&!validMaster(mCookie(req)))return send(res,401,'{"ok":false}','application/json');
    try{
      const items=await launcherAll(S,url.searchParams.get('f')==='1');
      const c={};items.forEach(i=>{c[i.state]=(c[i.state]||0)+1;});
      return send(res,200,JSON.stringify({ok:true,at:new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}),count:items.length,states:c,items:items}),'application/json');
    }catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/tools'&&req.method==='GET'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    try{
      const all=await toolsAll();
      const q=String(url.searchParams.get('q')||'').trim().toLowerCase().slice(0,60);
      const off=Math.max(0,parseInt(url.searchParams.get('offset')||'0',10)||0);
      const lim=Math.min(100,Math.max(1,parseInt(url.searchParams.get('limit')||'40',10)||40));
      let list=all;
      if(q)list=all.filter(t=>t.name.toLowerCase().indexOf(q)>=0||t.slug.indexOf(q)>=0||t.desc.toLowerCase().indexOf(q)>=0);
      const page=list.slice(off,off+lim).map(t=>Object.assign({},t,{url:'https://mohammadzama111.github.io/zama-tools/#/auto/'+encodeURIComponent(t.slug)}));
      return send(res,200,JSON.stringify({ok:true,total:list.length,all:all.length,offset:off,count:page.length,tools:page}),'application/json');
    }catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/doors'&&req.method==='GET'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    try{
      const rows=await doorsLive(S,url.searchParams.get('f')==='1');
      return send(res,200,JSON.stringify({ok:true,at:new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}),doors:rows}),'application/json');
    }catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/settings'&&req.method==='GET'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const o=await settingsAll();
    return send(res,200,JSON.stringify({ok:true,settings:o}),'application/json');
  }
  if(p==='/api/settings'&&req.method==='POST'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const b=await readBody(req);
    const k=String(b.k||'').slice(0,40),v=String(b.v||'').slice(0,200);
    if(!k)return send(res,400,'{"ok":false}','application/json');
    const where=await settingsPut(k,v);
    return send(res,200,JSON.stringify({ok:true,stored:where,k,v}),'application/json');
  }
  if(p==='/api/master'&&req.method==='GET'){
    if(!valid(sess(req))&&!validMaster(mCookie(req)))return send(res,401,'{"ok":false}','application/json');
    return send(res,200,JSON.stringify({ok:true,generated:S.data.meta.generated,counts:S.data.master.counts,works:S.data.master.works,agents:S.data.master.agents}),'application/json');
  }



  if(p==='/api/library'&&req.method==='GET'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const LIB_URL=process.env.LIB_SUPABASE_URL||'https://ruwtcyjaqwujtlncpure.supabase.co';
    const LIB_KEY=process.env.LIB_SUPABASE_KEY||'sb_publishable_wdMlDUIT0jzJImPlyexzbQ_kA5eSP49';
    const q=String(url.searchParams.get('q')||'').trim().slice(0,80);
    const cat=String(url.searchParams.get('cat')||'').trim().slice(0,40);
    const lim=Math.min(40,Math.max(1,parseInt(url.searchParams.get('limit')||'20',10)||20));
    const off=Math.max(0,parseInt(url.searchParams.get('offset')||'0',10)||0);
    const H={apikey:LIB_KEY,authorization:'Bearer '+LIB_KEY};
    if(url.searchParams.get('cats')){
      try{
        const now=Date.now();
        if(CATS&&now-CATS.ts<600000)return send(res,200,JSON.stringify({ok:true,cats:CATS.list}),'application/json');
        const r=await fetch(LIB_URL+'/rest/v1/books?select=category&limit=1000',{headers:H});
        if(!r.ok)throw new Error('lib '+r.status);
        const rows=await r.json();
        const names=Array.from(new Set(rows.map(function(x){return String(x.category||'').trim()||'Other';})));
        const counted=await Promise.all(names.map(async function(nm){
          try{
            const q=await fetch(LIB_URL+'/rest/v1/books?select=id&limit=1&category=eq.'+encodeURIComponent(nm),{headers:Object.assign({prefer:'count=exact'},H)});
            const cr=q.headers.get('content-range')||'';
            const t=cr.split('/')[1];
            return {name:nm,n:(t&&/^\d+$/.test(t))?parseInt(t,10):0};
          }catch(e){return {name:nm,n:0};}
        }));
        const list=counted.sort(function(a,b){return b.n-a.n;});
        CATS={ts:now,list:list};
        return send(res,200,JSON.stringify({ok:true,cats:list}),'application/json');
      }catch(e){return send(res,500,'{"ok":false}','application/json');}
    }
    const cols='id,title,author,category,description,file_url';
    let qs='/rest/v1/books?select='+cols+'&limit='+lim+'&offset='+off+'&order=title.asc';
    if(cat)qs+='&category=eq.'+encodeURIComponent(cat);
    if(q){
      const safe=q.replace(/[(),*]/g,' ').trim();
      qs+='&or=(title.ilike.*'+encodeURIComponent(safe)+'*,author.ilike.*'+encodeURIComponent(safe)+'*)';
    }
    try{
      const r=await fetch(LIB_URL+qs,{headers:Object.assign({prefer:'count=exact'},H)});
      if(!r.ok)throw new Error('lib '+r.status);
      const rows=await r.json();
      let total=rows.length;
      const cr=r.headers.get('content-range')||'';
      const sl=cr.split('/')[1];
      if(sl&&/^\d+$/.test(sl))total=parseInt(sl,10);
      return send(res,200,JSON.stringify({ok:true,q:q,cat:cat,count:rows.length,total:total,offset:off,books:rows}),'application/json');
    }catch(e){return send(res,500,'{"ok":false}','application/json');}
  }

  if(p==='/api/brain'&&req.method==='GET'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const prov=[];
    if(process.env.GEMINI_API_KEY)prov.push('gemini');
    if(process.env.OPENROUTER_API_KEY)prov.push('openrouter');
    if(process.env.POLLINATIONS_TOKEN)prov.push('pollinations');
    return send(res,200,JSON.stringify({ok:true,configured:prov.length>0,providers:prov}),'application/json');
  }

  /* Dono path par BILKUL same JSON: /apk/version.json aur /app/version.json.
     Shipped apps me se kuch /app/version.json maangte hain, isliye ek hi route dono par. */
  if(p==='/apk/version.json'||p==='/app/version.json'){
    const url=process.env.CORE_APK_URL||'/apk/zamacore-latest.apk';
    const ver=process.env.CORE_APK_VERSION||'1.0.0';
    const size=parseInt(process.env.CORE_APK_SIZE||'70517',10);
    const sha=process.env.CORE_APK_SHA||'2995f6b13f1a4d0a23478678640c2b029ecdc02b9eb8dcf6148ddd10973cc3e2';
    const abs='https://'+req.headers.host+url;
    /* apkUrl aur url dono: purane apps sirf url padhte hain, naye apkUrl - dono ek hi file par jate hain. */
    const body={version:ver,versionName:ver,versionCode:parseInt(process.env.CORE_APK_VERSION_CODE||'1',10),package:process.env.CORE_APK_PACKAGE||'com.zama.core',size:size,sizeBytes:size,url:abs,apkUrl:abs,sha256:sha,available:true,minAndroid:5,min_android:5,notes:'Zama Core 1.0.0 - native, armv7, 0 WebView.'};
    return send(res,200,JSON.stringify(body),'application/json');
  }
  if(p==='/apk/zamacore-latest.apk'){
    const url=process.env.CORE_APK_URL||'';
    if(url){res.statusCode=302;res.setHeader('location',url);res.setHeader('cache-control','no-store');return res.end();}
    return html(res,200,'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Zama Core app</title><style>body{background:#081712;color:#eef5f1;font:16px/1.6 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center}.c{max-width:360px}.b{width:56px;height:56px;border-radius:17px;background:#0f2b21;border:1px solid #1b3529;color:#e8c06a;font-weight:800;display:grid;place-items:center;margin:0 auto 16px;font-size:24px}h1{font-size:20px;margin:0 0 8px}p{color:#95ada2;font-size:14px}</style></head><body><div class="c"><div class="b">Z</div><h1>App jald aa raha hai</h1><p>Zama Core ka native app abhi ban raha hai. Taiyar hote hi yahi button se download ho jayega.</p></div></body></html>',{});
  }

  if(p==='/api/status'&&req.method==='GET'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    try{
      const prev=await sql('select name,url,status,ms,ts from checks',[]);
      const rows=prev.rows||[];
      const newest=rows.reduce(function(a,x){const t=new Date(x.ts).getTime();return t>a?t:a;},0);
      if(rows.length&&Date.now()-newest<10*60*1000){
        return send(res,200,JSON.stringify({ok:true,cached:true,items:rows}),'application/json');
      }
      const targets=(S.data.products||[]).filter(function(x){return x.url;}).map(function(x){return {name:x.name,url:x.url};})
        .concat((S.data.apks||[]).map(function(a){return {name:a.name,url:a.url};}));
      const out=await Promise.all(targets.map(async function(t){
        const t0=Date.now();
        try{
          const ac=new AbortController();const to=setTimeout(function(){ac.abort();},9000);
          const r=await fetch(t.url,{method:'GET',headers:{'range':'bytes=0-0','user-agent':'ZamaCoreCheck/1'},redirect:'follow',signal:ac.signal});
          clearTimeout(to);
          return {name:t.name,url:t.url,status:r.status,ms:Date.now()-t0};
        }catch(e){ return {name:t.name,url:t.url,status:0,ms:Date.now()-t0}; }
      }));
      for(const o of out){
        await sql('insert into checks(name,url,status,ms,ts) values($1,$2,$3,$4,now()) on conflict (name) do update set url=$2,status=$3,ms=$4,ts=now()',[o.name,o.url,o.status,o.ms]);
      }
      return send(res,200,JSON.stringify({ok:true,cached:false,items:out}),'application/json');
    }catch(e){return send(res,500,'{"ok":false}','application/json');}
  }

  if(p==='/api/ask'&&req.method==='POST'){
    /* Do raaste, dono apne: browser session (owner) aur read-scope key (Jarvis ki awaaz,
       key server par rehti hai). Purana session raasta waisa hi hai - kuch toota nahi. */
    if(!(valid(sess(req))||can(await authKey(req),'read')))return send(res,401,'{"ok":false}','application/json');
    const b=await readBody(req);
    const q=String(b.q||'').trim().slice(0,300);
    if(!q)return send(res,400,'{"ok":false}','application/json');
    const low=q.toLowerCase();
    const P=S.data.products||[];
    const findWork=function(txt){
      const t=txt.toLowerCase();
      let best=null;
      P.forEach(function(x){ const n=x.name.toLowerCase(); if(t.indexOf(n)>=0&&(!best||n.length>best.name.length))best=x; });
      return best;
    };
    try{
      if(low.indexOf('share')===0||low.indexOf('share ')>-1||low.indexOf('share karo')>=0){
        const w=findWork(q);
        if(!w)return send(res,200,JSON.stringify({ok:true,answer:'Which work? Say: share Zama City'}),'application/json');
        const token=crypto.randomBytes(24).toString('base64url');
        const id='s_'+crypto.randomBytes(6).toString('hex');
        const exp=new Date(Date.now()+7*86400000).toISOString();
        await sql('insert into shares(id,token_hash,work,level,recipient,expires) values($1,$2,$3,$4,$5,$6::timestamptz)',[id,sha(token),w.name,3,'',exp]);
        const link='https://'+req.headers.host+'/s/'+token;
        return send(res,200,JSON.stringify({ok:true,answer:'Share link for '+w.name+' (7 days): '+link,url:link}),'application/json');
      }
      if(low.indexOf('toota')>=0||low.indexOf('broken')>=0||low.indexOf('down')>=0||low.indexOf('fail')>=0){
        const bad=P.filter(function(x){return x.state==='down';});
        return send(res,200,JSON.stringify({ok:true,answer:bad.length?('Broken right now: '+bad.map(function(x){return x.name;}).join(', ')):'Nothing is marked broken.'}),'application/json');
      }
      if(low.indexOf('master')>=0||low.indexOf('kaam')>=0||low.indexOf('work left')>=0){
        const c=S.data.master.counts;
        return send(res,200,JSON.stringify({ok:true,answer:'Master: '+c.total+' tasks, '+c.run+' running, '+c.stuck+' stuck, '+c.open+' open.'}),'application/json');
      }
      if(low.indexOf('aaj')>=0||low.indexOf('status')>=0||low.indexOf('report')>=0||low.indexOf('hua')>=0){
        const r=await sql('select distinct on (agent) agent,work,now,ts from reports order by agent, ts desc',[]);
        const rows=r.rows||[];
        const silent=rows.filter(function(x){return (Date.now()-new Date(x.ts).getTime())>6*3600000;});
        const live=P.filter(function(x){return x.state==='live';}).length;
        return send(res,200,JSON.stringify({ok:true,answer:live+' works live, '+P.length+' total. Agents reporting: '+rows.length+'. Silent over 6h: '+(silent.length?silent.map(function(x){return x.agent;}).join(', '):'none')+'.'}),'application/json');
      }
      if(low.indexOf('yaad rakho')>=0||low.indexOf('remember')>=0){
        await sql('insert into memos(words,decided) values($1,$2)',[q,'']);
        return send(res,200,JSON.stringify({ok:true,answer:'Noted.'}),'application/json');
      }
      const ctx=await context(S);
      const sys='You are Zama Core, the owner personal system. Answer ONLY from the DATA below. If the answer is not in the data, say plainly that this data is not available yet. Never invent numbers, names or status. Keep it to 2 short sentences. Owner speaks Roman Hindi or English; reply in the same language he used.';
      const ai=await aiAsk(sys,'DATA:\n'+ctx+'\n\nQUESTION: '+q);
      if(ai)return send(res,200,JSON.stringify({ok:true,answer:ai,brain:'ai'}),'application/json');
      const big=/banao|bana do|build|make|deploy|video|app\b/.test(low);
      if(big){
        await sql('insert into requests(title,detail,kind) values($1,$2,$3)',[q.slice(0,120),q,'big']);
        return send(res,200,JSON.stringify({ok:true,answer:'This is a big job, so I sent it to the Master agent. You will see the result here.',brain:'rule'}),'application/json');
      }
      return send(res,200,JSON.stringify({ok:true,answer:'Abhi AI model set nahi hai, isliye main sirf apne data se bata sakta hoon. Ye hai:\n'+ctx,brain:'data'}),'application/json');
    }catch(e){return send(res,500,'{"ok":false,"answer":"Kuch gadbad hui, dobara try karo."}','application/json');}
  }
  if(p==='/api/requests'&&req.method==='GET'){
    const k=await authKey(req);
    if(!(valid(sess(req))||can(k,'read')))return send(res,401,'{"ok":false}','application/json');
    try{const j=await sql('select id,title,detail,kind,status,created from requests order by created asc limit 100',[]);
      return send(res,200,JSON.stringify({ok:true,requests:j.rows||[]}),'application/json');}
    catch(e){return send(res,500,'{"ok":false}','application/json');}
  }



  // ---- Core Studio: poster, thumbnail, cover, quote card ----
  if(p.indexOf('/api/studio')===0){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const dbReady=async function(){ try{ await studioTable(); return true; }catch(e){ return false; } };
    const TPL={
      poster:{w:768,h:1024,style:'poster design, bold urdu typography, clean layout, gold and deep green, islamic geometric pattern, high detail'},
      thumb:{w:1280,h:720,style:'youtube thumbnail, big bold text space, high contrast, dramatic lighting, eye catching'},
      cover:{w:720,h:1280,style:'instagram reel cover, vertical, minimal, bold title space, soft gradient'},
      quote:{w:1080,h:1080,style:'quote card, calm background, elegant frame, space for urdu text, subtle texture'}
    };
    if(p==='/api/studio'&&req.method==='GET'){
      if(!(await dbReady()))return send(res,500,'{"ok":false,"error":"db"}','application/json');
      try{ const j=await sql('select id,kind,prompt,url,created from studio order by created desc limit 40',[]);
        return send(res,200,JSON.stringify({ok:true,items:j.rows||[],kinds:Object.keys(TPL)}),'application/json');
      }catch(e){ return send(res,500,'{"ok":false}','application/json'); }
    }
    if(p==='/api/studio'&&req.method==='POST'){
      const b=await readBody(req);
      const kind=String(b.kind||'poster');
      const t=TPL[kind];
      if(!t)return send(res,400,'{"ok":false,"error":"kind poster/thumb/cover/quote"}','application/json');
      const text=String(b.text||'').trim().slice(0,180);
      if(!text)return send(res,400,'{"ok":false,"error":"text chahiye"}','application/json');
      const extra=String(b.extra||'').trim().slice(0,120);
      const prompt=text+(extra?', '+extra:'')+', '+t.style;
      const seed=Math.floor(Math.random()*1000000);
      const url='https://image.pollinations.ai/prompt/'+encodeURIComponent(prompt)+'?width='+t.w+'&height='+t.h+'&nologo=true&seed='+seed;
      if(!(await dbReady()))return send(res,500,'{"ok":false,"error":"db"}','application/json');
      const id='st_'+crypto.randomBytes(6).toString('hex');
      try{
        await sql('insert into studio(id,kind,prompt,url,seed) values($1,$2,$3,$4,$5)',[id,kind,prompt,url,seed]);
        return send(res,200,JSON.stringify({ok:true,id:id,kind:kind,url:url,w:t.w,h:t.h}),'application/json');
      }catch(e){ return send(res,500,'{"ok":false}','application/json'); }
    }
    if(p==='/api/studio/delete'&&req.method==='POST'){
      const b=await readBody(req);
      const id=String(b.id||'').slice(0,40);
      if(!id)return send(res,400,'{"ok":false,"error":"id"}','application/json');
      if(!(await dbReady()))return send(res,500,'{"ok":false,"error":"db"}','application/json');
      try{ await sql('delete from studio where id=$1',[id]); return send(res,200,'{"ok":true}','application/json'); }
      catch(e){ return send(res,500,'{"ok":false}','application/json'); }
    }
    return send(res,404,'{"ok":false}','application/json');
  }

  if(p==='/api/requests/delete'&&req.method==='POST'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const b=await readBody(req);
    const id=String(b.id||'').slice(0,40);
    if(!id)return send(res,400,'{"ok":false,"error":"id"}','application/json');
    try{ await sql('delete from requests where id=$1',[id]); return send(res,200,'{"ok":true}','application/json'); }
    catch(e){ return send(res,500,'{"ok":false}','application/json'); }
  }

  // ---- Core Flow: jab ye ho to wo karo ----
  if(p.indexOf('/api/flows')===0){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const dbReady=async function(){ try{ await flowTable(); return true; }catch(e){ return false; } };
    if(p==='/api/flows'&&req.method==='GET'){
      if(!(await dbReady()))return send(res,500,'{"ok":false,"error":"db"}','application/json');
      try{
        const j=await sql('select id,rule,enabled,last_run,created from flows order by created desc limit 100',[]);
        const rules=(j.rows||[]).map(function(r){return Object.assign({},r.rule||{},{id:r.id,enabled:r.enabled!==false,last_run:r.last_run,when:FLOW.describe(Object.assign({},r.rule||{},{id:r.id}))});});
        return send(res,200,JSON.stringify({ok:true,rules:rules}),'application/json');
      }catch(e){ return send(res,500,'{"ok":false}','application/json'); }
    }
    if(p==='/api/flows'&&req.method==='POST'){
      const b=await readBody(req);
      const rule={when_type:b.when_type,when_val:b.when_val||{},then_type:b.then_type,then_val:b.then_val||{},cooldown_min:b.cooldown_min};
      const bad=FLOW.validRule(rule);
      if(bad)return send(res,400,JSON.stringify({ok:false,error:bad}),'application/json');
      if(!(await dbReady()))return send(res,500,'{"ok":false,"error":"db"}','application/json');
      const id='f_'+crypto.randomBytes(6).toString('hex');
      try{
        await sql('insert into flows(id,rule,enabled) values($1,$2::jsonb,true)',[id,JSON.stringify(rule)]);
        return send(res,200,JSON.stringify({ok:true,id:id,when:FLOW.describe(Object.assign({},rule,{id:id}))}),'application/json');
      }catch(e){ return send(res,500,'{"ok":false}','application/json'); }
    }
    if(p==='/api/flows/toggle'&&req.method==='POST'){
      if(!(await dbReady()))return send(res,500,'{"ok":false,"error":"db"}','application/json');
      const b=await readBody(req);
      const id=String(b.id||'').slice(0,40);
      if(!id)return send(res,400,'{"ok":false,"error":"id"}','application/json');
      try{ await sql('update flows set enabled=$2 where id=$1',[id,b.enabled!==false]); return send(res,200,'{"ok":true}','application/json'); }
      catch(e){ return send(res,500,'{"ok":false}','application/json'); }
    }
    if(p==='/api/flows/delete'&&req.method==='POST'){
      if(!(await dbReady()))return send(res,500,'{"ok":false,"error":"db"}','application/json');
      const b=await readBody(req);
      const id=String(b.id||'').slice(0,40);
      if(!id)return send(res,400,'{"ok":false,"error":"id"}','application/json');
      try{ await sql('delete from flows where id=$1',[id]); return send(res,200,'{"ok":true}','application/json'); }
      catch(e){ return send(res,500,'{"ok":false}','application/json'); }
    }
    if(p==='/api/flows/run'&&req.method==='POST'){
      if(!(await dbReady()))return send(res,500,'{"ok":false,"error":"db"}','application/json');
      let rules=[],status=[],reports=[];
      try{ const j=await sql('select id,rule,enabled,last_run from flows',[]); rules=(j.rows||[]).map(function(r){return Object.assign({},r.rule||{},{id:r.id,enabled:r.enabled!==false,last_run:r.last_run});}); }catch(e){}
      try{ const j=await sql('select distinct on (name) name,status,ts from checks order by name, ts desc',[]); status=j.rows||[]; }catch(e){}
      try{ const j=await sql('select distinct on (agent) agent,ts from reports order by agent, ts desc',[]); reports=j.rows||[]; }catch(e){}
      const fired=FLOW.evaluate(rules,{status:status,reports:reports},Date.now());
      const done=[];
      for(const f of fired){
        const rule=rules.find(function(r){return r.id===f.id;})||{};
        const t=rule.then_val||{};
        let result='note';
        try{
          if(f.then_type==='share'){
            const tok=crypto.randomBytes(24).toString('base64url');
            const sid='s_'+crypto.randomBytes(6).toString('hex');
            const days=Math.max(1,Math.min(30,parseInt(t.days||'7',10)||7));
            const exp=new Date(Date.now()+days*86400000).toISOString();
            await sql('insert into shares(id,token_hash,work,level,recipient,expires) values($1,$2,$3,$4,$5,$6::timestamptz)',
              [sid,sha(tok),String(t.name).slice(0,80),Math.max(1,Math.min(3,parseInt(t.level||'1',10)||1)),'flow',exp]);
            result='share: https://'+req.headers.host+'/s/'+tok;
          }else if(f.then_type==='request'){
            const title=String(t.title).slice(0,120);
            const detail=String(t.detail||('Flow: '+f.why+' - '+title)).slice(0,400);
            // requests table: id/status khud ban jaate hain; kind ka allowed set chhota hai.
            try{ await sql('insert into requests(title,detail,kind) values($1,$2,$3)',[title,detail,'flow']); }
            catch(e1){ await sql('insert into requests(title,detail,kind) values($1,$2,$3)',[title,detail,'big']); }
            result='request: '+title;
          }else if(f.then_type==='report'){
            result='report: '+f.why;
          }else{
            result='note: '+String(t.text||'').slice(0,200);
          }
        }catch(e){ result='fail: '+(e&&e.message?e.message:'error'); }
        try{ await sql('insert into flow_runs(id,rule_id,why,action,result) values($1,$2,$3,$4,$5)',
          ['fr_'+crypto.randomBytes(6).toString('hex'),f.id,f.why,f.then_type,result]); }catch(e){}
        try{ await sql('update flows set last_run=now() where id=$1',[f.id]); }catch(e){}
        done.push({id:f.id,why:f.why,did:f.then_type,result:result});
      }
      return send(res,200,JSON.stringify({ok:true,checked:rules.length,fired:done}),'application/json');
    }
    return send(res,404,'{"ok":false}','application/json');
  }

  if(p==='/api/share'&&req.method==='POST'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const b=await readBody(req);
    const work=String(b.work||'').slice(0,80);
    const level=Math.max(1,Math.min(3,parseInt(b.level||'1',10)||1));
    const days=Math.max(1,Math.min(30,parseInt(b.days||'7',10)||7));
    if(!work)return send(res,400,'{"ok":false,"error":"work"}','application/json');
    const token=crypto.randomBytes(24).toString('base64url');
    const id='s_'+crypto.randomBytes(6).toString('hex');
    try{
      const exp=new Date(Date.now()+days*86400000).toISOString();
      await sql('insert into shares(id,token_hash,work,level,recipient,expires) values($1,$2,$3,$4,$5,$6::timestamptz)',
        [id,sha(token),work,level,String(b.to||'').slice(0,120),exp]);
      return send(res,200,JSON.stringify({ok:true,id,url:'https://'+req.headers.host+'/s/'+token,days}),'application/json');
    }catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/shares'&&req.method==='GET'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    try{
      const j=await sql('select s.id,s.work,s.level,s.recipient,s.created,s.expires,s.revoked,(select count(*) from share_views v where v.share_id=s.id) as views,(select max(ts) from share_views v where v.share_id=s.id) as last_view from shares s order by s.created desc limit 50',[]);
      return send(res,200,JSON.stringify({ok:true,shares:j.rows||[]}),'application/json');
    }catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/share/revoke'&&req.method==='POST'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const b=await readBody(req);
    try{await sql('update shares set revoked=true where id=$1',[String(b.id||'')]);
      return send(res,200,'{"ok":true}','application/json');}catch(e){return send(res,500,'{"ok":false}','application/json');}
  }

  if(p==='/api/report'&&req.method==='POST'){
    const k=await authKey(req);
    if(!can(k,'report'))return send(res,401,'{"ok":false}','application/json');
    if(!rate(k.id))return send(res,429,'{"ok":false}','application/json');
    const b=await readBody(req);
    const cut=v=>String(v==null?'':v).slice(0,600);
    if(!b.agent&&!b.name)return send(res,400,'{"ok":false,"error":"agent chahiye"}','application/json');
    try{
      await sql('insert into reports(agent,work,now,done,stuck) values($1,$2,$3,$4,$5)',
        [cut(b.agent||b.name),cut(b.work),cut(b.now),cut(b.done),cut(b.stuck)]);
      return send(res,200,'{"ok":true}','application/json');
    }catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/agents'){
    const k=await authKey(req);
    const authed=valid(sess(req))||can(k,'read');
    if(!authed)return send(res,401,'{"ok":false}','application/json');
    try{
      const j=await sql('select distinct on (agent) agent,work,now,done,stuck,ts from reports order by agent, ts desc',[]);
      const rows=j.rows||[];
      const now=Date.now();
      const out=rows.map(r=>{
        const t=new Date(r.ts).getTime();
        const mins=Math.floor((now-t)/60000);
        const color=mins<=120?'green':mins<=360?'yellow':'red';
        return {agent:r.agent,work:r.work,now:r.now,done:r.done,stuck:r.stuck,ts:r.ts,mins,color};
      }).sort((a,b)=>b.mins-a.mins);
      return send(res,200,JSON.stringify({ok:true,agents:out}),'application/json');
    }catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/keys'&&req.method==='GET'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    try{const j=await sql('select id,name,scope,created,last_used,revoked from keys order by created desc',[]);
      return send(res,200,JSON.stringify({ok:true,keys:j.rows||[]}),'application/json');}
    catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/keys'&&req.method==='POST'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const b=await readBody(req);
    const name=String(b.name||'').slice(0,60), scope=String(b.scope||'report');
    if(!name)return send(res,400,'{"ok":false}','application/json');
    if(['report','read','voice','tools','admin'].indexOf(scope)<0)return send(res,400,'{"ok":false}','application/json');
    const key='zc_'+crypto.randomBytes(18).toString('base64url');
    const id='k_'+crypto.randomBytes(6).toString('hex');
    try{await sql('insert into keys(id,name,scope,hash) values($1,$2,$3,$4)',[id,name,scope,sha(key)]);
      return send(res,200,JSON.stringify({ok:true,id,name,scope,key}),'application/json');}
    catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/keys/revoke'&&req.method==='POST'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const b=await readBody(req);
    try{await sql('update keys set revoked=true where id=$1',[String(b.id||'')]);
      return send(res,200,'{"ok":true}','application/json');}
    catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/say'&&req.method==='POST'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    const b=await readBody(req);
    try{await sql('insert into say(agent,body) values($1,$2)',[String(b.agent||'').slice(0,60),String(b.body||'').slice(0,800)]);
      return send(res,200,'{"ok":true}','application/json');}
    catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/say'&&req.method==='GET'){
    const k=await authKey(req);
    if(!can(k,'admin'))return send(res,401,'{"ok":false}','application/json');
    try{const j=await sql('select id,agent,body,ts,seen from say where seen=false order by ts asc limit 50',[]);
      return send(res,200,JSON.stringify({ok:true,messages:j.rows||[]}),'application/json');}
    catch(e){return send(res,500,'{"ok":false}','application/json');}
  }

  if(p==='/login'&&req.method==='GET'){
    const err=url.searchParams.get('e')==='1'?'Password galat hai.':'';
    return html(res,200,S.login.replace('__ERR__',err).replace('</body>','<p style="margin-top:18px;font-size:13px;opacity:.7">Personal link kisi ko share na karein. Link jiske paas pahuncha, use Master list dikh sakti hai.</p>'+LOGIN_APK_JS+'</body>'));
  }
  if(p==='/login'&&req.method==='POST'){
    if(blocked(ip))return html(res,429,S.login.replace('__ERR__','Bahut zyada koshish. 10 minute baad try karo.').replace('</body>',LOGIN_APK_JS+'</body>'));
    const body=await readBody(req);
    const pw=(body&&body.password)||'';
    if(!pw||typeof pw!=='string'||pw.length>200){noteFail(ip);return html(res,401,S.login.replace('__ERR__','Password daalo.').replace('</body>',LOGIN_APK_JS+'</body>'));}
    if(!(await hubOk(pw))){noteFail(ip);return html(res,401,S.login.replace('__ERR__','Password galat hai.').replace('</body>',LOGIN_APK_JS+'</body>'));}
    tries.delete(ip);
    const exp=Date.now()+MAXAGE*1000;
    let next=(url.searchParams.get('next')||'/').replace(/^\/\//,'/');
    if(/^https?:\/\//i.test(next)){
      try{
        const u=new URL(next);
        if(SITES.indexOf(u.host)>=0){
          const te=Date.now()+120000;
          u.searchParams.set('t',te+'.'+crypto.createHmac('sha256',SECRET).update(u.host+'|'+te).digest('base64url'));
          next=u.toString();
        }else next='/';
      }catch(e){next='/';}
    }
    res.statusCode=303;
    res.setHeader('set-cookie',COOKIE+'='+sign(exp)+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+MAXAGE);
    res.setHeader('location',next.startsWith('/')||/^https?:\/\//i.test(next)?next:'/');
    res.setHeader('cache-control','no-store');
    return res.end();
  }
  if(p==='/logout'){
    res.statusCode=303;
    res.setHeader('set-cookie',COOKIE+'=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
    res.setHeader('location','/login');
    return res.end();
  }
  if(p.indexOf('/m/')===0){
    const tok=decodeURIComponent(p.slice(3));
    const a=Buffer.from(tok),b=Buffer.from(MASTER_TOKEN||'-');
    if(!MASTER_TOKEN||!(a.length===b.length&&crypto.timingSafeEqual(a,b))){
      return html(res,401,'<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><div style="font-family:system-ui;padding:32px"><h1>Link kaam nahi kar raha</h1><p>Ye link purana ho gaya hai. Naya link maango.</p></div>',{});
    }
    const exp=Date.now()+MASTER_MAXAGE*1000;
    res.statusCode=303;
    res.setHeader('set-cookie','zc_master='+encodeURIComponent(mSig(exp))+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+MASTER_MAXAGE);
    res.setHeader('location','/master');
    res.setHeader('cache-control','no-store');
    return res.end();
  }
  if(!valid(sess(req))){
    if(validMaster(mCookie(req))){
      if(p.startsWith('/api/'))return send(res,401,'{"ok":false}','application/json');
      if(p==='/master')return html(res,200,appHtml(S.app.replace('</body>',MASTER_ONLY_JS+'</body>')));
      res.statusCode=303;
      res.setHeader('location','/master');
      res.setHeader('cache-control','no-store');
      return res.end();
    }
    if(p.startsWith('/api/'))return send(res,401,'{"ok":false}',{'content-type':'application/json'});
    res.statusCode=303;
    res.setHeader('location','/login?next='+encodeURIComponent(O+p));
    res.setHeader('cache-control','no-store');
    return res.end();
  }
  if(p==='/api/connections'){
    try{
      const r=await fetch('https://zama-work-hub.vercel.app/api/registry?view=connections&cb='+Date.now(),{headers:{'cache-control':'no-cache'}});
      const body=await r.text();
      return send(res,r.status,body,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
    }catch(e){
      return send(res,502,JSON.stringify({ok:false,error:String((e&&e.message)||e)}),{'content-type':'application/json'});
    }
  }
  if(p==='/api/repos'&&req.method==='GET'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}',{'content-type':'application/json'});
    try{
      const r=await reposAll();
      const now=Date.now();
      const syncMs=r.at?new Date(r.at).getTime():0;
      const repos=r.rows.map(function(row){
        const d=row.data||{};
        // jis repo ka data aakhri sync se purana hai (token ka scope chhota), use saaf mark karo
        const rowMs=row.updated_at?new Date(row.updated_at).getTime():0;
        const stale=!!(syncMs&&rowMs&&(syncMs-rowMs)>60000);
        const fileN=REPO_NOTES[d.name]||null;
        const editN=(d.note_hand&&d.note_hand.what)?d.note_hand:null;
        const autoN=(d.note_auto&&d.note_auto.what)?d.note_auto:null;
        const note=fileN||editN||autoN||{};
        const note_src=fileN?'hand':(editN?'edited':(autoN?'auto':''));
        return {name:d.name,full_name:d.full_name||('mohammadzama111/'+d.name),private:!!d.private,
          lang:d.lang||'',desc:d.desc||'',pushed_at:d.pushed_at||'',
          html_url:d.html_url||('https://github.com/mohammadzama111/'+d.name),
          has_readme:d.has_readme!==false,what:note.what||'',how:note.how||'',note_src:note_src,
          live:note.live||'',backup:d.backup||'',stale:stale};
      }).sort(function(a,b){return String(b.pushed_at).localeCompare(String(a.pushed_at));});
      return send(res,200,JSON.stringify({ok:true,synced_at:r.at,count:repos.length,repos:repos}),{'content-type':'application/json'});
    }catch(e){return send(res,500,JSON.stringify({ok:false,error:String((e&&e.message)||e)}),{'content-type':'application/json'});}
  }
  if(p==='/api/repos/note'&&req.method==='POST'){
    if(!valid(sess(req)))return send(res,401,'{"ok":false}','application/json');
    try{
      const b=await readBody(req);
      const name=String(b.name||'').slice(0,120);
      const what=String(b.what||'').trim().slice(0,300);
      const how=String(b.how||'').trim().slice(0,200);
      if(!name)return send(res,400,'{"ok":false,"error":"name chahiye"}','application/json');
      if(!what)return send(res,400,'{"ok":false,"error":"what khali hai"}','application/json');
      const j=await sql('select data from gh_repos where id=$1',[name]);
      const row=(j.rows||[])[0];
      if(!row)return send(res,404,'{"ok":false,"error":"repo nahi mila"}','application/json');
      const d=row.data||{};
      d.note_hand={what:what,how:how,ts:new Date().toISOString()};
      await sql('update gh_repos set data=$2::jsonb where id=$1',[name,JSON.stringify(d)]);
      return send(res,200,JSON.stringify({ok:true,name:name,what:what,how:how}),{'content-type':'application/json'});
    }catch(e){return send(res,500,JSON.stringify({ok:false,error:String((e&&e.message)||e)}),{'content-type':'application/json'});}
  }
  if(p==='/api/repos/sync'&&req.method==='POST'){
    const k=String(req.headers['authorization']||'').replace(/^Bearer\s+/i,'');
    const okIn=valid(sess(req))||(!!process.env.CRON_SECRET&&k===process.env.CRON_SECRET);
    if(!okIn)return send(res,401,'{"ok":false}',{'content-type':'application/json'});
    try{
      const b=await readBig(req);
      const list=Array.isArray(b.repos)?b.repos:[];
      if(!list.length)return send(res,400,'{"ok":false,"error":"repos khali"}',{'content-type':'application/json'});
      await reposTable();
      let n=0;
      for(const r of list){
        const name=String(r.name||'').slice(0,120);if(!name)continue;
        const d={name:name,full_name:String(r.full_name||('mohammadzama111/'+name)).slice(0,160),
          private:!!r.private,lang:String(r.lang||r.language||'').slice(0,40),
          desc:String(r.desc||r.description||'').slice(0,300),pushed_at:String(r.pushed_at||''),
          html_url:String(r.html_url||'').slice(0,200),has_readme:r.has_readme!==false,
          backup:String(r.backup||'').slice(0,80)};
        await sql('insert into gh_repos(id,data,updated_at) values($1,$2::jsonb,now()) on conflict (id) do update set data=$2::jsonb, updated_at=now()',[name,JSON.stringify(d)]);
        n++;
      }
      await sql("insert into gh_meta(k,v,ts) values('repos_sync',$1,now()) on conflict (k) do update set v=$1, ts=now()",[String(Date.now())]);
      return send(res,200,JSON.stringify({ok:true,count:n}),{'content-type':'application/json'});
    }catch(e){return send(res,500,JSON.stringify({ok:false,error:String((e&&e.message)||e)}),{'content-type':'application/json'});}
  }
  if(p==='/tools')return html(res,200,appHtml(S.app.replace('</body>',TOOLS_PAGE+'</body>')));
  if(p==='/repos'||p==='/repos/')return html(res,200,appHtml(S.app.replace('</body>',REPOS_PAGE+'</body>')));
  /* Naya UI (UI_V2=1) - purana shell.enc fallback rehta hai. Jab tak verify na ho, flag off. */
  if(process.env.UI_V2==='1'){
    try{const ui=require('./ui/ui.js');return html(res,200,ui.html);}catch(e){console.error('ui v2: '+e.message);}
  }
  return html(res,200,appHtml(S.app));
};
