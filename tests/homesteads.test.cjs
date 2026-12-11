const {test}=require('node:test');
const assert=require('node:assert/strict');
const Career=require('../src/career.js');
const Homesteads=require('../src/homesteads.js');

function partner(){
  const s=Career.newGame();
  Career.adopt(s,'STEVESTONE','Pilot');
  return s;
}
test('the monthly table leaves the week open and rests ease the weekly warning',()=>{
  const s=partner();
  const initial=s.mon.loyalty;
  Homesteads.breakfast(s,'cakes');
  assert.equal(s.mon.loyalty,initial+3);
  assert.equal(s.week,1);
  assert.throws(()=>Homesteads.breakfast(s,'broth'));
  let report;
  for(let i=0;i<4;i++)report=Career.train(s,'POW');
  assert.equal(s.week,5);
  assert.match(report,/Rest this week/);
  assert.match(report,/breakfast/);
  const fatigue=s.mon.fatigue;
  Homesteads.breakfast(s,'broth');
  assert.equal(s.mon.fatigue,fatigue-12);
  assert.doesNotMatch(Career.rest(s),/Rest this week/);
  assert.throws(()=>Homesteads.breakfast(s,'cakes'));
});
test('each field school requires the right observation and a visit, then counts one field practice as one outing',()=>{
  const s=partner();
  Object.assign(s.flags,{echo:true,rematch:true,boss:true,forest:true});
  for(const [region,t] of Object.entries(Homesteads.schools)){
    Career.travel(s,region);
    assert.throws(()=>Career.localDrill(s));
    assert.throws(()=>Homesteads.lesson(s,'ask'));
    Career.beginTrip(s);
    assert.throws(()=>Homesteads.lesson(s,'answer',t.answer));
    Homesteads.lesson(s,'ask');
    Homesteads.lesson(s,'watch');
    Homesteads.lesson(s,'answer',1-t.answer);
    assert.equal(s.homestead[region],2);
    Homesteads.lesson(s,'answer',t.answer);
    const week=s.week,prior=s.mon.stats[t.stat],fatigue=s.mon.fatigue;
    Career.localDrill(s,true);
    assert.equal(s.trip,null);
    assert.equal(s.week,week+1);
    assert.equal(s.mon.stats[t.stat],prior+t.gain);
    assert.equal(s.mon.fatigue,fatigue+t.cost+7);
    assert.throws(()=>Career.localDrill(s,true));
    s.mon.stats[t.stat]=998;
    Career.localDrill(s);
    assert.equal(s.mon.stats[t.stat],999);
    assert.equal(s.week,week+2);
  }
  Career.travel(s,'coast');
  assert.throws(()=>Career.localDrill(s));
});
test('a v1 career receives an empty homestead ledger and impossible moorings are rejected',()=>{
  const s=partner(),raw=JSON.parse(Career.serialize(s));
  delete raw.homestead;
  assert.deepEqual(Career.parse(JSON.stringify(raw)),s);
  for(const bad of [{home:true},{cove:true},{meal:2}]){
    const file=Career.serialize({...s,homestead:{...s.homestead,...bad}});
    assert.throws(()=>Career.parse(file));
  }
});

test('a cashless partner can always eat and the favorite bonus is limited to one serving',()=>{
  const s=partner();s.coins=0;s.mon.temperament='Watchful';
  assert.equal(Homesteads.mealDue(s),true);
  assert.throws(()=>Homesteads.breakfast(s,'cakes'),/broth/);
  assert.equal(s.homestead.meal,0);
  const loyalty=s.mon.loyalty;
  Homesteads.breakfast(s,'broth');
  assert.equal(s.mon.loyalty,loyalty+1);
  assert.equal(s.coins,0);
  assert.equal(s.week,1);
  assert.equal(Homesteads.mealDue(s),false);
  assert.throws(()=>Homesteads.breakfast(s,'broth'));
});
