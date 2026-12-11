// A tap is translated to a point on the same height field the rancher walks on.
const TrailNavigation = (() => {
  const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  function ground(origin, direction, height, bounds) {
    const point = t => ({x:origin[0]+direction[0]*t,z:origin[2]+direction[2]*t});
    const clearance = t => {const p=point(t);return origin[1]+direction[1]*t-height(p.x,p.z);};
    let previous=.35;
    for(let t=.85;t<=175;t+=.65){
      if(clearance(t)>0){previous=t;continue;}
      let lo=previous,hi=t;
      for(let i=0;i<8;i++){const mid=(lo+hi)/2;if(clearance(mid)>0)lo=mid;else hi=mid;}
      const p=point(hi);
      return p.x>=bounds[0]&&p.x<=bounds[1]&&p.z>=bounds[2]&&p.z<=bounds[3]?p:null;
    }
    return null;
  }
  function route(start, requested, obstacles, bounds, passable=null) {
    const limit=(n,l,h)=>Math.max(l,Math.min(n,h));
    const end={x:limit(requested.x,bounds[0],bounds[1]),z:limit(requested.z,bounds[2],bounds[3])};
    for(const o of obstacles){
      if(distance(end,o)>=o.r+.32)continue;
      const dx=start.x-o.x,dz=start.z-o.z,d=Math.hypot(dx,dz)||1;
      end.x=o.x+dx/d*(o.r+.40);end.z=o.z+dz/d*(o.r+.40);
    }
    function clear(a,b) {
      if(passable&&!passable(a,b))return false;
      const dx=b.x-a.x,dz=b.z-a.z,length=dx*dx+dz*dz;
      return obstacles.every(o=>{
        const t=length?limit(((o.x-a.x)*dx+(o.z-a.z)*dz)/length,0,1):0;
        const gap=Math.hypot(a.x+t*dx-o.x,a.z+t*dz-o.z);
        // Allow an actor already touching a circle to walk out of it.
        return gap>=o.r+.30 || (t===0&&distance(b,o)>distance(a,o));
      });
    }
    if(clear(start,end))return [end];
    // Search only on an obstructed tap. An unobstructed final leg can end between grid cells.
    const cell=1.15,open=[{...start,i:0,j:0,g:0,f:distance(start,end),from:null}];
    const costs=new Map([['0,0',0]]);
    for(let visited=0;open.length&&visited<2400;visited++){
      let best=0;
      for(let n=1;n<open.length;n++)if(open[n].f<open[best].f)best=n;
      const node=open.splice(best,1)[0];
      if(clear(node,end)){
        const path=[end];for(let n=node;n.from;n=n.from)path.push({x:n.x,z:n.z});
        return path.reverse();
      }
      for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
        if(!di&&!dj)continue;
        const i=node.i+di,j=node.j+dj,key=i+','+j,g=node.g+cell*Math.hypot(di,dj);
        if(g>=(costs.get(key)??Infinity))continue;
        const x=start.x+i*cell,z=start.z+j*cell;
        if(x<bounds[0]||x>bounds[1]||z<bounds[2]||z>bounds[3]||!clear(node,{x,z}))continue;
        costs.set(key,g);open.push({x,z,i,j,g,f:g+distance({x,z},end),from:node});
      }
    }
    return [];
  }
  return {ground,route};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=TrailNavigation;
