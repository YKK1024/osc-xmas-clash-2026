import {model} from './engine.js?v=assigned-score';
const root=document.querySelector('#output'), status=document.querySelector('#status');
const english={
  "Klasse A · Gruppe A1": "Class A · Group A1",
  "Klasse A · Gruppe A2": "Class A · Group A2",
  "Klasse B · Gruppe B1": "Class B · Group B1",
  "Klasse B · Gruppe B2": "Class B · Group B2",
  "Klasse B · Jeder gegen jeden": "Class B · Round robin",
  "Halbfinale 1": "Semifinal 1",
  "Halbfinale 2": "Semifinal 2",
  "Finale": "Final",
  "Spiel um Platz 3": "Third-place match",
  "Runde ": "Round ",
  " · Spielfrei (Freilos)": " · Bye",
  "Ergebnis wird geprüft": "Result under review",
  "Von der Turnierleitung festgelegte Satzstände.": "Set scores assigned by the tournament organizers.",
  "Satzstände": "Set scores",
  "Zwischenstand": "In progress",
  "Sieg bestätigt, Satzstände nicht vollständig gemeldet.": "Winner confirmed. Set scores not fully reported.",
  "Entfällt": "Skipped",
  "Herrendoppel": "Men’s doubles",
  " · Trostrunde": " · Consolation",
  " hat für die Trostrunde zurückgezogen.": " withdrew from the consolation round.",
  " gewinnt kampflos.": " wins by walkover.",
  "OHNE PLATZIERUNG": "NO PLACEMENTS",
  "Team steht noch nicht fest": "Team to be confirmed",
  "Feststehende Teams werden angezeigt. Die übrigen Plätze bleiben offen, bis die Gruppenergebnisse feststehen.": "Confirmed teams are shown. Remaining spots stay open until the group results are settled.",
  "Platz": "Rank",
  "Gespielt": "Played",
  "Siege": "Wins",
  "Niederlagen": "Losses",
  "Δ Doppel": "Doubles diff.",
  "Δ Sätze": "Set diff.",
  "Δ Punkte": "Point diff.",
  "Tabelle ": "Standings for ",
  "Weitere Tabellenwerte": "More standings stats",
  "Einige Einträge werden geprüft und sind nicht in der Wertung.": "Some entries are under review and do not count toward the standings.",
  "ERGEBNIS": "RESULTS",
  "Klasse ": "Class ",
  "KLASSE A": "CLASS A",
  "KLASSE B": "CLASS B",
  "Gemeldete Teams": "Registered teams",
  "Beim Check-in wird ausgelost, welche Gruppe drei und welche vier Teams hat. Die drei Begegnungen mit dem freien Platz entfallen.": "The draw determines which group has three teams and which has four. Fixtures involving the vacant spot are byes.",
  "Die Gruppeneinteilung für B1 und B2 steht noch aus.": "The draw for B1 and B2 is pending.",
  "FINALE": "KNOCKOUT",
  " · K.-o.-Runde": " · Knockout stage",
  "LIGA": "ROUND ROBIN",
  "GRUPPENPHASE": "GROUP STAGE",
  " · Gruppenphase beendet": " · Group stage complete",
  " · Auslosung ausstehend": " · Draw pending",
  " · vorläufig": " · Provisional",
  " Teamduelle abgeschlossen": " team matches complete",
  "Entscheidungssatz im Herrendoppel offen": "Awaiting men’s doubles tiebreak set",
  "Begegnungen": "Matches",
  "Spielfrei: ": "Byes: ",
  "Stand: ": "Updated: ",
  " Uhr · automatische Prüfung alle 30 Sekunden": " · Checks for updates every 30 seconds",
  "Noch keine Ergebnisse veröffentlicht · automatische Prüfung alle 30 Sekunden": "No results published yet · Checks for updates every 30 seconds",
  "Verbindung unterbrochen · zuletzt geladener Stand wird angezeigt.": "Connection interrupted · Showing the last loaded data.",
  "Spielstand nicht verfügbar. Bitte erneut laden.": "Scores unavailable. Please refresh.",
  "Zum Spielstand": "Skip to scores",
  "Spielplan, Ergebnisse und Tabellen": "Schedule, results and standings",
  "Spielbeginn": "Play starts",
  "Punkte pro Satz · max. 27": "points per set · capped at 27",
  "A · K.-o.": "A · Knockout",
  "B · K.-o.": "B · Knockout",
  "Regeln": "Rules",
  "Aktualisieren": "Refresh",
  "Spielstand wird geladen …": "Loading scores …",
  "Spielstand": "Live scores",
  "05. DEZEMBER 2026": "5 DECEMBER 2026"
};
const switcher=document.querySelector('#language');
const queryLanguage=new URLSearchParams(location.search).get('lang');
const preferredLanguage=()=>{
  if(queryLanguage==='de'||queryLanguage==='en')return queryLanguage;
  try {return localStorage.getItem('osc-language')==='en'?'en':'de';}
  catch {return 'de';}
};
let language=preferredLanguage();
const t=text=>language==='en'?(english[text]??text):text;

function knockoutSlot(value){
  if(language!=='en'||!value)return value;
  return value.replace(/^Sieger /,'Winner ').replace(/^Verlierer /,'Loser ')
    .replace(/^1\. (.+)$/,'$1 winner').replace(/^2\. (.+)$/,'$1 runner-up');
}

function translatePage(){
  document.documentElement.lang=language;
  document.title='Xmas Clash 2026 | '+t('Spielstand');
  for(const element of document.querySelectorAll('[data-copy]'))element.textContent=t(element.dataset.copy);
  for(const element of document.querySelectorAll('[data-rules-language]'))element.hidden=element.dataset.rulesLanguage!==language;
  switcher.lang=language==='en'?'de':'en';
  switcher.textContent=language==='en'?'Deutsch':'English';
  switcher.hidden=false;
}

const h=(tag,value,cls)=>{let e=document.createElement(tag);if(value!=null)e.textContent=value;if(cls)e.className=cls;return e;};
const signed=n=>n>0?'+'+n:String(n);
const labels=()=>({A1:t('Klasse A · Gruppe A1'),A2:t('Klasse A · Gruppe A2'),B1:t('Klasse B · Gruppe B1'),B2:t('Klasse B · Gruppe B2'),B:t('Klasse B · Jeder gegen jeden')});
const koNames=()=>({HF1:t('Halbfinale 1'),HF2:t('Halbfinale 2'),FIN:t('Finale'),P3:t('Spiel um Platz 3')});
function tSection(id,tag,title){let x=h('section',null,'panel');x.id=id;x.append(h('div',tag,'tag'),h('h2',title));return x;}
function game(m,name){
  let x=h('article',null,'match');
  x.append(h('div',(m.round?t('Runde ')+m.round:koNames()[m.id.replace(/^B-/,'')])+' · '+m.id+(m.time?' · '+m.time:''),'round'));
  if(m.isBye){
    x.append(h('p',name(m.bye)+t(' · Spielfrei (Freilos)'),'muted'));
    return x;
  }
  let v=h('div',null,'vs'), z=m.score;
  const winner=m.walkoverWinner??m.confirmedWinner??m[z?.winner];
  for(const [side,fallback,score] of [['home',m.homeFallback,z?.ml],['away',m.awayFallback,z?.mr]]){
    v.append(h('span',m[side]?name(m[side]):fallback?knockoutSlot(fallback):t('Team steht noch nicht fest'),winner&&m[side]===winner?'good':null),h('strong',!m.walkoverWinner&&z?.entered?score:'—'));
  }
  x.append(v);
  if(m.walkoverWinner){
    x.append(h('p',name(winner)+t(' gewinnt kampflos.'),'muted score-progress'));
    return x;
  }
  if(m.error) x.append(h('div',t('Ergebnis wird geprüft'),'ties'));
  if(m.home&&m.away){
    if(m.assignedByOrganizer)x.append(h('p',t('Von der Turnierleitung festgelegte Satzstände.'),'muted score-progress'));
    else if(m.confirmedWinner)x.append(h('p',t('Sieg bestätigt, Satzstände nicht vollständig gemeldet.'),'muted score-progress'));
    else if(z?.entered&&!z.complete) x.append(h('p',t('Zwischenstand'),'muted score-progress'));
    const sets=h('dl',null,'set-scores');
    sets.setAttribute('aria-label',t('Satzstände'));
    for(const [index,label] of [[1,'Mixed 1'],[0,t('Herrendoppel')],[2,'Mixed 2']]){
      const value=index===2&&z?.earlyFinish?t('Entfällt'):m.sets?.[index]||'—';
      sets.append(h('dt',label),h('dd',value));
    }
    x.append(sets);
  }
  return x;
}
function rankingsTable(group, rankings, played, name){
  const columns=[
    [t('Platz'), t=>played?t.rank+(t.tied?' =':''):'—'],
    ['Team', t=>name(t.id)],
    [t('Gespielt'), t=>t.n, true],
    [t('Siege'), t=>t.w],
    [t('Niederlagen'), t=>t.l, true],
    [t('Δ Doppel'), t=>signed(t.d), true],
    [t('Δ Sätze'), t=>signed(t.s), true],
    [t('Δ Punkte'), t=>signed(t.p), true]
  ];
  const wrap=h('div',null,'tablewrap');
  wrap.tabIndex=0;
  wrap.setAttribute('role','region');
  wrap.setAttribute('aria-label',t('Tabelle ')+group);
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
  details.append(h('summary',t('Weitere Tabellenwerte')));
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
  if(m.bad.length)children.push(h('p',t('Einige Einträge werden geprüft und sind nicht in der Wertung.'),'bad'));
  if(m.podiumA.length||m.podiumB.some(Boolean)){
    const p=tSection('podium',t('ERGEBNIS'),'Podium'), row=h('div',null,'pod');
    for(const [g,ids] of [['A',m.podiumA],['B',m.podiumB]])ids.forEach((id,i)=>{if(id)row.append(h('p',t('Klasse ')+g+' · '+(i+1)+'. '+name(id)));}); p.append(row);children.push(p);
  }
  if(!m.groups.A1.ready){const p=tSection('meldung',t('KLASSE A'),t('Gemeldete Teams'));p.append(h('p',t('Beim Check-in wird ausgelost, welche Gruppe drei und welche vier Teams hat. Die drei Begegnungen mit dem freien Platz entfallen.'),'muted'));const ul=h('ul');for(const id of Object.keys(m.teams).filter(k=>k.startsWith('a')))ul.append(h('li',name(id)));p.append(ul);children.push(p);}
  if(m.groups.B1&&!m.groups.B1.ready){
    const registered=tSection('meldung-b',t('KLASSE B'),t('Gemeldete Teams'));
    registered.append(h('p',t('Die Gruppeneinteilung für B1 und B2 steht noch aus.'),'muted'));
    const list=h('ul');
    for(const id of Object.keys(m.teams).filter(k=>k.startsWith('b'))) list.append(h('li',name(id)));
    registered.append(list);children.push(registered);
  }
  const sections=m.groups.B1?['A1','A2','KO','B1','B2','B-KO']:['A1','A2','KO','B'];
  for(const group of sections){
    if(group.endsWith('KO')){
      const category=group==='B-KO'?'B':'A';
      const a=tSection(group.toLowerCase(),t('FINALE'),t('Klasse ')+category+t(' · K.-o.-Runde'));
      const list=h('div',null,'matchlist');
      for(const x of m.knockout.filter(match=>match.group===group)) list.append(game(x,name));
      a.append(list);
      const consolation=m.consolation.filter(match=>match.group===category+'-C');
      if(consolation.length){
        const additional=h('section');
        additional.id=(category+'-C').toLowerCase();
        additional.append(h('h3',t('Klasse ')+category+t(' · Trostrunde')),h('div',t('OHNE PLATZIERUNG'),'tag'));
        const withdrawn=consolation.find(fixture=>fixture.withdrawnBy)?.withdrawnBy;
        if(withdrawn)additional.append(h('p',name(withdrawn)+t(' hat für die Trostrunde zurückgezogen.'),'bad'));
        if(consolation.some(fixture=>!fixture.home||!fixture.away)){
          additional.append(h('p',t('Feststehende Teams werden angezeigt. Die übrigen Plätze bleiben offen, bis die Gruppenergebnisse feststehen.'),'muted'));
        }
        const fixtures=h('div',null,'matchlist');
        for(const fixture of consolation) fixtures.append(game(fixture,name));
        additional.append(fixtures);
        a.append(additional);
      }
      children.push(a);continue;
    }
    const a=tSection(group==='B1'?'b':group.toLowerCase(),group==='B'?t('LIGA'):t('GRUPPENPHASE'),labels()[group]); const g=m.groups[group], n=g.matches.filter(x=>x.score?.complete).length;
    const phase=g.pending?'':g.done?t(' · Gruppenphase beendet'):!g.ready?t(' · Auslosung ausstehend'):t(' · vorläufig');
    a.append(h('p',n+' / '+g.total+t(' Teamduelle abgeschlossen')+phase,'muted'));
    if(g.pending){
      const notice=h('p',t('Entscheidungssatz im Herrendoppel offen'),'tie-notice');
      notice.setAttribute('role','status');
      a.append(notice);
    }
    if(g.ready) a.append(...rankingsTable(group,g.rankings,n,name));
    a.append(h('h3',t('Begegnungen')));const matches=h('div',null,'matchlist');
    for(const x of g.matches)matches.append(game(x,name));a.append(matches);
    if(group.startsWith('B')&&g.ready){
      const byes=[...new Map(g.matches.map(x=>[x.round,x.bye])).entries()].filter(([,t])=>t);
      a.append(h('p',t('Spielfrei: ')+byes.map(([r,t])=>'R'+r+' '+name(t)).join(' · '),'muted'));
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
  status.textContent=ts&&!Number.isNaN(+ts)?t('Stand: ')+new Intl.DateTimeFormat(language==='en'?'en-GB':'de-DE',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Berlin'}).format(ts)+t(' Uhr · automatische Prüfung alle 30 Sekunden'):t('Noch keine Ergebnisse veröffentlicht · automatische Prüfung alle 30 Sekunden');
}
let last=null, lastStatus='', busy=false, offline=false;
const errorStatus=()=>last?t('Verbindung unterbrochen · zuletzt geladener Stand wird angezeigt.'):t('Spielstand nicht verfügbar. Bitte erneut laden.');
async function refresh(force=false){
  if(busy)return;busy=true;
  try{
    const r=await fetch('./turnier.json?check='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);
    const raw=await r.text();
    offline=false;
    if(raw!==last||force){
      draw(JSON.parse(raw));
      last=raw;
      lastStatus=status.textContent;
    }else if(status.textContent!==lastStatus){
      status.textContent=lastStatus;
    }
  }catch{offline=true;status.textContent=errorStatus();}finally{busy=false;}
}
switcher.addEventListener('click',()=>{
  const wasOpen=document.querySelector('[data-rules-language="'+language+'"] details').open;
  language=language==='en'?'de':'en';
  try {localStorage.setItem('osc-language',language);} catch {}
  const url=new URL(location.href);
  if(url.searchParams.has('lang')){
    url.searchParams.set('lang',language);
    history.replaceState(null,'',url);
  }
  translatePage();
  const rulesDetails=document.querySelector('[data-rules-language="'+language+'"] details');
  rulesDetails.open=wasOpen;
  if(last){
    draw(JSON.parse(last));
    lastStatus=status.textContent;
  }else{
    status.textContent=t('Spielstand wird geladen …');
  }
  if(offline)status.textContent=errorStatus();
});
translatePage();
document.querySelector('#refresh').addEventListener('click',()=>refresh(true));refresh();setInterval(()=>refresh(),30000);
