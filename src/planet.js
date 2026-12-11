// An offline sphere. Geography, coastline collision, course plotting and both views use this surface.
const Planet=(()=>{
  const d=Math.PI/180, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const wrap=n=>((n+180)%360+360)%360-180;
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const unit=p=>{const r=Math.hypot(...p);return p.map(n=>n/r);};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const point=(lon,lat)=>[Math.cos(lat*d)*Math.cos(lon*d), Math.sin(lat*d), Math.cos(lat*d)*Math.sin(lon*d)];
  const coord=p=>[Math.atan2(p[2],p[0])/d,Math.asin(clamp(p[1],-1,1))/d];
  const distance=(a,b)=>Math.acos(clamp(dot(a,b),-1,1));
  // Longitudes wrap at the date line. Semiaxes are angular degrees; small
  // secondary lobes shape capes and peninsulas beside the open basins.
  const masses=[
    [-25,8,37,38],[-40,-19,23,15],[-54,13,17,18],
    [-101,14,20,28],[-99,-18,13,18],
    [53,11,34,36],[77,-8,19,17],[47,37,20,17],
    [127,-16,39,33],[154,-35,20,17],[122,7,18,19],
    [-153,6,32,38],[-171,30,16,18],
    [-29,65,52,20],[36,62,21,14],
    [24,-60,55,18],[70,-58,36,20],[-79,-51,28,16],[-143,-61,36,17],[162,58,35,19],
    [-65,2,5.5,6],[-12,-42,6.3,5.1],[102,25,6.3,5.2],[89,-39,6,5.5],
    [-120,-30,7.8,6.7],[165,32,7.5,6],[-73,36,4.6,3.9],[13,29,4.4,6]
  ].map(([lon,lat,rx,ry])=>({lon,lat,rx:rx>10?rx*.847:rx,ry:ry>10?ry*.847:ry}));
  function height(lon,lat){
    let peak=-40;
    for(const m of masses){
      const dy=lat-m.lat,dx=wrap(lon-m.lon);
      if(Math.abs(dy)>m.ry+8||Math.abs(dx)>m.rx+12)continue;
      const e=Math.hypot(dx/m.rx,dy/m.ry);
      peak=Math.max(peak,(1-e)*Math.min(m.rx,m.ry));
    }
    const shape=Math.sin(lon*d*7+lat*d*3)*1.64+Math.cos(lat*d*12-lon*d*4)*1.05+
      Math.sin(lat*d*17+lon*d*9)*.55;
    const bay=(x,y,width,depth)=>depth*Math.exp(-(wrap(lon-x)**2+(lat-y)**2)/(width*width));
    return peak+shape-bay(-47,-1,10,12)-bay(44,-16,11,12)-bay(137,-24,10,11)-bay(-156,-13,12,12);
  }
  const sea=p=>height(...coord(p))<=0;
  const berthCache=new Map();
  function dock([lon,lat,bearing=0]){
    const key=[lon,lat,bearing].join('/');
    if(!berthCache.has(key)){
      const anchor=point(lon,lat);
      let result=anchor;
      if(height(lon,lat)>-1.2){
        outer: for(let radius=.5;radius<=46;radius+=.5){
          for(let turn=0;turn<32;turn++){
            const a=bearing*d+(turn%2?-1:1)*Math.ceil(turn/2)*Math.PI/16;
            const p=steered(anchor,Math.sin(a),Math.cos(a),radius*d);
            if(height(...coord(p))<-1.2){result=p;break outer;}
          }
        }
      }
      berthCache.set(key,result);
    }
    return berthCache.get(key);
  }
  const tangent=(a,b)=>{const v=b.map((n,i)=>n-a[i]*dot(a,b));return Math.hypot(...v)<1e-8?basis(a).east:unit(v);};
  function move(p,v,amount){
    if(!amount)return p;
    return unit(p.map((n,i)=>n*Math.cos(amount)+v[i]*Math.sin(amount)));
  }
  function toward(a,b,amount){
    return distance(a,b)<=amount?b:move(a,tangent(a,b),amount);
  }
  function basis(p){
    const east=Math.hypot(p[0],p[2])<.00001?[0,0,1]:unit([-p[2],0,p[0]]);
    return {east,north:cross(east,p)};
  }
  function steered(p,x,y,amount){
    const {east,north}=basis(p),v=unit(east.map((n,i)=>n*x+north[i]*y));
    return move(p,v,amount);
  }
  function steer(p,x,y,amount){
    if(!Math.hypot(x,y)||!amount)return p;
    const next=steered(p,x,y,amount);
    return clear(p,next)?next:p;
  }
  function clear(a,b){
    const gap=distance(a,b),step=d*.7,segments=Math.max(1,Math.ceil(gap/step));
    for(let i=0;i<=segments;i++){
      if(!sea(toward(a,b,gap*i/segments)))return false;
    }
    return true;
  }
  const raster={w:120,h:59};
  const nodes=Array.from({length:raster.w*raster.h},(_,i)=>point(i%raster.w*3-180,Math.floor(i/raster.w)*3-87));
  const wet=nodes.map(sea);
  function nearby(p){
    let best=-1,gap=.21;
    for(let i=0;i<nodes.length;i++){
      if(!wet[i])continue;
      const r=distance(p,nodes[i]);
      if(r<gap&&clear(p,nodes[i])){gap=r;best=i;}
    }
    return best;
  }
  function course(a,b){
    if(clear(a,b))return [b];
    const start=nearby(a),end=nearby(b);
    if(start<0||end<0)return [];
    const previous=new Int32Array(nodes.length).fill(-1),queue=[start];
    previous[start]=start;
    for(let head=0;head<queue.length&&previous[end]===-1;head++){
      const id=queue[head],x=id%raster.w,y=Math.floor(id/raster.w);
      for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]]){
        const row=y+dy;
        if(row<0||row>=raster.h)continue;
        const next=row*raster.w+(x+dx+raster.w)%raster.w;
        if(previous[next]!==-1||!wet[next]||!clear(nodes[id],nodes[next]))continue;
        previous[next]=id;queue.push(next);
      }
    }
    if(previous[end]===-1)return [];
    const route=[b];
    for(let i=end;;i=previous[i]){route.unshift(nodes[i]);if(i===start)break;}
    const legs=[];
    for(let last=a;route.length;){
      let i=1;
      while(i<route.length&&clear(last,route[i]))i++;
      last=route[i-1];legs.push(last);route.splice(0,i);
    }
    return legs;
  }

  // Precompute colors in geographic texture space. The projected disc uses the same water predicate.
  const tw=720,th=360;let texture;
  function bake(){
  texture=new Uint32Array(tw*th);
  const relief=new Float32Array(tw*th);
  for(let y=0;y<th;y++)for(let x=0;x<tw;x++)relief[x+y*tw]=height((x+.5)/2-180,(y+.5)/2-90);
  for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
    const lat=(y+.5)/2-90,lon=(x+.5)/2-180,elevation=relief[x+y*tw];
    const bands=Math.sin((lon*17+lat*7)*d)+Math.cos((lat*21-lon*8)*d);
    const grid=x%60===0||y%60===0?1:0;
    let c;
    if(elevation<0)c=elevation>-.9?[63,149,150]:elevation>-2?[47,121,135]:[31,94,120];
    else if(elevation<1.25)c=[205,187,130];
    else if(Math.abs(lat)>60)c=[196,214,203];
    else if(lat<-26)c=[167,143,90];
    else if(lat>36)c=[115,150,123];
    else c=Math.cos(lon*d*3)>.15?[138,162,94]:[100,156,115];
    const slope=relief[(x+1)%tw+y*tw]-relief[x+Math.max(0,y-1)*tw];
    const contour=elevation>2&&elevation%4<.28?-6:0;
    const channels=c.map(v=>clamp(Math.round(v+bands*3+grid*6+(elevation>0?clamp(slope*15,-15,15)+contour:0)),0,255));
    texture[x+y*tw]=(channels[0]<<16)|(channels[1]<<8)|channels[2];
  }
  }
  const frames=new WeakMap();
  function view(canvas,center,{zoom=1,ports=[],focus='',ship=null,path=[],signals=[],globe=false}={}){
    if(!texture)bake();
    const ctx=canvas.getContext('2d');
    const {width:w,height:h}=canvas,cx=w*.5,cy=h*.5,r=Math.min(w,h)*.456*zoom;
    const {east,north}=basis(center);
    let frame=frames.get(canvas);
    if(!frame||frame.image.width!==w||frame.image.height!==h||frame.zoom!==zoom){
      const image=ctx.createImageData(w,h),rays=new Float32Array(w*h*3);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(x+y*w)*3,u=(x-cx)/r,v=(cy-y)/r;
        rays[i]=u;rays[i+1]=v;rays[i+2]=Math.sqrt(1-u*u-v*v);
      }
      frame={image,rays,zoom};frames.set(canvas,frame);
    }
    const data=frame.image.data,rays=frame.rays;
    for(let i=0,j=0;i<rays.length;i+=3,j+=4){
      const u=rays[i],v=rays[i+1],n=rays[i+2];
      if(Number.isNaN(n)){const glow=Math.max(0,1-(u*u+v*v-1)*5);data[j]=15+glow*38;data[j+1]=42+glow*65;data[j+2]=56+glow*68;data[j+3]=255;continue;}
      const x=u*east[0]+v*north[0]+n*center[0],y=u*east[1]+v*north[1]+n*center[1],z=u*east[2]+v*north[2]+n*center[2];
      const lon=Math.atan2(z,x)/d,lat=Math.asin(clamp(y,-1,1))/d;
      const tx=clamp(Math.floor((lon+180)*2),0,tw-1),ty=clamp(Math.floor((lat+90)*2),0,th-1);
      const color=texture[tx+ty*tw],light=.86+n*.14-v*.05+u*.04;
      data[j]=(color>>16)*light;data[j+1]=(color>>8&255)*light;data[j+2]=(color&255)*light;data[j+3]=255;
    }
    ctx.putImageData(frame.image,0,0);
    const project=p=>dot(p,center)<0?null:[cx+r*dot(p,east),cy-r*dot(p,north)];
    if(ship&&path.length){
      ctx.strokeStyle='#fff4b6';ctx.lineWidth=1.25;ctx.setLineDash([3,4]);ctx.beginPath();
      let last=ship,pen=false;
      for(const leg of path){
        const gap=distance(last,leg);
        for(let t=0;t<gap+.01;t+=.026){
          const q=project(toward(last,leg,t));
          if(!q){pen=false;continue;}
          if(pen)ctx.lineTo(...q);else ctx.moveTo(...q);
          pen=true;
        }
        last=leg;
      }
      ctx.stroke();ctx.setLineDash([]);
    }
    ctx.font='bold 10px system-ui';ctx.lineWidth=2.6;ctx.strokeStyle='#1b4650';
    const labels=[];
    for(const entry of [...ports,...signals]){
      const q=project(entry.position);
      if(!q||q[0]<-18||q[0]>w+18||q[1]<-4||q[1]>h+4)continue;
      const [x,y]=q,selected=entry.id===focus;
      ctx.fillStyle=selected?'#ffd38c':entry.color||'#fff1cc';
      ctx.beginPath();ctx.arc(x,y,selected?5:3,0,Math.PI*2);ctx.fill();
      if(entry.label){
        const width=ctx.measureText(entry.label).width+11,left=x+5,top=y-8;
        if(labels.some(a=>Math.abs(top-a.top)<13&&left<a.left+a.width&&left+width>a.left))continue;
        ctx.strokeText(entry.label,x+6,y+3);ctx.fillText(entry.label,x+6,y+3);
        labels.push({left,top,width});
      }
    }
    if(ship&&project(ship)){
      const [x,y]=project(ship);
      if(globe){ctx.fillStyle='#ffd175';ctx.strokeStyle='#153d49';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y-7);ctx.lineTo(x+5,y+5);ctx.lineTo(x-5,y+5);ctx.closePath();ctx.fill();ctx.stroke();return project;}
      ctx.fillStyle='#123e50';ctx.beginPath();ctx.ellipse(x,y+9,13,5,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#e2a365';ctx.beginPath();ctx.moveTo(x-12,y+2);ctx.lineTo(x+13,y+2);ctx.lineTo(x+6,y+10);ctx.lineTo(x-8,y+10);ctx.fill();
      ctx.fillStyle='#fff1c7';ctx.beginPath();ctx.moveTo(x,y-15);ctx.lineTo(x,y+3);ctx.lineTo(x-11,y+3);ctx.closePath();ctx.fill();
      ctx.fillStyle='#e78862';ctx.beginPath();ctx.moveTo(x+2,y-12);ctx.lineTo(x+2,y+1);ctx.lineTo(x+10,y+1);ctx.closePath();ctx.fill();
    }
    return project;
  }
  return {point,coord,wrap,height,sea,dock,distance,toward,steered,steer,clear,basis,course,view};
})();
if(typeof module==='object'&&module.exports)module.exports=Planet;
