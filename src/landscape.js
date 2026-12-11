// Small, deterministic landscape meshes. The renderer owns the GPU lifetime of each tile.
const Landscape=(()=>{
  const palettes={
    maple:['#b6ae60','#d3b46b','#da8246','#993f38','#573f43','#f2ca95'],
    snow:['#c1d9d7','#e4e9d9','#527e81','#365b71','#485665','#e9cc96'],
    sail:['#9faf76','#c4bf86','#79a785','#375e63','#c4644b','#f7e2b5'],
    reed:['#78a381','#a6b46c','#648d6f','#355f59','#927046','#eddbac'],
    kiln:['#c29873','#d8b07b','#87a182','#5d665f','#9b503d','#efc58b'],
    chalk:['#a1af8c','#c9c3a2','#8e9a7d','#555f71','#77667b','#e5d5b9']
  };
  const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  function shade(m,x,z,rx,rz,color){
    const v=a=>{const xx=x+rx*Math.cos(a),zz=z+rz*Math.sin(a);return [xx,Overland.relief(xx,zz)+.058,zz];};
    const center=[x,Overland.relief(x,z)+.059,z];
    for(let n=0;n<14;n++)m.tri(center,v((n+1)*Math.PI/7),v(n*Math.PI/7),color);
  }
  function canopy(m,x,y,z,s,p,style,r){
    m.pole([x,y,z],[x+.16*s,y+2.9*s,z],.20*s,'#67534a',6,.105*s);
    if(style==='snow'){
      for(let i=0;i<3;i++){
        const w=(1.38-i*.30)*s,base=y+(1.05+i*.87)*s;
        m.tube(x,base,z,w,.05*s,1.86*s,i===2?p[2]:p[3],7,.42*i);
        m.tube(x,base+.45*s,z,w*.77,.02*s,1.46*s,'#d1e1d8',7,.42*i);
      }
    }else{
      for(const [dx,dy,dz,w] of [[-.65,2.5,-.12,1.18],[.65,2.9,.23,1.20],[0,3.67,0,1.35]]){
        m.pole([x,y+1.25*s,z],[x+dx*s,y+dy*s,z+dz*s],.10*s,'#765c4c',5,.055*s);
        m.material=9;m.blob(x+dx*s,y+dy*s,z+dz*s,w*s,.76*s,1.1*s,dy<3?p[3]:p[2],9,4,.15*r);
        if(dy>3)m.blob(x+(dx-.32)*s,y+(dy+.39)*s,z+(dz+.18)*s,.87*s,.41*s,.79*s,style==='maple'?'#f3af5d':p[2],8,3);
        m.material=0;
      }
    }
  }
  function awning(m,x,y,z,w,depth,h,p){
    for(const s of [-1,1])m.pole([x+s*w,y,z],[x+s*w,y+h,z],.065,'#68514b',6);
    for(let i=0;i<5;i++){
      const a=x-w+i*w*.4,b=a+w*.4,col=i%2?p[5]:p[4];
      m.quad([a,y+h,z],[b,y+h,z],[b,y+h+.52,z-depth],[a,y+h+.52,z-depth],col);
      m.tri([a,y+h,z],[b,y+h,z],[(a+b)/2,y+h-.28,z+.03],col);
    }
  }
  function house(m,x,y,z,s,angle,style,p){
    m.at(x,y,z,angle,s);m.material=2;
    if(style==='kiln'){
      m.tube(0,-.45,0,1.63,1.51,2.05,'#bd8265',10);
      m.tube(0,1.6,0,1.58,.56,1.28,p[4],10);m.tube(0,2.86,0,.55,.45,.96,'#795448',9);
      m.tube(0,3.74,0,.57,.59,.16,p[5],9);
    }else{
      const steep=style==='snow'?2.7:style==='maple'?1.95:1.26;
      const floor=style==='reed'?.95:.2;
      for(const sx of [-1,1])for(const sz of [-1,1])m.tube(sx*1.22,-.55,sz*1.21,.11,.10,floor+.63,'#655247',6);
      m.box(0,floor-.13,0,3.05,.16,3.17,'#765a49');
      m.box(0,floor,0,2.65,1.67,2.68,p[5]);
      const e=floor+1.65,peak=e+steep;
      for(const side of [-1,1]){
        m.tri([-1.32,e,side*1.34],[1.32,e,side*1.34],[0,peak-.16,side*1.34],p[5]);
        m.quad([0,peak,-1.61],[side*1.16,e+.39,-1.68],[side*1.16,e+.39,1.68],[0,peak,1.61],p[4]);
        m.quad([side*1.16,e+.39,-1.68],[side*1.76,e+.14,-1.79],[side*1.76,e+.14,1.79],[side*1.16,e+.39,1.68],p[3]);
        m.pole([side*1.21,floor,1.36],[side*1.21,e+.04,1.36],.08,'#795e4c',5);
      }
      m.pole([0,peak,-1.67],[0,peak,1.67],.09,p[5],6);
      for(const side of [-1,1]){
        m.box(side*1.33,floor+.73,0,.09,.65,.83,p[3]);
        m.box(side*1.39,floor+.65,0,.20,.105,1.08,'#97694c');
        m.box(side*1.40,floor+.74,0,.04,.61,.055,p[5]);
        m.pole([side*1.34,floor+.12,-1.20],[side*1.34,floor+1.46,-.55],.057,'#9f775e',5);
        m.pole([side*1.34,floor+.12,1.20],[side*1.34,floor+1.46,.55],.057,'#9f775e',5);
      }
      m.box(0,floor+1.81,-1.36,.65,.48,.085,p[3]);m.box(0,floor+2.02,-1.41,.65,.053,.035,p[5]);
      m.tube(.75,e+.32,-.74,.22,.19,.98,'#b48769',7);m.tube(.75,e+1.28,-.74,.27,.25,.12,p[4],7);
      if(style==='sail'||style==='reed')awning(m,0,floor,2.35,1.42,.98,1.57,p);
    }
    m.box(-.41,.19,1.38,.73,1.46,.12,'#514e50');
    m.box(.66,1.05,1.42,.60,.52,.11,'#38616a');m.box(.66,1.02,1.51,.79,.095,.18,p[4]);
    m.pose=null;m.material=0;
  }
  function mark(m,x,z,color,kind){
    const y=Overland.relief(x,z);
    m.tube(x,y-.10,z,.115,.085,2.0,'#76564c',7);
    m.tube(x,y+1.34,z,.12,.12,.12,'#f4d794',7);
    if(kind==='gate'){
      m.pole([x-.82,y+2,z],[x+.83,y+2,z],.075,'#54474b',6);
      m.quad([x-.68,y+1.99,z],[x+.68,y+1.99,z],[x+.60,y+1.48,z],[x-.56,y+1.41,z],color);
    }else m.blob(x,y+2.03,z,.26,.37,.22,'#f4d794',6,3);
  }
  function commons(m,x,z,angle,style,p,floor=Overland.relief){
    const y=floor(x,z);m.at(x,y,z,angle,1);
    if(style==='snow'||style==='kiln'){
      m.tube(0,-.24,0,.94,.74,1.07,p[3],8);
      for(const s of [-1,1])m.pole([s*.55,.8,0],[s*.30,3.54,0],.13,p[4],6,.083);
      m.tube(0,2.90,0,.38,.51,.68,'#f8cf83',6);
      m.tube(0,3.57,0,.84,.13,.71,p[3],6);
      m.pole([0,4.16,0],[0,4.8,0],.045,p[4],6);
    }else{
      for(const s of [-1,1]){
        m.pole([s*3.35,-.22,0],[s*3.35,3.55,0],.105,p[3],7,.075);
        m.blob(s*3.35,3.67,0,.12,.17,.12,p[5],7,3);
      }
      for(let j=0;j<10;j++){
        const a=j/10,b=(j+1)/10;
        const pt=t=>[(t-.5)*6.7,3.45-.59*Math.sin(t*Math.PI),.13*Math.sin(t*Math.PI)];
        const A=pt(a),B=pt(b);m.pole(A,B,.028,'#776950',5);
        const bottom=[(A[0]+B[0])/2,A[1]-(j%3===0?.76:.43),.18];
        m.material=10;m.tri(A,B,bottom,[p[4],p[5],p[2]][j%3]);m.material=0;
      }
      for(const side of [-1,1]){
        m.tube(side*2.65,-.16,.29,.40,.47,.75,'#a77551',8);
        m.tube(side*2.65,.58,.29,.48,.46,.09,p[3],8);
        m.blob(side*2.65,.69,.29,.36,.16,.36,p[2],7,3);
      }
    }
    m.pose=null;
  }
  function build(cx,cz){
    const m=new World.Mesh(),size=Overland.tile,x0=cx*size,z0=cz*size;
    let seed=(Math.imul(Math.round(Overland.wrap(x0)/size),73856093)^Math.imul(cz,19349663))>>>0;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const district=Overland.district(x0+size/2,z0+size/2),style=district.data[5],p=palettes[style];
    const floor=Overland.relief, grid=[],step=2.5,count=size/step,tones=p.slice(0,2).map(channels);
    const sand=channels('#e8cda0');
    function groundColor(x,h,z){
      const mix=.49+.23*Math.sin(x*.13+z*.12)+.19*Math.cos(z*.26-x*.041);
      const shore=Math.max(0,Math.min(1,(1.27-h)*1.08));
      return tones[0].map((v,i)=>(v+(tones[1][i]-v)*mix)*(1-shore)+sand[i]*shore);
    }
    for(let j=0;j<=count;j++)for(let i=0;i<=count;i++){
      const x=x0+i*step,z=z0+j*step;grid.push([x,floor(x,z),z]);
    }
    let water=false;
    for(let j=0;j<count;j++)for(let i=0;i<count;i++){
      const n=j*(count+1)+i,a=grid[n],b=grid[n+count+1],c=grid[n+count+2],d=grid[n+1];
      const low=Math.min(a[1],b[1],c[1],d[1]);
      if(low<0)water=true;
      const first=m.v.length;m.quad(a,b,c,d,p[0]);
      for(let k=first;k<m.v.length;k+=10){
        const color=groundColor(m.v[k],m.v[k+1],m.v[k+2]);
        for(let ch=0;ch<3;ch++)m.v[k+6+ch]=color[ch];
      }
    }
    if(water){m.material=1;m.quad([x0,-.04,z0],[x0,-.04,z0+size],[x0+size,-.04,z0+size],[x0+size,-.04,z0],'#539b9d');m.material=0;}
    const sites=Overland.stations(x0+10,z0+10,true,44);
    const roads=[];
    for(const e of Overland.atlas()){
      if(e.minor||Overland.near({x:x0+10,z:z0+10},e.village)>54)continue;
      for(const [start,end] of [[e.gate,e.village],[e.village,e.habitat]]){
        const ax=x0+Overland.wrap(start.x-x0),az=start.z,dx=Overland.wrap(end.x-start.x),dz=end.z-az,len=Math.hypot(dx,dz);
        if(len<.1)continue;
        roads.push({ax,az,dx,dz,len});
        const steps=Math.ceil(len/1.7),width=.91,ox=-dz/len*width,oz=dx/len*width;
        for(let k=0;k<steps;k++){
          const mx=ax+dx*(k+.5)/steps,mz=az+dz*(k+.5)/steps;
          if(mx<x0||mx>=x0+size||mz<z0||mz>=z0+size)continue;
          const v=(t,s)=>{const x=ax+dx*t/steps+s*ox,z=az+dz*t/steps+s*oz;return [x,floor(x,z)+.085,z];};
          m.quad(v(k,-1),v(k,1),v(k+1,1),v(k+1,-1),'#d5bd91');
        }
      }
    }
    const solids=[];
    for(const site of sites){
      if(site.x<x0||site.x>=x0+size||site.z<z0||site.z>=z0+size)continue;
      const e=Overland.entry(site.port),local=e.data[5],pigment=palettes[local];
      if(site.kind==='village'){
        const direction=Math.atan2(Overland.wrap(e.habitat.x-e.gate.x),e.habitat.z-e.gate.z);
        const layout=local==='snow'?[[-4,0,1.12],[4,3,.85],[-4,7,.76]]:local==='kiln'?[[-4,1,1.12],[3,4,.84],[5,-2,.74]]:[[4,0,1],[-4,3,.88],[4,6,.78],[-5,-4,.69]];
        for(const [side,along,s] of layout){
          const x=site.x+Math.cos(direction)*side+Math.sin(direction)*along,z=site.z-Math.sin(direction)*side+Math.cos(direction)*along;
          if(!Overland.dry(x,z))continue;
          shade(m,x+.55*s,z-.35*s,2.05*s,1.8*s,local==='snow'?'#a2bdbf':'#a5a076');
          house(m,x,floor(x,z),z,s,direction-Math.sign(side)*Math.PI/2,local,pigment);
          solids.push({x,z,r:1.43*s});
        }
        commons(m,site.x,site.z,direction,local,pigment);
      }
      const angle=Math.atan2(Overland.wrap(e.village.x-e.gate.x),e.village.z-e.gate.z);
      mark(m,site.x+Math.cos(angle)*2.35,site.z-Math.sin(angle)*2.35,pigment[4],site.kind);
    }
    for(let i=0;i<40;i++){
      const x=x0+rand()*size,z=z0+rand()*size,h=floor(x,z),r=rand();
      if(h<.4||sites.some(s=>Math.hypot(s.x-x,s.z-z)<(s.kind==='village'?8:2.5)))continue;
      if(roads.some(({ax,az,dx,dz,len})=>{const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(len*len)));return Math.hypot(x-ax-dx*t,z-az-dz*t)<2;}))continue;
      if(i<(style==='maple'?6:4)&&h>1){
        const s=.68+r*.62;
        shade(m,x+.51*s,z-.32*s,1.58*s,1.13*s,style==='snow'?'#a5c0c2':'#96986b');
        canopy(m,x,h,z,s,p,style,r);solids.push({x,z,r:.25*s});
      }else if(i%6===0)m.blob(x,h-.08,z,.42+r,.32+r*.42,.54+r*.30,style==='snow'?'#99a9ad':'#989486',6,3);
      else{
        m.material=10;
        for(let j=0;j<5;j++)m.tri([x+j*.11-.09,h-.025,z],[x+j*.11+.10,h,z+.08],[x+j*.16+.18,h+.24+r*.32-j*.035,z-.12],j===1?p[2]:p[1]);
        if(i%3===0)for(let j=0;j<3;j++)m.blob(x+j*.16,h+.26+(j%2)*.12,z-.05,.088,.096,.07,style==='maple'?'#ebaa55':p[5],5,2);
        m.material=0;
      }
    }
    return {mesh:m,solids};
  }
  return {build,palettes,house,commons};
})();
