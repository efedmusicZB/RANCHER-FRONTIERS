const {test}=require('node:test');
const assert=require('node:assert/strict');
const Land=require('../src/overland.js');
const Planet=require('../src/planet.js');
const MapData=require('../src/mischara.js');
const Career=require('../src/career.js');

function outing(){
  const s=Career.newGame();Career.adopt(s,'NAPYBARA01','Wren');Career.beginTrip(s,'coast');
  return s;
}
test('all named berths connect to dry ground and both legs of each survey stay on land',()=>{
  for(const e of Land.atlas()){
    const {gate,village,habitat}=e;
    assert(Land.dry(gate.x,gate.z),e.id);
    assert(Planet.sea(e.berth));
    assert(Planet.distance(e.berth,Land.point(gate.x,gate.z))<.055,e.id);
    if(e.minor)continue;
    assert(Land.clear(gate,village)&&Land.clear(village,habitat),e.id);
    assert(Land.near(gate,village)>4&&Land.near(village,habitat)>4);
  }
  assert.equal(Land.relief(723,23),Land.relief(-717,23));
});
test('field coordinates, keeper work and the origin survive portable saves and coastal boarding',()=>{
  let s=outing();const week=s.week;
  Career.startWalk(s);s.trip.life-=12;const life=s.trip.life;
  assert.throws(()=>Career.enterDistrict(s,'amber'));
  assert.throws(()=>Career.surveyTrail(s,'coast','village'));
  for(const kind of ['village','habitat','village']){
    Object.assign(s.trip.overland,Land.entry('coast')[kind]);Career.surveyTrail(s,'coast',kind);
    s=Career.parse(Career.serialize(s));
  }
  assert.equal(s.trailSurveys.coast,3);
  assert.throws(()=>Career.surveyTrail(s,'coast','village'));
  Object.assign(s.trip.overland,Land.entry('coast').gate);
  Career.launch(s);assert(Planet.sea(s.trip.voyage.position));
  Career.beach(s);assert(Land.dry(s.trip.overland.x,s.trip.overland.z));
  assert.equal(s.trip.life,life);assert.equal(s.week,week);
  const damaged=structuredClone(s);
  Object.assign(damaged.trip.overland,Land.project(Land.entry('coast').berth));
  assert.throws(()=>Career.parse(Career.serialize(damaged)));
  Career.endTrip(s);assert.equal(s.week,week+1);assert.equal(s.region,'coast');
});
test('an RF-0.9.0 mooring moves to the adjacent strand and its old arbitrary seal still resolves',()=>{
  const s=outing();Career.castOff(s);
  s.trip.voyage.position=Planet.dock(MapData.docks.steppe.previousChart);
  const restored=Career.parse(Career.serialize(s));
  assert.deepEqual(restored.trip.voyage.position,Land.entry('steppe').berth);
  assert.notEqual(Career.generate('CHARJO0001',2).family,'Charjo');
  assert.equal(Career.generate('CHARJO0001').family,'Charjo');
});
