/* The Tide Cup is fought on a caulked floating drydock. All marks are original geometry. */
window.Arena = (() => {
  'use strict';
  const TAU = 2 * Math.PI;
  const brass = '#ca9956', brassLight = '#f1c779', iron = '#405961';
  const teal = '#427d76', bone = '#f3dfaf', red = '#b9593e', oak = '#9a6f50';
  const floor = .065;

  function ring(m, cx, cz, radiusX, radiusZ, width, color, y, count=64) {
    function point(a, inset) {
      return [cx + Math.cos(a)*(radiusX-inset), y, cz+Math.sin(a)*(radiusZ-inset)];
    }
    for(let i=0;i<count;i++){
      const a=TAU*i/count, b=TAU*(i+1)/count;
      m.quad(point(a,0),point(a,width),point(b,width),point(b,0),color);
    }
  }

  function drydock(m, rand) {
    // At each height the hull leads into a subtly pointed bow and stern.
    const layers=[
      [-2.79,9.0,4.26,'#435864'],[-2.28,10.1,4.95,'#774e47'],
      [-1.34,10.47,5.26,'#30676c'],[-.59,10.72,5.61,'#407d7c'],
      [-.49,10.75,5.64,'#e5be77'],[-.29,10.82,5.71,'#674f46'],
      [floor-.055,10.82,5.71,'#9d7657']
    ];
    for(let j=1;j<layers.length;j++){
      const [y0,rx0,rz0]=layers[j-1], [y,rx,rz,c]=layers[j];
      m.material=j<5?3:2;
      for(let k=0;k<48;k++){
        const a=k*TAU/48,b=(k+1)*TAU/48;
        m.quad([rx0*Math.cos(a),y0,rz0*Math.sin(a)],[rx*Math.cos(a),y,rz*Math.sin(a)],
               [rx*Math.cos(b),y,rz*Math.sin(b)],[rx0*Math.cos(b),y0,rz0*Math.sin(b)],c);
      }
    }
    m.material=2;
    m.disk(0,floor-.026,0,10.82,5.71,'#876751',72);
    const boards=['#caab7e','#d9bc8d','#d0b086','#d2b58b','#dbc096','#d6b98f','#ceb08a'];
    const rows=35, pitch=11.36/rows;
    const span=(z)=>10.78*Math.sqrt(Math.max(0,1-z*z/(5.705*5.705)));
    for(let i=0;i<rows;i++){
      const z0=-5.68+i*pitch+.008,z1=z0+pitch-.014;
      const left=span(z0),right=span(z1);
      const n=3+(i%2),jitter=.20*(rand()-.5);
      for(let j=0;j<n;j++){
        const s=j===0?-1:2*j/n-1+jitter,t=j===n-1?1:2*(j+1)/n-1+jitter;
        m.quad([left*s+.006,floor,z0],[right*s+.006,floor,z1],[right*t-.006,floor,z1],[left*t-.006,floor,z0],boards[Math.floor(rand()*boards.length)]);
      }
    }
    // Sun-bleached rules, lined with warm copper. The central fighting lane remains clear.
    m.material=6;
    ring(m,0,0,9.83,5.21,.205,teal,floor+.008);
    ring(m,0,0,9.52,4.91,.045,bone,floor+.009);
    ring(m,0,0,8.72,4.39,.07,'#ac7253',floor+.008);
    for(let i=0;i<64;i++){
      const a=TAU*i/64,large=i%4===0,w=large?.010:.004;
      const radii=[9.38,4.79],tick=large?.26:.13;
      const p=(a,n)=>[(radii[0]-n)*Math.cos(a),floor+.01,(radii[1]-n)*Math.sin(a)];
      m.quad(p(a-w,0),p(a-w,tick),p(a+w,tick),p(a+w,0),large?teal:'#a87e59');
    }
    // An eight-point compass in washed sailmaker's ink, plus four gaps at the cardinals.
    ring(m,0,0,2.27,2.27,.07,'#b7946e',floor+.006,48);
    ring(m,0,0,1.89,1.89,.035,'#f3d7a5',floor+.007,48);
    const plot=(a,r)=>[Math.cos(a)*r,floor+.011,Math.sin(a)*r];
    for(let i=0;i<8;i++){
      const a=i*TAU/8,r=(i%2?1.38:2.04);
      m.tri(plot(a,0),plot(a+Math.PI/2,.29),plot(a,r),'#99a18a');
      m.tri(plot(a,0),plot(a,r),plot(a-Math.PI/2,.29),'#eed7a8');
    }
    m.disk(0,floor+.014,0,.23,.23,'#ad835d',16);
    m.disk(0,floor+.016,0,.13,.13,bone,16);
    for(const x of [-6.45,6.45]){
      for(const sign of [-1,1]){
        const z=sign*1.42;
        m.quad([x-.78,floor+.012,z],[x-.55,floor+.012,z+sign*.10],[x+.55,floor+.012,z+sign*.10],[x+.78,floor+.012,z],bone);
      }
    }
    m.material=3;
    for(let i=0;i<40;i++){
      const a=TAU*i/40,x=10.05*Math.cos(a),z=5.30*Math.sin(a);
      m.disk(x,floor+.012,z,.042,.042,brassLight,5);
    }
  }

  function pier(m,x,z,width,depth,top) {
    m.material=2;
    m.box(x,top-.46,z,width,.46,depth,'#775b4d');
    m.box(x,top-.08,z,width+.06,.08,depth+.05,'#b08b65');
    for(const u of [-.44,0,.44])for(const v of [-.38,.38]){
      m.tube(x+width*u,-2.87,z+depth*v,.17,.2,top+2.88,'#6a6656',7);
    }
    for(const u of [-1,1]){
      m.pole([x+u*(width*.47),-2.02,z+depth*.4],[x+u*(width*.25),top-.34,z+depth*.4],.09,'#785e4d');
    }
  }
  function line(m,a,b,sag,rad,col,n=9) {
    const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*sag*t*(1-t),a[2]+(b[2]-a[2])*t];
    for(let i=0;i<n;i++)m.pole(p(i/n),p((i+1)/n),rad,col,4);
  }
  function mooring(m,x,z,top) {
    m.material=3;
    m.tube(x,top,z,.24,.25,.11,'#405353',8);
    m.tube(x,top+.11,z,.14,.13,.29,'#47666a',8);
    m.tube(x,top+.40,z,.20,.18,.08,brass,8);
    m.material=0;
  }
  function pennon(m,x,y,z,width,height,reverse=false) {
    // A split-tail signal flag with an offset diamond cut into its coloured stripe.
    const xs=[0,.33,.69,1],bend=[0,.13,.22,.15];
    const pos=(i,v)=>[x+width*xs[i],y-height*v-.12*xs[i],z+bend[i]];
    m.material=4;
    for(let i=0;i<3;i++){
      for(const [v,w,c] of [[0,.2,bone],[.2,.8,reverse?red:teal],[.8,1,bone]]){
        const a=pos(i,v),b=pos(i,w),c1=pos(i+1,w),d=pos(i+1,v);
        if(i===2&&v===.2){m.tri(a,b,c1,c);m.tri(a,c1,[d[0]-width*.2,(c1[1]+d[1])*.5,d[2]],c);m.tri(a,[d[0]-width*.2,(c1[1]+d[1])*.5,d[2]],d,c);}
        else m.quad(a,b,c1,d,c);
      }
    }
    const xc=x+width*.33,yc=y-height*.5-.04,zz=z+.163;
    m.quad([xc-width*.11,yc,zz-.05],[xc,yc-height*.22,zz],[xc+width*.11,yc,zz+.035],[xc,yc+height*.22,zz],brassLight);
    m.material=0;
  }
  function awning(m,x,z,w,d,y,colors){
    // A segmented catenary canopy, narrow valance and cut scallops.
    m.material=2;
    for(const xx of [-1,1])for(const zz of [-1,1]){
      const fy=y+(zz<0?.64:0);
      m.tube(x+w*.5*xx,.01,z+d*.5*zz,.105,.077,fy,oak,7);
      m.tube(x+w*.5*xx,fy,z+d*.5*zz,.105,.03,.23,brass,7);
      m.pole([x+xx*(w*.5-.48),fy-.02,z+d*.5*zz],[x+xx*w*.5,fy-.60,z+.5*d*zz],.054,oak);
    }
    const point=(u,v)=>[x+w*(u-.5),y+.64*(1-v)-.20*Math.sin(Math.PI*v)-.14*Math.sin(Math.PI*u),z+d*(v-.5)];
    m.material=4;
    const panels=11;
    for(let i=0;i<panels;i++){
      const a=i/panels,b=(i+1)/panels,c=colors[i%colors.length];
      m.quad(point(a,0),point(a,.5),point(b,.5),point(b,0),c);
      m.quad(point(a,.5),point(a,1),point(b,1),point(b,.5),c);
      const p=point(a,1),q=point(b,1),t=[(p[0]+q[0])/2,(p[1]+q[1])/2-.27,p[2]+.01];
      m.tri(p,t,q,c);
    }
    m.material=0;
    line(m,point(0,1),point(1,1),.14,.029,'#765843');
  }
  function spectator(m,x,y,z,colors,index) {
    const scale=.75+(index%4)*.06;
    const [shirt,hair,skin]=colors;
    m.at(x,y,z,(index%4-1.6)*.23,scale);
    m.material=4;
    for(const j of [-1,1]){
      m.pole([.12*j,.43,0],[.13*j,.1,.13],.082,'#4e6166',5);
      m.box(.13*j,0,.16,.16,.13,.22,'#634d43');
    }
    m.tube(0,.37,0,.20,.235,.51,shirt,7);
    for(const j of [-1,1]){
      const wave=j>0&&index%3===0,dy=wave?.95:.48;
      m.pole([j*.20,.77,0],[j*.28,.60,.07],.072,shirt,5);
      m.pole([j*.28,.60,.07],[j*(wave?.34:.19),dy,.14],.053,skin,5);
    }
    m.material=0;
    m.blob(0,1.03,.01,.155,.19,.15,skin,7,3);
    m.blob(0,1.10,-.022,.164,.13,.15,hair,7,3);
    if(index%3===1){m.tube(0,1.12,0,.25,.23,.051,'#dfbd87',8);m.tube(0,1.16,0,.165,.11,.105,'#d1a36d',7);}
    if(index%3===2){m.tube(0,1.12,0,.18,.13,.11,'#475d67',7);m.box(0,1.13,.13,.22,.035,.15,'#344e59');}
    m.pose=null;
  }
  function gallery(m,k,boss,forest) {
    const x=-5.3,z=-6.75,w=7.80,d=2.55,y=.16;
    pier(m,x,z,w+.52,d+.62,y);
    for(let i=0;i<2;i++){
      m.material=2;
      m.box(x,y,z+.43-i*.85,w-.5,.24+i*.34,.59,'#916c52');
      m.box(x,y+.24+i*.34,z+.43-i*.85,w-.35,.08,.67,'#bb9266');
    }
    // A mural on the terrace fascia ties the stand to the Windlass.
    m.material=6;
    m.box(x,y-.34,z+(d+.62)*.501,w+.14,.19,.024,teal);
    for(let i=-3;i<=3;i++){
      const x1=x+i*.93,z1=z+(d+.62)*.506;
      m.quad([x1-.1,y-.23,z1],[x1,y-.31,z1],[x1+.1,y-.23,z1],[x1,y-.16,z1],bone);
    }
    const outfits=[['#578b87','#69584b','#c68e75'],['#d1974f','#584b48','#ab7762'],['#ae6655','#7e624e','#d5a585'],['#657c99','#594847','#bd8870']];
    const xs=[-3.03,-2.23,-1.18,.42,1.36,2.50];
    xs.forEach((xx,i)=>spectator(m,x+xx,y+.32+(i%2)*.34,z+.41-(i%2)*.85,outfits[i%4],i));
    awning(m,x,z+.00,w+.34,d+1.0,2.54,forest?['#558278','#e7cf99','#729a83']:['#ba6954','#ebd6a5','#ca7c61']);
    m.material=2;
    const far=x-w*.5-.24;
    m.tube(far,y,z+.46,.11,.055,4.32,oak,6);
    pennon(m,far,y+4.24,z+.46,1.52,.58,boss);
  }

  function bellGeometry(m){
    // The cast bell flares from neck to lip. A blue-green patina breaks the brass into bands.
    m.tube(0,2.81,0,.065,.08,.32,iron,8);
    m.tube(0,2.58,0,.29,.21,.23,'#9b8256',12);
    const bellShape=[
      [1.38,.86,'#dfac56'],[1.48,.89,'#ca9a51'],[1.58,.73,'#a78851'],
      [1.78,.59,'#bd9655'],[2.15,.48,'#c9a567'],[2.39,.42,'#8b8860'],
      [2.46,.42,'#d7af69'],[2.56,.31,'#bd975b'],[2.61,.18,'#c79d5c']
    ];
    for(let i=1;i<bellShape.length;i++){
      const [y,r]=bellShape[i-1],[yy,rr,col]=bellShape[i];
      m.tube(0,y,0,r,rr,yy-y,col,16,Math.PI/16);
    }
    m.tube(0,1.32,0,.83,.86,.065,brassLight,16,Math.PI/16);
    m.tube(0,1.29,0,.73,.77,.035,'#594e3e',16,Math.PI/16);
    m.tube(0,.97,0,.063,.07,.39,iron,6);
    m.blob(0,.96,0,.14,.16,.14,'#a17646',8,4);
  }
  const bellPivot={x:2.65,y:.13+3.13*1.22,z:-7.35,scale:1.22};
  function castBell(m){
    m.at(0,-3.13,0);m.material=3;bellGeometry(m);m.pose=null;m.material=0;
  }
  function gantry(m,x,z,boss){
    const scale=boss?bellPivot.scale:.94;
    pier(m,x,z,3.72*scale,2.53,.13);
    m.at(x,.13,z,0,scale);
    m.material=3;
    for(const side of [-1,1]){
      m.box(side*1.22,0,0,.39,.16,.53,iron);
      m.box(side*1.22,.17,0,.30,.24,.43,'#b89560');
    }
    m.material=2;
    for(const side of [-1,1]){
      m.box(side*1.22,.33,0,.25,3.15,.32,'#685345');
      m.pole([side*1.2,2.46,0],[side*.62,3.12,0],.11,oak,5);
    }
    m.box(0,3.13,0,3.15,.30,.38,'#795a46');
    m.material=3;
    for(const side of [-1,1]){
      m.box(side*1.2,3.09,0,.36,.40,.43,iron);
      for(const y of [3.16,3.37])m.blob(side*1.21,y,.227,.048,.048,.022,brassLight,5,2);
    }
    if(!boss)bellGeometry(m);
    if(boss){
      // The Office of Tides sleeve: second reed, clamp and coiled signal wire.
      m.tube(.83,.74,.20,.13,.12,1.63,'#ce9472',8);
      m.tube(.83,2.34,.20,.15,.28,.31,'#dbac7a',8);
      m.tube(.83,2.63,.20,.23,.24,.022,'#594b47',8);
      m.box(.56,2.07,.16,.78,.12,.15,'#456666');
      m.box(.68,1.94,.18,.14,.31,.18,brass);
      line(m,[.86,1.04,.19],[1.29,.55,.21],.14,.034,iron,6);
    }
    m.pose=null;m.material=0;
  }

  function ferry(m,x,z,forest) {
    // A moored launch with rounded painted hull, bridge glazing and a heat-stained funnel.
    m.at(x,-2.59,z,-.28,1.26);
    const hull=[[-4.15,-.65],[-3.5,-1.06],[2.4,-1.09],[3.8,-.62],[4.40,0],[3.55,.73],[2.2,1.12],[-3.6,1.04],[-4.16,.67]];
    const sections=[[0,.81,'#984f42'],[.46,1,'#486f71'],[.72,1.025,'#e6c999'],[.80,1.03,teal]];
    for(let k=1;k<sections.length;k++){
      const [lo,rs]=sections[k-1],[hi,rr,col]=sections[k];m.material=3;
      hull.forEach(([xx,zz],i)=>{
        const [nx,nz]=hull[(i+1)%hull.length];
        m.quad([xx*rs,lo,zz*rs],[xx*rr,hi,zz*rr],[nx*rr,hi,nz*rr],[nx*rs,lo,nz*rs],col);
        if(k===3)m.tri([0,hi,0],[nx*rr,hi,nz*rr],[xx*rr,hi,zz*rr],'#b79267');
      });
    }
    m.material=6;
    m.box(.50,.80,-.07,3.31,1.35,1.62,'#e3d2a7');
    m.box(.37,2.10,-.07,3.81,.18,1.97,forest?teal:'#ba674e');
    for(let i=0;i<5;i++)m.box(-.73+i*.60,1.27,.75,.44,.51,.05,'#628988');
    m.material=3;
    m.tube(-1.57,.79,0,.34,.34,1.52,'#b96b50',9,0,-.22);
    m.tube(-1.79,2.30,0,.35,.36,.26,iron,9,0,-.055);
    m.tube(2.61,.80,0,.055,.045,2.60,oak,6);
    pennon(m,2.61,3.38,0,1.2,.39,true);
    m.pose=null;
  }

  function build(m,k,state={}) {
    const boss=state.battle?.kind==='boss';
    const forest=state.region==='forest';
    const rand=k.rng(13371);
    const prevMaterial=m.material,prevPose=m.pose;
    m.pose=null;drydock(m,rand);
    gallery(m,k,boss,forest);
    gantry(m,boss?bellPivot.x:5.45,bellPivot.z,boss);
    ferry(m,-1.8,-14.6,forest);
    const moorings=[[-8.5,-3.36],[-3.0,-5.23],[3.0,-5.23],[8.5,-3.36]];
    for(const [x,z] of moorings)mooring(m,x,z,floor);
    // Low swags and rope fenders outline the water's edge behind the bout.
    for(let i=1;i<moorings.length;i++){
      const [ax,az]=moorings[i-1],[bx,bz]=moorings[i];
      line(m,[ax,.43,az],[bx,.43,bz],.17,.038,'#bd9b6f');
    }
    // A pennant yard and slung flags frame the right side without crossing the fighters.
    const px=9.38,pz=-4.0;
    pier(m,px,pz,1.85,2.40,.02);
    m.material=2;m.tube(px,.02,pz,.12,.066,4.79,'#8c674b',7);
    pennon(m,px,4.75,pz,1.81,.71,boss);
    m.material=2;m.pole([px,3.93,pz],[px-1.32,3.93,pz],.063,'#b59976');
    m.material=4;
    for(let i=0;i<2;i++){
      const xx=px-.99+i*.55,cz=pz+.025;
      m.quad([xx-.21,3.89,cz],[xx-.21,3.32,cz+.075],[xx+.21,3.32,cz+.1],[xx+.21,3.89,cz],i?bone:teal);
      m.tri([xx-.21,3.33,cz+.075],[xx,3.10,cz+.12],[xx+.21,3.33,cz+.1],i?bone:teal);
    }
    // A separate plank gangway joins the floating galleries to the fighting deck.
    m.material=2;
    for(let i=0;i<12;i++)m.box(6.85,.015+i*.008,-4.27-i*.23,1.16,.12,.217,i%3===0?'#aa825f':'#bd9671');
    m.material=prevMaterial;m.pose=prevPose;
  }
  return {build,castBell,bellPivot};
})();
