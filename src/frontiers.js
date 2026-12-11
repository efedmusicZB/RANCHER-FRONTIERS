// The inland route follows a canal into a caldera, an alpine lake, and the signal port.
window.Frontiers=(()=>{
  'use strict';
  const TAU=Math.PI*2;
  const styles={
    amber:{ground:['#c29b57','#dacf80'],water:'#679f97',sky:[.39,.65,.75],horizon:[1,.88,.68],fog:[.92,.77,.58]},
    basin:{ground:['#d69b68','#edc783'],water:'#65a698',sky:[.26,.57,.71],horizon:[.95,.82,.64],fog:[.89,.74,.60],wild:{family:'Cinderhide',rig:'brute',color:'#bd6650',accent:'#eabf78'}},
    ridge:{ground:['#bacdd4','#ede8d8'],water:'#568fa2',sky:[.27,.48,.73],horizon:[.83,.86,.91],fog:[.76,.82,.89],wild:{family:'Frostwing',rig:'wing',color:'#88b9c7',accent:'#e9e2b0'}},
    market:{ground:['#bbad93','#d9c5a5'],water:'#4d9c9e',sky:[.43,.60,.78],horizon:[.95,.85,.72],fog:[.83,.78,.72],wild:{family:'Pennant',rig:'runner',color:'#957197',accent:'#efd3a2'}}
  };
  const sites={
    basin:[['return','Canal landing',0,10],['scout','Glass vane',-11,-5],['clue','Water lift',9,-8],['wild','Cinder crossing',5,1]],
    ridge:[['return','Sled mooring',0,10],['scout','Glass lookout',10,-7],['clue','Beacon hut',-11,-8],['wild','Snow shelf',-6,1]],
    market:[['return','Ferry steps',0,10],['scout','Relay ledger',-10,-5],['clue','Charter hall',6,-10],['wild','Dockside ring',9,2]]
  };
  const landmarkNames={
    basin:['Amber Aqueduct','Ochre Teeth','The Saffron Eye'],
    ridge:['Moonlit Cairn','Whitecap Spur','Aurora Saddle'],
    market:['Pilot’s Folly','Saltglass Viaduct','Lantern Head']
  };
  const calls=['two short flashes','a long and a short flash','three slow flashes'];
  function chart(region,seed){
    if(!sites[region])return null;
    let n=(seed ^ (region==='basin'?17771:region==='ridge'?64007:35051))>>>0;
    const next=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
    const coords=[[-48-next()*15,-15-next()*15],[next()*24-12,-48-next()*12],[45+next()*17,-23+next()*12]];
    return coords.map(([x,z],i)=>({id:'post'+i,name:landmarkNames[region][i],x:Math.round(x),z:Math.round(z),signal:Math.floor(next()*3)}));
  }
  function outerTrail(m,region,k,rand,points){
    const h=k.height,route=[[0,10],[-18,7],[points[0].x,points[0].z],[-30,-40],
      [points[1].x,points[1].z],[28,-40],[points[2].x,points[2].z],[30,7],[0,10]];
    k.path(m,route,2.4,region==='basin'?'#eebd83':region==='ridge'?'#bac5c5':'#d8bf94');
    k.path(m,[[0,-8],[0,-24],[points[1].x,points[1].z]],1.6,region==='ridge'?'#c4c9bf':'#d9b88a');
    for(const pt of points){
      const {x,z,signal}=pt, y=h(x,z);
      if(region==='basin')sandstone(m,x-3,y,z-3,2.1,3.5,7,rand);
      else if(region==='ridge')beacon(m,x-2,y,z-1,1.40,true);
      else k.cottage(m,x-3,y,z-3,.87,.36,'#467f83');
      k.pennant(m,x+.9,y,z-1,3.34,['#e99752','#6cb6b5','#d792a1'][signal]);
      for(let j=0;j<signal+1;j++){m.material=7;m.blob(x+.80,y+1.40+j*.3,z-.94,.16,.11,.16,'#ffe5a2',6,2);}
      m.material=0;
    }
    for(let i=0;i<110;i++){
      const x=rand()*151-75,z=rand()*112-67;
      if((Math.abs(x)<18&&Math.abs(z)<17)||points.some(p=>Math.hypot(p.x-x,p.z-z)<3.5))continue;
      if(route.some((b,j)=>{if(!j)return false;const a=route[j-1],dx=b[0]-a[0],dz=b[1]-a[1];
        const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
        return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<2.6;}))continue;
      const y=h(x,z),sc=.65+rand()*1.15;
      if(region==='basin'&&i%3===0)sandstone(m,x,y,z,sc*1.8,sc*2.6,7,rand);
      else if(region==='basin')cactus(m,x,y,z,sc);
      else if(region==='ridge'){k.fir(m,x,y,z,sc,'#627e82');m.tube(x,y+2.1*sc,z,.7*sc,0,1.65*sc,'#e1e9e4',7);}
      else if(i%4===0)k.pennant(m,x,y,z,sc*2.4,'#d69169');
      else k.tree(m,x,y,z,sc,'#8aa477');
    }
  }
  function relief(region,x,z){
    if(region==='ridge'){
      const shelf=1.35*Math.tanh((-z+1)*.16);
      const gully=1.2*Math.exp(-((z+2.5)**2)/3)*Math.min(1,Math.abs(x)*.25);
      return shelf-gully+1.0*Math.exp(-((x-11)**2+(z+7)**2)/21);
    }
    if(region==='basin')return 1.38*Math.exp(-((x+10)**2+(z+5)**2)/35)+.40*Math.sin(x*.22+z*.16);
    return 0;
  }
  function sandstone(m,x,y,z,r,h,n,rand){
    m.material=5;
    const rings=[],corners=Array.from({length:n},(_,i)=>[Math.cos(TAU*i/n+.18),Math.sin(TAU*i/n+.18),.84+rand()*.23]);
    for(const [yr,rr] of [[0,1.01],[.24,1.06],[.53,.89],[.64,.91],[.68,.88],[.91,.86],[1,.72]]){
      rings.push(corners.map(([c,s,k])=>[x+c*r*k*rr+.16*yr*r,y+yr*h,z+s*r*k*rr*.77]));
    }
    const colors=['#9d624b','#c38259','#df9e6d','#bb765a','#d39267','#edbe84'];
    for(let j=0;j<colors.length;j++)for(let i=0;i<n;i++){
      const k=(i+1)%n;m.quad(rings[j][k],rings[j][i],rings[j+1][i],rings[j+1][k],colors[j]);
    }
    const top=rings.at(-1);for(let i=0;i<n;i++)m.tri([x+.16*r,y+h+.14,z],top[(i+1)%n],top[i],'#e6bd82');
    m.material=0;
  }
  function peak(m,x,z,r,h,rand){
    const n=9,base=[],ledge=[],snow=[],top=[x+r*.19,h,z-r*.09];m.material=5;
    for(let i=0;i<n;i++){
      const a=i*TAU/n+.29,dx=Math.cos(a)*r*(.85+rand()*.28),dz=Math.sin(a)*r*.85;
      base.push([x+dx,-3,z+dz]);ledge.push([x+dx*.57,h*(.29+rand()*.14),z+dz*.64]);
      snow.push([x+dx*.34+r*.08,h*(.60+rand()*.16),z+dz*.40]);
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      m.quad(base[j],base[i],ledge[i],ledge[j],i%2?'#768594':'#839ca7');
      m.quad(ledge[j],ledge[i],snow[i],snow[j],i%3?'#a4b3be':'#889ba7');m.tri(snow[j],snow[i],top,i%3?'#e1e7e7':'#cbd9e0');
      if(i%2===0)m.tri(snow[i],ledge[i],snow[j],'#d9e2e5');
    }m.material=0;
  }
  function kiln(m,x,y,z,s){
    m.at(x,y,z,0,s);m.material=5;
    m.tube(0,0,0,1.24,1.20,.34,'#aa7a61',9);
    m.tube(0,.34,0,1.02,.84,2.40,'#e0b580',9);m.tube(0,2.73,0,.86,.48,.67,'#b27559',9);
    m.tube(.16,3.39,-.08,.31,.25,1.0,'#a76753',9);
    m.tube(.16,4.33,-.08,.32,.32,.14,'#745a52',9);
    m.material=3;m.box(0,.32,1.02,.84,1.0,.10,'#604f48');m.material=7;
    m.box(0,.43,1.085,.58,.53,.045,'#eaa955');m.material=0;m.pose=null;
  }
  function marketTower(m,x,y,z,s,liberated){
    m.at(x,y,z,.1,s);m.material=5;
    m.box(0,0,0,2.35,.65,2.35,'#ac9681');m.box(0,.64,0,1.97,4.95,1.97,'#e7cea4');
    for(const side of [-1,1]){
      m.box(side*.90,.68,.99,.18,4.96,.12,'#c59f7b');m.box(side*.90,.68,-.99,.18,4.96,.12,'#c59f7b');
    }
    m.material=2;m.box(0,5.54,0,2.30,.32,2.30,'#785a4b');
    m.material=3;m.tube(0,5.84,0,1.04,.99,1.18,'#53918f',8);m.tube(0,6.99,0,1.19,1.26,.20,'#cc9f67',8);
    m.material=6;m.tube(0,7.19,0,1.44,.10,1.60,liberated?'#dc8f5d':'#347c84',8,Math.PI/8);
    m.material=3;m.tube(0,8.78,0,.08,.04,1.32,'#544f50',6);m.material=10;
    m.tri([0,10.04,0],[1.45,9.83,.14],[0,9.5,0],liberated?'#ffe0a2':'#ed9364');
    for(const yy of [2.1,4.2]){m.material=2;m.box(0,yy,1.01,.62,.82,.08,'#7c6253');m.material=6;m.box(0,yy+.08,1.06,.42,.59,.05,'#54868e');}
    m.material=0;m.pose=null;
  }
  function beacon(m,x,y,z,s,lit=true){
    m.at(x,y,z,0,s);m.material=5;m.tube(0,0,0,.66,.46,1.56,'#7a8491',6);
    m.tube(0,1.51,0,.66,.68,.18,'#d0cebd',6);m.material=3;m.tube(0,1.68,0,.40,.40,.11,'#6d6261',6);
    m.material=lit?7:3;m.tube(0,1.79,0,.31,.25,.60,lit?'#ffd281':'#9aaca9',6);
    m.material=2;m.tube(0,2.37,0,.51,.06,.45,'#ad6a51',6);
    m.material=0;m.pose=null;
  }
  function cactus(m,x,y,z,s){
    m.material=8;m.tube(x,y,z,s*.16,s*.13,s*1.3,'#558c79',8);
    for(const side of [-1,1]){
      const h=side===1?.59:.83;m.pole([x,y+s*h,z],[x+side*s*.39,y+s*(h+.15),z],s*.10,'#6a9b81',6);
      m.tube(x+side*s*.39,y+s*(h+.12),z,s*.11,s*.08,s*.45,'#77a386',7);
    }
    m.material=6;m.blob(x,y+s*1.34,z,.12*s,.09*s,.12*s,'#e99772',6,3);m.material=0;
  }
  function coastStyle(port){
    if(!port?.shore)return null;
    if(/polar/i.test(port.water))return {ground:['#b1c7d4','#e1e9df'],water:'#669aa9',sky:[.26,.50,.72],horizon:[.81,.88,.92],fog:[.75,.83,.89]};
    return {ground:[port.palette,'#cec08b'],water:'#63a69e',sky:[.33,.59,.73],horizon:[.93,.85,.72],fog:[.87,.80,.69]};
  }
  function coastField(m,k,port,rand){
    const h=k.height;
    const region=Mischara.circuit.find(id=>Mischara.ports[id]===port),style=Overland.districts[region][5],pigment=Landscape.palettes[style];
    const road=style==='reed'?[[0,10],[-4,7],[-5,-1],[4,-6],[10,-8]]:style==='snow'?[[0,10],[2,5],[4,-3],[10,-8]]:[[0,10],[-4,4],[1,-2],[10,-8]];
    k.path(m,road,2.2,style==='snow'?'#afc4c8':'#dec59a');
    k.boat(m,-1,-2.50,19,1.35,.2,'#d47f54');
    const district=style==='reed'?[[8,6,1.03,-.9],[9,1,.80,-1.2],[-13,-4,.9,.54]]:
      style==='snow'?[[-5,-5,1.15,.70],[-9,-9,.93,.34],[-1,-11,.78,.64]]:
      [[-13,0,1,.82],[-12,-5,.85,.72],[7,-12,.8,-.45]];
    for(const [x,z,size,yaw] of district){
      Landscape.house(m,x,h(x,z),z,size,yaw,style,pigment);
      k.solid(x,z,1.44*size);
    }
    Landscape.commons(m,road[1][0],road[1][1],.2,style,pigment,h);
    for(let i=0;i<18;i++){
      const x=(i%2?1:-1)*(10+rand()*11),z=-15+rand()*20,sc=.68+rand()*.88;
      if(/polar|coast|sea/i.test(port.water)){
        m.blob(x,h(x,z)+.28,z,sc,.67*sc,sc*.75,port.palette,7,3);
      }else k.tree(m,x,h(x,z),z,sc,port.palette);
    }
    for(let i=0;i<7;i++){
      const x=-7+i*2.6,z=-12+Math.sin(i)*2,y=h(x,z);
      m.pole([x,y,z],[x+.15,y+.83,z],.075,'#7a624f',6);
    }
    k.pennant(m,3.6,h(3.6,-3.9),-3.9,2.8,port.palette);
  }
  function panorama(m,region,k,rand,state){
    if(Mischara.ports[region]?.shore){
      const port=Mischara.ports[region];
      for(let i=0;i<14;i++){
        const a=i*TAU/14,r=54+rand()*25;
        k.island(m,Math.cos(a)*r,Math.sin(a)*r,8+rand()*12,8,2+rand()*9,-5,port.palette,rand);
      }
    }else if(region==='amber'){
      for(let i=0;i<14;i++){
        const angle=i*TAU/14,r=57+rand()*15,x=Math.cos(angle)*r,z=Math.sin(angle)*r,top=rand()*7;
        k.island(m,x,z,14+rand()*8,12,top,-5,'#aa8f59',rand);
        for(let j=0;j<4;j++)k.tree(m,x+j*2.5-4,top+.15,z,1.1+rand()*.7,['#c6814a','#a45e41','#d1a450'][j%3]);
      }
    }else if(region==='basin'){
      for(let i=0;i<21;i++){
        const a=i*TAU/21,r=50+rand()*37;
        sandstone(m,Math.cos(a)*r,-4,Math.sin(a)*r,4.6+rand()*10,7+rand()*15,7,rand);
      }
      k.island(m,6,-31,11,5.5,.65,-4,'#d7a675',rand);kiln(m,4,.93,-31,1.55);kiln(m,9,1.02,-30,.92);
    }else if(region==='ridge'){
      for(let i=0;i<21;i++){
        const a=i*TAU/21,r=58+rand()*32;peak(m,Math.cos(a)*r,Math.sin(a)*r,10+rand()*15,8+rand()*23,rand);
      }
      k.island(m,6,-34,11,7,1.2,-4,'#e3e4d5',rand);
      for(let i=0;i<7;i++)k.fir(m,2+rand()*9,1.7,-36+rand()*4,1.3+rand(),'#698983');
      beacon(m,5,1.57,-29,1.7);
    }else{
      for(let i=0;i<14;i++){const a=i*TAU/14;
        k.island(m,Math.cos(a)*54,Math.sin(a)*55,9+rand()*8,9,-1+rand()*3,-5,'#a5b28d',rand);}
      k.island(m,0,-33,22,7,1.03,-4,'#b6ac92',rand);
      for(let i=0;i<9;i++){
        const x=-16+i*3.7,z=-33-(i%3)*1.2;
        if(i!==5)k.cottage(m,x,1.50,z,.86+rand()*.35,(rand()-.5)*.6,i%2?'#bc7059':'#417f83');
      }
      marketTower(m,3.2,1.54,-33,1.57,!!state.surveys?.market);
      k.boat(m,-4,-2.62,-23,1.3,.42,'#df9f77');
    }
  }
  function bridge(m,ax,az,bx,bz,k){
    const n=20,dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),sx=dz/len,sz=-dx/len;
    const pt=(u,offset,extra)=>{const x=ax+u*dx+sx*offset,z=az+u*dz+sz*offset;return [x,k.height(x,z)+extra,z];};
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+.90)/n;m.material=2;
      m.quad(pt(u,-.98,.15),pt(v,-.98,.15),pt(v,.98,.15),pt(u,.98,.15),i%4?'#a88869':'#b89d78');
      if(i%4===0||i===n-1)for(const side of [-1,1]){
        m.pole(pt(u,side*1.02,.09),pt(u,side*1.02,.99),.057,'#7e6356');
        if(i===n-1)continue;
        m.pole(pt(u,side*1.02,.89),pt(Math.min(u+.20,.95),side*1.02,.89),.026,'#b89a76',5);
      }
    }m.material=0;
  }
  function buildField(m,region,k,state,rand){
    const h=k.height;const painted=state.surveys?.[region];
    if(region==='basin'){
      k.path(m,[[0,10],[-3,4],[-8,2],[-11,-5]],2.0,'#e7be87');k.path(m,[[-3,4],[4,2],[8,-2],[9,-8]],1.83,'#edba83');
      sandstone(m,-5,h(-5,-9),-9,1.75,4.1,7,rand);sandstone(m,-11,h(-11,-10),-10,2.20,4.3,7,rand);
      m.material=5;m.pole([-10.4,h(-10,-10)+3.8,-10],[-5.4,h(-5,-9)+3.7,-9],.78,'#c38765',7);m.material=0;
      k.pennant(m,-11,h(-11,-6),-6,3.15,'#6dafb0');
      if(painted==='spillway'){
        for(let i=0;i<10;i++){const x=4+i*.6,z=-11+i*.23;m.disk(x,h(x,z)+.09,z,.77,.48,'#70b6b1',10);}
        for(let i=0;i<7;i++){const x=5+i*.52,z=-12.2; m.blob(x,h(x,z)+.18,z,.22,.3,.20,'#8faa67',6,3);}
      }else if(painted==='kiln'){
        for(let i=0;i<4;i++){const x=10+i*.66,z=-6.2;m.box(x,h(x,z)+.12,z,.55,1.06,.09,i%2?'#80b5ad':'#a2c5b4');}
      }
      kiln(m,11,h(11,-10),-10,.94);kiln(m,14,h(14,-8),-8,.72);
      m.material=2;
      m.tube(8.5,h(8.5,-9.7),-9.7,.32,.17,3.34,'#765849',7);
      m.box(8.5,h(8.5,-9.7)+2.80,-9.5,2.1,.24,.41,'#8e6b54');m.material=0;
      for(let i=0;i<44;i++){const x=rand()*42-21,z=rand()*33-16;if(Math.abs(x)<13&&Math.abs(z)<10)continue;
        if(i%3===0)sandstone(m,x,h(x,z),z,.55+rand(),.65+rand(),6,rand);else cactus(m,x,h(x,z),z,.64+rand()*.68);}
    }else if(region==='ridge'){
      k.path(m,[[0,11],[1,5],[1,-4],[5,-6],[10,-7]],1.8,'#c6c8c1');
      k.path(m,[[1,-4],[-4,-7],[-11,-8]],1.72,'#d4cbb5');
      for(const [x,z,wood] of (painted?[[-5,-8,true],[-3,-8,false]]:[[0,4,true],[3,-7,false]])){
        const y=h(x,z);
        for(const side of [-.51,.51])m.box(x+side,y+.13,z,.11,.16,2.5,'#755a49');
        m.box(x,y+.32,z,1.3,.22,1.95,'#b68b61');
        for(let j=0;j<3;j++)m.box(x+(j-1)*.35,y+.55,z,.31,wood?.39:.54,wood?1.9:1.05,wood?'#aa7251':'#638e8e');
      }
      bridge(m,1.0,1.2,1.0,-5.5,k);
      k.cottage(m,-12,h(-12,-11),-11,.91,.31,'#ad6e5d');
      for(const [x,z] of [[-10,-9],[-2,-6],[9,-8]])beacon(m,x,h(x,z),z,.96,!!painted||x===9);
      for(let i=0;i<53;i++){
        const x=rand()*43-21,z=rand()*32-16;if(Math.abs(x)<12&&Math.abs(z)<11||Math.abs(x)<4.2&&z>7&&z<19)continue;
        const scale=.85+rand()*.87;k.fir(m,x,h(x,z),z,scale,'#567d79');
        m.tube(x,h(x,z)+2.09*scale,z,.71*scale,0,1.64*scale,'#dbe1d6',7);
      }
    }else{
      k.path(m,[[0,12],[0,-10],[6,-10]],3.7,'#d9c9aa');k.path(m,[[-10,-5],[-6,-1],[0,1],[9,2]],2.8,'#d5c39e');
      for(const [x,z,col,a] of [[-12,-8,'#6a90a0',.3],[-8,-10,'#b87260',-.1],[-11,5,'#46928a',.9],[13,4,'#bd8060',-1.4],[12,-5,'#487c84',-1]])
        k.cottage(m,x,h(x,z),z,1.18,a,col);
      marketTower(m,7.2,h(7.2,-13.5),-13.5,1.15,!!painted);
      for(const x of [-5,5])k.pennant(m,x,h(x,4),4,4.2,painted?'#e6af69':'#438b87');
      k.bunting(m,[-5,4.01,4],[5,4.23,4],19);
      for(let i=0;i<8;i++){
        const x=i%2?12:-13,z=i*3-10;
        k.tree(m,x,h(x,z),z,.77+rand()*.20,i%3?'#83a574':'#8f9e66');
      }
      for(const [x,z,c] of [[-9,-5.5,'#467d83'],[6,-11,'#8e647c'],[10,2,'#c88951']])k.person(m,x,h(x,z),z,.42,1,c,0,false);
    }
  }
  function amberField(m,k,state,rand){
    const h=k.height;
    const trail=[[0,12],[-3,1],[-15,-8],[-16,-17],[-6,-26],[11,-25],[9,-4],[0,1]];
    k.path(m,trail,2.65,'#e5c58a');k.path(m,[[0,1],[9,-4]],1.5,'#d9b67d');
    k.boat(m,1,-2.62,17,1.16,3.25,'#bd704f');
    for(let i=0;i<9;i++){
      const x=-21+i*2.9,z=-11.6-i*.69,y=h(x,z);
      m.disk(x,y+.11,z,2.4,1.12,'#7eafa1',12);
      m.blob(x+.9,y+.10,z+.6,.65,.29,.46,'#9e9e84',7,3);
      m.disk(x+.22,y+.13,z+.03,.51,.08,'#b6cdc1',9);
    }
    for(let i=0;i<90;i++){
      const x=rand()*86-43,z=rand()*59-42;
      if(trail.some(([ax,az],j)=>{
        const [bx,bz]=trail[(j+1)%trail.length],dx=bx-ax,dz=bz-az;
        const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
        return Math.hypot(x-ax-dx*t,z-az-dz*t)<3.1;
      }))continue;
      k.tree(m,x,h(x,z),z,.62+rand()*.72,['#c88149','#b26c46','#d2a94f','#8a9153'][i%4]);
    }
    k.person(m,11.8,h(11.8,-25.1),-25.1,.28,1,'#ab654c',0,false);
    k.cottage(m,13.5,h(13.5,-28),-28,.89,.35,'#aa614c');
    k.pennant(m,10.6,h(10.6,-25),-25,3.02,state.amber===2?'#75aa84':'#d89b53');
    k.tree(m,-7.9,h(-7.9,-28),-28,1.47,'#bb7650');
    for(let i=0;i<5;i++){
      const x=8.4+i*1.25,z=-22.5+.35*Math.sin(i),y=h(x,z);
      if(state.amber===2)m.blob(x,y+.13,z,.67,.27,.49,'#c1b391',8,3);
      else m.pole([x-.28,y+.1,z],[x+.38,y+.26,z+.51],.13,'#886a53',6);
    }
  }
  function rotor(m){m.material=3;m.tube(0,0,0,.14,.14,.16,'#ac8354',7);m.material=4;
    for(let i=0;i<6;i++){
      const a=i*TAU/6,pt=(r,t,z)=>[Math.cos(a)*r-Math.sin(a)*t,Math.sin(a)*r+Math.cos(a)*t,z];
      m.quad(pt(.12,-.05,0),pt(1.42,-.06,-.11),pt(1.52,.30,.06),pt(.41,.19,.09),i%2?'#e8c982':'#54a49e');
      m.pole(pt(.06,0,.085),pt(1.53,0,.085),.029,'#815c4c',5);
    }m.material=0;
  }
  return {styles,sites,calls,chart,outerTrail,relief,panorama,buildField,amberField,coastField,coastStyle,rotor};
})();
