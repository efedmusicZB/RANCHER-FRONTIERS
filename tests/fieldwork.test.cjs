const test = require('node:test');
const assert = require('node:assert/strict');
const Career = require('../src/career.js');
const Work = require('../src/commissions.js');
const Battle = require('../src/battle.js');
const Art = require('../src/duel-art.js');
globalThis.window = globalThis;
require('../src/frontiers.js');

function fresh(code='TIDEBLOCK1') {
  const s = Career.newGame();
  Career.adopt(s, code, 'Pearl');
  return s;
}
function reloaded(s) { return Career.parse(Career.serialize(s)); }

test('a former harbor career imports in the middle of an outing and receives one stable chart', () => {
  const legacy = fresh('STEVESTONE');
  Career.beginTrip(legacy);
  delete legacy.projects;delete legacy.surveys;delete legacy.deliveries;delete legacy.atlasSeed;
  delete legacy.flags.charter;
  for (const field of ['reading','dispatch','courierWin']) delete legacy.trip[field];
  const imported = Career.parse(JSON.stringify(legacy));
  assert.equal(imported.mon.id,legacy.mon.id);
  assert.equal(imported.week,legacy.week);
  assert.deepEqual(imported.projects, Work.blank());
  assert(imported.atlasSeed>0);
  assert.deepEqual(Frontiers.chart('basin',imported.atlasSeed),Frontiers.chart('basin',reloaded(imported).atlasSeed));
});

test('commission branches, the two permanent stations and a successor keep a single career ledger', () => {
  const s = fresh();
  const firstId = s.mon.id;
  assert.throws(()=>Work.act(s,'buildLoft'));
  Work.act(s,'offerNursery');
  Career.beginTrip(s);
  assert.throws(()=>Work.act(s,'rescueFloat'));
  Work.act(s,'float');Work.act(s,'rescueFloat');
  assert.throws(()=>Work.act(s,'ebb'));
  Career.discover(s,'echo');Career.battleResult(s,'rematch','win','kit');Career.battleResult(s,'boss','win','bell');
  Career.endTrip(s);Work.act(s,'buildNursery');
  const week = s.week;
  Work.act(s,'harvest');const meals=s.inventory.meal;
  assert.throws(()=>Work.act(s,'harvest'));assert.equal(s.inventory.meal,meals);
  Work.act(s,'offerLoft');Career.travel(s,'forest');Career.beginTrip(s);
  Work.act(s,'follow');assert.throws(()=>Work.act(s,'nest'));
  Work.act(s,'watchBout');Career.endTrip(s);Work.act(s,'buildLoft');
  assert.equal(s.week,week+1);assert.equal(s.mon.id,firstId);
  assert(s.mon.knownMoves.includes('starfall'));assert.throws(()=>Work.act(s,'buildLoft'));
  assert.deepEqual(reloaded(s),s);
  Career.retire(s);Career.adopt(s,'STEVESTONE','Keeper');
  assert(s.mon.knownMoves.includes('starfall'));assert.notEqual(s.mon.id,firstId);
  const dirty=JSON.parse(Career.serialize(s));dirty.projects.loft=1;
  assert.throws(()=>Career.parse(JSON.stringify(dirty)));
  assert.equal(reloaded(s).projects.loft,4);
});

test('seeded dispatches take the player outside the harbor footprint and pay exactly once', () => {
  const s=fresh();
  Career.beginTrip(s);Career.discover(s,'echo');Career.battleResult(s,'rematch','win','r');Career.battleResult(s,'boss','win','b');
  Career.endTrip(s);Career.travel(s,'forest');Career.beginTrip(s);Career.discover(s,'forest');Career.endTrip(s);
  for(const [region,decision] of [['basin','kiln'],['ridge','horns'],['market','crew']]){
    Career.travel(s,region);Career.beginTrip(s);
    const points=Frontiers.chart(region,s.atlasSeed);
    assert(points.every(p=>Math.abs(p.x)>25||Math.abs(p.z)>25));
    assert.notDeepEqual(points,Frontiers.chart(region,s.atlasSeed+370));
    Career.takeDispatch(s);const before=s.coins,index=Career.dispatchPost(s);
    assert.equal(Career.dispatchPost(reloaded(s)),index);
    assert.throws(()=>Career.deliver(s,(index+1)%3,'signal'));
    Career.deliver(s,index,'signal');assert.equal(s.coins,before+19);
    assert.throws(()=>Career.deliver(s,index,'signal'));assert.equal(s.coins,before+19);
    Career.surveyMark(s);
    if(region==='market')Career.battleResult(s,'warden','win','charter');
    if(region==='ridge')for(const action of [decision,'mail','pocket','timber','timber','mail'])Career.convoySignal(s,action);
    else Career.survey(s,decision);
    Career.endTrip(s);assert.deepEqual(reloaded(s),s);
  }
  assert.equal(s.deliveries,3);
  assert(s.mon.knownMoves.includes('gust')&&s.mon.knownMoves.includes('brace'));
});

function shot(move,speed,roll){
  const s=fresh();const b=Battle.rules.create('practice',s.mon,()=>roll);
  b.enemy.stats.SPD=speed;b.player.stats.SPD=100;b.player.guts=80;b.decision=800;
  assert(Battle.rules.select(b,b.player,Battle.moves[move]));
  return b;
}
test('SPEED and move type choose the reaction once; cinematic locks position, GUTS and clock',()=>{
  const quick=shot('bolt',240,.82),slow=shot('bolt',30,.82),heavy=shot('starfall',240,.82);
  assert.equal(quick.shot.result,'dodge');assert.equal(slow.shot.result,'hit');assert.equal(heavy.shot.result,'block');
  const miss=shot('bolt',100,1);assert.equal(miss.shot.result,'miss');
  for(const b of [quick,slow,heavy,miss]){
    const hp=b.enemy.hp,start=b.time,guts=b.player.guts,enemyGuts=b.enemy.guts,position=b.enemy.distance;
    assert(!Battle.rules.select(b,b.enemy,Battle.moves.dart));
    assert(!Battle.rules.select(b,b.player,Battle.moves.jab));
    const poses=[Art.pose(b,b.player,'player',0),Art.pose(b,b.enemy,'enemy',0)];
    const view=Art.shotCamera(b,poses);
    assert(view.eye.every(Number.isFinite)&&view.at.every(Number.isFinite));
    while(b.shot){Battle.rules.step(b,.016,{approach:1});assert.equal(b.time,start);}
    assert.equal(b.enemy.guts,enemyGuts);assert.equal(b.player.guts,guts);
    assert.equal(b.enemy.distance,position);assert.equal(b.impacts.length,1);
    const hit=b.impacts[0];
    if(b===quick||b===miss)assert.equal(b.enemy.hp,hp);else assert(b.enemy.hp<hp);
    if(b===heavy)assert(hit.guarded&&hit.damage<18);
    assert.equal(Art.shotCamera(b,poses),null);
  }
});
