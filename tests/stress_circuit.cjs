// Simulated bouts using the shipped rules. Decisions are sampled five times per second.
const fs=require('node:fs');
const Career=require('../src/career.js');
const {rules,moves}=require('../src/battle.js');
const seeds=24;
function build(code,blocks){
  const s=Career.newGame();Career.adopt(s,code,'Skipper');
  if(!blocks)return s.mon;
  Career.beginTrip(s);Career.discover(s,'echo');Career.endTrip(s);
  const best=s.mon.stats.POW>s.mon.stats.INT?'POW':'INT';
  if(s.mon.family!=='Suezo')Career.equip(s,3,Career.generate(code).loadout[3]);
  for(let i=0;i<blocks;i++){
    Career.train(s,best,true);Career.train(s,'LIF',true);
    Career.train(s,i%2?'SPD':'DEF',true);Career.rest(s);
    if(s.mon.fatigue>=20)Career.rest(s);
  }
  return s.mon;
}
function bout(kind,rank,mon,seed,spam){
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const b=rules.create(kind,mon,rng,rank),p=b.player,e=b.enemy;
  const kit=p.loadout.map(id=>moves[id]),cheap=kit.reduce((a,c)=>a.cost<c.cost?a:c);
  const ranged=p.stats.INT>p.stats.POW&&kit.some(m=>m.stat==='INT'&&m.range.includes('Far'));
  let input={},lastPoll=-1;
  for(let i=0;!b.done;i++){
    if(i-lastPoll>=6){
      lastPoll=i;
      const charge=e.phase==='windup'&&e.action.spec.charge;
      const aim=spam?(cheap.range==='Near'?2.9:4.6):ranged?(b.habit==='wither'?7.5:5.9):2.9;
      input={approach:b.gap>aim+.2&&!charge,retreat:b.gap<aim-.2||!!charge};
      if(!b.shot&&p.phase==='idle'){
        const open=e.phase==='recovery'&&e.action.duration>=.8;
        const legal=kit.filter(m=>rules.inRange(m,b.gap)&&m.cost<=p.guts);
        const interrupt=legal.find(m=>m.interrupt||m.push>=1.25);
        const grade=m=>m.force*(p.stats[m.stat]+65)*(m.id===p.previousMove&&p.repeats>=2?.33:1)+(m.wither||0)*65;
        legal.sort((a,c)=>e.ward?a.cost-c.cost:grade(c)-grade(a));
        if(p.loadout.includes('drain')&&!spam){
          const pulse=e.guts>=26||p.previousMove==='echo'?'drain':'echo';
          const preferred=legal.findIndex(m=>m.id===pulse&&!(m.id===p.previousMove&&p.repeats>=2));
          if(preferred>=0)legal.unshift(...legal.splice(preferred,1));
        }
        const pick=spam?cheap:charge?interrupt:legal[0];
        if(pick&&(spam||charge||open||p.loadout.includes('drain')&&p.guts>=20||p.guts>=44||e.hp<17))rules.select(b,p,pick);
      }
    }
    rules.step(b,1/30,input);
  }
  return b.outcome.win?1:0;
}
const rows=[];
for(const code of ['TIDEBLOCK1','LEAFCAPER1','BRASSBUOY1']){
  for(const blocks of [0,2,6]){
    const m=build(code,blocks);
    for(const spam of [false,true]){
      const wins={};
      for(const rank of Career.ranks){
        let n=0;for(let i=1;i<=seeds;i++)n+=bout('tournament',rank,m,i*911,spam);
        wins[rank]=n;
      }
      rows.push({family:m.family,age:m.age,stats:m.stats,policy:spam?'cheapest':'read',wins});
    }
  }
}
const trail=[];
for(const code of ['TIDEBLOCK1','LEAFCAPER1','BRASSBUOY1']){
  for(const blocks of [0,2,6]){
    const m=build(code,blocks),wins={};
    for(const kind of ['wild','practice','rematch','boss','forest','basin','ridge','market','warden']){
      let n=0;for(let i=1;i<=seeds;i++)n+=bout(kind,'E',m,i*911,false);
      wins[kind]=n;
    }
    trail.push({family:m.family,age:m.age,wins});
  }
}
console.table(rows.map(r=>({family:r.family,age:r.age,policy:r.policy,...r.wins})));
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({seeds,cupBouts:rows.length*6*seeds,trailBouts:trail.length*9*seeds,rows,trail},null,2)+'\n');
