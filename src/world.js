/* Procedural Brinewake scenery. Positions are metres, with north at -Z. */
window.World = (() => {
  "use strict";
  const wildlife=typeof Wildlife==='undefined'?require('./wildlife.js'):Wildlife;
  const TAU = Math.PI * 2, clamp = (n,l,h) => Math.min(h, Math.max(l,n));
  const lerp = (a,b,t)=>a+(b-a)*t, hypot = Math.hypot;
  const palette = {cream:"#f9e8c3",wood:"#785749",dark:"#34494b",red:"#d75d48",teal:"#318f89",gold:"#f7bd62",white:"#ffefd4"};
  const colors = new Map();
  function rgb(s) {
    if (Array.isArray(s)) return s;
    if (!colors.has(s)) {
      const n=parseInt(String(s || '#7894aa').slice(1),16);
      colors.set(s,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]);
    }
    return colors.get(s);
  }
  function tint(s,m) {return rgb(s).map(v=>Math.min(1,v*m));}
  function mix(a,b,t){return rgb(a).map((v,i)=>lerp(v,rgb(b)[i],t));}
  function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>{const n=hypot(...a)||1;return a.map(v=>v/n);};
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  function product(a,b){const out=new Float32Array(16);for(let col=0;col<4;col++)for(let r=0;r<4;r++)for(let i=0;i<4;i++)out[4*col+r]+=a[i*4+r]*b[col*4+i];return out;}
  function cameraMatrix(eye,at,aspect,fov) {
    const back=unit(sub(eye,at)),side=unit(cross([0,1,0],back)),up=cross(back,side),f=1/Math.tan(fov/2);
    return product([f/aspect,0,0,0,0,f,0,0,0,0,-1.00431,-1,0,0,-.86186,0],
      [side[0],up[0],back[0],0,side[1],up[1],back[1],0,side[2],up[2],back[2],0,-dot(side,eye),-dot(up,eye),-dot(back,eye),1]);
  }
  class Mesh {
    constructor(){this.v=[];this.pose=null;this.material=0;}
    at(x,y,z,a=0,s=1){this.pose={x,y,z,cs:Math.cos(a)*s,sn:Math.sin(a)*s,s};}
    point(p){const m=this.pose;return m?[m.x+p[0]*m.cs+p[2]*m.sn,m.y+p[1]*m.s,m.z+p[2]*m.cs-p[0]*m.sn]:p;}
    tri(p,q,r,color) {
      p=this.point(p);q=this.point(q);r=this.point(r);
      let n=unit(cross(sub(q,p),sub(r,p)));const c=rgb(color);
      for(const v of [p,q,r])this.v.push(...v,...n,...c,this.material);
    }
    quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col);}
    box(x,y,z,w,h,d,col,angle=0){
      let ring=[];const cs=Math.cos(angle),sn=Math.sin(angle);
      for(const [xx,zz] of [[-1,-1],[-1,1],[1,1],[1,-1]])ring.push([x+xx*w*.5*cs+zz*d*.5*sn,y,z+zz*d*.5*cs-xx*w*.5*sn]);
      const top=ring.map(v=>[v[0],v[1]+h,v[2]]);
      this.quad(...top,col);for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(ring[i],ring[j],top[j],top[i],col);}
    }
    tube(x,y,z,r1,r2,h,col,n=8,shift=0,dx=0,dz=0){
      const bot=[],top=[];
      for(let i=0;i<n;i++){const a=shift+TAU*i/n,cs=Math.cos(a),sn=Math.sin(a);
        bot.push([x+r1*cs,y,z+r1*sn]);top.push([x+dx+r2*cs,y+h,z+dz+r2*sn]);}
      for(let i=0;i<n;i++){const j=(i+1)%n;this.quad(bot[j],bot[i],top[i],top[j],col);if(r2)this.tri([x+dx,y+h,z+dz],top[j],top[i],col);}
    }
    blob(x,y,z,rx,ry,rz,col,n=8,rings=5,lean=0) {
      // A rounded volume keeps its polygonal outline while the light rolls over its skin.
      // Apply the ellipsoid's inverse scale and shear before the model rotation.
      const rot=this.pose, color=rgb(col);
      let prev;
      for(let row=0;row<=rings;row++){
        const lat=-Math.PI/2+Math.PI*row/rings,sy=Math.sin(lat),rad=Math.cos(lat),layer=[];
        for(let i=0;i<n;i++){
          const a=(i+.28*(row%2))*TAU/n, sx=Math.cos(a)*rad,sz=Math.sin(a)*rad;
          const nx=sx/Math.max(.001,rx),ny=(sy-lean*nx)/Math.max(.001,ry),nz=sz/Math.max(.001,rz);
          const normal=unit(rot?[nx*rot.cs+nz*rot.sn,ny*rot.s,nz*rot.cs-nx*rot.sn]:[nx,ny,nz]);
          layer.push([...this.point([x+sx*rx+lean*sy,y+sy*ry,z+sz*rz]),...normal,...color,this.material]);
        }
        if(prev)for(let i=0;i<n;i++){
          const j=(i+1)%n;
          if(row>1)this.v.push(...prev[j],...prev[i],...layer[i]);
          if(row<rings)this.v.push(...prev[j],...layer[i],...layer[j]);
        }
        prev=layer;
      }
    }
    pole(p,q,r,col,n=6,rTop=r){
      const axis=unit(sub(q,p)),a=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),b=cross(axis,a),ring=[];
      for(let i=0;i<n;i++){const c=Math.cos(TAU*i/n),s=Math.sin(TAU*i/n);ring.push(a.map((v,j)=>v*c+b[j]*s));}
      for(let i=0;i<n;i++){const j=(i+1)%n;
        const offset=(a,b,k)=>a.map((v,t)=>v+b[t]*k);
        this.quad(offset(p,ring[i],r),offset(p,ring[j],r),offset(q,ring[j],rTop),offset(q,ring[i],rTop),col);
      }
    }
    disk(x,y,z,rx,rz,col,n=20){for(let i=0;i<n;i++){const a=TAU*i/n,b=TAU*(i+1)/n;this.tri([x,y,z],[x+rx*Math.cos(b),y,z+rz*Math.sin(b)],[x+rx*Math.cos(a),y,z+rz*Math.sin(a)],col);}}
  }

  const sites={
    ranch:[['map','Outing chart',0,0],['training','Training yard',-7,-4],['rest','Bunk & feed',-7,5],['shop','Outfitter',7,4],['shrine',"Sealer’s Shrine",8,-5],['archive','Field archive',-13,0],['rival','Practice ring',0,-9],['crew','Ranch crew',4,9],['tournament','Cup pavilion',-12,-9]],
    coast:[['return','Ranch gate',0,9],['clue','Echo overlook',-10,-5],['wild','Wild crossing',4,-2],['boss','Harbor bell',9,-11],['rival','Quayside ring',-5,2]],
    amber:[['return','Maple landing',0,10],['amberTracks','Otterstone shallows',-15,-8],['amberCrossing','Mira’s windbreak',11,-25],['amberCritter','Copperleaf roost',-6,-26],['wild','Napybara bank',9,-4]],
    forest:[['return','Ranch gate',0,9],['clue','Reed spring',-10,-6],['wild','Fern crossing',6,-6]]
  };
  const extraShore=[['return','Windlass landing',0,9],['wild','Wildlife trail',10,-8]];
  const sideDock=name=>Mischara.docks[name]&&!Mischara.ports[name];
  const islandShore=[['return','Windlass dock',0,9],['islandVisit','Shore station',-6,0],['wild','Headland lookout',9,-9]];
  const sceneSites=name=>sites[name]||window.Frontiers?.sites[name]||(Mischara.ports[name]?.shore?extraShore:sideDock(name)?islandShore:null);
  const moor=()=>sceneState.homestead?.home?'cove':region;
  let siteList=[],siteSignature='';
  function stations(){
    if(sceneName==='overland'){
      const key=[Math.floor(px/4),Math.floor(pz/4),sceneState.privateOpen].join('/');
      if(key!==siteSignature){
        siteSignature=key;siteList=Overland.stations(px,pz,sceneState.privateOpen);
      }
      return siteList;
    }
    const q=sceneState.projects,signature=[sceneName,region,moor(),q?.nursery,q?.loft,sceneState.critter?.family,sceneState.homestead?.forest,sceneState.homestead?.basin,sceneState.surveys?.basin].join('/');
    if(signature!==siteSignature){
      siteSignature=signature;
      siteList=(sceneSites(sceneName)||[]).map(([id,name,x,z])=>({id,name,x,z})).concat(fieldChart||[],window.Shipyard?.sites(sceneName,q)||[]);
      if(sceneName==='ranch'){
        const layout=Moorings.plans[moor()]||Moorings.plans.coast;
        layout.forEach(([x,z],i)=>Object.assign(siteList[i],{x,z}));
        siteList.push({id:'ship',name:'Windlass gangway',x:2,z:-19});
        siteList.push({id:'trailhead',name:'Landward trailhead',x:-2,z:11});
        if(sceneState.critter)siteList.push({id:'critter',name:sceneState.critter.family+'’s perch',x:5,z:7});
        siteList.push({id:'basket',name:'Partner’s basket',x:-4,z:5});
        if(moor()==='cove')siteList.push({id:'kettle',name:'Kit’s kettle',x:-12,z:-15});
      }
      if(sceneName!=='ranch'&&sceneSites(sceneName)&&!sideDock(sceneName)){
        siteList.push({id:'tournament',name:'Cup pavilion',x:5,z:14});
        siteList.push({id:'shoreWatch',name:'Shore field marker',x:-9,z:3});
        siteList.push({id:'shoreKeeper',name:'Harbor keeper',x:-8,z:13});
      }
      if(sceneName!=='ranch'&&Mischara.docks[sceneName])siteList.push({id:'trailhead',name:'Overland trailhead',x:2,z:6});
      const school=Homesteads.schools[sceneName];
      if(school){
        siteList.push({id:'school',name:school.name,x:school.lodge[0],z:school.lodge[1]});
        if(sceneState.homestead?.[sceneName]>=1)siteList.push({id:'witness',name:school.place,x:school.witness[0],z:school.witness[1]});
      }
      if(sceneName==='basin'&&sceneState.homestead?.basin===3&&sceneState.homestead?.forest===3&&sceneState.surveys?.basin)siteList.push({id:'seam',name:'Shell cleft',x:-68,z:-48,secret:true});
    }
    return siteList;
  }
  let sceneName='title',sceneState={},staticMesh,staticCount=0,sceneKey='',gl,prog,skyProg,canvas,cam,eye;
  let anim=0,gait=0,look=0,pitch=.02,px=0,pz=7,py=0,velY=0,grounded=true,partnerX=1,partnerZ=8,partnerAngle=0,facing=0,nearItem=null,nearCallback=null;
  let waypoints=[],rayView=null,mounted=false,affectionUntil=0,inspection=null;
  const saddleFamilies=['Tiger','Centaur','Dino','Zuum','Dragon','Niton','Beaclon','Baku','Lapras'];
  const saddleForms=['Blastoise','Venusaur','Charizard','Meganium','Feraligatr','Swampert','Flygon','Salamence','Metagross'];
  const canRide=()=>['Napybara','Hushhart','Kettlehorn','Wooldrift','Mossmuzzle'].includes(sceneState.partner?.family)||saddleFamilies.includes(sceneState.partner?.family)||saddleForms.includes(sceneState.partner?.form);
  function investigate(site){
    mounted=false;
    const path=TrailNavigation.route({x:partnerX,z:partnerZ},site,obstacles,bounds());
    inspection={site,path,until:anim+16};
    return path.length>0;
  }
  function companionSite(){return {id:'companion',name:sceneState.partner?.name||'Partner',x:partnerX,z:partnerZ};}
  const bounds=()=>sceneName==='overland'?[px-200,px+200,-359,359]:sceneName==='amber'?[-44,44,-43,22]:fieldChart?[-78,78,-69,42]:sceneName==='ranch'?[-28,28,-20,22]:[-21,21,-15,19];
  function walkTo(point){
    if(point&&sceneName==='overland'&&!Overland.dry(point.x,point.z)){waypoints=[];return false;}
    waypoints=point?TrailNavigation.route({x:px,z:pz},point,obstacles,bounds(),sceneName==='overland'?Overland.clear:null):[];
    return waypoints.length>0;
  }
  function rayAt(x,y){
    if(!rayView)return null;
    const {eye,at,fov,aspect}=rayView,forward=unit(sub(at,eye)),right=unit(cross(forward,[0,1,0])),up=cross(right,forward);
    const v=Math.tan(fov/2),u=(2*x/dims[0]-1)*v*aspect,w=(1-2*y/dims[1])*v;
    return unit(forward.map((n,i)=>n+right[i]*u+up[i]*w));
  }
  function groundAt(x,y){
    const ray=rayAt(x,y);
    return ray?TrailNavigation.ground(eye,ray,height,bounds()):null;
  }
  let buffers={},uniform={},skyUniform={},dims=[0,0],forest=false,detail=true,companionStride=0;
  const height=(x,z)=>sceneName==='overland'?Overland.relief(x,z):sceneName==='battle'||sceneName==='shrine'?0:
    (sceneName==='ranch'&&moor()==='cove'?-3.1*clamp((-z-15)/7,0,1):0)+.24*Math.sin(x*.24)+.2*Math.cos(z*.36+x*.12)+.16*Math.sin(x*.42-z*.2)+
    (sceneName==='coast'||sceneName==='forest'?1.85*Math.exp(-((x+11)**2+(z+6)**2)/45):(window.Frontiers?.relief(sceneName,x,z)||0));
  const terrainCol=(x,z,r)=>sceneName==='ranch'&&moor()==='cove'?mix('#e8c48b','#fff0ba',r*.4+.28):mix(theme?.ground[0]||(forest?'#648e5a':'#9fbf67'),theme?.ground[1]||(forest?'#97b976':'#c5cc77'),clamp(.45+.24*Math.sin(z*.37)+r*.36,0,1));
  function patch(m,x,z,rad,col,n=10,sy=.025){const y=height(x,z)+sy;for(let i=0;i<n;i++){const a=TAU*i/n,b=TAU*(i+1)/n;
    const pt=(t)=>[x+rad*Math.cos(t),height(x+rad*Math.cos(t),z+rad*Math.sin(t))+sy,z+rad*Math.sin(t)];
    m.tri([x,y,z],pt(b),pt(a),col);}}
  function path(m,points,width,col) {
    for(let k=1;k<points.length;k++){const [ax,az]=points[k-1],[bx,bz]=points[k],dx=bx-ax,dz=bz-az,len=hypot(dx,dz),ox=-dz/len*width*.5,oz=dx/len*width*.5,steps=Math.ceil(len/.8);
      for(let j=0;j<steps;j++){const a=j/steps,b=(j+1)/steps;
        const p=(t,s)=>{const x=ax+dx*t+ox*s,z=az+dz*t+oz*s;return [x,height(x,z)+.075,z];};
        m.quad(p(a,-1),p(a,1),p(b,1),p(b,-1),col);
      }
      patch(m,bx,bz,width*.5,col,12,.077);
    }
  }
  function island(m,x,z,r,s,top,base,green,rand){
    const old=m.material;m.material=5;
    const rings=[[],[],[],[]],n=13;for(let i=0;i<n;i++){const a=i*TAU/n,noise=.85+rand()*.23;
      for(const [j,scale,y] of [[0,.8,base],[1,.98,top-1.65],[2,1,top-.35],[3,.94,top]])rings[j].push([x+Math.cos(a)*r*noise*scale,y+rand()*.4,z+Math.sin(a)*s*noise*scale]);}
    for(let i=0;i<n;i++){const j=(i+1)%n;for(let k=0;k<3;k++)m.quad(rings[k][j],rings[k][i],rings[k+1][i],rings[k+1][j],tint(['#797a75','#c39071','#cbb88a'][k],.9+.15*rand()));
      m.tri([x,top+.55,z],rings[3][j],rings[3][i],green);}
    m.material=6;
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      const shore=(idx,scale)=>[x+(rings[1][idx][0]-x)*scale,-2.792,z+(rings[1][idx][2]-z)*scale];
      m.quad(shore(i,.91),shore(j,.91),shore(j,1.048),shore(i,1.048),'#9dd8c6');
      if(i%3!==1)m.quad(shore(i,1.055),shore(j,1.055),shore(j,1.067),shore(i,1.067),'#d5eacb');
    }m.material=old;
  }
  function lighthouse(m,x,y,z,s=1){
    m.at(x,y,z,0,s);m.tube(0,0,0,2.25,1.85,1.2,'#887971',10);
    m.tube(0,1.2,0,1.84,1.42,3.75,'#fae6bb',10);
    m.tube(0,4.95,0,1.42,1.31,1.35,'#d36d53',10);
    m.tube(0,6.30,0,1.31,1.15,2.85,'#f9eacb',10);
    for(const [yy,rr] of [[1.3,1.9],[8.9,1.37],[9.25,1.67],[10.82,1.50]])m.tube(0,yy,0,rr,rr,.23,palette.wood,10);
    m.tube(0,9.45,0,1.18,1.18,1.37,'#eebd6a',10);
    for(let i=0;i<8;i++){const a=i*TAU/8;m.pole([1.22*Math.cos(a),9.4,1.22*Math.sin(a)],[1.22*Math.cos(a),10.9,1.22*Math.sin(a)],.075,palette.dark);}
    m.tube(0,10.99,0,1.85,.14,1.35,palette.red,10);m.tube(0,12.3,0,.07,.045,1.23,palette.dark);
    m.tri([0,13.5,0],[1.6,13.22,0],[0,12.9,0],palette.gold);
    for(const [yy,zz] of [[2.0,1.74],[6.85,1.26]]){m.box(0,yy,zz,.56,.95,.22,palette.wood);m.box(0,yy+.2,zz+.13,.33,.42,.06,'#70aaa4');}
    m.pose=null;
  }
  function roof(m,w,d,y,h,color){
    const a=[-w/2,y,-d/2],b=[-w/2,y,d/2],c=[w/2,y,d/2],e=[w/2,y,-d/2],l=[0,y+h,-d/2],r=[0,y+h,d/2];
    m.quad(a,b,r,l,color);m.quad(r,c,e,l,tint(color,.96));m.tri(b,c,r,palette.cream);m.tri(e,a,l,palette.cream);
    m.pole(l,r,.12,tint(color,1.14));for(const [u,v] of [[a,b],[c,e],[b,r],[r,c]])m.pole(u,v,.09,palette.wood);
    for(let t=.23;t<1;t+=.24){let x=w*t*.5,yy=y+h*(1-t)+.02;m.pole([-x,yy,-d/2],[-x,yy,d/2],.028,tint(color,.83));m.pole([x,yy,-d/2],[x,yy,d/2],.028,tint(color,.83));}
  }
  const obstacles=[],cameraScenery=[];
  function cottage(m,x,y,z,s,angle,roofCol,wagon=false){
    m.at(x,y,z,angle,s);
    const base=wagon?.63:0; m.box(0,base,0,3.1,2.35,3.5,palette.cream);
    m.box(0,base,0,3.22,.36,3.58,wagon?palette.teal:'#b79f85');
    for(const xx of [-1.53,1.53])for(const zz of [-1.72,1.72])m.box(xx,base+.20,zz,.16,2.2,.16,palette.wood);
    roof(m,3.8,4.1,base+2.36,1.22,roofCol);m.box(.96,base+2.9,-.8,.44,1.28,.52,'#b5a391');
    m.box(-.48,base+.18,1.79,.85,1.65,.12,palette.wood);m.box(-.48,base+.34,1.87,.63,1.2,.05,'#598d89');
    for(const [xx,zz,angle] of [[.77,1.80,0],[1.58,0,Math.PI/2],[-1.58,.2,Math.PI/2]]){
      m.box(xx,base+.92,zz,.85,.95,.08,palette.wood,angle);m.box(xx+Math.sin(angle)*.04,base+1.02,zz+Math.cos(angle)*.04,.67,.68,.10,'#739c99',angle);
      m.box(xx,base+1.33,zz,.86,.07,.15,palette.cream,angle);
    }
    if(wagon){for(const xx of [-1.68,1.68])for(const zz of [-1.12,1.12]){m.blob(xx,.48,zz,.18,.54,.54,palette.dark,10,5);m.blob(xx*1.04,.49,zz,.19,.26,.26,'#be9463',8,4);}}
    m.pose=null;
  }
  function fir(m,x,y,z,s,color='#568e75'){
    m.tube(x,y,z,s*.16,s*.09,s*2,'#7b6953',6);
    m.tube(x,y+s*.64,z,s*1.13,0,s*2.1,color,7,.1);
    m.tube(x,y+s*1.53,z,s*.87,0,s*1.75,tint(color,1.08),7,.24);
    m.tube(x,y+s*2.31,z,s*.55,0,s*1.40,tint(color,1.16),7,.08);
  }
  function tree(m,x,y,z,s,col='#71985b'){
    const old=m.material;m.material=2;
    m.tube(x,y,z,.19*s,.1*s,s*2.37,'#836e55',7,.3,.13*s);
    m.pole([x,y+1.35*s,z],[x-.65*s,y+2.15*s,z+.25*s],.13*s,'#836e55',6,.07*s);
    m.material=9;m.blob(x-.54*s,y+s*2.44,z+.26*s,1.16*s,.95*s,1.2*s,col,7,4);
    m.blob(x+.54*s,y+s*2.76,z-.08*s,1.23*s,1.07*s,1.16*s,tint(col,1.07),8,4);
    m.blob(x+.10*s,y+s*3.33,z-.2*s,.95*s,.84*s,1.04*s,tint(col,1.13),7,4);m.material=old;
  }
  function boat(m,x,y,z,s,angle,sailCol='#ebbc7c',sails=true){
    m.at(x,y,z,angle,s);
    const hull=[[-.85,0,-1.65],[-1.0,0,.68],[0,.18,2.45],[1.0,0,.68],[.85,0,-1.65]];
    for(let i=0;i<5;i++){const a=hull[i],b=hull[(i+1)%5];m.quad(a,b,[b[0]*.66,-.58,b[2]*.74],[a[0]*.66,-.58,a[2]*.74],palette.wood);m.tri([0,.01,0],b,a,'#cca675');}
    if(sails){m.tube(0,0,0,.08,.04,3.85,palette.wood);m.tri([-.06,3.72,0],[-1.32,.64,.2],[-.06,.78,.06],sailCol);
      m.tri([.08,3.32,0],[.09,.78,.05],[1.75,.72,.18],palette.cream);}
    m.pose=null;
  }
  function dock(m,x,z,y,len){
    for(let i=0;i<len;i++){m.box(x,y,z-i*.54,2.95,.19,.49,i%3?'#bd9970':'#cda67c');if(i%4===0)for(let side of [-1,1])m.tube(x+side*1.31,y-4,z-i*.54,.14,.17,4.62,palette.wood);}
  }
  function pennant(m,x,y,z,h,col){
    const old=m.material;m.material=2;m.tube(x,y,z,.075,.048,h,palette.wood);m.material=10;m.tri([x,y+h-.02,z],[x+1.02,y+h-.21,z+.12],[x,y+h-.62,z],col);m.material=old;
  }
  function bunting(m,a,b,n){
    const line=t=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-Math.sin(t*Math.PI)*.42,lerp(a[2],b[2],t)];
    for(let i=0;i<n;i++){const p=line(i/n),q=line((i+1)/n);m.pole(p,q,.025,palette.wood,4);
      m.material=10;m.tri(p,q,[(p[0]+q[0])/2,(p[1]+q[1])/2-.38,(p[2]+q[2])/2],[palette.red,palette.cream,palette.teal,palette.gold][i%4]);m.material=0;}
  }
  function barrel(m,x,y,z){m.tube(x,y,z,.36,.42,.5,'#b08859');m.tube(x,y+.5,z,.42,.36,.5,'#b08859');for(const yy of [.18,.75])m.tube(x,y+yy,z,.412,.412,.09,palette.dark);}
  const shrineScale=1.3, sealHeight=.70;
  function shrine(m,x,y,z,s=1){
    m.at(x,y,z,0,s);m.tube(0,0,0,1.75,1.66,.35,'#aba28c',8);m.tube(0,.35,0,1.39,1.36,.2,'#d5c8a4',8);
    for(let side of [-1,1]){
      m.tube(side*1.14,.52,0,.39,.29,1.94,'#789393',5,.4,side*.15);
      m.pole([side*1.28,2.41,0],[side*.47,3.03,0],.26,'#9bb1a3',5,.19);
      m.box(side*1.2,1.17,0,.6,.15,.59,palette.gold);
    }
    m.tube(0,.55,0,.94,.93,.09,'#3b7777',12);
    m.tube(0,.64,0,.93,.9,.03,palette.gold,12);
    m.tube(0,.67,0,.9,.87,sealHeight-.67,palette.teal,12);
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      m.box(.77*Math.sin(a),sealHeight,.77*Math.cos(a),.025,.004,i%3===0?.13:.07,palette.cream,a);
    }
    m.pose=null;
  }
  function bell(m,x,y,z,s){
    m.at(x,y,z,0,s);for(let i of [-1,1])m.box(i*1.13,0,0,.23,3.4,.33,palette.wood);
    m.box(0,3.24,0,2.75,.27,.4,palette.wood);m.tube(0,1.85,0,.82,.45,.92,'#d5a65c',10);m.tube(0,1.75,0,.92,.82,.15,'#e3b870',10);
    m.tube(0,2.7,0,.45,.1,.3,'#dbad65');m.tube(0,3,0,.07,.07,.32,palette.dark);m.blob(0,1.76,0,.18,.2,.18,palette.dark);
    m.pose=null;
  }
  function kit(field=false){
    const art={height,path,tree,cottage,fir,boat,island,person,bunting,pennant,solid:(x,z,r)=>obstacles.push({x,z,r})};
    if(field){
      for(const [kind,radius] of [['fir',1.2],['tree',1.55],['cottage',1.9]]){
        const draw=art[kind];
        art[kind]=(mesh,x,y,z,size,...rest)=>{
          cameraScenery.push({x,z,r:radius*size});draw(mesh,x,y,z,size,...rest);
        };
      }
    }
    return art;
  }
  function background(m,rand){
    if(theme&&!(sceneName==='ranch'&&moor()==='cove')){Frontiers.panorama(m,region,kit(),rand,sceneState);}else{
    for(let i=0;i<28;i++){const a=i*TAU/28,dist=64+rand()*32,x=dist*Math.cos(a),z=dist*Math.sin(a),r=6+rand()*14,top=rand()*8-1;
      island(m,x,z,r,r*.65,top,-5,forest?'#74987d':'#93ae91',rand);
      if(i%4!==0){m.tube(x,top+.2,z,r*.69,r*.19,4+rand()*7,forest?'#7d9d85':'#91ad9e',7,.2,r*.16,-r*.1);}
    }
    if(sceneName==='ranch'&&moor()==='cove'){
      for(const [x,z,r,top] of [[-35,-27,9,3],[-27,-37,5,1.4],[16,-42,6,2.3],[32,-32,10,4.1]]){
        island(m,x,z,r,r*.6,top,-5,'#85ac87',rand);
        tree(m,x,top+.32,z,r*.12,'#669880');}
      for(let i=0;i<13;i++){const x=i*3.2-20,z=-22.7-Math.sin(i*.6);m.disk(x,-2.77,z,2.5,.45,'#b5e6d7',9);}
    }else if(!forest){
      island(m,9,-31,12,8,1.2,-4,'#9cba79',rand);lighthouse(m,11,2.0,-31,1.28);
      cottage(m,5,1.7,-28,.85,.24,palette.red);cottage(m,1,1.6,-31,.76,-.32,palette.teal);
      for(let i=0;i<6;i++)tree(m,12+rand()*5,1.7,-32+rand()*3,.65+rand()*.45,'#739363');
      island(m,-24,-36,13,8,2.3,-5,'#9eb67e',rand);for(let i=0;i<8;i++){const x=-31+(i%4)*3.4,z=-37+Math.floor(i/4)*3; cottage(m,x,2.8,z,.68+rand()*.16,rand()*.7,i%3?palette.red:palette.teal);}
      boat(m,-5,-2.65,-25,1.23,-.46,palette.red);boat(m,24,-2.66,-19,1.14,.6);boat(m,-17,-2.67,-19,.8,-.91,palette.teal);
    }else{
      for(let k=0;k<7;k++){const x=-34+k*11,z=-30-rand()*15;island(m,x,z,5,7,2.3,-5,'#789c64',rand);for(let i=0;i<8;i++)fir(m,x+rand()*5-2.5,2.75,z+rand()*6-3,1.5+rand(),i%3?'#548d78':'#689d79');}
      // High trestle cabins and hanging ribbon bridges establish the second frontier.
      for(let i of [-1,1]){const x=i*7;cottage(m,x,6.7,-26,1.05,.1,palette.teal);for(const dx of [-1,1])m.tube(x+dx,0,-26,.25,.18,7,'#796a57');}
      for(let i=0;i<25;i++)m.box(-6.9+i*.57,6.35-Math.sin(i/24*Math.PI)*1.45,-26,.54,.13,1.6,'#b89470');
    }
      }
    m.material=1;m.quad([-170,-2.85,-160],[-170,-2.85,160],[170,-2.85,160],[170,-2.85,-160],(sceneName==='ranch'&&moor()==='cove'?'#65c5bd':theme?.water)||(forest?'#67a998':'#52b7ae'));m.material=0;
    for(let i=0;i<320;i++){const x=rand()*184-92,z=rand()*138-95,s=rand()*2.9+.4; m.quad([x,-2.81,z],[x+.2,-2.81,z+.12],[x+s,-2.81,z+.07],[x+s+.24,-2.81,z],i%3?'#91d2bd':'#c6e1ce');}
  }
  function blossom(m,x,y,z,rand,sc=1){
    const col=rand()>.42?'#fff2d0':'#edab70';m.pole([x,y,z],[x+.035*sc,y+.27*sc,z],.018*sc,'#738153',4);
    m.blob(x,y+.3*sc,z,.11*sc,.056*sc,.11*sc,col,5,2);
  }
  function meadow(m,rand,isTitle=false){
    const wide=!!fieldChart,lo=wide?-82:sceneName==='ranch'?-30:-23,hi=wide?82:sceneName==='ranch'?30:23,step=wide?4:2,n=(hi-lo)/step;const coords=[];
    for(let k=0;k<=n;k++){const x=lo+step*k;coords.push(isTitle?6.35+1.1*Math.sin(x*.25)-.18*x:(wide?-73:sceneName==='ranch'?-22:-17)+.9*Math.sin(x*.19));}
    const endZ=wide?47:sceneName==='ranch'?24:22;
    const point=(i,j)=>{const x=lo+step*i,z=lerp(coords[i],endZ,j/n);return [x,height(x,z),z];};
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
      m.tri(a,d,b,terrainCol(a[0],a[2],rand()));m.tri(b,d,c,terrainCol(c[0],c[2],rand()));
    }
    const wall=(a,b)=>{
      const aa=[a[0],a[1]-.47,a[2]],bb=[b[0],b[1]-.47,b[2]],aaa=[a[0]*1.01,-3.25,a[2]*1.015],bbb=[b[0]*1.01,-3.25,b[2]*1.015];m.quad(a,b,bb,aa,'#b1af7c');m.quad(aa,bb,bbb,aaa,tint('#bba085',.92+rand()*.14));};
    for(let k=0;k<n;k++){wall(point(k,0),point(k+1,0));wall(point(0,k+1),point(0,k));wall(point(n,k),point(n,k+1));}
    if(theme)return;
    for(let i=0;i<(isTitle?550:390);i++){const x=rand()*43-21.5,z=lerp(isTitle?7.6+1.1*Math.sin(x*.25)-.18*x:-16,21,rand()),y=height(x,z);
      if(!isTitle&&(Math.abs(x)<2.2||Math.abs(z)<1.6||stations().some(s=>hypot(s.x-x,s.z-z)<1.8)))continue;
      const sz=.18+rand()*.28;const col=i%3?'#88a961':'#aabd72';
      for(const j of [-1,0,1]){const xx=x+j*.12; m.tri([xx-.04,y,z],[xx+.06,y,z+.04],[xx+j*.1+.04,y+sz*(j===0?1.1:.72),z],col);}
      if(i%4===0)blossom(m,x+.12,y,z+.03,rand);
    }
  }
  function props(m,rand){
    if(sceneName==='title'){
      // The promontory opens on a working harbor, layered from foreground to skyline.
      island(m,4,-14,8,4.4,.55,-4,'#a6b87b',rand);for(let i=0;i<5;i++)cottage(m,-1+i*2.48,1,-14+(i%2)*1.1,.65+(i%3)*.11,.11*i,[palette.red,palette.teal,'#d69b56'][i%3]);
      dock(m,3,-11,-.55,9);boat(m,1,-2.65,-9.7,.95,-.35,palette.cream);
      tree(m,8.15,height(8.15,11.75),11.75,1.64,'#719757');
      for(const [x,z] of [[-5,11],[-4,7],[7,5],[9,6]]){m.blob(x,height(x,z)+.12,z,.72,.43,.58,'#aca68a',6,3);}
      for(let j=0;j<5;j++){const x=-2+j*1.44,z=8.3-.31*j,y=height(x,z);
        m.tube(x,y,z,.09,.08,.95,palette.wood);if(j){const xp=x-1.44,zp=z+.31;m.pole([xp,height(xp,zp)+.63,zp],[x,y+.63,z],.061,'#a48b63');}}
      return;
    }
    if(sceneName==='shrine'){shrine(m,0,0,0,shrineScale);for(const x of [-4,4])pennant(m,x,0,2,3.8,palette.teal);return;}
    if(sceneName==='battle'){
      Arena.build(m,{person,cottage,pennant,bunting,bell,boat,dock,tree,fir,palette,rng,lighthouse,barrel},sceneState);return;
    }
    if(sideDock(sceneName)){
      const local=Mischara.docks[sceneName],col=local.color||'#8cae83';
      path(m,[[0,12],[-4,5],[-6,0],[-1,-5],[9,-9]],1.65,'#dfc48b');
      dock(m,1,14,-.18,5.5);boat(m,2,-2.55,19,1.04,.14,'#c77257');
      const h=(x,z)=>height(x,z);
      const palette=sceneName==='reedhaven'?['#57968a','#c0845e','#c7a061']:
        sceneName==='lantern'?['#be814f','#bc6855','#7c9093']:['#688f84','#959e72','#b17251'];
      for(let i=0;i<3;i++)cottage(m,-8-i*2,h(-8-i*2,-2-i*3),-2-i*3,.64+i*.06,.13+i*.22,palette[i]);
      if(sceneName==='skerry'||sceneName==='lantern'){
        const y=h(-4,-2);
        pennant(m,-4,y,-2,4.9,sceneName==='skerry'?'#dd975b':'#e5bd75');
        m.blob(-4,y+3.9,-1.95,.18,.21,.16,'#f7da88',6,3);
      }else if(sceneName==='arch'){
        for(const x of [6,12])m.tube(x,h(x,-11),-11,1.42,.88,4.1,'#8c9c92',8,.13);
        m.pole([6,4.2+h(6,-11),-11],[12,4.2+h(12,-11),-11],1.16,'#809789',8);
      }
      for(const [x,z,r] of [[5,2,.9],[12,-4,1.8],[-14,8,1.28],[4,-10,1.25],[-8,-13,1.5]]){
        m.blob(x,h(x,z)+.47,z,r,.83*r,r*.75,col,7,3);
        m.blob(x-.42,h(x,z)+.32,z+.44,r*.62,.54*r,r*.51,'#adab89',7,3);
      }
      person(m,-6.7,h(-6.7,0),0,.25,1,'#b98151',0,false);
      return;
    }
    const school=Homesteads.schools[sceneName];
    if(school){
      const [x,z]=school.lodge,[a,b]=school.witness;
      cottage(m,x,height(x,z-2.6),z-2.6,.78,.2,sceneName==='forest'?'#658f78':'#b86445');
      person(m,x+.8,height(x,z),z,0,1,'#ddaf6e',0,false);
      for(let j=0;j<5;j++){const xx=a-1+j*.42;m.pole([xx,height(xx,b),b],[xx+.2,height(xx,b)+1.2+j*.08,b],.065,'#a69353');}
      if(sceneName==='basin')for(let j=0;j<7;j++){const xx=-51-j*2.8,zz=-29-j*3.15;m.blob(xx,height(xx,zz)+.3,zz,.45,.26,.3,'#82d7cd');}
    }
    if(sceneName!=='ranch'&&sceneSites(sceneName)&&!sideDock(sceneName)){
      path(m,[[-9,3],[-8,13],[0,10],[5,14]],1.1,'#dec69a');
      cottage(m,6.8,height(6.8,15)-.08,15,.68,.3,'#4e7e86');
      person(m,-7.4,height(-7.4,13),13,.35,1,'#d68d5d',0,false);
      pennant(m,-9.5,height(-9.5,2),2,2.4,'#d5b273');
    }
    if(Mischara.ports[sceneName]?.shore){Frontiers.coastField(m,kit(true),Mischara.ports[sceneName],rand);return;}
    if(sceneName==='amber'){Frontiers.amberField(m,kit(true),sceneState,rand);return;}
    if(Frontiers.sites[sceneName]){const fieldKit=kit(true);Frontiers.buildField(m,sceneName,fieldKit,sceneState,rand);Frontiers.outerTrail(m,sceneName,fieldKit,rand,fieldChart);return;}
    Shipyard.staticArt(m,sceneName,sceneState.projects,kit());
    if(sceneName==='ranch'){
      Moorings.draw(m,stations(),{...kit(),shrine,bunting,solid:(x,z,r)=>obstacles.push({x,z,r})},moor());
    }else{
      path(m,[[0,13],[0,8],[-2,4],[0,0],[4,-2],[9,-11]],2.3,forest?'#c6b48b':'#ddca9c');path(m,[[-2,4],[-6,2],[-9,-1],[-10,-6]],1.65,forest?'#d1bb8e':'#e8d5a6');
      if(!forest){
        bell(m,9,height(9,-13.5),-13.5,1.2);dock(m,12,-15.6,-.7,10);
        cottage(m,14,height(14,-8),-8,.90,-.63,palette.teal);cottage(m,15,height(15,-13),-13,.81,-.26,palette.red);
        m.tube(-10,height(-10,-6),-6,.42,.3,1.06,'#bea77b',7);m.tube(-10,height(-10,-6)+1.06,-6,.38,.13,.72,'#dca45d',7,.4);
        pennant(m,-9.2,height(-9.2,-6.4),-6.4,2.75,palette.red);
      }else{
        for(let x=-1;x<6;x+=.45)m.box(x,height(x,-5)+.12,-5,.42,.14,2.4,'#ab8966');
        m.disk(-10,height(-10,-6)+.15,-6,1.6,1.2,'#80bdaf');
        for(let i=0;i<9;i++){const a=TAU*i/9,x=-10+Math.cos(a)*1.6,z=-6+Math.sin(a)*1.25;m.pole([x,height(x,z),z],[x+.1,height(x,z)+1.13,z],.045,'#9ca568');}
      }
    }
    if(sceneName==='ranch'&&moor()==='cove')return;
    for(let i=0;i<45;i++){
      const x=rand()*42-21,z=rand()*32-16;if(Math.abs(x)<14&&Math.abs(z)<12||Shipyard.sites(sceneName,sceneState.projects).some(p=>hypot(x-p.x,z-p.z)<2.8))continue;
      const s=.62+rand()*1.1;if(forest)fir(m,x,height(x,z),z,s+.28,i%2?'#507d65':'#698d64');else tree(m,x,height(x,z),z,s,i%2?'#85a05d':'#799955');
      obstacles.push({x,z,r:.48*s});cameraScenery.push({x,z,r:1.45*s});
    }
    for(let i=0;i<37;i++){const x=rand()*39-19.5,z=rand()*28-14;if(Math.abs(x)<12&&Math.abs(z)<9)continue;
      m.blob(x,height(x,z)+.1,z,.48+rand()*.46,.25+rand()*.42,.46+rand()*.3,forest?'#879287':'#aaa88e',6,3);}
  }
  const {person,creature}=window.Models;
  let surface,uintIndices,bellBody=null;const geometry=new WeakMap();
  const identity=[1,1,1], noTilt=[1,0,1,0];
  const skyVS=`attribute vec2 point;varying vec2 uv;void main(){uv=point;gl_Position=vec4(point,1.,1.);}`;
  const skyFS=`precision mediump float;varying vec2 uv;
    uniform vec3 forward,right,up,skyTone,horizon;uniform vec2 spread;uniform float time;
    uniform sampler2D clouds;
    void main(){vec3 rd=normalize(forward+right*uv.x*spread.x+up*uv.y*spread.y);
      float y=max(rd.y,0.);vec3 c=mix(horizon,skyTone,smoothstep(-.05,.43,rd.y));
      c=mix(c,skyTone*vec3(.78,.85,.94),smoothstep(.42,.96,y));
      vec2 p=rd.xz/max(y+.10,.06)*2.6+vec2(time*.009,0);
      float cl=texture2D(clouds,p*0.043).r;
      c=mix(c,mix(vec3(.89,.89,.76),vec3(1.,.974,.86),smoothstep(.53,.76,cl)),smoothstep(.50,.65,cl)*smoothstep(-.02,.14,rd.y)*.92);
      float sun=dot(rd,normalize(vec3(-.55,.48,-.75)));
      c+=vec3(.13,.105,.05)*pow(max(sun,0.),11.);c=mix(c,vec3(1.,.96,.76),smoothstep(.9975,.9984,sun));
      gl_FragColor=vec4(c,1.);
    }`;
  function program(v,f){
    function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
    const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;
  }
  function upload(mesh,buf,usage){
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.v),usage);return mesh.v.length/10;
  }
  function init(target,cb){
    canvas=target;nearCallback=cb;gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});
    if(!gl)throw Error('WebGL could not start. Enable graphics acceleration or reopen the game in a browser with WebGL.');
    uintIndices=gl.getExtension('OES_element_index_uint');surface=Surface.init(gl,program);prog=program(Surface.vertex,Surface.fragment);skyProg=program(skyVS,skyFS);
    for(const u of ['vp','placement','spin','stretch','lean','lightVP','groundA','groundB','detail','shadeMap','staticMesh','fog','eye','time','flash'])uniform[u]=gl.getUniformLocation(prog,u);
    for(const a of ['pos','normal','col','mat'])uniform[a]=gl.getAttribLocation(prog,a);
    for(const u of ['forward','right','up','spread','time','skyTone','horizon'])skyUniform[u]=gl.getUniformLocation(skyProg,u);
    skyUniform.point=gl.getAttribLocation(skyProg,'point');
    skyUniform.clouds=gl.getUniformLocation(skyProg,'clouds');
    const rand=rng(411);
    const layers=[16,32,64,128].map(n=>({n,values:Float32Array.from({length:n*n},rand)}));
    const size=256, cloud=new Uint8Array(size*size);
    function noise(layer,x,y){
      const n=layer.n,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
      const at=(ox,oy)=>layer.values[((iy+oy)%n)*n+(ix+ox)%n];
      const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
      return lerp(lerp(at(0,0),at(1,0),u),lerp(at(0,1),at(1,1),u),v);
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      let density=0;
      layers.forEach((layer,i)=>{density+=noise(layer,x*layer.n/size,y*layer.n/size)*[.57,.27,.12,.04][i];});
      cloud[y*size+x]=Math.round(255*density);
    }
    buffers.clouds=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,buffers.clouds);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,size,size,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,cloud);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
    buffers.land=gl.createBuffer();buffers.fx=gl.createBuffer();buffers.sky=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers.sky);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    return true;
  }
  let epoch=0,stepPhase=0,companionSpeed=0,waterBoat=null,rotorMesh=null,theme=null,fieldChart=null,region='coast';
  const demo={...wildlife.profile('Brindleap'),temperament:'Curious'};
  const guardian={rig:'shell',family:'Tollback',form:'Tollback',color:'#528f87',accent:'#edbb70'};
  function scene(name,state={}){
    clearLandscape();
    raising=null;
    mounted=false;inspection=null;affectionUntil=0;sceneName=name;sceneState=state;region=name==='title'?'coast':state.region||'coast';theme=Frontiers.styles[region]||Frontiers.coastStyle(Mischara.ports[region]);forest=region==='forest';waypoints=[];nearItem=null;siteSignature='';rayView=null;
    fieldChart=name==='amber'?[]:Frontiers.chart(name,state.atlasSeed||0);
    const projects=state.projects;const projectKey=projects?[projects.nursery,projects.loft,projects.float].join('.'):'base';
    const key=name+'/'+moor()+'/'+projectKey+'/'+region+'/'+(fieldChart?state.atlasSeed:0)+'/'+(state.surveys?.[region]||'')+(name==='amber'?'/'+state.amber:'')+(name==='battle'?'/'+(state.battle?.kind==='boss'?'bell':'ring'):'');
    if(name==='overland'){
      obstacles.length=0;cameraScenery.length=0;
    }else if(sceneKey!==key||sceneKey==='overland'){
      const m=new Mesh(),rand=rng(817+(forest?100:0)+(fieldChart?(state.atlasSeed||0):0));obstacles.length=0;cameraScenery.length=0;props(m,rand);
      if(name!=='battle'&&name!=='shrine')meadow(m,rand,name==='title');
      if(Mischara.docks[name])pennant(m,3.1,height(3.1,6),6,2.5,'#ca6947');
      if(name==='ranch')pennant(m,-3.1,height(-3.1,11),11,2.5,'#ca6947');
      if(name==='shrine'){island(m,0,0,7,5,-.25,-4,'#aabd83',rand);}
      background(m,rand);staticCount=uploadGeometry(m,buffers.land,true);
      surface.bake(buffers.land,()=>triangles(buffers.land,staticCount),state.touch?512:1024);sceneKey=key;
      if(waterBoat)release(waterBoat.buf);waterBoat=null;if(name==='coast'){const boatMesh=new Mesh();boat(boatMesh,0,0,0,1.25,0,palette.teal);waterBoat=cacheMesh(boatMesh);}
    }
    if(name==='overland')sceneKey='overland';
    const beachArrival=name==='ranch'&&moor()==='cove';
    px=beachArrival?-10:0;pz=beachArrival?-17:name==='ranch'?5.7:9;py=0;velY=0;grounded=true;look=0;pitch=.09;partnerX=px+1.1;partnerZ=pz+.25;partnerAngle=Math.PI;facing=Math.PI;stepPhase=0;epoch=0;
  }
  function bindMesh(b){
    gl.bindBuffer(gl.ARRAY_BUFFER,b);
    for(const [a,num,off] of [['pos',3,0],['normal',3,12],['col',3,24],['mat',1,36]]){
      gl.enableVertexAttribArray(uniform[a]);gl.vertexAttribPointer(uniform[a],num,gl.FLOAT,false,40,off);
    }
  }
  function uploadGeometry(mesh,buffer,partition=false){
    const packed=Geometry.pack(mesh.v,partition);
    const previous=geometry.get(buffer);if(previous)gl.deleteBuffer(previous.index);
    if(packed.indices.BYTES_PER_ELEMENT===4&&!uintIndices){geometry.delete(buffer);return upload(mesh,buffer,gl.STATIC_DRAW);}
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,packed.vertices,gl.STATIC_DRAW);
    const index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,packed.indices,gl.STATIC_DRAW);
    geometry.set(buffer,{index,type:packed.indices.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,bytes:packed.indices.BYTES_PER_ELEMENT,ranges:packed.ranges});
    return packed.indices.length;
  }
  function release(buffer){
    const entry=geometry.get(buffer);if(entry)gl.deleteBuffer(entry.index);geometry.delete(buffer);gl.deleteBuffer(buffer);
  }
  function triangles(buffer,count,cull=false){
    const entry=geometry.get(buffer);
    if(!entry){gl.drawArrays(gl.TRIANGLES,0,count);return;}
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,entry.index);
    if(!cull){gl.drawElements(gl.TRIANGLES,count,entry.type,0);return;}
    const planes=Geometry.frustum(cam);
    let start=0,length=0;
    for(const cell of entry.ranges){
      if(Geometry.visible(cell,planes)){
        if(length===0)start=cell.first;
        length+=cell.count;
      }else if(length){gl.drawElements(gl.TRIANGLES,length,entry.type,start*entry.bytes);length=0;}
    }
    if(length)gl.drawElements(gl.TRIANGLES,length,entry.type,start*entry.bytes);
  }
  function draw(buf,count,x=0,y=0,z=0,yaw=0,s=1,flash=0,transform=null){
    bindMesh(buf);gl.uniform4f(uniform.placement,x,y,z,s);gl.uniform2f(uniform.spin,Math.cos(yaw),Math.sin(yaw));gl.uniform3fv(uniform.stretch,transform?[transform.scaleX,transform.scaleY,transform.scaleZ]:identity);
    gl.uniform4fv(uniform.lean,transform?[Math.cos(transform.pitch),Math.sin(transform.pitch),Math.cos(transform.roll),Math.sin(transform.roll)]:noTilt);
    gl.uniform1f(uniform.flash,flash);gl.uniform1f(uniform.staticMesh,buf===buffers.land?1:0);triangles(buf,count,buf===buffers.land);
  }
  function cacheMesh(m){const buf=gl.createBuffer();return {buf,count:uploadGeometry(m,buf)};}
  const tiles=new Map();
  let streaming={},activeCell='',landRegion='';
  function clearLandscape(){
    for(const t of tiles.values())release(t.buf);
    tiles.clear();activeCell=landRegion='';
  }
  function drawLandscape(){
    const size=Overland.tile,cx=Math.floor(px/size),cz=Math.floor(pz/size);
    const key=cx+'/'+cz,planes=Geometry.frustum(cam),visible=[];
    for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){
      const x=cx+dx,z=cz+dz,k=x+'/'+z;
      if(Geometry.visible({lo:[x*size-7,-3,z*size-7],hi:[(x+1)*size+7,32,(z+1)*size+7]},planes)||Math.abs(dx)+Math.abs(dz)<=1)
        visible.push({x,z,k,d:dx*dx+dz*dz});
    }
    visible.sort((a,b)=>a.d-b.d);
    let built=0,draws=0,triangles=0;
    for(const cell of visible){
      let t=tiles.get(cell.k);
      if(!t){
        if(built>=2)continue;
        const {mesh,solids}=Landscape.build(cell.x,cell.z);
        t={...cacheMesh(mesh),solids,x:cell.x,z:cell.z};tiles.set(cell.k,t);built++;
      }
      // Touch the entry so eviction keeps the current view.
      tiles.delete(cell.k);tiles.set(cell.k,t);
      draw(t.buf,t.count);draws++;triangles+=t.count/3;
    }
    while(tiles.size>72){const [k,t]=tiles.entries().next().value;release(t.buf);tiles.delete(k);}
    if(built||activeCell!==key){
      activeCell=key;obstacles.length=0;
      for(const t of tiles.values())if(Math.abs(t.x-cx)<=1&&Math.abs(t.z-cz)<=1)obstacles.push(...t.solids);
    }
    streaming={cached:tiles.size,built,draws,triangles};
  }
  const modelCache=new Map(), raisingProps=new Map();
  let raising=null;
  function raisingPerformance(kind='idle', stat='POW'){
    if(sceneName!=='ranch')return;
    // The common foregreen has a clear view across every regional ranch layout.
    raising={kind,stat:String(stat).toUpperCase(),time:0,x:0,z:15.5};
    waypoints=[];
  }
  function raisingActors(mon,stage){
    const {x,z,kind,stat,time}=stage,p=RaisingArt.pose(kind,stat,time,mon.temperament);
    const propX=kind==='train'?x-.48:kind==='meal'?x+.18:x+.70;
    const propZ=kind==='train'?z+.56:kind==='meal'?z+.60:z;
    if(kind!=='idle'){
      const key=kind+(kind==='train'?stat:'');
      let prop=raisingProps.get(key);
      if(!prop){const m=new Mesh();RaisingArt.props(m,kind,stat);prop=cacheMesh(m);raisingProps.set(key,prop);}
      draw(prop.buf,prop.count,propX,height(propX,propZ),propZ,0,1,0,{pitch:0,roll:p.impact*.19,scaleX:1,scaleY:1,scaleZ:1});
    }
    const mx=x+.7+p.x,mz=z;
    model('mon',mon,mx,height(mx,mz)+p.y+(kind==='rest'?.16:0),mz,p.yaw,1.06,p.stride,p.moving,0,p.mon,p.gesture);
    model('human',human,x-.92,height(x-.92,z-.15),z-.15,.90,1.03,time,false,0,p.coach,{clip:'encourage',frame:Math.round(p.cheer*8)});
  }
  function model(type,p,x,y,z,a,s,phase,moving,hit=0,transform=null,gesture=null){
    const frame=Math.floor(((phase%TAU+TAU)%TAU)/TAU*(moving?12:6));
    const key=[type,p.form,p.rig,p.color,p.accent,moving,frame,gesture?.clip,gesture?.frame].join('/');
    let entry=modelCache.get(key);
    if(!entry){
      const mesh=new Mesh(),angle=TAU*frame/(moving?12:6);
      if(type==='human'||type==='rider')person(mesh,0,0,0,0,1,p.color||palette.teal,angle,moving,type==='rider',gesture);
      else creature(mesh,0,0,0,0,1,p,angle,moving,0,gesture);
      entry=cacheMesh(mesh);modelCache.set(key,entry);
      if(modelCache.size>(sceneState.touch?108:260)){const first=modelCache.keys().next().value;release(modelCache.get(first).buf);modelCache.delete(first);}
    }
    draw(entry.buf,entry.count,x,y,z,a,s,hit,transform);
  }
  const human={form:'rancher',color:'#2b8281'};
  function actor(p,x,z,angle,scale,cycle,moving,type='mon',heightOverride=null,hit=0){
    const ground=heightOverride??height(x,z);model(type,p,x,ground,z,angle,scale,cycle,moving,hit);
  }
  function drawTravellers(mon,walk){
    const floor=height(px,pz)+py;
    if(mounted){
      const bob=walk?.045*Math.abs(Math.sin(stepPhase)):0;
      actor(mon,px,pz,facing,1.4,stepPhase,walk,'mon',floor);
      actor(human,px,pz,facing,1.03,anim,false,'rider',floor+.56+bob);
      return;
    }
    actor(human,px,pz,facing,1.03,walk?stepPhase:anim,walk,'human',floor);
    if(!sceneState.partner)return;
    const happy=clamp((affectionUntil-anim)/1.5,0,1),hop=.27*happy*Math.abs(Math.sin(happy*Math.PI*3));
    actor(mon,partnerX,partnerZ,partnerAngle+.22*happy*Math.sin(happy*14),1.03,companionStride,companionSpeed>.65,'mon',height(partnerX,partnerZ)+hop);
  }
  function movement(dt,i){
    look+=(i.lookX||0);pitch=clamp(pitch+(i.lookY||0),-.29,.75);if(i.recenter){look=0;pitch=.09;}
    let dx=i.x||0,dz=i.z||0;
    if(Math.abs(dx)+Math.abs(dz)>.12)waypoints=[];
    while(waypoints.length&&hypot(waypoints[0].x-px,waypoints[0].z-pz)<.20)waypoints.shift();
    const target=waypoints[0],v=mounted?(i.sprint?10:7.5):(i.sprint?7:4.7);
    if(target){const divisor=Math.max(dt*v,hypot(target.x-px,target.z-pz));
      dx=(target.x-px)/divisor;dz=(target.z-pz)/divisor;}
    if(!target){const sx=dx,cz=dz;dx=sx*Math.cos(look)-cz*Math.sin(look);dz=-cz*Math.cos(look)-sx*Math.sin(look);}
    const n=hypot(dx,dz);
    if(n>.08){const amount=dt*v/Math.max(n,1);let nx=px+dx*amount,nz=pz+dz*amount;
      for(const o of obstacles){const delta=hypot(nx-o.x,nz-o.z);if(delta<o.r+.27&&delta>.0001){nx=o.x+(nx-o.x)*(o.r+.27)/delta;nz=o.z+(nz-o.z)*(o.r+.27)/delta;}}
      if(sceneName==='overland'&&!Overland.dry(nx,nz)){
        if(Overland.dry(nx,pz))nz=pz;
        else if(Overland.dry(px,nz))nx=px;
        else{nx=px;nz=pz;}
        if(target)waypoints=[];
      }
      const [xmin,xmax,zmin,zmax]=bounds();px=clamp(nx,xmin,xmax);pz=clamp(nz,zmin,zmax);facing=Math.atan2(dx,dz);stepPhase+=dt*v*2.3;
    }
    if(i.jump&&grounded){velY=5.8;grounded=false;}
    velY-=17*dt;py=Math.max(0,py+velY*dt);if(py===0){grounded=true;velY=0;}
    const temp=sceneState.partner?.temperament;
    const ox=temp==='Curious'?1.32:temp==='Bold'?1.16:.78;
    const tz=temp==='Bold'?-1.0:temp==='Curious'?.38:.92;
    let tx=px+Math.cos(look)*ox+Math.sin(look)*tz,tz2=pz-Math.sin(look)*ox+Math.cos(look)*tz;
    if(inspection){
      if(anim>=inspection.until||hypot(px-inspection.site.x,pz-inspection.site.z)>19)inspection=null;
      else{
        while(inspection.path.length&&hypot(inspection.path[0].x-partnerX,inspection.path[0].z-partnerZ)<.24)inspection.path.shift();
        const goal=inspection.path[0]||inspection.site;tx=goal.x;tz2=goal.z;
      }
    }
    if(sceneName==='overland'&&!Overland.dry(tx,tz2)){tx=px;tz2=pz;}
    const gap=hypot(tx-partnerX,tz2-partnerZ),speed=Math.min(8,gap*(temp==='Watchful'?5:3.8));
    if(gap>.10){const f=Math.min(1,dt*speed/gap);partnerX=lerp(partnerX,tx,f);partnerZ=lerp(partnerZ,tz2,f);partnerAngle=Math.atan2(tx-partnerX,tz2-partnerZ);}
    else if(temp==='Bold'&&nearItem?.id==='rival'){partnerAngle=Math.atan2(nearItem.x-partnerX,nearItem.z-partnerZ);}
    else if(temp==='Watchful'||sceneName==='overland'){
      const toward=Math.atan2(px-partnerX,pz-partnerZ);
      partnerAngle+=Math.atan2(Math.sin(toward-partnerAngle),Math.cos(toward-partnerAngle))*Math.min(1,dt*3);
    }
    companionSpeed=speed;companionStride+=dt*(speed>.25?Math.max(4,speed*2):1.5);
    if(mounted){partnerX=px;partnerZ=pz;partnerAngle=facing;companionSpeed=n*v;companionStride=stepPhase;}
    let next=null,best=2.0;
    for(const site of stations()){const dist=hypot(site.x-px,site.z-pz);if(dist<=best){next=site;best=dist;}}
    if(!next&&sceneState.partner&&hypot(partnerX-px,partnerZ-pz)<2.9)next=companionSite();
    const was=nearItem?.id;nearItem=next;if(was!==nearItem?.id)nearCallback?.(nearItem);
    return n>.08;
  }
  let scale=1,slow=0,fast=0,measure=0,frames=0;
  function resolution(dt,quality){
    if(quality==='low')return .55;
    if(quality==='balanced')return .80;
    if(dt>0&&dt<.16){measure+=dt;frames++;}
    if(measure>=1.65){const fps=frames/measure;slow=fps<36?slow+1:0;fast=fps>56?fast+1:0;
      if(slow>=1){scale=Math.max(.55,scale-.13);slow=0;}
      else if(fast>=5){scale=Math.min(1,scale+.07);fast=0;}
      measure=frames=0;
    }return scale;
  }
  function render(dt,i,state){
    const factor=resolution(dt,state.quality);const w=Math.max(2,Math.round(canvas.clientWidth*factor)),h=Math.max(2,Math.round(canvas.clientHeight*factor));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    anim+=dt;epoch+=dt;sceneState=state;detail=state.quality==='high';
    const land=sceneName==='overland',free=land||!!sceneSites(sceneName),walk=free&&!raising&&movement(dt,i);
    if(land){
      const local=Overland.district(px,pz);
      if(landRegion!==local.region){landRegion=local.region;theme=Frontiers.styles[landRegion]||Frontiers.coastStyle(Mischara.ports[landRegion]);}
    }
    if(raising)raising.time+=dt;
    const b=state.battle;let at,fov=.88;const poses=b?['player','enemy'].map(side=>DuelArt.pose(b,b[side],side,anim)):null;
    if(sceneName==='title'){eye=[2.25,3.8,16.5];at=[.1,2.9,-8];fov=.94;}
    else if(sceneName==='shrine'){eye=[1.4,2.85,6.35];at=[-2.05,1.67,-.2];fov=.86;}
    else if(sceneName==='battle'){const mid=b?(b.player.distance+b.enemy.distance)/2:0;const gap=b?.gap||5;
      const beat=b?DuelArt.camera(b,anim):{push:0,shakeX:0,shakeY:0};
      const distance=Math.max(7.25,5.55+gap*.81)-beat.push;
      const shot=b?DuelArt.shotCamera(b,poses):null;
      if(shot){eye=shot.eye;at=shot.at;fov=shot.fov;}
      else{eye=[mid+.96+beat.shakeX,2.62+gap*.073+beat.shakeY,distance];at=[mid+beat.shakeX*.6,1.06+beat.shakeY*.6,0];fov=.754;}
    }else if(raising){
      // Compose in the uncovered panel area without moving the playable rancher.
      const portrait=w<h,ground=height(raising.x,raising.z),aspect=w/h;
      fov=.76;
      const distance=portrait?Math.max(6.9,3.45/(2*Math.tan(fov/2)*aspect)):Math.max(4.1,3.55/aspect);
      const half=distance*Math.tan(fov/2);
      const cx=raising.x-(portrait?0:.47*half*aspect);
      const cy=ground+1.18-(portrait?.56*half:0);
      at=[cx,cy,raising.z];eye=[cx,cy+distance*.16,raising.z+distance];
    }else {
      const narrow=state.touch&&w<h;
      const targetY=height(px,pz)+1.37+py*.38;let len=narrow?5.45:4.8;const si=Math.sin(look),co=Math.cos(look);
      for(let d=.65;d<len;d+=.22){const x=px+si*d,z=pz+co*d;if(obstacles.some(o=>hypot(o.x-x,o.z-z)<o.r+.32)||cameraScenery.some(o=>hypot(x-o.x,z-o.z)<o.r+.20)){len=Math.max(.75,d-.25);break;}}
      eye=[px+si*len,Math.max(height(px+si*len,pz+co*len)+.4,targetY+1.03+pitch*3.4),pz+co*len];at=[px-si*2.9,targetY+.35,pz-co*2.9];fov=narrow?1.05:.99;
      if(narrow&&state.partner){at[0]+=co*.59;at[2]-=si*.59;}
    }
    if(state.touch&&w<h){
      if(sceneName==='battle'&&poses){
        const mid=(poses[0].x+poses[1].x)/2;
        at=[mid,1.25+Math.min(1,(poses[0].y+poses[1].y)*.32),0];
        const spacing=Math.abs(poses[0].x-poses[1].x)+3.7;
        eye=[mid+(eye[0]-at[0])*.24,2.25,Math.max(6.4,spacing/(2*Math.tan(fov/2)*(w/h))+.95)];
      }else if(sceneName==='title'){at=[1.6,2.45,-4];}
    }
    if(sceneName==='shrine'&&state.touch&&document.documentElement.clientWidth<document.documentElement.clientHeight){at=[0,1.37,0];eye=[.55,2.1,5.2];}
    rayView={eye,at,fov,aspect:w/h};
    cam=cameraMatrix(eye,at,w/h,fov);dims=[canvas.clientWidth,canvas.clientHeight];surface.begin(w,h);
    gl.clearColor(.58,.8,.82,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.useProgram(prog);gl.uniformMatrix4fv(uniform.vp,false,cam);gl.uniformMatrix4fv(uniform.lightVP,false,surface.lightVP);
    gl.uniform1i(uniform.shadeMap,0);gl.uniform1f(uniform.detail,detail&&!land?1:0);
    let groundA=[px,height(px,pz),pz,1.02],groundB=[partnerX,height(partnerX,partnerZ),partnerZ,1.08];
    if(sceneName==='battle'&&poses){groundA=[poses[0].x,.09,poses[0].z,1.7];groundB=[poses[1].x,.09,poses[1].z,b.kind==='boss'?2.25:1.63];}
    if(raising){groundA=[raising.x-.92,height(raising.x-.92,raising.z),raising.z-.15,1];groundB=[raising.x+.7,height(raising.x+.7,raising.z),raising.z,1.08];}
    if(sceneName==='title'){groundA=[4,height(4,8.55),8.55,1.35];groundB=[5.45,height(5.45,8.7),8.7,1.52];}
    if(sceneName==='shrine')groundA=groundB=[0,sealHeight*shrineScale,0,1.02];
    gl.uniform4fv(uniform.groundA,groundA);gl.uniform4fv(uniform.groundB,groundB);
    gl.uniform3fv(uniform.eye,eye);gl.uniform3fv(uniform.fog,theme?.fog||[.80,.87,.79]);gl.uniform1f(uniform.time,anim);
    if(land)drawLandscape();else draw(buffers.land,staticCount);
    const mon=state.partner || demo;
    if(sceneName==='title'){
      actor(human,4,8.55,-2.6,1.34,anim,false,'human');actor(demo,5.45,8.7,-.55,1.52,anim,false);
    }else if(sceneName==='shrine'){
      const reveal=clamp(epoch*2,0,1), level=sealHeight*shrineScale+.03;
      actor(mon,0,0,Math.sin(anim*.5)*.34+.48,1.25*reveal,anim,false,'mon',level);
      const particles=new Mesh();for(let j=0;j<16;j++){const a=anim*.55+j*TAU/16,rad=1+(j%3)*.15;
        particles.blob(Math.cos(a)*rad,.7+(j*.41+anim*.38)%2.15,Math.sin(a)*rad,.035,.065,.035,'#ffe29a',4,2);}
      draw(buffers.fx,upload(particles,buffers.fx,gl.DYNAMIC_DRAW));
    }else if(sceneName==='battle'&&b){
      if(b.kind==='boss'){
        if(!bellBody){const m=new Mesh();Arena.castBell(m);bellBody=cacheMesh(m);}
        const swing=b.bell?Math.sin(b.enemy.action.t*12)*.40*Math.exp(-.95*b.enemy.action.t):0;
        draw(bellBody.buf,bellBody.count,Arena.bellPivot.x,Arena.bellPivot.y,Arena.bellPivot.z,0,Arena.bellPivot.scale,0,{scaleX:1,scaleY:1,scaleZ:1,pitch:0,roll:swing});
      }
      for(let index=0;index<2;index++){
        const f=index===0?b.player:b.enemy,p=poses[index];
        const shot=b.shot;
        let gesture=null;
        if(shot){
          const lead=b[shot.side]===f;
          const t=shot.t<shot.impactAt?shot.t/shot.impactAt:1-(shot.t-shot.impactAt)/shot.follow;
          gesture={clip:lead?shot.id:shot.result==='block'?'cover':'react',frame:Math.round(clamp(t,0,1)*8)};
        }
        model('mon',f.profile,p.x,p.y,p.z,p.yaw,b.kind==='boss'&&index===1?1.98:1.55,p.cycle,p.moving,p.flash,p,gesture);
      }
      const effects=new Mesh();effects.material=7;DuelArt.effects(effects,b,anim,detail);
      if(effects.v.length)draw(buffers.fx,upload(effects,buffers.fx,gl.DYNAMIC_DRAW));
    }else if(raising){
      raisingActors(mon,raising);
    }else if(land){
      for(const site of stations()){
        if(hypot(px-site.x,pz-site.z)>26)continue;
        const e=Overland.entry(site.port);
        if(site.kind==='village')actor({...human,color:Landscape.palettes[e.data[5]][4]},site.x+.85,site.z-.45,1.15,.96,anim,false,'human');
        if(site.kind==='habitat'){
          const wild=wildlife.profile(e.region==='basin'?'Charjo':Mischara.ports[e.region].breed||wildlife.wild[e.region],e.region);
          if(wild){const t=anim*.41;actor(wild,site.x+1.65*Math.sin(t),site.z+1.35*Math.cos(t),t+1.57,1.17,anim*3,true);}
        }
      }
      drawTravellers(mon,walk);
    }else if(free){
      Shipyard.actors(sceneName,state.projects,anim,epoch,{height,actor});
      if(sceneName!=='ranch'){
        const wild=stations().find(s=>s.id==='wild');
        const profile=wildlife.profile(wildlife.wild[sceneName]||Mischara.docks[sceneName]?.breed||'Scoopbill',region);
        actor(profile,wild.x+.65,wild.z-.8,Math.sin(anim*.36),1.14,anim,false);
        if(sceneName==='amber'&&!state.buttonFriend)actor(Mischara.critters.button.art,-6.4,-26.5,anim*.41,.44,anim,false,'mon',height(-6.4,-26.5)+.55+.13*Math.sin(anim*2));
        if(sceneName==='basin'){
          if(!rotorMesh){const rotor=new Mesh();Frontiers.rotor(rotor);rotorMesh=cacheMesh(rotor);}
          draw(rotorMesh.buf,rotorMesh.count,8.5,height(8.5,-9.7)+3.04,-9.21,0,1,0,{scaleX:1,scaleY:1,scaleZ:1,roll:anim*(state.surveys?.basin?.length?1.95:.17),pitch:0});
        }
        if(sceneName==='coast'){const calm=state.cleared;actor(guardian,calm?11.8:9.5,calm?-15:-11.7,calm?-1.3:Math.sin(anim*.4)*.3,1.7,anim*(calm?.65:2.1),!calm);
          if(calm&&waterBoat)draw(waterBoat.buf,waterBoat.count,13+Math.sin(anim*.18)*3,-2.53,-22,.5,1);}
      }
      if(sceneName==='ranch'&&state.critter){
        const hover=state.critter.body==='moth'?.51+.14*Math.sin(anim*2):0;
        actor(state.critter,5.4,7.5,Math.PI+.25*Math.sin(anim*.9),.47,anim,false,'mon',height(5.4,7.5)+hover);
      }
      drawTravellers(mon,walk);
    }
    for(const a of ['pos','normal','col','mat'])gl.disableVertexAttribArray(uniform[a]);
    gl.depthFunc(gl.LEQUAL);gl.useProgram(skyProg);gl.uniform1i(skyUniform.clouds,1);
    gl.uniform3fv(skyUniform.skyTone,theme?.sky||[.32,.68,.82]);gl.uniform3fv(skyUniform.horizon,theme?.horizon||[.83,.91,.82]);
    for(const a of ['pos','normal','col','mat'])gl.disableVertexAttribArray(uniform[a]);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers.sky);gl.enableVertexAttribArray(skyUniform.point);gl.vertexAttribPointer(skyUniform.point,2,gl.FLOAT,false,0,0);
    const forward=unit(sub(at,eye)),right=unit(cross(forward,[0,1,0])),up=cross(right,forward);
    for(const [key,val] of [['forward',forward],['right',right],['up',up]])gl.uniform3fv(skyUniform[key],val);
    gl.uniform2f(skyUniform.spread,Math.tan(fov/2)*w/h,Math.tan(fov/2));gl.uniform1f(skyUniform.time,anim);
    gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(skyUniform.point);
    gl.depthFunc(gl.LESS);
    surface.finish(buffers.sky,w,h);
  }
  function project(x,y,z){
    if(!cam)return null;const w=cam[3]*x+cam[7]*y+cam[11]*z+cam[15];if(w<=.1)return null;
    return {x:((cam[0]*x+cam[4]*y+cam[8]*z+cam[12])/w*.5+.5)*dims[0],
      y:(.5-(cam[1]*x+cam[5]*y+cam[9]*z+cam[13])/w*.5)*dims[1]};
  }
  function markers(){
    return stations().flatMap(s=>{
      const p=project(s.x,height(s.x,s.z)+1.9,s.z),distance=hypot(s.x-px,s.z-pz);
      return p&&distance<(s.secret?4:21)&&p.x>45&&p.x<dims[0]-45&&p.y>65&&p.y<dims[1]-90?[{...s,...p,distance}]:[];
    });
  }
  function siteAt(x,y){
    const ray=rayAt(x,y);if(!ray)return null;
    let pick=null,nearest=Infinity;
    for(const site of [...stations(),...(sceneState.partner?[companionSite()]:[])]){
      if(hypot(site.x-px,site.z-pz)>(site.secret?4:25))continue;
      const companion=site.id==='companion',ry=companion?.59:1.13,r=companion?.66:.81;
      const offset=[(eye[0]-site.x)/r,(eye[1]-height(site.x,site.z)-ry)/ry,(eye[2]-site.z)/r];
      const dir=[ray[0]/r,ray[1]/ry,ray[2]/r],a=dot(dir,dir),b=dot(dir,offset),disc=b*b-a*(dot(offset,offset)-1);
      if(disc<0)continue;
      const t=(-b-Math.sqrt(disc))/a;
      if(t>.1&&t<nearest){nearest=t;pick=site;}
    }
    if(pick)for(let t=.3;t<nearest;t+=.35){
      const x=eye[0]+ray[0]*t,z=eye[2]+ray[2]*t,y=eye[1]+ray[1]*t;
      if(y<height(x,z))return null;
      if(obstacles.some(o=>hypot(x-o.x,z-o.z)<o.r&&hypot(pick.x-o.x,pick.z-o.z)>o.r+.6&&y<height(o.x,o.z)+Math.min(3,o.r*3)))return null;
    }
    return pick;
  }
  function restore(p){if(!p)return;px=p.x;pz=p.z;look=p.yaw||0;partnerX=px+1;partnerZ=pz+.5;}
  function recover(state){
    const here={x:px,z:pz,yaw:look},name=sceneName;
    tiles.clear();modelCache.clear();waterBoat=rotorMesh=bellBody=null;sceneKey='';buffers={};
    init(canvas,nearCallback);scene(name,state);restore(here);
  }
  return {Mesh,cameraMatrix,init,scene,raisingPerformance,endRaisingPerformance:()=>{raising=null;},tick:render,tide:()=>Shipyard.tide(anim),near:()=>nearItem,stations,markers,project,
    guide:id=>walkTo(stations().find(s=>s.id===id)),walkTo,groundAt,siteAt,stopWalking:()=>{waypoints=[];},
    destination:()=>waypoints.at(-1),floorPoint:(x,z)=>project(x,height(x,z)+.12,z),
    landscapeStats:()=>({...streaming}),canRide,mounted:()=>mounted,toggleRide:()=>{inspection=null;mounted=canRide()&&!mounted;return mounted;},
    investigate,pet:()=>{inspection=null;affectionUntil=anim+1.5;},position:()=>({x:px,z:pz,yaw:look}),restore,recover,setQuality:q=>{detail=q==='high';}};
})();
