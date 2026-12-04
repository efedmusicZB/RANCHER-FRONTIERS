const test=require('node:test');
const assert=require('node:assert/strict');
globalThis.window=globalThis;
require('../src/models.js');
require('../src/world.js');
const Career=require('../src/career.js');
const Battle=require('../src/battle.js');
const Art=require('../src/duel-art.js');
function setup(kind='practice'){
  const s=Career.newGame(true);Career.adopt(s,'STEVESTONE','Brass');
  const b=Battle.rules.create(kind,s.mon,()=>.4);
  b.decision=120;b.player.guts=b.enemy.guts=100;return b;
}
function effect(b){
  const mesh=new World.Mesh();Art.effects(mesh,b,b.elapsed,true);
  assert(mesh.v.every(Number.isFinite));return mesh;
}
function checkPose(p){
  for(const [k,v] of Object.entries(p))if(k!=='moving')assert(Number.isFinite(v),k);
  assert(p.scaleX>.4 && p.scaleY>.4 && p.scaleZ>.4);
}
test('all techniques author finite poses and bounded renderable effects during windup, impact and recovery',()=>{
  let count=0;
  for(const move of Object.values(Battle.moves)){
    const b=setup('boss'),p=b.player;
    if(move.range==='Near'){p.distance=-1.3;b.enemy.distance=1.3;b.gap=2.6;}
    assert(Battle.rules.select(b,p,move));
    let effectFrames=0,maxTris=0;
    for(let i=0;i<Math.ceil((move.windup+move.recovery+.7)*30);i++){
      Battle.rules.step(b,1/30);
      checkPose(Art.pose(b,p,'player',b.elapsed));
      checkPose(Art.pose(b,b.enemy,'enemy',b.elapsed));
      const mesh=effect(b);
      if(mesh.v.length)effectFrames++;
      maxTris=Math.max(maxTris,mesh.v.length/30);
    }
    assert(effectFrames>=4,move.id+' generated too few effect frames');assert(maxTris<600,move.id+' effect cost');
    count++;
  }
  assert.equal(count,14);
});
test('visible charge commits to its original lane, advances to actual contact, and leaves an evading target clear',()=>{
  const b=setup('boss'),f=b.enemy;
  Battle.rules.select(b,f,Battle.moves.bell);f.progress=.07;
  assert(Art.pose(b,f,'enemy').x > f.distance,'anticipation counterweight');
  f.progress=.995;
  const close=Art.pose(b,f,'enemy');
  assert(close.x-b.player.distance<1.55);
  b.player.distance-=2;b.gap+=2;
  assert(Math.abs(Art.pose(b,f,'enemy').x-close.x)<.01);
  assert(Art.pose(b,f,'enemy').x-b.player.distance>3,'evade leaves space');
});
test('projectile crosses the gap during anticipation and HP changes only on resolution',()=>{
  const b=setup(),f=b.player;Battle.rules.select(b,f,Battle.moves.flare);
  const hp=b.enemy.hp;
  for(let i=0;i<10;i++)Battle.rules.step(b,.075);
  const m=effect(b),xs=m.v.filter((_,i)=>i%10===0),ys=m.v.filter((_,i)=>i%10===1);
  assert(Math.max(...xs)>0);assert(Math.max(...ys)>1.6);
  assert.equal(b.enemy.hp,hp);assert.equal(b.impacts.length,0);
  for(let i=0;i<3;i++)Battle.rules.step(b,.075);
  assert(b.enemy.hp<hp);assert.equal(b.impacts[0].id,'flare');assert(b.impacts[0].heavy);
});
test('Hollow Note draws the return trail only for GUTS actually removed',()=>{
  function play(guts,roll){
    const b=setup();
    b.enemy.guts=guts;b.rng=()=>roll;
    assert(Battle.rules.select(b,b.player,Battle.moves.drain));
    while(!b.impacts.length)Battle.rules.step(b,1/60);
    const hit=b.impacts[0];
    b.elapsed=hit.start+.175;
    return {b,hit,vertices:effect(b).v.length};
  }
  const partial=play(7,.4),empty=play(0,.4),blocked=play(7,.97),missed=play(7,1);
  assert.equal(partial.hit.gutsLost,7);assert.equal(partial.b.enemy.guts,0);
  assert.match(partial.b.log,/−7 GUTS/);
  assert.equal(empty.hit.gutsLost,0);assert(partial.vertices>empty.vertices);
  assert.equal(blocked.hit.gutsLost,0);assert.equal(blocked.b.enemy.guts,7);assert(blocked.hit.guarded);
  assert.equal(missed.hit.kind,'miss');assert.equal(missed.b.enemy.guts,7);
});
test('visual impact pause freezes the clock, cooldown and GUTS; camera settles without altering inputs',()=>{
  const b=setup();Battle.rules.select(b,b.player,Battle.moves.bolt);
  while(!b.impacts.length)Battle.rules.step(b,1/60);
  assert(b.impactHold>0);
  const freeze=[b.time,b.player.guts,b.player.action.t];
  Battle.rules.step(b,.01);assert.deepEqual([b.time,b.player.guts,b.player.action.t],freeze);
  const initial=Art.camera(b);assert(initial.push>0);
  for(let i=0;i<40;i++)Battle.rules.step(b,1/60);
  assert.equal(Art.camera(b).push,0);
});
test('knockout beat broadcasts one final result and supports a true pause',()=>{
  const s=setup();let calls=0;const f=Battle.start({kind:'practice',mon:s.player.profile,rng:()=>.4,onEnd:()=>calls++});
  f.enemy.hp=1;f.decision=120;Battle.attack(2);
  for(let i=0;i<Math.ceil(Battle.moves.dart.windup*60)+2;i++)Battle.tick(1/60);
  assert(f.done && Battle.isActive());
  Battle.pause(true);const before=f.finishTime;Battle.tick(.1);assert.equal(f.finishTime,before);
  Battle.pause(false);for(let i=0;i<80;i++)Battle.tick(1/60);
  assert.equal(calls,1);assert.equal(Battle.isActive(),false);
});
