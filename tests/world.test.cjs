const {test}=require('node:test');
const assert=require('node:assert/strict');
const Planet=require('../src/planet.js');
const Mischara=require('../src/mischara.js');
const Career=require('../src/career.js');
const Homesteads=require('../src/homesteads.js');

function partner(){
  const s=Career.newGame();
  Career.adopt(s,'NAPYBARA01','Rowan');
  return s;
}
function visit(s,id){
  const berth=Planet.dock(Mischara.docks[id].chart);
  Career.castOff(s);
  const route=Planet.course(s.trip.voyage.position,berth);
  assert(route.length);
  for(const stop of route){
    while(Planet.distance(s.trip.voyage.position,stop)>.00001){
      const next=Planet.toward(s.trip.voyage.position,stop,.015);
      assert(Planet.sea(next));
      s.trip.voyage.position=next;
    }
  }
  Career.land(s,id);
}
function settle(s,id){
  Career.beginTrip(s,'coast');
  visit(s,id);
  Career.chartShore(s);Career.charterShore(s);
  Career.endTrip(s,id);
}

test('the navigable sphere connects all public docks and crosses the longitude seam',()=>{
  const origin=Planet.dock(Mischara.ports.coast.chart);
  assert.equal(Mischara.circuit.length,15);
  let total=0,water=0;
  for(let lat=-89;lat<90;lat+=2)for(let lon=-179;lon<180;lon+=2){
    const area=Math.cos(lat*Math.PI/180);total+=area;
    if(Planet.height(lon,lat)<=0)water+=area;
  }
  assert(water/total>.47&&water/total<.55);
  for(const port of Object.values(Mischara.docks)){
    const dock=Planet.dock(port.chart);
    assert(Planet.sea(dock));assert(Planet.course(origin,dock).length);
  }
  const a=Planet.point(179,-15),b=Planet.point(-179,-15);
  assert(Planet.clear(a,b));
  assert(Planet.distance(a,b)<.07);
  assert(Planet.coord(Planet.toward(a,b,.04))[0]<-175);
  const nearCoast=Planet.dock(Mischara.ports.forest.chart);
  let p=nearCoast;
  for(let i=0;i<20;i++)p=Planet.steer(p,-1,0,.018);
  assert(Planet.sea(p));
  assert(Planet.distance(nearCoast,p)<.19);
});

test('remote landfall, early peaceful exploration and a charter remain distinct on saves',()=>{
  let s=partner();Career.beginTrip(s,'coast');
  Career.castOff(s);
  assert.throws(()=>Career.land(s,'ridge'));
  let current=Career.parse(Career.serialize(s));
  assert.deepEqual(current.trip.voyage,s.trip.voyage);
  assert.equal(Career.land(current,'coast'),false);
  s=current;s.trip.life-=35;
  visit(s,'ridge');
  assert.equal(s.flags.boss,false);assert.equal(s.trip.life,Career.maxLife(s.mon)-35);
  assert.equal(Career.canRanch(s,'ridge'),false);assert.throws(()=>Career.charterShore(s));
  Career.chartShore(s);Career.charterShore(s);
  Career.use(s,'salve');assert.equal(s.trip.life,Career.maxLife(s.mon));assert.equal(s.trip.pack.length,0);
  assert.throws(()=>Career.buy(s,'salve'));
  Career.endTrip(s);assert.equal(s.region,'coast');Career.relocate(s,'ridge');
  assert.equal(s.week,2);assert.equal(s.region,'ridge');
  assert.deepEqual(Career.parse(Career.serialize(s)),s);
});

test('the birthday requires consecutive residency and the two most recent local monthly meals',()=>{
  function run(kind){
    const s=partner();
    const id=s.mon.id;
    settle(s,'ridge');
    const trained=s.mon.stats.POW;
    while(s.mon.age<Career.birthdayWeeks){
      if(Homesteads.mealDue(s)){
        const local=kind!=='missed' || s.week!==9;
        Homesteads.breakfast(s,local?'regional':'broth');
      }
      if(kind==='travel'&&s.week===8){Career.relocate(s,'coast');Career.relocate(s,'ridge');}
      Career.rest(s);
    }
    assert.equal(s.mon.id,id);assert.equal(s.mon.stats.POW,trained);
    assert(s.mon.knownMoves.includes('bankrise'));
    assert.deepEqual(Career.parse(Career.serialize(s)),s);
    return s.mon.form;
  }
  assert.equal(run('qualified'),'Snoball');
  assert.equal(run('missed'),'Napybara');
  assert.equal(run('travel'),'Napybara');
});

test('cups close an expedition once, and the Mash visits every biome before repeating',()=>{
  const s=partner();Career.schedule(s,2);
  assert.throws(()=>Career.schedule(s,1));
  const first=Career.calendarEvents(1)[0];
  assert.equal(first.region,'coast');
  Career.beginTrip(s,'coast');Career.castOff(s);
  assert.throws(()=>Career.completeCup(s,first,'E','win','at-sea'));
  Career.land(s,'coast');
  assert.match(Career.completeCup(s,first,'E','win','cup-1'),/Promoted to D/);
  assert.match(Career.completeCup(s,first,'E','win','cup-1'),/already/);
  assert.equal(s.week,2);assert.equal(s.trip,null);assert.equal(s.planned,2);assert.equal(s.inventory.salve,1);
  const hosts=new Set(Array.from({length:15},(_,i)=>Career.calendarEvents((i+1)*12).find(e=>e.kind==='mash').region));
  assert.equal(hosts.size,15);
  assert.equal(Career.calendarEvents(192)[1].region,'coast');
});

test('one voyage can circumnavigate through the public docks without spending LIFE or calendar weeks',()=>{
  const s=partner();Career.beginTrip(s,'coast');s.trip.life-=12;
  const order=['forest','amber','basin','mire','orchard','mangrove','dunes','steppe','basalt','coast'];
  const departure={id:s.trip.id,week:s.week,life:s.trip.life};
  let degrees=0,longitude=Mischara.ports.coast.chart[0];
  for(const port of order){
    visit(s,port);
    const next=Mischara.ports[port].chart[0];
    degrees+=Planet.wrap(next-longitude);longitude=next;
  }
  assert.equal(degrees,360);
  assert.deepEqual({id:s.trip.id,week:s.week,life:s.trip.life},departure);
  Career.endTrip(s);assert.equal(s.week,2);
});

test('the voyage carries five Potions at most and returns unused stock to the Ranch',()=>{
  const s=partner();s.inventory.salve=9;
  assert.throws(()=>Career.beginTrip(s,'coast',false,6));
  Career.beginTrip(s,'coast',false,5);
  assert.equal(s.inventory.salve,4);
  assert.equal(s.trip.pack.length,5);
  s.trip.life=1;Career.use(s,'salve');
  Career.endTrip(s);assert.equal(s.inventory.salve,8);
});

test('guest visits, dock fast travel, return home and permanent relocation have separate effects',()=>{
  const s=partner();Career.beginTrip(s,'coast');visit(s,'ridge');
  Career.chartShore(s);Career.charterShore(s);
  const receipt=s.trip.id;s.trip.life-=31;
  const life=s.trip.life,pack=[...s.trip.pack];
  Career.visitRanch(s);assert.equal(s.trip.guest,true);
  assert.equal(s.trip.homePort,'coast');assert.equal(s.week,1);
  assert.deepEqual(Career.parse(Career.serialize(s)),s);
  Career.castOff(s);assert.equal(s.trip.guest,false);
  assert.throws(()=>Career.fastDock(s,'forest'));
  Career.fastDock(s,'coast');assert.equal(s.region,'ridge');
  Career.land(s,'coast');
  Career.castOff(s);Career.fastDock(s,'ridge');Career.land(s,'ridge');
  assert.equal(s.trip.id,receipt);assert.equal(s.trip.life,life);assert.deepEqual(s.trip.pack,pack);
  Career.endTrip(s);assert.equal(s.region,'coast');assert.equal(s.week,2);
  Career.beginTrip(s,'coast');Career.castOff(s);Career.fastDock(s,'ridge');Career.land(s,'ridge');
  Career.endTrip(s,'ridge');assert.equal(s.region,'ridge');assert.equal(s.week,3);
  assert.throws(()=>Career.endTrip(s,'ridge'));
});

test('small landings carry an optional task and no ranch deed',()=>{
  const s=partner();Career.beginTrip(s,'coast');visit(s,'skerry');
  assert.equal(s.region,'coast');assert.equal(s.trip.landing,'skerry');
  assert.throws(()=>Career.visitRanch(s));assert.throws(()=>Career.endTrip(s,'skerry'));
  const before=s.coins;
  assert.match(Career.islandJob(s),/pennant/);assert.equal(s.coins,before+15);
  assert.throws(()=>Career.islandJob(s));
  const resumed=Career.parse(Career.serialize(s));
  assert(resumed.landfalls.includes('skerry'));assert.deepEqual(resumed.islandJobs,['skerry']);
});

test('ocean chart migration moves an old inland coordinate to its current coast and keeps voyage data',()=>{
  const s=partner();Career.beginTrip(s,'coast');Career.castOff(s);
  s.version=3;s.trip.voyage.position=Planet.point(-25,8);s.trip.voyage.target='dunes';
  s.trip.life-=30;
  delete s.trip.landing;delete s.trip.guest;delete s.trip.visits;delete s.trip.voyage.heading;
  assert(!Planet.sea(s.trip.voyage.position));
  const migrated=Career.parse(Career.serialize(s));
  assert.equal(migrated.version,4);assert.equal(migrated.trip.life,s.trip.life);
  assert.deepEqual(migrated.trip.pack,s.trip.pack);assert.equal(migrated.trip.voyage.target,'dunes');
  assert.deepEqual(migrated.trip.voyage.position,Planet.dock(Mischara.docks.coast.chart));
});
