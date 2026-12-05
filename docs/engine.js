export const stages=['A1','A2','B1','B2','B'];
export const knockout=['HF1','HF2','FIN','P3','B-HF1','B-HF2','B-FIN','B-P3'];
export function roundRobin(group, slots) {
  let a=[...slots]; if(a.length%2) a.push(null);
  const items=[];
  for(let r=1;r<a.length;r++){
    let bye=a.find((val,i)=>val && a[a.length-1-i]===null);
    for(let i=0;i<a.length/2;i++){
      const home=a[i], away=a[a.length-1-i];
      const isBye=!home||!away;
      if(group.startsWith('B')&&isBye) continue;
      items.push({id:group+'-'+String(items.length+1).padStart(2,'0'),group,round:r,home,away,bye:bye||null,isBye});
    }
    a=[a[0],a.at(-1),...a.slice(1,-1)];
  }
  return items;
}
export function score(input, { allowEarlyFinish = false } = {}) {
  if(!Array.isArray(input)||input.length!==3) throw Error('HD, MX 1 und MX 2 erwartet.');
  let ml=0,mr=0,sl=0,sr=0,pl=0,pr=0;
  let entered=0;
  for(const entry of input){
    if(entry==null||entry==='') continue;
    if(typeof entry!=='string') throw Error('Satzstände als Text erwartet.');
    const sets=entry.trim().split(/\s+/);
    if(sets.length<2||sets.length>3) throw Error('Pro Doppel sind zwei oder drei Sätze nötig.');
    let al=0,ar=0;
    for(const s of sets){
      if(al===2||ar===2) throw Error('Das Doppel ist bereits entschieden.');
      const m=/^(\d{1,2}):(\d{1,2})$/.exec(s);
      if(!m) throw Error('Satzstand muss z. B. 21:18 lauten.');
      const a=Number(m[1]), b=Number(m[2]), high=Math.max(a,b), low=Math.min(a,b);
      const ok=(high===21&&low<=19)||(high>=22&&high<=26&&high-low===2)||(high===27&&(low===25||low===26));
      if(!ok) throw Error('Ungültiger Satzstand: '+s);
      a>b?al++:ar++; pl+=a;pr+=b;
    }
    if(Math.max(al,ar)!==2) throw Error('Es fehlen Sätze bis zum zweiten Satzgewinn.');
    al>ar?ml++:mr++;sl+=al;sr+=ar;entered++;
  }
  const earlyFinish=allowEarlyFinish&&entered===2&&!input[2]&&(ml===2||mr===2);
  const complete=entered===3||earlyFinish;
  return {ml,mr,sl,sr,pl,pr,entered,earlyFinish,complete,winner:!complete?null:ml>mr?'home':'away'};
}
function buckets(list,compare){
  const sorted=[...list].sort(compare),out=[];
  for(const x of sorted){
    if(!out.length||compare(out.at(-1)[0],x)!==0) out.push([x]); else out.at(-1).push(x);
  }
  return out;
}
function standings(slots,matches,reviewOrder,ready) {
  const stat=Object.fromEntries(slots.map(id=>[id,{id,n:0,w:0,l:0,d:0,s:0,p:0}]));
  for(const m of matches.filter(x=>x.score?.complete)){
    const z=m.score, l=stat[m.home],r=stat[m.away];
    l.n++;r.n++;if(z.winner==='home'){l.w++;r.l++;}else{r.w++;l.l++;}
    for(const [key,d] of [['d',z.ml-z.mr],['s',z.sl-z.sr],['p',z.pl-z.pr]]){l[key]+=d;r[key]-=d;}
  }
  const done=ready&&matches.every(m=>m.score?.complete);
  const ordered=[];
  for(const tied of buckets(Object.values(stat),(a,b)=>b.w-a.w)){
    const direct=tied.length===2&&matches.find(m=>m.score?.complete&&tied.some(t=>t.id===m.home)&&tied.some(t=>t.id===m.away));
    if(direct){ordered.push([stat[direct[direct.score.winner]]],[stat[direct[direct.score.winner==='home'?'away':'home']]]);continue;}
    for(const sub of buckets(tied,(a,b)=>b.d-a.d||b.s-a.s||b.p-a.p)){
      if(done&&sub.length>1&&sub.every(t=>reviewOrder.includes(t.id))){
        for(const x of sub.sort((a,b)=>reviewOrder.indexOf(a.id)-reviewOrder.indexOf(b.id))) ordered.push([x]);
      }else ordered.push(sub);
    }
  }
  const rankings=[];let rank=1;
  for(const sub of ordered){for(const x of sub)rankings.push({...x,rank,tied:sub.length>1});rank+=sub.length;}
  return {done,rankings,pending:done&&rankings.some(x=>x.tied)};
}
export function model(d){
  const teams=d.teams||{}, draw=d.draw||{}, bad=[], out={teams,matches:[],groups:{},bad,knockout:[],consolation:[],podiumA:[],podiumB:[]};
  const sourceA=Object.keys(teams).filter(k=>/^a[1-8]$/.test(k)), sourceB=Object.keys(teams).filter(k=>/^b[1-6]$/.test(k)).sort();
  if(![7,8].includes(sourceA.length)||!Array.from({length:5},(_,i)=>'b'+(i+1)).every(id=>sourceB.includes(id))||Object.values(teams).some(x=>typeof x!=='string'||!x.trim())) throw Error('Klasse A benötigt sieben oder acht Teams, Klasse B fünf oder sechs Teams.');
  const aDraw=stages.slice(0,2).map(group=>Array.isArray(draw[group])?draw[group]:[]);
  const drawn=aDraw.flat();
  const drawOK=aDraw.every(slots=>slots.length>=3&&slots.length<=4)&&drawn.length===sourceA.length&&new Set(drawn).size===sourceA.length&&drawn.every(t=>sourceA.includes(t));
  if(drawn.length&&!drawOK) bad.push('A: Die Auslosung muss alle gemeldeten Teams einmal auf zwei Gruppen mit je drei oder vier Teams verteilen.');
  const splitB=sourceB.length===6;
  const bDraw=['B1','B2'].map(group=>Array.isArray(draw[group])?draw[group]:[]);
  const bTeams=bDraw.flat();
  const bDrawOK=bDraw.every(slots=>slots.length===3)&&new Set(bTeams).size===6&&bTeams.every(t=>sourceB.includes(t));
  if(splitB&&bTeams.length&&!bDrawOK) bad.push('B: Die Auslosung muss sechs verschiedene Teams auf zwei Dreiergruppen verteilen.');
  let used=new Set();
  function add(m, playable=true){
    m.playable=playable&&!m.isBye;
    const info=d.locations?.[m.id]||{};
    m.time=typeof info.time==='string'?info.time:'';
    m.court=typeof info.court==='string'?info.court:'';
    const result=d.results?.[m.id];
    if(result){
      used.add(m.id);
      try {
        if(m.isBye) throw Error('Für ein Freilos gibt es kein Ergebnis.');
        if(!playable) throw Error('Teams stehen noch nicht fest.');
        if(result.teams?.[0]!==m.home||result.teams?.[1]!==m.away) throw Error('Team-IDs/Reihenfolge passen nicht zur Begegnung.');
        const allowEarlyFinish=/^(?:B-)?(?:HF[12]|FIN)$/.test(m.id)||d.earlyFinishOverrides?.[m.id]===true;
        m.score=score(result.sets,{allowEarlyFinish});m.sets=result.sets;
        m.assignedByOrganizer=result.assignedByOrganizer===true;
      }catch(e){bad.push(m.id+': '+e.message);m.error=true;}
    }
    out.matches.push(m);return m;
  }
  for(const group of splitB?stages.slice(0,4):['A1','A2','B']){
    const regroupedB=group==='B1'||group==='B2';
    const ready=group==='B'||(regroupedB?bDrawOK:drawOK);
    const count=regroupedB?3:4;
    const slots=group==='B'?sourceB:ready?draw[group]:Array.from({length:count},(_,i)=>group+'.'+(i+1));
    const matches=roundRobin(group,slots).map(m=>add(m,ready));
    const tiebreak=d.tieOrder?.[group];
    const reviewOrder=Array.isArray(tiebreak)&&new Set(tiebreak).size===tiebreak.length&&tiebreak.every(x=>slots.includes(x))?tiebreak:[];
    if(tiebreak&&(!reviewOrder.length||tiebreak.length>slots.length)) bad.push(group+': Ungültige Stichentscheid-Reihenfolge.');
    const playedMatches=matches.filter(m=>!m.isBye);
    out.groups[group]={...standings(slots,playedMatches,reviewOrder,ready),slots,matches,ready,total:playedMatches.length};
  }
  const seed=(id,rank)=>{
    const group=out.groups[id];
    if(!group.ready) return null;
    if(group.done){
      const team=group.rankings.find(entry=>entry.rank===rank&&!entry.tied);
      return team?.id??null;
    }
    const outstanding=new Map(group.slots.map(team=>[team,0]));
    for(const match of group.matches){
      if(match.isBye||match.score?.complete) continue;
      for(const team of [match.home,match.away])outstanding.set(team,outstanding.get(team)+1);
    }
    for(const team of group.rankings){
      const best=team.w+outstanding.get(team.id);
      const others=group.rankings.filter(entry=>entry.id!==team.id);
      const ahead=others.filter(entry=>entry.w>best).length;
      const behind=others.filter(entry=>entry.w+outstanding.get(entry.id)<team.w).length;
      // When every rival is guaranteed ahead or behind, this seed cannot change.
      if(ahead+behind===others.length&&ahead+1===rank)return team.id;
    }
    return null;
  };
  const k=(id,home,away,homeFallback,awayFallback,group='KO')=>{
    const groups=group==='B-KO'?['B1','B2']:['A1','A2'];
    const stageComplete=groups.every(id=>out.groups[id].done);
    const m=add({id,group,home,away,homeFallback,awayFallback},stageComplete&&!!home&&!!away);
    const scoredWinner=m.score?.winner?m[m.score.winner]:null;
    const decision=d.confirmedWinners?.[id];
    if(decision){
      const valid=m.playable&&decision.teams?.[0]===home&&decision.teams?.[1]===away
        &&[home,away].includes(decision.winner)&&(!scoredWinner||decision.winner===scoredWinner);
      if(!valid)bad.push(id+': Der gemeldete Sieger passt nicht zur Begegnung oder zum Ergebnis.');
      else if(!scoredWinner)m.confirmedWinner=decision.winner;
    }
    m.winner=scoredWinner??m.confirmedWinner??null;
    m.loser=m.winner?(m.winner===home?away:home):null;
    out.knockout.push(m);return m;
  };
  const h1=k('HF1',seed('A1',1),seed('A2',2),'1. A1','2. A2');
  const h2=k('HF2',seed('A2',1),seed('A1',2),'1. A2','2. A1');
  const f=k('FIN',h1.winner,h2.winner,'Sieger HF 1','Sieger HF 2');
  const p=k('P3',h1.loser,h2.loser,'Verlierer HF 1','Verlierer HF 2');
  if(f.winner||p.winner)out.podiumA=[f.winner,f.loser,p.winner];
  if(splitB){
    const first=k('B-HF1',seed('B1',1),seed('B2',2),'1. B1','2. B2','B-KO');
    const second=k('B-HF2',seed('B2',1),seed('B1',2),'1. B2','2. B1','B-KO');
    const final=k('B-FIN',first.winner,second.winner,'Sieger B-HF1','Sieger B-HF2','B-KO');
    const third=k('B-P3',first.loser,second.loser,'Verlierer B-HF1','Verlierer B-HF2','B-KO');
    if(final.winner||third.winner)out.podiumB=[final.winner,final.loser,third.winner];
  }else if(out.groups.B.done){
    out.podiumB=[1,2,3].map(n=>out.groups.B.rankings.find(x=>x.rank===n&&!x.tied)?.id||null);
  }
  if(d.consolation===true){
    const outsideTopTwo=id=>{
      const group=out.groups[id];
      if(!group.done) return null;
      const outside=new Set(group.rankings.filter(team=>team.rank>2).map(team=>team.id));
      if(outside.size!==group.slots.length-2) return null;
      // Use draw order so an unrelated change in third/fourth place cannot swap score sides.
      return group.slots.filter(team=>outside.has(team));
    };
    const consolation=(id,groups,count,pairs)=>{
      const expected=groups.every(group=>out.groups[group].ready)&&groups.reduce((sum,group)=>sum+out.groups[group].slots.length-2,0)===count;
      const slots=expected?groups.flatMap(group=>outsideTopTwo(group)??Array(out.groups[group].slots.length-2).fill(null)):[];
      const ready=slots.length===count&&slots.every(Boolean);
      const withdrawn=d.consolationWithdrawals?.[id];
      return pairs.map(([homeIndex,awayIndex],i)=>{
        const home=slots[homeIndex]??null, away=slots[awayIndex]??null;
        const idForMatch=id+'-'+String(i+1).padStart(2,'0');
        const withdrawnBy=withdrawn&&(home===withdrawn||away===withdrawn)?withdrawn:null;
        const walkoverWinner=withdrawnBy?(home===withdrawnBy?away:home):null;
        const fixture=add({
          id:idForMatch,group:id,round:i+1,home,away,withdrawnBy,walkoverWinner
        },ready&&(!withdrawnBy||!!d.results?.[idForMatch]));
        if(withdrawnBy)fixture.playable=false;
        return fixture;
      });
    };
    if(sourceA.length===7)out.consolation.push(...consolation('A-C',[ 'A1','A2' ],3,[[1,2],[0,2],[0,1]]));
    if(splitB)out.consolation.push(...consolation('B-C',[ 'B1','B2' ],2,[[0,1]]));
  }
  for(const x of Object.keys(d.results||{})) if(!used.has(x))bad.push(x+': Unbekannte Spiel-ID.');
  return out;
}
