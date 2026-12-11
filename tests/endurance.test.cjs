const {test}=require('node:test');
const assert=require('node:assert/strict');
const Career=require('../src/career.js');
const Battle=require('../src/battle.js');

function departed(){
  const s=Career.newGame();
  Career.adopt(s,'STEVESTONE','Jet');
  Career.beginTrip(s);
  return s;
}

test('trail damage, bought wraps and the week survive reboarding and reloading',()=>{
  const s=departed(),max=Career.maxLife(s.mon),week=s.week,trip=s.trip.id;
  const bout=Battle.rules.create('wild',s.mon,()=>.5,'E',max-7);
  assert.equal(bout.player.hp,max-7);assert.equal(bout.player.hpMax,max);
  bout.player.hp-=48;bout.enemy.hp=0;Battle.rules.finish(bout,'ko');
  assert.equal(bout.outcome.life,max-55);
  s.trip.life=bout.outcome.life;
  Career.battleResult(s,'wild','win','first-bout');
  const purse=s.coins;
  assert.throws(()=>Career.sail(s,'forest'));
  s.flags.echo=s.flags.rematch=s.flags.boss=true;
  Career.sail(s,'forest');
  assert.equal(s.trip.life,max-55);assert.equal(s.trip.id,trip);
  Career.battleResult(s,'wild','win','second-bout');
  assert.equal(s.coins,purse);assert.equal(s.week,week);
  Career.buy(s,'salve');
  Career.use(s,'salve');assert.equal(s.trip.life,max-10);
  const resumed=Career.parse(Career.serialize(s));
  const second=Battle.rules.create('forest',resumed.mon,()=>.5,'E',resumed.trip.life);
  assert.equal(second.player.hp,max-10);
  Career.use(resumed,'salve');assert.equal(resumed.trip.life,max);
  Career.buy(resumed,'salve');assert.throws(()=>Career.use(resumed,'salve'));assert.equal(resumed.inventory.salve,1);
  Career.endTrip(resumed);assert.equal(resumed.week,week+1);assert.equal(resumed.trip,null);
  assert.throws(()=>Career.endTrip(resumed));assert.throws(()=>Career.use(resumed,'salve'));
  Career.beginTrip(resumed);assert.equal(resumed.trip.life,max);assert.equal(resumed.trip.id,trip+1);
});

test('legacy outings migrate at full LIFE; invalid supplies or LIFE cannot be imported',()=>{
  const raw=departed();
  delete raw.trip.life;delete raw.roaming;delete raw.inventory.salve;
  const migrated=Career.parse(JSON.stringify(raw));assert.equal(migrated.roaming,false);
  assert.equal(migrated.inventory.salve,0);assert.equal(migrated.trip.life,Career.maxLife(migrated.mon));
  migrated.roaming=true;assert.deepEqual(Career.parse(Career.serialize(migrated)),migrated);
  for(const life of [null,0,-1,.4,2000]){raw.trip.life=life;assert.throws(()=>Career.parse(JSON.stringify(raw)));}
  delete raw.trip.life;raw.inventory.salve=-1;assert.throws(()=>Career.parse(JSON.stringify(raw)));
});

test('unfinished local dispatch cannot pay twice when sailing between ports',()=>{
  const s=departed();s.flags.echo=s.flags.rematch=s.flags.boss=s.flags.forest=true;
  s.surveys.basin='spillway';
  Career.sail(s,'basin');Career.takeDispatch(s);Career.sail(s,'ridge');
  assert.equal(s.trip.dispatch,0);Career.takeDispatch(s);Career.deliver(s,Career.dispatchPost(s),'signal');
  Career.sail(s,'basin');assert.equal(s.trip.dispatch,2);
  assert.throws(()=>Career.takeDispatch(s));assert.equal(s.deliveries,1);
});
