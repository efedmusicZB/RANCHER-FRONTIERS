const assert = require('node:assert/strict');
const {test} = require('node:test');
const {moves,rules,attack,start,pause,tick,view,isActive,escape} = require('../src/battle.js');
const base={name:'Brio',stats:{LIF:111,POW:125,INT:76,SPD:86,DEF:113},gutsRate:7.5,
  loadout:['jab','shove','bolt','slam'],temperament:'Bold',rig:'brute'};
const ranged={...base,name:'Wisp',stats:{LIF:93,POW:82,INT:124,SPD:127,DEF:88},gutsRate:9.25,
  loadout:['snap','dart','bolt','flare'],temperament:'Curious',rig:'runner'};
function rng(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
const advance=(s,sec,inputs={})=>{for(let i=0;i<Math.round(sec*60);i++)rules.step(s,1/60,inputs);};
function sandbox(random=()=>.5){
  const s=rules.create('practice',base,random);
  s.decision=120;
  return s;
}
test('commit samples range and spends once; boundary overlap; three distinct rejection reasons',()=>{
  const s=sandbox(), p=s.player;
  assert(!rules.select(s,p,moves.jab));assert.match(s.log,/Range/);
  assert(rules.inRange(moves.jab,3.65) && rules.inRange(moves.bolt,3.65));
  p.guts=4;assert(!rules.select(s,p,moves.bolt));assert.match(s.log,/GUTS/);
  p.guts=64;assert(rules.select(s,p,moves.bolt));assert.equal(p.guts,45);
  assert(!rules.select(s,p,moves.bolt));assert.equal(p.guts,45);assert.match(s.log,/Committed/);
  s.enemy.distance=p.distance+2;advance(s,moves.bolt.windup+.055);
  assert(s.enemy.hp<s.enemy.hpMax);assert.equal(p.phase,'recovery');
  const hp=s.enemy.hp;advance(s,1);assert.equal(s.enemy.hp,hp);assert.equal(p.phase,'idle');
});
test('miss, push, Wither, and an interrupted charge cannot resolve twice',()=>{
  const s=sandbox(()=>1);rules.select(s,s.player,moves.bolt);advance(s,moves.bolt.windup+.055);
  assert.equal(s.enemy.hp,s.enemy.hpMax);assert.match(s.log,/miss/);
  s.rng=()=>.5;advance(s,1);
  const hp=s.player.hp,eg=s.enemy.guts;
  assert(rules.select(s,s.enemy,moves.rush));
  assert(rules.select(s,s.player,moves.echo));advance(s,moves.echo.windup+.02);
  assert.equal(s.interrupts,1);assert(s.enemy.guts<eg-36);assert.equal(s.enemy.phase,'recovery');
  advance(s,1.5);assert.equal(s.player.hp,hp);
  const x=s.enemy.distance;assert(rules.select(s,s.player,moves.shove));advance(s,moves.shove.windup+.02);
  assert(s.enemy.distance>x+.8);assert.equal(s.exploits,1);
});
test('boss charge locks a lane, can be dodged on the tell, and leaves a punish window',()=>{
  const s=rules.create('boss',ranged,()=>.5);s.decision=999;
  assert(rules.select(s,s.enemy,moves.bell));assert(s.bell);
  advance(s,moves.bell.windup+.53,{retreat:true});assert.equal(s.evades,1);assert.equal(s.damageTaken,0);assert(!s.bell);
  assert(rules.select(s,s.player,moves.flare));advance(s,moves.flare.windup+.05);assert.equal(s.exploits,1);
});
test('pause freezes meters, timer and pending impact; escape callback occurs once',()=>{
  let endings=0;
  start({kind:'practice',mon:base,onEnd:r=>{assert.equal(r.outcome,'escape');endings++;}});
  attack(2);pause(true);
  const snapshot=JSON.stringify(view());tick(.1,{retreat:true});assert.equal(JSON.stringify(view()),snapshot);
  pause(false);tick(.1,{});assert.equal(view().time,60);assert(view().shot.t>0);assert(escape());assert(!escape());assert(!isActive());assert.equal(endings,1);
});
test('timeout compares exact HP fractions; explicit draw and KO',()=>{
  const s=sandbox();s.time=.02;advance(s,.1);assert.equal(s.outcome.reason,'time');assert.equal(s.outcome.outcome,'draw');
  const t=sandbox();t.enemy.hp--;t.time=.02;advance(t,.1);assert(t.outcome.win);assert.equal(t.outcome.reason,'time');
  const k=sandbox();k.enemy.hp=1;rules.select(k,k.player,moves.bolt);advance(k,moves.bolt.windup+.02);assert(k.outcome.win);assert.equal(k.outcome.reason,'ko');
});
function simulate(mon,policy,kind='rematch',seed=16) {
  const s=rules.create(kind,mon,rng(seed));
  while(!s.done) {
    let input={};
    if(policy==='spam'){
      const id=s.player.loadout.reduce((a,b)=>moves[a].cost<moves[b].cost?a:b);
      input.approach=moves[id].range==='Near' && s.gap>3.45;
      if(s.player.phase==='idle')rules.select(s,s.player,moves[id]);
    }
    if(policy==='read'){
      const p=s.player,e=s.enemy;
      const tell=e.phase==='windup' && e.action.spec.charge;
      if(tell && p.loadout.includes('echo') && p.guts>=17)rules.select(s,p,moves.echo);
      else if(tell && p.loadout.includes('shove') && p.guts>=25 && s.gap<7)rules.select(s,p,moves.shove);
      else if(tell)input.retreat=true;
      else {
        const aim=mon===base?3.1:4.8;
        input.approach=s.gap>aim+.1;input.retreat=s.gap<aim-.1;
        const open=e.phase==='recovery';
        const reserve=p.loadout.includes('shove') ? 20 : 0;
        const spend=p.loadout.map(id=>moves[id]).filter(m=>rules.inRange(m,s.gap) && m.cost<=p.guts-reserve && !(p.previousMove===m.id && p.repeats>=2));
        spend.sort((a,b)=>(b.force*(p.stats[b.stat]+65))-(a.force*(p.stats[a.stat]+65)));
        if(spend[0] && p.phase==='idle' && (open || p.guts>=62))rules.select(s,p,spend[0]);
      }
    }
    rules.step(s,1/60,input);
  }
  return {partner:mon.name,opponent:kind,policy,outcome:s.outcome.outcome,time:+s.elapsed.toFixed(1),hp:s.player.hp,
    enemyHP:s.enemy.hp,punishes:s.exploits,interrupts:s.interrupts,evades:s.evades};
}
test('opponent habits permit two contrasting starter plans and reward reading charge',()=>{
  const results=[base,ranged].flatMap(mon=>['passive','spam','read'].map(p=>simulate(mon,p)));
  console.table(results);
  for(const [i,mon] of [base,ranged].entries()){
    assert.equal(results[i*3].outcome,'loss',mon.name);
    assert.equal(results[i*3+2].outcome,'win',mon.name);
    assert(results[i*3+2].punishes+results[i*3+2].interrupts>0);
    assert(results[i*3+2].enemyHP<results[i*3+1].enemyHP);
  }
});
