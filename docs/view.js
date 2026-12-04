import {model} from './engine.js?v=score-27';
const root=document.querySelector('#output'), status=document.querySelector('#status');
const h=(tag,value,cls)=>{let e=document.createElement(tag);if(value!=null)e.textContent=value;if(cls)e.className=cls;return e;};
const signed=n=>n>0?'+'+n:String(n);
const labels={A1:'Klasse A · Gruppe A1',A2:'Klasse A · Gruppe A2',B:'Klasse B · Jeder gegen jeden'};
const koNames={HF1:'Halbfinale 1',HF2:'Halbfinale 2',FIN:'Finale',P3:'Spiel um Platz 3'};
function tSection(id,tag,title){let x=h('section',null,'panel');x.id=id;x.append(h('div',tag,'tag'),h('h2',title));return x;}
function game(m,name){
  let x=h('article',null,'match');const when=[m.time,m.court&&'Feld '+m.court].filter(Boolean).join(' · ');
  x.append(h('div',(m.round?'Runde '+m.round:koNames[m.id])+' · '+m.id+(when?' · '+when:''),'round'));
  if(m.isBye){
    x.append(h('p',name(m.bye)+' · Spielfrei (Freilos)','muted'));
    return x;
  }
  let v=h('div',null,'vs'), z=m.score;
  for(const [side,fallback,score] of [['home',m.homeFallback,z?.ml],['away',m.awayFallback,z?.mr]]){
    v.append(h('span',m[side]?name(m[side]):fallback,z?.winner===side?'good':null),h('strong',z?.entered?score:'—'));
  }
  x.append(v);
  if(m.error) x.append(h('div','Ergebnis wird geprüft','ties'));
  if(z?.entered){const d=h('details');d.append(h('summary',z.complete?'Satzstände':'Zwischenstand · Satzstände'));const l=h('p');['HD','MX 1','MX 2'].forEach((label,i)=>{l.append(h('span',label+': '+(m.sets[i]||'—')),h('br'));});d.append(l);x.append(d);}
  return x;
}
function draw(d){
  const m=model(d), name=id=>m.teams[id]||id;
  const children=[];
  if(m.bad.length)children.push(h('p','Einige Einträge werden geprüft und sind nicht in der Wertung.','bad'));
  if(m.podiumA.length||m.podiumB.some(Boolean)){
    const p=tSection('podium','ERGEBNIS','Podium'), row=h('div',null,'pod');
    for(const [g,ids] of [['A',m.podiumA],['B',m.podiumB]])ids.forEach((id,i)=>{if(id)row.append(h('p','Klasse '+g+' · '+(i+1)+'. '+name(id)));}); p.append(row);children.push(p);
  }
  if(!m.groups.A1.ready){const p=tSection('meldung','KLASSE A','Gemeldete Teams');p.append(h('p','Beim Check-in wird ausgelost, welche Gruppe drei und welche vier Teams hat. Die drei Begegnungen mit dem freien Platz entfallen.','muted'));const ul=h('ul');for(const id of Object.keys(m.teams).filter(k=>k.startsWith('a')))ul.append(h('li',name(id)));p.append(ul);children.push(p);}
  for(const group of ['A1','A2','KO','B']){
    if(group==='KO'){
      const a=tSection('ko','FINALE','Klasse A · K.-o.-Runde');
      const list=h('div',null,'matchlist'); for(const x of m.knockout)list.append(game(x,name));a.append(list);children.push(a);continue;
    }
    const a=tSection(group.toLowerCase(),group==='B'?'LIGA':'GRUPPENPHASE',labels[group]); const g=m.groups[group], n=g.matches.filter(x=>x.score?.complete).length;
    a.append(h('p',n+' / '+g.total+' Teamduelle abgeschlossen'+(g.pending?' · Entscheidungssatz im Herrendoppel offen':g.done?' · Gruppenphase beendet':!g.ready?' · Auslosung ausstehend':' · vorläufig'),'muted'));
    if(g.ready){
      const wrap=h('div',null,'tablewrap');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Tabelle '+group);
      const table=h('table');const thead=h('thead'), tr=h('tr');
      for(const label of ['Platz','Team','Gespielt','Siege','Niederlagen','Δ Doppel','Δ Sätze','Δ Punkte']){const c=h('th',label);c.scope='col';tr.append(c);}thead.append(tr);table.append(thead);
      const body=h('tbody');
      for(const t of g.rankings){const tr=h('tr');for(const v of [n?(t.rank+(t.tied?' =':'')):'—',name(t.id),t.n,t.w,t.l,signed(t.d),signed(t.s),signed(t.p)])tr.append(h('td',v));body.append(tr);}table.append(body);wrap.append(table);a.append(wrap);
    }
    a.append(h('h3','Begegnungen'));const matches=h('div',null,'matchlist');
    for(const x of g.matches)matches.append(game(x,name));a.append(matches);
    if(group==='B'){
      const byes=[...new Map(g.matches.map(x=>[x.round,x.bye])).entries()].filter(([,t])=>t);
      a.append(h('p','Spielfrei: '+byes.map(([r,t])=>'R'+r+' '+name(t)).join(' · '),'muted'));
    }
    children.push(a);
  }
  root.replaceChildren(...children);
  const ts=d.updatedAt&&new Date(d.updatedAt);
  status.textContent=ts&&!Number.isNaN(+ts)?'Stand: '+new Intl.DateTimeFormat('de-DE',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Berlin'}).format(ts)+' Uhr · automatische Prüfung alle 30 Sekunden':'Noch keine Ergebnisse veröffentlicht · automatische Prüfung alle 30 Sekunden';
}
let last='', busy=false;
async function refresh(force=false){
  if(busy)return;busy=true;
  try{
    const r=await fetch('./turnier.json?check='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);
    const raw=await r.text();if(raw!==last||force){draw(JSON.parse(raw));last=raw;}
  }catch{status.textContent=last?'Verbindung unterbrochen · zuletzt geladener Stand wird angezeigt.':'Spielstand nicht verfügbar. Bitte erneut laden.';}finally{busy=false;}
}
document.querySelector('#refresh').addEventListener('click',()=>refresh(true));refresh();setInterval(()=>refresh(),30000);
