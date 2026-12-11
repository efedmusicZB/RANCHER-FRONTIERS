// The walking chart is a wrapped longitude/latitude projection of the sailing sphere.
const Overland=(()=>{
  const planet=typeof Planet==='undefined'?require('./planet.js'):Planet;
  const map=typeof Mischara==='undefined'?require('./mischara.js'):Mischara;
  const units=4, circumference=360*units, tile=20;
  const wrap=x=>planet.wrap(x/units)*units;
  const project=p=>{const [lon,lat]=planet.coord(p);return {x:lon*units,z:-lat*units};};
  const point=(x,z)=>planet.point(wrap(x)/units,-z/units);
  const level=(x,z)=>planet.height(wrap(x)/units,-z/units);
  const dry=(x,z)=>Math.abs(z)<90*units&&level(x,z)>0;
  function relief(x,z){
    const h=level(x,z),wave=Math.sin(wrap(x)*Math.PI/36)*Math.cos(z*.11);
    return h<=0?Math.max(-2,h*.58):h*.68+Math.min(1,h*.22)*(.65+.62*wave);
  }
  function clear(a,b){
    const dx=wrap(b.x-a.x),dz=b.z-a.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)));
    for(let i=1;i<=n;i++)if(!dry(a.x+dx*i/n,a.z+dz*i/n))return false;
    return true;
  }
  // Nearest usable opposite shore. Named harbors may sit offshore in the old chart.
  function shore(p,wantLand,maxDegrees=3){
    const [lon,lat]=planet.coord(p),cos=Math.max(.12,Math.cos(lat*Math.PI/180));
    for(let r=.24;r<=maxDegrees;r+=.24)for(let n=0;n<24;n++){
      const a=n*Math.PI/12,y=lat+r*Math.cos(a);
      if(Math.abs(y)>=89.8)continue;
      const x=planet.wrap(lon+r*Math.sin(a)/cos),h=planet.height(x,y);
      if(wantLand?h>.32:h<-.32)return planet.point(x,y);
    }
    return null;
  }
  // Settlement, observation site, local keeper and the evidence they need.
  const districts={
    coast:['Sailcloth Row','Dune warren','Nett','Count the pale ear tips above the dune grass.','The sailmakers leave a quiet strip of marram beside the drying frames.','sail'],
    forest:['Alder Stairs','Shelling stones','Tavi','Listen for two stones knocking under the roots.','The eel baskets now hang clear of the otters’ shelling stones.','reed'],
    amber:['Copperleaf Fold','Reedbed hollow','Miri','Look for the leaf bed tucked beneath the overhanging bank.','The leaf gatherers leave the low branches for the Napybara.','maple'],
    basin:['Ochre Kilns','Warmstone ledge','Senn','Watch the throat fans open as warm air rises through the tile bed.','The potters stack their spare firing tiles on the sunny side for Charjo.','kiln'],
    ridge:['Bluewick Steps','Snowbank den','Una','Find the oval breathing holes along the lee side.','Blue wool cords now guide the sleds around the Snoball dens.','snow'],
    market:['Spindle Arcade','Roofbeam roost','Lio','Count the folded tails under the ferry flags.','The sail loft keeps one quiet beam above the night market.','sail'],
    mire:['Rushlight Stilts','Silt run','Fia','Watch for ripples beside the woven rush screens.','The basket makers open a channel through the new screens.','reed'],
    chalk:['Limefold Green','Chalk burrows','Lo','Read the paw marks below the white escarpment.','The lime carts now follow the firm ground past the warrens.','chalk'],
    orchard:['Plumstone Court','Waxruff lane','Evie','Look for wax-red tufts beneath the fallen fruit.','A gap in the orchard wall lets the foxes pass at dusk.','maple'],
    mangrove:['Rootlace Quay','Crab nursery','Iro','Look for the smallest claw prints in the silt.','The stilt fishers lift their pots clear of the nursery.','reed'],
    dunes:['Shadow Looms','Glassjack shade','Dala','Trace the shade left by the heat-shedding ears.','The weavers pitch their awnings along the afternoon run.','sail'],
    steppe:['Bellgrass Camp','Seedpod trail','Eno','Listen for antler pods in the windbreak.','Herders lower a line of bells to leave the crossing quiet.','sail'],
    moor:['Heather Spindle','Fleece hollow','Bess','Match the soft wool caught in the heather.','The dyers leave the sheltered hollow to the young herd.','chalk'],
    basalt:['Cinder Steps','Tideplate shelf','Reva','Follow the wet shell tracks across the black stone.','A mason marks a safe rim around the basking shelf.','kiln'],
    aurora:['Downlight Lodge','Owl lee','Sula','Watch where the owl turns its face away from the lamp.','The lamp crew hoods the windows on the side facing the roost.','snow']
  };
  let entries;
  function inland(start,length){
    let best=start,score=-Infinity;
    for(let r=length;r>=3;r*=.73){
      for(let i=0;i<32;i++){
        const a=i*Math.PI/16,p={x:wrap(start.x+Math.cos(a)*r),z:start.z+Math.sin(a)*r};
        const h=level(p.x,p.z);
        if(h>score&&clear(start,p)){best=p;score=h;}
      }
      if(best!==start)break;
    }
    return best;
  }
  function atlas(){
    if(entries)return entries;
    entries=Object.entries(map.docks).map(([id,d])=>{
      const berth=planet.dock(d.chart),gate=project(shore(berth,true,35));
      const village=inland(gate,19),habitat=inland(village,23);
      return {id,region:d.region,gate,village,habitat,berth,minor:!!(d.minor||d.private),data:districts[d.region]};
    });
    return entries;
  }
  const near=(a,b)=>Math.hypot(wrap(b.x-a.x),b.z-a.z);
  function stations(x,z,privateOpen=false,range=64){
    const list=[];
    for(const e of atlas()){
      if(map.docks[e.id].private&&!privateOpen)continue;
      const add=(kind,p,name)=>{if(near({x,z},p)<range)list.push({id:kind+'-'+e.id,kind,port:e.id,name,x:x+wrap(p.x-x),z:p.z});};
      add('gate',e.gate,map.docks[e.id].name);
      if(!e.minor){add('village',e.village,e.data[0]);add('habitat',e.habitat,e.data[1]);}
    }
    return list.sort((a,b)=>near({x,z},a)-near({x,z},b));
  }
  function district(x,z){
    const p={x,z};
    return atlas().filter(e=>!e.minor).reduce((a,b)=>near(p,a.village)<near(p,b.village)?a:b);
  }
  const entry=id=>atlas().find(e=>e.id===id);
  return {tile,units,circumference,wrap,point,project,level,dry,relief,clear,shore,entry,atlas,stations,district,districts,near};
})();
if(typeof module==='object'&&module.exports)module.exports=Overland;
