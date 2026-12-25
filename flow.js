'use strict';
// Core Flow: "jab ye ho to wo karo" - bina coding.
// Sirf faisla karta hai (kaunsa rule chala). Asli kaam server karta hai.
// Rule: {id, when_type, when_val, then_type, then_val, enabled, last_run, cooldown_min}

function norm(s){ return String(s==null?'':s).toLowerCase().trim(); }
function mins(n){ return Math.max(0, Number(n)||0); }

function validRule(r){
  if(!r || typeof r!=='object') return 'rule object chahiye';
  const wt=String(r.when_type||''), tt=String(r.then_type||'');
  if(['status','report','time'].indexOf(wt)<0) return 'when_type status/report/time me se ho';
  if(['share','request','report','note'].indexOf(tt)<0) return 'then_type share/request/report/note me se ho';
  const w=r.when_val||{}, t=r.then_val||{};
  if(wt==='status'){
    if(!String(w.site||'').trim()) return 'status rule me site ka naam chahiye';
    const st=String(w.state||'down');
    if(['down','up','stuck'].indexOf(st)<0) return 'state down/up/stuck me se ho';
  }
  if(wt==='report'){
    const h=Number(w.stale_hours);
    if(!(h>0&&h<=720)) return 'stale_hours 1 se 720 ke beech';
  }
  if(wt==='time'){
    const at=String(w.at||'');
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(at)) return 'time HH:MM me chahiye';
  }
  if(tt==='share'){
    if(!String(t.name||'').trim()) return 'share me naam chahiye';
    const lv=Number(t.level||1);
    if([1,2,3].indexOf(lv)<0) return 'share level 1/2/3';
  }
  if(tt==='request'&&!String(t.title||'').trim()) return 'request me title chahiye';
  if(tt==='note'&&!String(t.text||'').trim()) return 'note me text chahiye';
  return '';
}

function statusDown(items,name){
  const n=norm(name);
  for(const it of (items||[])){
    if(norm(it.name).indexOf(n)<0 && n.indexOf(norm(it.name))<0) continue;
    const s=Number(it.status);
    if(!s || s>=400) return it;
  }
  return null;
}
function statusUp(items,name){
  const n=norm(name);
  for(const it of (items||[])){
    if(norm(it.name).indexOf(n)<0 && n.indexOf(norm(it.name))<0) continue;
    const s=Number(it.status);
    if(s&&s<400) return it;
  }
  return null;
}

function whenMatches(rule,ctx,now){
  const w=rule.when_val||{};
  if(rule.when_type==='status'){
    const st=String(w.state||'down');
    if(st==='down') return statusDown(ctx.status,w.site)?'down: '+w.site:'';
    if(st==='up') return statusUp(ctx.status,w.site)?'up: '+w.site:'';
    const it=(ctx.status||[]).find(function(x){return norm(x.name).indexOf(norm(w.site))>=0;});
    return (it&&Number(it.status)===0)?'stuck: '+w.site:'';
  }
  if(rule.when_type==='report'){
    const h=Number(w.stale_hours);
    const want=norm(w.agent||'');
    for(const r of (ctx.reports||[])){
      if(want&&norm(r.agent)!==want) continue;
      const ts=new Date(r.ts).getTime();
      if(!ts) continue;
      if(now-ts>h*3600000) return 'report purana: '+r.agent+' '+Math.round((now-ts)/3600000)+'h';
    }
    return '';
  }
  if(rule.when_type==='time'){
    const at=String(w.at);
    const d=new Date(now);
    const cur=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
    if(cur!==at) return '';
    return 'time: '+at;
  }
  return '';
}

function cooldownOk(rule,now){
  const cd=mins(rule.cooldown_min==null?60:rule.cooldown_min);
  const lr=rule.last_run?new Date(rule.last_run).getTime():0;
  if(!lr) return true;
  return now-lr>=cd*60000;
}

function evaluate(rules,ctx,now){
  const t=now||Date.now();
  const out=[];
  for(const r of (rules||[])){
    if(r.enabled===false) continue;
    if(validRule(r)) continue; // validRule khali string deta hai jab rule theek ho
    if(!cooldownOk(r,t)) continue;
    const why=whenMatches(r,ctx,t);
    if(!why) continue;
    out.push({id:r.id,why:why,then_type:r.then_type,then_val:r.then_val||{}});
  }
  return out;
}

function describe(rule){
  const w=rule.when_val||{}, t=rule.then_val||{};
  let a='';
  if(rule.when_type==='status') a='Jab '+w.site+' '+(w.state==='up'?'chalu ho':'band ho')+' -> ';
  else if(rule.when_type==='report') a='Jab '+(w.agent||'koi agent')+' ka report '+w.stale_hours+' ghante se purana ho -> ';
  else a='Jab time '+w.at+' ho -> ';
  let b2;
  if(rule.then_type==='share') b2='share banao: '+t.name;
  else if(rule.then_type==='request') b2='request: '+t.title;
  else if(rule.then_type==='report') b2='report likho';
  else b2='note: '+t.text;
  return a+b2;
}

module.exports={validRule:validRule,evaluate:evaluate,describe:describe};
