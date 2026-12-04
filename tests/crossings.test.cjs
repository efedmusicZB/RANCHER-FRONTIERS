const assert=require('node:assert/strict');
const {test}=require('node:test');
const Career=require('../src/career.js');
const Convoy=require('../src/convoy.js');
const Battle=require('../src/battle.js');
function arrived(){
  const s=Career.newGame();
  Career.adopt(s,'TIDEBLOCK1','Lark');
  Career.beginTrip(s);Career.discover(s,'echo');
  Career.battleResult(s,'rematch','win','rematch');Career.battleResult(s,'boss','win','boss');
  Career.endTrip(s);Career.travel(s,'forest');Career.beginTrip(s);Career.discover(s,'forest');
  Career.endTrip(s);Career.travel(s,'basin');Career.beginTrip(s);Career.surveyMark(s);
  Career.survey(s,'kiln');Career.endTrip(s);Career.travel(s,'ridge');Career.beginTrip(s);return s;
}
test('each signal and siding order survives reload and settles exactly once',()=>{
  for(const signal of ['lamps','horns'])for(const first of ['mail','timber']){
    const second=first==='mail'?'timber':'mail';
    let s=arrived(),week=s.week;
    Career.convoySignal(s,signal);Career.convoySignal(s,first);
    const before=Career.serialize(s);
    assert(Career.convoySignal(s,second).hint);
    assert.equal(Career.serialize(s),before);
    assert.throws(()=>Career.survey(s,signal));
    for(const move of ['pocket',second,second,first]){
      s=Career.parse(Career.serialize(s));Career.convoySignal(s,move);
    }
    assert.equal(s.surveys.ridge,signal);assert.equal(s.week,week);
    assert(!s.trip.convoy);assert.throws(()=>Career.convoySignal(s,signal));
    Career.endTrip(s);assert.equal(s.week,week+1);
  }
});
test('a forged pocket and an unearned witness are rejected',()=>{
  const s=arrived();Career.convoySignal(s,'lamps');
  s.trip.convoy={signal:'lamps',mail:1,timber:1,pocket:''};
  assert(!Convoy.valid(s.trip.convoy));assert.throws(()=>Career.parse(Career.serialize(s)));
  assert.throws(()=>Career.witnessCase(s));
  assert(!s.flags.charter);
});
test('cup stat totals rise across E through S and the scouting card matches the duel',()=>{
  let previous=0;const mon=Career.generate('LEAFCAPER1');
  for(const rank of Career.ranks){
    const o=Battle.opponent('tournament',rank);
    const live=Battle.rules.create('tournament',mon,()=>.5,rank);
    assert.deepEqual(live.enemy.stats,o.stats);assert.equal(live.enemy.hp,o.hp);
    const total=Object.values(o.stats).reduce((a,b)=>a+b,0);
    assert(total>previous);previous=total;
  }
});
