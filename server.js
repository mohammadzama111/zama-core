'use strict';
const crypto=require('crypto');
const SECRET='ba703c3778984117f253a369d9ec955ca00735a10e72eb296755ee51c9896141';
const CORE_KEY='c95039a00f54a98ed5951616794fc8c864903d4ffb4e3bbe';
const SHELL_KEY=Buffer.from('X8f+DfPDEnmPVkbIPA8p/UbDGh8a1m3aUZoRGlETmkE=','base64');
const SITES=['zama-work-hub.vercel.app','zama-studio.vercel.app','zamaos.vercel.app','jarvis-sigma-lac.vercel.app'];
const HUB_AUTH=process.env.CORE_HUB_AUTH||'https://zama-work-hub.vercel.app/api/hub';
const COOKIE='zc', MAXAGE=60*60*24*30;
let SHELL=null;
function origin(req){
  const h=req.headers['x-forwarded-host']||req.headers.host||process.env.VERCEL_URL||'zama-core.vercel.app';
  const proto=(req.headers['x-forwarded-proto']||'https').split(',')[0];
  return proto+'://'+String(h).split(',')[0];
}
async function shell(){
  if(SHELL)return SHELL;
  const base=process.env.CORE_SHELL_BASE||('https://'+(process.env.VERCEL_URL||'zama-core.vercel.app'));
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
  const p=url.pathname;
  let S;try{S=await shell();}catch(e){return send(res,500,'shell load failed',{'content-type':'text/plain'});}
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
