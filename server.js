'use strict';
const crypto=require('crypto');
const SECRET='fa199b543489262ef43fa1a40ca74a08738667afaf1d8810bad2a79e34cc406c';
const CORE_KEY='607ad57ef24550f931e8bf2f2cb0c3b924f18f81da5263f5';
const SHELL_KEY=Buffer.from('/zJoWuaNDmy3gOQTlxFPOK0qmwI4bcuVJdM9uGiLuio=','base64');
const SITES=['zama-work-hub.vercel.app','zama-studio.vercel.app','zamaos.vercel.app','jarvis-sigma-lac.vercel.app'];
const HUB_AUTH=process.env.CORE_HUB_AUTH||'https://zama-work-hub.vercel.app/api/hub';
const COOKIE='zc', MAXAGE=60*60*24*30;

const DB=process.env.DATABASE_URL||'';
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
async function authKey(req){
  const k=String(req.headers['x-core-key']||'');
  if(!k)return null;
  if(k===CORE_KEY)return {name:'admin',scope:'admin',id:'admin'};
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
  const d=crypto.createDecipheriv('aes-256-gcm',SHELL_KEY,Buffer.from(box.iv,'base64'));
  d.setAuthTag(Buffer.from(box.ct,'base64').slice(-16));
  const pt=Buffer.concat([d.update(Buffer.from(box.ct,'base64').slice(0,-16)),d.final()]);
  SHELL=JSON.parse(pt.toString('utf8'));
  return SHELL;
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
function html(res,code,body,extra){send(res,code,body,Object.assign({'content-type':'text/html; charset=utf-8'},extra||{}));}
module.exports=async function(req,res){
  const ip=String(req.headers['x-forwarded-for']||'x').split(',')[0].trim();
  const O=origin(req);
  const url=new URL(req.url,O);
  const p0=url.pathname;
  const p=(p0.indexOf('/r/')===0)?('/api/'+p0.slice(3)):p0;
  let S;try{S=await shell(req);}catch(e){return send(res,500,'shell load failed',{'content-type':'text/plain'});}
  if(p==='/healthz')return send(res,200,'ok',{'content-type':'text/plain'});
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
    const authed=valid(cookies(req)[COOKIE])||can(k,'read');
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
    if(!valid(cookies(req)[COOKIE]))return send(res,401,'{"ok":false}','application/json');
    try{const j=await sql('select id,name,scope,created,last_used,revoked from keys order by created desc',[]);
      return send(res,200,JSON.stringify({ok:true,keys:j.rows||[]}),'application/json');}
    catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/keys'&&req.method==='POST'){
    if(!valid(cookies(req)[COOKIE]))return send(res,401,'{"ok":false}','application/json');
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
    if(!valid(cookies(req)[COOKIE]))return send(res,401,'{"ok":false}','application/json');
    const b=await readBody(req);
    try{await sql('update keys set revoked=true where id=$1',[String(b.id||'')]);
      return send(res,200,'{"ok":true}','application/json');}
    catch(e){return send(res,500,'{"ok":false}','application/json');}
  }
  if(p==='/api/say'&&req.method==='POST'){
    if(!valid(cookies(req)[COOKIE]))return send(res,401,'{"ok":false}','application/json');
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
    return html(res,200,S.login.replace('__ERR__',err));
  }
  if(p==='/login'&&req.method==='POST'){
    if(blocked(ip))return html(res,429,S.login.replace('__ERR__','Bahut zyada koshish. 10 minute baad try karo.'));
    const body=await readBody(req);
    const pw=(body&&body.password)||'';
    if(!pw||typeof pw!=='string'||pw.length>200){noteFail(ip);return html(res,401,S.login.replace('__ERR__','Password daalo.'));}
    if(!(await hubOk(pw))){noteFail(ip);return html(res,401,S.login.replace('__ERR__','Password galat hai.'));}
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
  if(!valid(cookies(req)[COOKIE])){
    if(p.startsWith('/api/'))return send(res,401,'{"ok":false}',{'content-type':'application/json'});
    res.statusCode=303;
    res.setHeader('location','/login?next='+encodeURIComponent(O+p));
    res.setHeader('cache-control','no-store');
    return res.end();
  }
  return html(res,200,S.app);
};
