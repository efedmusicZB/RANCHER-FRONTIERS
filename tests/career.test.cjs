const assert = require('node:assert/strict');
const {test} = require('node:test');
const Career = require('../src/career.js');
const Battle = require('../src/battle.js');
globalThis.window=globalThis;
require('../src/models.js');
require('../src/world.js');
function adopted(code='STEVESTONE',debug=false,name='Brass') {
  const s=Career.newGame(debug);
  Career.adopt(s,code,name);
  return s;
}
function roundTrip(s){const t=Career.parse(Career.serialize(s),s.debug);assert.deepEqual(t,s);return t;}
function meshBounds(mesh){
  assert(mesh.v.length>30*20);assert.equal(mesh.v.length%30,0);
  assert(mesh.v.every(Number.isFinite));
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<mesh.v.length;i+=10)for(let k=0;k<3;k++){
    min[k]=Math.min(min[k],mesh.v[i+k]);max[k]=Math.max(max[k],mesh.v[i+k]);
  }
  const extents=max.map((q,i)=>q-min[i]);
  assert(extents.every(q=>q>.25&&q<4));
  return {min,max,extents,count:mesh.v.length/30};
}
test('all family routes produce usable, raiseable, saveable field partners, with real geometry at every growth form',()=>{
  const names=new Set(),codes=new Set(),rigs=new Set();let forms=0,evolving=0;
  const meshCounts=[];
  for(const f of Career.families){
    assert(!names.has(f.name));names.add(f.name);
    assert(!codes.has(f.code));codes.add(f.code);
    assert.match(f.code,/^[A-Z0-9]{10}$/);
    let s=adopted(f.code,true,'Test '+f.name);
    const m=s.mon;
    assert.equal(m.family,f.name);assert.equal(m.form,f.forms[0]);rigs.add(m.rig);
    assert(f.description && m.color.match(/^#[0-9a-f]{6}$/i));
    assert.equal(m.loadout.length,4);assert.equal(new Set(m.loadout).size,4);
    assert(m.loadout.every(id=>Battle.moves[id]));
    for(const stat of Career.STATS)assert(m.stats[stat]>0 && m.aptitudes[stat]>0);
    const originalId=m.id,originalStats={...m.stats};
    const mesh=new World.Mesh();Models.creature(mesh,0,0,0,0,1,m,.37,true);
    const first=meshBounds(mesh);forms++;
    let last=first;
    Career.train(s,'SPD');assert(m.stats.SPD>originalStats.SPD);
    Career.beginTrip(s);s=roundTrip(s);
    const b=Battle.rules.create('wild',s.mon,()=>.5);
    let spent=false;
    for(const move of s.mon.loadout)if(Battle.rules.select(b,b.player,Battle.moves[move])){spent=true;break;}
    assert(spent,f.name+' has a legal starting Technique');
    for(let i=0;i<75;i++)Battle.rules.step(b,1/60);
    assert(b.enemy.hp<b.enemy.hpMax,'Legal hit in wild bout: '+f.name);
    Career.endTrip(s);assert.equal(s.mon.id,originalId);
    for(const [ix,form] of f.forms.entries()){
      if(ix===0)continue;
      if(ix===1)evolving++;
      const age=ix===1?5:12;
      Career.advanceDebug(s,age-s.mon.age);
      assert.equal(s.mon.form,form);assert.equal(s.mon.id,originalId);
      const evolved=new World.Mesh();
      Models.creature(evolved,0,0,0,0,1,s.mon,.37,true);
      const shape=meshBounds(evolved);
      assert.notDeepEqual(shape.extents,last.extents,'Growth visibly changes '+form);
      forms++;last=shape;
      roundTrip(s);
    }
    meshCounts.push(first.count);
  }
  assert.equal(names.size,60);assert.deepEqual([...rigs].sort(),[...Career.RIGS].sort());
  console.log(names.size+' families, '+rigs.size+' rigs, '+forms+' family/form combinations; '+evolving+' evolving families. Newborn meshes '+Math.min(...meshCounts)+'–'+Math.max(...meshCounts)+' triangles.');
});
test('ten-character normalization is stable, newborns are reproducible, duplicate adoptions are independent',()=>{
  assert.deepEqual(Career.generate(' stevEStone '),Career.generate('STEVESTONE'));
  assert.equal(Career.generate('STEVESTONE').family,'Beldum');
  for(const sample of ['bad','?123456789','ABCDEFGHIJ::',null])assert.throws(()=>Career.generate(sample));
  for(let i=0;i<16;i++)assert.match(Career.randomCode(),/^[A-Z0-9]{10}$/);
  const a=adopted(),b=adopted(),old=Career.serialize(b);assert.notEqual(a.mon.id,b.mon.id);
  assert.deepEqual(a.mon.stats,b.mon.stats);Career.train(a,'POW');assert.equal(Career.serialize(b),old);
  roundTrip(a);roundTrip(b);
});
test('five drills, meal, care, shop, rest and equipment enforce costs and calendar',()=>{
  const s=adopted();const initial=s.coins;
  Career.buy(s,'charm');assert.equal(s.coins,initial-18);
  const def=s.mon.stats.DEF;Career.use(s,'charm');assert.equal(s.mon.stats.DEF,def+10);
  assert.throws(()=>Career.use(s,'charm'));
  Career.feed(s);assert.equal(s.inventory.meal,1);assert.throws(()=>Career.feed(s));
  Career.care(s,'praise');assert.throws(()=>Career.care(s,'scold'));assert.equal(s.week,1);
  assert.throws(()=>Career.forecast(s,'LIF',true));
  for(const stat of Career.STATS){const before=s.mon.stats[stat],v=Career.forecast(s,stat);Career.train(s,stat);assert.equal(s.mon.stats[stat],before+v.gain);}
  const tired=s.mon.fatigue;Career.use(s,'tonic');assert.equal(s.mon.fatigue,tired-18);
  Career.rest(s);assert.equal(s.week,7);assert.equal(s.mon.age,6);
  roundTrip(s);
});
test('an expedition survives reload, grants each reward once and closes just once',()=>{
  let s=adopted(),w=s.week;Career.beginTrip(s);assert.throws(()=>Career.beginTrip(s));
  Career.discover(s,'echo');assert.equal(s.mon.loadout[3],'echo');
  const balance=s.coins;assert.throws(()=>Career.discover(s,'echo'));assert.equal(s.coins,balance);
  s=roundTrip(s);Career.battleResult(s,'wild','win','test-wild-1');
  Career.battleResult(s,'wild','win','test-wild-1');
  assert.equal(s.mon.wins,1);assert.equal(s.coins,balance+8);
  Career.battleResult(s,'wild','win','test-wild-2');assert.equal(s.coins,balance+8);
  assert.throws(()=>Career.train(s,'SPD'));
  Career.endTrip(s);assert.equal(s.week,w+1);assert.throws(()=>Career.endTrip(s));roundTrip(s);
});
test('chapter, promotion, evolution, later aging and successor preserve career history',()=>{
  let s=adopted('STEVESTONE',true);const id=s.mon.id;
  assert.throws(()=>Career.travel(s,'forest'));
  Career.battleResult(s,'practice','loss','a');assert(s.flags.practice);
  Career.beginTrip(s);Career.discover(s,'echo');Career.endTrip(s);
  Career.battleResult(s,'rematch','win','r');Career.battleResult(s,'boss','win','b');
  Career.travel(s,'forest');Career.beginTrip(s);Career.discover(s,'forest');Career.endTrip(s);
  const before=s.week;Career.battleResult(s,'tournament','win','t');
  assert.equal(s.rank,'D');assert.equal(s.week,before+1);
  const balance=s.coins;Career.battleResult(s,'tournament','win','t');assert.equal(s.week,before+1);assert.equal(s.coins,balance);
  const loadout=[...s.mon.loadout],trained={...s.mon.stats};
  Career.advanceDebug(s,5-s.mon.age);assert.equal(s.mon.id,id);assert.equal(s.mon.form,'Metang');
  assert.deepEqual(s.mon.loadout,loadout);assert.deepEqual(s.mon.stats,trained);
  Career.advanceDebug(s,7);assert.equal(s.mon.form,'Metagross');
  assert(s.mon.history.some(h=>h.text.includes('Metang')));
  assert.match(Career.advanceDebug(s,s.mon.lifespan-8-s.mon.age),/8 weeks remain/);
  s=roundTrip(s);Career.advanceDebug(s,8);assert.equal(s.mon,null);
  assert.equal(s.album[0].id,id);assert.equal(s.album[0].reason,'lifespan');
  const oldCoins=s.coins;Career.adopt(s,'BRASSBUOY1','Sprig');assert.notEqual(s.mon.id,id);
  assert.equal(s.mon.wins,0);assert.equal(s.coins,oldCoins);assert.equal(s.rank,'D');
  assert(s.mon.knownMoves.includes('echo'));assert(Career.forecast(s,'SPD',true).gain>0);
  assert.equal(s.region,'forest');assert(s.flags.forest);roundTrip(s);
});
test('invalid JSON is rejected before replacement and debug storage is independent',()=>{
  const slots=new Map();globalThis.localStorage={getItem:k=>slots.get(k)??null,setItem:(k,v)=>slots.set(k,v)};
  const normal=adopted(),debug=adopted('TIDEBLOCK1',true);Career.save(normal);Career.save(debug);
  const old=Career.serialize(Career.load(false));
  assert.throws(()=>Career.advanceDebug(normal,5));Career.advanceDebug(debug,5);Career.save(debug);
  assert.equal(Career.serialize(Career.load(false)),old);assert.equal(Career.load(true).mon.age,5);
  const dirty=JSON.parse(old);dirty.mon.loadout=['jab','unlisted','echo','slam'];
  assert.throws(()=>Career.parse(JSON.stringify(dirty)));assert.throws(()=>Career.parse('bad'));
  assert.throws(()=>Career.parse(Career.serialize(debug)));
  assert.equal(Career.serialize(Career.load(false)),old);
  globalThis.localStorage={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};
  assert.throws(()=>Career.save(normal),/export/i);assert.throws(()=>Career.load(false),/export/i);
  assert.deepEqual(Career.parse(Career.serialize(normal)),normal);
});

test('an ordinary Jell can earn all six cup purses through the real duel and calendar rules', () => {
  const career = adopted('TIDEBLOCK1', false, 'Pearl');
  Career.beginTrip(career);
  Career.discover(career, 'echo');
  Career.endTrip(career);
  Career.equip(career, 3, 'slam');

  // Build an ordinary partner for the full ladder using food, rest and real calendar weeks.
  function drill(stat) {
    if (!career.inventory.meal && career.coins >= 4) Career.buy(career, 'meal');
    if (career.inventory.meal) Career.feed(career);
    Career.train(career, stat, true);
  }
  Career.buy(career, 'charm');
  Career.use(career, 'charm');
  for (let season = 0; season < 4; season++) {
    for (const stat of ['POW','LIF','DEF','SPD']) drill(stat);
    Career.rest(career);
  }
  let seed = 1984;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (const [index, rank] of Career.ranks.entries()) {
    const cup = Career.cups[rank];
    let won = false;
    for (let attempt = 1; !won && attempt <= 5; attempt++) {
      assert.equal(Career.entryRank(career), rank);
      drill('POW'); drill('LIF');
      if (career.mon.fatigue > 36) Career.rest(career);
      const bout = Battle.rules.create('tournament', career.mon, random, rank);
      assert.equal(bout.enemy.name, cup.name);
      assert.equal(bout.habit, cup.habit);
      while (!bout.done) {
        const enemy = bout.enemy;
        const player = bout.player;
        const charge = !bout.shot && enemy.phase === 'windup' && enemy.action.spec.charge;
        const open = enemy.phase === 'recovery' && enemy.action.duration >= .8;
        const input = {approach:bout.gap > 2.65 && !charge, retreat:charge && player.guts < 25};
        if (!bout.shot && player.phase === 'idle') {
          if (rank === 'S' && enemy.hp > enemy.hpMax*.5 && bout.gap < 3.8 && player.guts < 35) {
            input.retreat = true; input.approach = false;
          }
          const reserve = rank === 'C' ? 24 : 0;
          const choices = charge ? ['shove'] : enemy.ward > 0 ? ['jab','bolt'] : ['slam','jab','bolt','shove'];
          const move = choices.map(id=>Battle.moves[id]).find(candidate =>
            candidate.cost <= player.guts - (charge || open ? 0 : reserve) &&
            Battle.rules.inRange(candidate,bout.gap) && !(player.repeats >= 2 && player.previousMove === candidate.id));
          if (move && (charge || open || !reserve || player.guts > 57)) Battle.rules.select(bout,player,move);
        }
        Battle.rules.step(bout, 1 / 60, input);
      }
      const coins = career.coins;
      const week = career.week;
      won = bout.outcome.win;
      Career.battleResult(career, 'tournament', bout.outcome.outcome, rank + '-' + attempt);
      assert.equal(career.week, week + 1);
      assert.equal(career.coins, coins + (won ? cup.purse : 0));
      assert.equal(Career.entryRank(career), won ? Career.ranks[index + 1] || 'S' : rank);
      roundTrip(career);
    }
    assert(won, 'Earned the ' + cup.title);
  }
  assert.equal(career.rank, 'S');
});
