import {model} from './engine.js?v=b-groups';
const root=document.querySelector('#output'), status=document.querySelector('#status');
const h=(tag,value,cls)=>{let e=document.createElement(tag);if(value!=null)e.textContent=value;if(cls)e.className=cls;return e;};
const signed=n=>n>0?'+'+n:String(n);
const labels={A1:'Klasse A · Gruppe A1',A2:'Klasse A · Gruppe A2',B1:'Klasse B · Gruppe B1',B2:'Klasse B · Gruppe B2',B:'Klasse B · Jeder gegen jeden'};
const koNames={HF1:'Halbfinale 1',HF2:'Halbfinale 2',FIN:'Finale',P3:'Spiel um Platz 3'};
function tSection(id,tag,title){let x=h('section',null,'panel');x.id=id;x.append(h('div',tag,'tag'),h('h2',title));return x;}
function game(m,name){
  let x=h('article',null,'match');const when=[m.time,m.court&&'Feld '+m.court].filter(Boolean).join(' · ');
  x.append(h('div',(m.round?'Runde '+m.round:koNames[m.id.replace(/^B-/,'')])+' · '+m.id+(when?' · '+when:''),'round'));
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
  if(z?.entered){const d=h('details');d.dataset.disclosure=m.id;d.append(h('summary',z.complete?'Satzstände':'Zwischenstand · Satzstände'));const l=h('p');[[1,'MX 1'],[0,'HD'],[2,'MX 2']].forEach(([i,label])=>{l.append(h('span',label+': '+(m.sets[i]||'—')),h('br'));});d.append(l);x.append(d);}
  return x;
}
function rankingsTable(group, rankings, played, name){
  const columns=[
    ['Platz', t=>played?t.rank+(t.tied?' =':''):'—'],
    ['Team', t=>name(t.id)],
    ['Gespielt', t=>t.n, true],
    ['Siege', t=>t.w],
    ['Niederlagen', t=>t.l, true],
    ['Δ Doppel', t=>signed(t.d), true],
    ['Δ Sätze', t=>signed(t.s), true],
    ['Δ Punkte', t=>signed(t.p), true]
  ];
  const wrap=h('div',null,'tablewrap');
  wrap.tabIndex=0;
  wrap.setAttribute('role','region');
  wrap.setAttribute('aria-label','Tabelle '+group);
  const table=h('table',null,'standings');
  const thead=h('thead'), header=h('tr');
  for(const [label,, supplementary] of columns){
    const cell=h('th',label,supplementary?'rank-extra':null);
    cell.scope='col';
    header.append(cell);
  }
  thead.append(header);
  const body=h('tbody');
  for(const team of rankings){
    const row=h('tr');
    for(const [,value,supplementary] of columns){
      row.append(h('td',value(team),supplementary?'rank-extra':null));
    }
    body.append(row);
  }
  table.append(thead,body);
  wrap.append(table);

  const details=h('details',null,'standings-details');
  details.dataset.disclosure=group;
  details.append(h('summary','Weitere Tabellenwerte'));
  for(const team of rankings){
    const list=h('dl');
    for(const [label,value,supplementary] of columns){
      if(!supplementary) continue;
      const item=h('div');
      item.append(h('dt',label),h('dd',value(team)));
      list.append(item);
    }
    const block=h('div',null,'standings-team-details');
    block.append(h('p',name(team.id)),list);
    details.append(block);
  }
  return [wrap,details];
}
function draw(d){
  const m=model(d), name=id=>m.teams[id]||id;
  const openDisclosures=new Set([...root.querySelectorAll('details[open][data-disclosure]')].map(detail=>detail.dataset.disclosure));
  const children=[];
  if(m.bad.length)children.push(h('p','Einige Einträge werden geprüft und sind nicht in der Wertung.','bad'));
  if(m.podiumA.length||m.podiumB.some(Boolean)){
    const p=tSection('podium','ERGEBNIS','Podium'), row=h('div',null,'pod');
    for(const [g,ids] of [['A',m.podiumA],['B',m.podiumB]])ids.forEach((id,i)=>{if(id)row.append(h('p','Klasse '+g+' · '+(i+1)+'. '+name(id)));}); p.append(row);children.push(p);
  }
  if(!m.groups.A1.ready){const p=tSection('meldung','KLASSE A','Gemeldete Teams');p.append(h('p','Beim Check-in wird ausgelost, welche Gruppe drei und welche vier Teams hat. Die drei Begegnungen mit dem freien Platz entfallen.','muted'));const ul=h('ul');for(const id of Object.keys(m.teams).filter(k=>k.startsWith('a')))ul.append(h('li',name(id)));p.append(ul);children.push(p);}
  if(m.groups.B1&&!m.groups.B1.ready){
    const registered=tSection('meldung-b','KLASSE B','Gemeldete Teams');
    registered.append(h('p','Die Gruppeneinteilung für B1 und B2 steht noch aus.','muted'));
    const list=h('ul');
    for(const id of Object.keys(m.teams).filter(k=>k.startsWith('b'))) list.append(h('li',name(id)));
    registered.append(list);children.push(registered);
  }
  const sections=m.groups.B1?['A1','A2','KO','B1','B2','B-KO']:['A1','A2','KO','B'];
  for(const group of sections){
    if(group.endsWith('KO')){
      const isB=group==='B-KO';
      const a=tSection(group.toLowerCase(),'FINALE','Klasse '+(isB?'B':'A')+' · K.-o.-Runde');
      const list=h('div',null,'matchlist');
      for(const x of m.knockout.filter(match=>match.group===group)) list.append(game(x,name));
      a.append(list);children.push(a);continue;
    }
    const a=tSection(group==='B1'?'b':group.toLowerCase(),group==='B'?'LIGA':'GRUPPENPHASE',labels[group]); const g=m.groups[group], n=g.matches.filter(x=>x.score?.complete).length;
    const phase=g.pending?'':g.done?' · Gruppenphase beendet':!g.ready?' · Auslosung ausstehend':' · vorläufig';
    a.append(h('p',n+' / '+g.total+' Teamduelle abgeschlossen'+phase,'muted'));
    if(g.pending){
      const notice=h('p','Entscheidungssatz im Herrendoppel offen','tie-notice');
      notice.setAttribute('role','status');
      a.append(notice);
    }
    if(g.ready) a.append(...rankingsTable(group,g.rankings,n,name));
    a.append(h('h3','Begegnungen'));const matches=h('div',null,'matchlist');
    for(const x of g.matches)matches.append(game(x,name));a.append(matches);
    if(group.startsWith('B')&&g.ready){
      const byes=[...new Map(g.matches.map(x=>[x.round,x.bye])).entries()].filter(([,t])=>t);
      a.append(h('p','Spielfrei: '+byes.map(([r,t])=>'R'+r+' '+name(t)).join(' · '),'muted'));
    }
    children.push(a);
  }
  for(const section of children){
    for(const detail of section.querySelectorAll('details[data-disclosure]')){
      detail.open=openDisclosures.has(detail.dataset.disclosure);
    }
  }
  root.replaceChildren(...children);
  const ts=d.updatedAt&&new Date(d.updatedAt);
  status.textContent=ts&&!Number.isNaN(+ts)?'Stand: '+new Intl.DateTimeFormat('de-DE',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Berlin'}).format(ts)+' Uhr · automatische Prüfung alle 30 Sekunden':'Noch keine Ergebnisse veröffentlicht · automatische Prüfung alle 30 Sekunden';
}
let last='', lastStatus='', busy=false;
async function refresh(force=false){
  if(busy)return;busy=true;
  try{
    const r=await fetch('./turnier.json?check='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);
    const raw=await r.text();
    if(raw!==last||force){
      draw(JSON.parse(raw));
      last=raw;
      lastStatus=status.textContent;
    }else if(status.textContent!==lastStatus){
      status.textContent=lastStatus;
    }
  }catch{status.textContent=last?'Verbindung unterbrochen · zuletzt geladener Stand wird angezeigt.':'Spielstand nicht verfügbar. Bitte erneut laden.';}finally{busy=false;}
}
document.querySelector('#refresh').addEventListener('click',()=>refresh(true));refresh();setInterval(()=>refresh(),30000);
