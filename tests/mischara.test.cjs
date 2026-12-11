const {test}=require('node:test');
const assert=require('node:assert/strict');
const Career=require('../src/career.js');
const Battle=require('../src/battle.js');
const Wildlife=require('../src/wildlife.js');

function fresh(code='NAPYBARA01'){
  const career=Career.newGame();
  Career.adopt(career,code,'Clover');
  return career;
}

test('Napybara and Snoball share a breed and learn the same signature on their own birthday',()=>{
  const base=fresh(),snow=fresh('SNOBALL001');
  assert.equal(base.mon.family,snow.mon.family);
  assert.equal(base.mon.body,snow.mon.body);
  assert.equal(base.mon.home,'amber');assert.equal(snow.mon.biome,'ridge');
  assert.notEqual(base.mon.color,snow.mon.color);
  assert.equal(snow.mon.coat,'snow');
  assert.throws(()=>Career.equip(snow,3,'bankrise'));
  const stats={...snow.mon.stats},id=snow.mon.id;
  for(let i=0;i<Career.birthdayWeeks;i++)Career.rest(snow);
  assert.equal(snow.mon.form,'Snoball');
  assert.equal(snow.mon.id,id);assert.deepEqual(snow.mon.stats,stats);
  Career.equip(snow,3,'bankrise');
  assert.equal(Career.parse(Career.serialize(snow)).mon.loadout[3],'bankrise');
  const battle=Battle.rules.create('amber',snow.mon,()=>.5);
  assert(Battle.rules.select(battle,battle.player,Battle.moves.bankrise));
  for(let i=0;i<100;i++)Battle.rules.step(battle,1/60);
  assert(battle.enemy.hp<battle.enemy.hpMax);
  assert(!base.mon.knownMoves.includes('bankrise'));
});

test('physical route gates, Amberwilds charter and transfer work together without restoring trail LIFE',()=>{
  const s=fresh();
  assert.equal(Career.accessible(s,'amber'),false);
  assert.throws(()=>Career.relocate(s,'amber'));
  Career.beginTrip(s,'coast');
  Career.discover(s,'echo');Career.endTrip(s);
  Career.battleResult(s,'rematch','win');Career.battleResult(s,'boss','win');
  Career.beginTrip(s,'coast');Career.sail(s,'forest');Career.discover(s,'forest');
  const week=s.week; s.trip.life-=19;
  const life=s.trip.life,id=s.trip.id;
  Career.sail(s,'amber');
  assert.equal(s.trip.life,life);assert.equal(s.trip.id,id);
  assert.equal(Career.canRanch(s,'amber'),false);
  assert.throws(()=>Career.amberTrail(s,'brace'));
  assert.throws(()=>Career.amberTrail(s,'befriend'));
  Career.amberTrail(s,'observe');
  const purse=s.coins;
  Career.amberTrail(s,'brace');
  assert.equal(s.coins,purse+16);assert.throws(()=>Career.amberTrail(s,'brace'));
  Career.amberTrail(s,'befriend');
  assert.throws(()=>Career.relocate(s,'coast'));
  const resumed=Career.parse(Career.serialize(s));
  assert.equal(resumed.trip.life,life);assert.equal(resumed.activeCritter,'button');
  Career.endTrip(resumed,'amber');assert.equal(resumed.region,'amber');assert.equal(resumed.week,week+1);
  Career.relocate(resumed,'coast');Career.relocate(resumed,'amber');
  assert.equal(resumed.region,'amber');assert.equal(resumed.week,week+1);
  assert.throws(()=>Career.chooseCritter(resumed,'wick'));
  const bad={...resumed,activeCritter:'wick'};
  assert.throws(()=>Career.parse(JSON.stringify(bad)));
  assert(Object.values(Wildlife.wild).every(name=>Wildlife.profile(name)));
});

test('returning from an uncharted homestead preserves the certified departure ranch',()=>{
  const s=fresh();
  Object.assign(s.flags,{echo:true,rematch:true,boss:true,forest:true});
  Career.beginTrip(s,'coast');Career.sail(s,'amber');
  const resumed=Career.parse(Career.serialize(s));
  Career.endTrip(resumed);
  assert.equal(resumed.region,'coast');
  assert.equal(resumed.week,2);
});
