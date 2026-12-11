// Local WebGL deck and coastal tiles. Coordinates are projected from Planet's unit sphere.
const SeaView=(()=>{
  const rad=Math.PI/180,radius=68,tileSize=8,poolLimit=44;
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const mix=(a,b,t)=>a+(b-a)*t;
  let gl,program,canvas,uniform,attributes,hull,sea,packet,wake,dockMesh,mailFloat,hat,crew=[],mon=new Map(),coast=new Map(),metrics={};
  let ready=false,frame=0,sky;
  const vertex=`
    attribute vec3 aPos,aNormal,aColor;
    uniform mat4 uCamera;
    uniform vec3 uRight,uUp,uForward,uShift,uScale;
    uniform mediump float uMode,uTime;
    uniform float uYaw,uRoll;
    varying vec3 vColor,vPosition,vNormal;
    void main(){
      if(uMode==3.0){
        vPosition=aPos;vColor=aColor;vNormal=aNormal;gl_Position=vec4(aPos.xy,.9999,1.0);return;
      }
      vec3 p=aPos*uScale,n=aNormal;
      if(uMode==1.0){
        p=vec3(dot(p,uRight),dot(p,uUp)-68.0,dot(p,uForward));
        n=vec3(dot(n,uRight),dot(n,uUp),dot(n,uForward));
      }else{
        float cs=cos(uYaw),sn=sin(uYaw),rc=cos(uRoll),rs=sin(uRoll);
        p.xy=mat2(rc,rs,-rs,rc)*p.xy;n.xy=mat2(rc,rs,-rs,rc)*n.xy;
        p.xz=mat2(cs,-sn,sn,cs)*p.xz;n.xz=mat2(cs,-sn,sn,cs)*n.xz;
        p+=uShift;
      }
      if(uMode==2.0)p.y+=.075*sin(p.x*.55+p.z*.34+uTime*1.6)+.055*sin(p.z*.72-uTime*1.8);
      vPosition=p;vColor=aColor;vNormal=n;gl_Position=uCamera*vec4(p,1.0);
    }`;
  const fragment=`
    precision mediump float;
    uniform float uMode,uTime,uFlow;
    uniform vec3 uFog;
    varying vec3 vColor,vPosition,vNormal;
    void main(){
      if(uMode==3.0){
        vec2 uv=vPosition.xy;
        vec3 sky=mix(uFog,vec3(.25,.57,.71),smoothstep(.05,.92,uv.y));
        float cloud=sin(uv.x*5.2+uv.y*8.0+uTime*.015)+.53*cos(uv.x*12.0-uv.y*20.0);
        sky=mix(sky,vec3(.92,.92,.82),smoothstep(.93,1.19,cloud)*smoothstep(.25,.85,uv.y)*.65);
        gl_FragColor=vec4(sky,1.0);return;
      }
      vec3 n=normalize(vNormal);
      float light=.73+.3*max(0.0,dot(n,normalize(vec3(-.5,.8,.45))));
      vec3 col=vColor*light;
      if(uMode==2.0){
        vec2 uv=vPosition.xz;
        float chop=sin(uv.y*1.3+sin(uv.x*.73)+uFlow*1.7)+.6*cos(uv.x*2.0+uv.y*.53+uTime*1.8);
        float foam=smoothstep(1.36,1.60,chop)*.18;
        float reflection=smoothstep(.72,1.60,chop)*smoothstep(6.0,30.0,uv.y)*(.5+.5*cos(uv.x*.24));
        col=mix(vec3(.085,.36,.46),vec3(.26,.67,.67),.5+chop*.17)+vec3(.18,.14,.075)*reflection+foam*.65;
      }
      float fog=smoothstep(17.0,49.0,length(vec3(vPosition.x,vPosition.y,vPosition.z+4.0)));
      gl_FragColor=vec4(mix(col,uFog,fog*.93),1.0);
    }`;
  function compile(type,source){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  function upload(mesh){
    if(!mesh.v.length)return null;
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.v),gl.STATIC_DRAW);
    return {buffer,count:mesh.v.length/10};
  }
  function bind(mesh,mode,shift=[0,0,0],yaw=0,roll=0,scale=[1,1,1]){
    if(!mesh)return;
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
    for(let i=0;i<attributes.length;i++)gl.vertexAttribPointer(attributes[i],3,gl.FLOAT,false,40,i*12);
    gl.uniform1f(uniform.uMode,mode);gl.uniform3fv(uniform.uShift,shift);gl.uniform3fv(uniform.uScale,scale);
    gl.uniform1f(uniform.uYaw,yaw);gl.uniform1f(uniform.uRoll,roll);
    gl.drawArrays(gl.TRIANGLES,0,mesh.count);
    metrics.draws++;metrics.triangles+=mesh.count/3;
  }
  function boatMesh(m,small=false){
    const wood='#67473e',trim='#d4a15f',deck='#bd8a5b',navy='#274956';
    const ring=[[-.19,2.85],[-1.00,1.13],[-1.17,-.94],[-.91,-2.15],[.91,-2.15],[1.17,-.94],[1.00,1.13],[.19,2.85]];
    const edge=(i,y,s=1)=>[ring[i][0]*s,y,ring[i][1]*s];
    for(let i=0;i<ring.length;i++){
      const next=(i+1)%ring.length;
      m.quad(edge(i,-.44,.7),edge(next,-.44,.7),edge(next,.43),edge(i,.43),wood);
      m.quad(edge(i,.28),edge(next,.28),edge(next,.48),edge(i,.48),navy);
      m.tri([0,.48,0],edge(i,.48),edge(next,.48),deck);
      m.pole(edge(i,.49),edge(next,.49),.055,trim,5);
      if(!small){
        const lower=edge(i,.52),upper=edge(i,.82);
        m.pole(lower,upper,.035,wood,5);m.pole(upper,edge(next,.82),.026,'#e8c386',5);
      }
    }
    m.tube(0,.5,.45,.078,.044,3.2,wood,7);
    m.pole([-1.02,2.84,.4],[1.02,2.84,.4],.044,trim,6);
    const sail='#ede1af', stripe=small?'#8eb2ad':'#bd684d';
    const left=[-.96,2.8,.4],right=[.96,2.8,.4],foot=[.58,1.17,.28],heel=[-.72,1.15,.28];
    m.quad(left,right,[.64,2.05,.75],[-.72,2.06,.73],sail);
    m.quad([-.72,2.06,.73],[.64,2.05,.75],[.62,1.70,.64],[-.70,1.71,.63],stripe);
    m.quad([-.70,1.71,.63],[.62,1.70,.64],foot,heel,sail);
    m.tri([0,3.7,.45],[.73,3.58,.53],[0,3.44,.45],stripe);
    if(small)return;
    for(let j=0;j<16;j++){
      const z=-1.99+j*.27,width=z>1?Math.max(.14,.95-(z-1)*.48):.87;
      m.box(0,.485,z,width*2,.014,.021,j%4===0?'#805540':'#a6714a');
    }
    m.box(0,.50,-1.20,.44,.13,.55,trim);
    m.tube(0,.54,-.79,.095,.055,.57,wood,6);
    const wheel=[0,1.05,-.72];
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
      const point=(a,r)=>[Math.cos(a)*r,wheel[1]+Math.sin(a)*r,wheel[2]];
      m.pole(point(a,.27),point(b,.27),.03,wood,6);
      m.pole(wheel,point(a,.32),.021,trim,5);
    }
    m.blob(-.67,.65,.83,.21,.20,.18,'#845438',7,4);
    m.box(.63,.49,1.06,.29,.22,.35,'#a57248');
  }
  function init(target){
    if(canvas===target)return ready;
    canvas=target;
    try{
      gl=target.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
      if(!gl)return false;
      program=gl.createProgram();
      for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=compile(type,source);gl.attachShader(program,shader);gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
      uniform=Object.fromEntries(['uCamera','uRight','uUp','uForward','uShift','uScale','uMode','uYaw','uRoll','uTime','uFlow','uFog']
        .map(n=>[n,gl.getUniformLocation(program,n)]));
      attributes=['aPos','aNormal','aColor'].map(n=>gl.getAttribLocation(program,n));
      attributes.forEach(i=>gl.enableVertexAttribArray(i));
      const mesh=draw=>{const m=new World.Mesh();draw(m);return upload(m);};
      hull=mesh(m=>boatMesh(m));packet=mesh(m=>boatMesh(m,true));
      sky=mesh(m=>m.tri([-1,-1,0],[3,-1,0],[-1,3,0],'#ffffff'));
      hat=mesh(m=>{m.tube(0,0,0,.24,.22,.05,'#17303d',9);m.tube(0,.04,0,.20,.16,.117,'#243f53',9);m.box(0,.064,.174,.12,.039,.031,'#f4be67');});
      crew=Array.from({length:7},(_,i)=>mesh(m=>Models.person(m,0,0,0,0,.79,'#2b5769',i,
        i<5,false,i<5?null:{frame:i===6?7:5})));
      sea=mesh(m=>{
        const point=(x,z)=>[x,Math.sqrt(Math.max(0,radius*radius-x*x-z*z))-radius-.18,z];
        for(let x=-50;x<50;x+=5)for(let z=-45;z<55;z+=5)m.quad(point(x,z),point(x,z+5),point(x+5,z+5),point(x+5,z),'#509da4');
      });
      wake=mesh(m=>{
        for(let i=0;i<11;i++){
          const z=-2.4-i*.58,w=.21+i*.08;
          for(const s of [-1,1])m.tri([s*w,.07,z],[s*(w+.10),.065,z-.46],[s*(w+.33),.063,z-.20],i%2?'#c2eee0':'#e1f3db');
        }
      });
      dockMesh=mesh(m=>{
        for(let i=0;i<10;i++)m.box(0,.10,i*.23,1.8,.20,.225,i%2?'#b7885d':'#9c7050');
        for(const s of [-1,1])for(const z of [0,.85,1.6])m.tube(s*.81,-.45,z,.072,.076,1.15,'#6f5347',6);
        m.pole([.79,.51,1.6],[.79,2.02,1.6],.040,'#884e41',5);
        m.tri([.79,2.02,1.6],[1.46,1.89,1.6],[.79,1.70,1.6],'#e9a85f');
      });
      mailFloat=mesh(m=>{
        m.box(0,-.04,0,.68,.23,.50,'#ad744d');
        m.box(0,.10,0,.44,.32,.30,'#efd698');
        m.box(0,.08,.16,.43,.09,.02,'#b76240');
        m.pole([.22,.07,0],[.22,.84,0],.035,'#6d543d',6);
        m.tri([.22,.84,0],[.70,.69,0],[.22,.57,0],'#f5bd63');
      });
      if(!target.dataset.seaContext){
        target.dataset.seaContext='ready';
        target.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;});
        target.addEventListener('webglcontextrestored',()=>{
          coast.clear();mon.clear();canvas=null;init(target);
        });
      }
      ready=true;return true;
    }catch(error){console.warn('Voyage renderer:',error.message);return false;}
  }
  function tileKey(lon,lat,lod){return lon+'/'+lat+'/'+lod;}
  function tile(lon,lat,lod){
    const mesh=new World.Mesh(),res=lod?8:4,grid=[];
    for(let j=0;j<=res;j++)for(let i=0;i<=res;i++){
      const x=lon+i*tileSize/res,y=Math.min(90,lat+j*tileSize/res),alt=Planet.height(x,y);
      const p=Planet.point(x,y),elevation=Math.max(-.8,Math.min(6,alt*.37));
      grid.push({p:p.map(v=>v*(radius+elevation)),alt,lat:y});
    }
    function tri(a,b,c){
      const elev=(a.alt+b.alt+c.alt)/3;
      if(elev<-.26||Math.max(a.alt,b.alt,c.alt)<=0)return;
      const tone=elev<1.55?'#d6be88':elev>11?'#677c6f':Math.abs(a.lat)>49?'#a5b7a1':
        a.lat< -15?'#a69b68':elev>6?'#778965':'#879c72';
      mesh.tri(a.p,c.p,b.p,tone);
    }
    for(let j=0;j<res;j++)for(let i=0;i<res;i++){
      const n=j*(res+1)+i;
      tri(grid[n],grid[n+1],grid[n+res+1]);tri(grid[n+1],grid[n+res+2],grid[n+res+1]);
    }
    return upload(mesh);
  }
  function tiles(p,right,forward,detail){
    const [lon,lat]=Planet.coord(p),baseX=Math.floor(lon/tileSize)*tileSize,baseY=Math.floor((lat+90)/tileSize)*tileSize-90;
    const candidates=[],span=Math.min(22,Math.ceil(5/Math.max(.25,Math.cos(lat*rad))));
    for(let dy=-5;dy<=5;dy++)for(let dx=-span;dx<=span;dx++){
      const x=Planet.wrap(baseX+dx*tileSize),y=baseY+dy*tileSize;
      if(y<-90||y>=90)continue;
      const center=Planet.point(x+4,Math.min(89.9,y+4)),front=dot(center,forward);
      if(dot(center,p)<.752||front<-.25||Math.abs(dot(center,right))>front*1.25+.39){metrics.culled++;continue;}
      const distance=1-dot(center,p),lod=distance<(detail?.064:.043)?1:0;
      candidates.push({x,y,distance,lod,key:tileKey(x,y,lod)});
    }
    candidates.sort((a,b)=>a.distance-b.distance);
    let created=0;
    for(const {x,y,lod,key} of candidates.slice(0,detail?36:27)){
      let cached=coast.get(key);
      if(!cached&&created<3){
        cached={mesh:tile(x,y,lod),seen:frame};coast.set(key,cached);created++;
      }
      if(cached){
        cached.seen=frame;
        if(cached.mesh){bind(cached.mesh,1);metrics.visibleTiles++;}
      }
    }
    if(coast.size>poolLimit){
      const old=[...coast].sort((a,b)=>a[1].seen-b[1].seen);
      for(const [key,data] of old.slice(0,coast.size-poolLimit)){
        if(data.mesh)gl.deleteBuffer(data.mesh.buffer);coast.delete(key);
      }
    }
    metrics.cachedTiles=coast.size;metrics.streamed=created;
  }
  function beast(profile,phase,walking){
    const key=[profile.form,profile.rig,profile.color,phase,walking].join('/');
    if(!mon.has(key)){
      if(mon.size>=24){
        const first=mon.keys().next().value;gl.deleteBuffer(mon.get(first).buffer);mon.delete(first);
      }
      const m=new World.Mesh();Models.creature(m,0,0,0,0,.66,profile,phase*Math.PI/3,walking);
      mon.set(key,upload(m));
    }
    return mon.get(key);
  }
  function partnerMotion(profile,t){
    const body=profile.body||profile.rig;
    if(['bird','owl','moth','wing'].includes(body)){
      const air=Math.max(0,Math.sin(t*.58)),a=t*.78;
      return {pos:[.41+Math.sin(a)*1.65*air,1.54+1.18*air,-1.08+Math.cos(a)*1.5*air],yaw:a,mode:air>.1?'gliding beside you':'perched by the helm',walk:air>.1};
    }
    if(['fish','newt','seal','fin','otter'].includes(body)&&Math.sin(t*.34)>.01){
      return {pos:[1.72+Math.sin(t*.8)*.32,Math.sin(t*2.3)*.12,.51+Math.cos(t)*.81],yaw:0,mode:'swimming alongside',walk:true};
    }
    const spare=t%15,rest=spare>11,prowl=body==='fox'||body==='cat';
    if(prowl&&spare>5&&spare<=11){
      const lunge=Math.max(0,Math.sin((spare-5)*1.05))**5;
      return {pos:[.78+lunge*.29,.51-lunge*.12,.53],yaw:Math.PI/2,mode:lunge>.42?'pawing at a fish':'watching for fish',walk:lunge>.18};
    }
    return {pos:[rest?.64:Math.sin(t*.68)*.63,.51,rest?.72:-.02+Math.cos(t*.66)*.51],
      yaw:rest?.45:t*.67+(prowl?.8:0),mode:rest?'dozing on deck':prowl?'watching for fish':'exploring the deck',walk:!rest};
  }
  function render({position,heading,partner,time,speed,flow,port,visitors,flotsam,quality}){
    if(!ready)return null;
    frame++;
    metrics={draws:0,triangles:0,visibleTiles:0,culled:0,cachedTiles:0,streamed:0};
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return null;
    const max=quality==='high'?1160:quality==='balanced'?780:560,
      resolution=Math.min(1,max/Math.max(w,h)),
      dw=Math.round(w*resolution),dh=Math.round(h*resolution);
    if(canvas.width!==dw||canvas.height!==dh){canvas.width=dw;canvas.height=dh;}
    const {east,north}=Planet.basis(position);
    const right=east.map((x,i)=>-x*Math.cos(heading)+north[i]*Math.sin(heading)),
      forward=east.map((x,i)=>x*Math.sin(heading)+north[i]*Math.cos(heading));
    const fog=position[1]>.55?[.67,.79,.84]:[.59,.79,.82],bob=.078*Math.sin(time*2.7),roll=.044*Math.sin(time*1.7);
    gl.viewport(0,0,dw,dh);gl.clearColor(...fog,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uniform.uCamera,false,World.cameraMatrix([0,3.15,-7.9],[0,1.33,4.5],w/h,w/h<.82?.93:.80));
    gl.uniform3fv(uniform.uFog,fog);gl.uniform3fv(uniform.uUp,position);
    gl.uniform3fv(uniform.uRight,right);gl.uniform3fv(uniform.uForward,forward);
    gl.uniform1f(uniform.uTime,time);gl.uniform1f(uniform.uFlow,flow);
    gl.depthMask(false);bind(sky,3);gl.depthMask(true);bind(sea,2);
    tiles(position,right,forward,quality==='high');
    if(port){
      const x=dot(port.position,right)*radius,z=dot(port.position,forward)*radius;
      const gate=Overland.entry(port.id).gate,land=Overland.point(gate.x,gate.z);
      const dx=dot(land,right)*radius-x,dz=dot(land,forward)*radius-z,angle=Math.atan2(dx,dz);
      bind(dockMesh,0,[x+Math.cos(angle)*1.45,-.10,z-Math.sin(angle)*1.45],angle,0,[.84,1,Math.max(.8,Math.hypot(dx,dz)/2)]);
    }
    for(const other of visitors){
      const x=dot(other.position,right)*radius,z=dot(other.position,forward)*radius;
      if(Math.hypot(x,z)<26&&z>-4)bind(packet,0,[x,bob*.88,z],other.yaw,roll*.7,[.51,.51,.51]);
    }
    if(flotsam){
      const x=dot(flotsam,right)*radius,z=dot(flotsam,forward)*radius;
      if(Math.hypot(x,z)<23&&z>-5)bind(mailFloat,0,[x,bob, z],time*.3,roll);
    }
    if(Math.abs(speed)>.012)bind(wake,0);
    bind(hull,0,[0,bob,0],0,roll);
    const boarding=Math.min(1,time/1.8),captainZ=mix(-1.79,-1.24,boarding),idx=boarding<1?Math.floor(time*9)%5:Math.abs(speed)>.012?6:5;
    bind(crew[idx],0,[0,.51+bob,captainZ],0,roll);
    if(boarding>.18)bind(hat,0,[0,.51+bob+mix(.88,1.86,Math.max(0,(boarding-.18)/.82))*.79,captainZ],0,roll,[.79,.79,.79]);
    const mate=partnerMotion(partner,time),dozing=mate.mode==='dozing on deck';
    bind(beast(partner,Math.floor(time*8)%6,mate.walk),0,
      [mate.pos[0],mate.pos[1]+bob,mate.pos[2]],mate.yaw,roll,dozing?[1.08,.60,1.10]:[1,1,1]);
    return mate.mode;
  }
  return {init,render,available:()=>ready,stats:()=>({...metrics})};
})();
