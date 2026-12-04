const test=require('node:test');
const assert=require('node:assert/strict');
const nav=require('../src/navigation.js');
const yard=[-21,21,-15,19];

test('a ground tap intersects raised terrain and rejects sky and off-map water',()=>{
  const hit=nav.ground([0,4,0],[0,-1,0],()=>1.1,yard);
  assert.deepEqual(hit,{x:0,z:0});
  assert.equal(nav.ground([0,3,0],[0,1,0],()=>0,yard),null);
  assert.equal(nav.ground([35,3,0],[0,-1,0],()=>0,yard),null);
});

test('walking around a round building leaves clearance along every leg',()=>{
  const start={x:-5,z:0},target={x:5,z:0},house={x:0,z:0,r:1.6};
  assert.deepEqual(nav.route(start,target,[],yard),[target]);
  const path=nav.route(start,target,[house],yard);
  assert(path.length>1);assert.deepEqual(path.at(-1),target);
  let from=start;
  for(const point of path){
    for(let k=0;k<=12;k++){
      const x=from.x+(point.x-from.x)*k/12,z=from.z+(point.z-from.z)*k/12;
      assert(Math.hypot(x-house.x,z-house.z)>=house.r+.29);
    }
    from=point;
  }
  const near=nav.route(start,house,[house],yard).at(-1);
  assert(Math.hypot(near.x,near.z)>house.r+.29);
  assert.deepEqual(nav.route(start,{x:90,z:90},[],yard).at(-1),{x:21,z:19});
});
