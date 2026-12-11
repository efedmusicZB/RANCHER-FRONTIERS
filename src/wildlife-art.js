/* Shared anatomy for the live rigs and the field guide's illustrated specimens. */
const WildlifeArt=(()=>{
  // Body radius and length, shoulder, head size, snout, ear and tail proportions.
  const anatomy={
    rodent:[.46,.67,.54,.36,.24,.13,.10],hare:[.30,.43,.49,.25,.10,.48,.16],
    otter:[.27,.68,.37,.26,.17,.11,.68],crab:[.51,.43,.33,.24,.08,0,0],
    turtle:[.46,.60,.45,.24,.13,0,.25],lizard:[.27,.54,.31,.22,.20,0,.73],
    bird:[.28,.44,.54,.21,.25,0,.33],owl:[.36,.33,.59,.31,.08,.11,.21],
    boar:[.40,.65,.55,.34,.30,.22,.20],goat:[.32,.51,.69,.27,.15,.17,.18],
    fox:[.30,.51,.56,.25,.25,.28,.61],deer:[.31,.56,.77,.22,.17,.25,.13],
    moth:[.25,.35,.69,.23,.08,.12,.25],fish:[.30,.57,.37,.26,.12,0,.44],
    mole:[.37,.48,.38,.26,.24,.06,.11],newt:[.31,.52,.30,.27,.16,0,.63],
    beetle:[.37,.50,.38,.23,.08,0,.07],snake:[.36,.50,.28,.25,.19,0,.52],
    seal:[.38,.66,.37,.28,.13,.06,.30]
  };
  const ink='#28383d', cream='#fff2d5';
  // A continuous coat loft joins the haunch, shoulder, forehead and muzzle.
  // Each cross section specifies depth, center height and two radii.
  function coatLoft(m,sections,top,underside){
    const rings=sections.map(([z,y,w,h])=>Array.from({length:12},(_,i)=>{
      const a=i*Math.PI/6;return [Math.sin(a)*w,y+Math.cos(a)*h,z];
    }));
    for(let i=1;i<rings.length;i++)for(let j=0;j<12;j++){
      const k=(j+1)%12;
      m.quad(rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k],j>=4&&j<8?underside:top);
    }
  }
  function benchmark(m,p,gait,walk,gesture){
    const newt=p.family==='Charjo',snow=p.coat==='snow',fin=p.coat==='estuary';
    const lift=walk?Math.abs(Math.sin(gait))*(newt?.04:.063):.014*Math.sin(gait);
    const tuck=(gesture?.frame||0)*.013,breath=lift-tuck;
    const top=p.color,light=snow?'#eef0e5':newt?p.accent:'#dbaf79',shade=snow?'#92afc0':newt?'#724b43':'#966752';
    const shape=newt?[[-1.28,.22,.015,.025],[-.88,.28,.14,.13],[-.49,.35,.29,.24],[.02,.42,.35,.29],[.35,.48,.32,.25],[.56,.52,.38,.22],[.78,.46,.26,.14],[.88,.47,.018,.02]]:
      [[-.89,.51,.02,.045],[-.73,.56,.37,.36],[-.48,.61,.50,.44],[-.04,.62,.53,.45],[.26,.66,.47,.42],[.48,.78,.40,.34],[.65,.77,.35,.28],[.83,.65,.32,.21],[.97,.63,.22,.13],[1.01,.63,.025,.035]];
    m.material=8;coatLoft(m,shape.map(([z,y,w,h])=>[z,y+breath,w*(snow?1.13:1),h*(snow?1.16:1)]),top,light);
    for(const s of [-1,1]){
      for(const row of [-1,1]){
        const stride=walk?.16*Math.sin(gait+s*row*Math.PI/2):0,z=row*(newt?.36:.43),x=s*(newt?.33:.30);
        const toe=.085+Math.max(0,stride)*.57;
        m.pole([x,(newt?.32:.48)+breath,z],[x*(newt?1.50:1.02),toe+.04,z+stride],newt?.082:.145,shade,7,newt?.052:.105);
        m.blob(x*(newt?1.50:1.02),toe,z+stride+.06,newt?.10:snow?.173:.14,.087,newt?.13:.17,newt?light:shade,8,3);
      }
      const ey=newt?.56:.86,ex=newt?.292:.295,ez=newt?.646:.625;
      const blink=!walk&&Math.cos(gait)<-.94;
      m.blob(s*ex,ey+breath,ez,.073,blink?.019:newt?.073:.066,.065,ink,10,4);
      if(!blink)m.blob(s*(ex+.040),ey+breath+.025,ez+.048,.020,.022,.014,cream,6,3);
      if(newt){
        // A folded fan opens on the cast. Estuary membranes extend past the shoulders.
        const span=(fin?.47:.32)+tuck*.9+.035*Math.sin(gait);
        const root=[s*.26,.50+breath,.42];
        for(let j=0;j<4;j++){
          const ray=k=>[s*(.31+Math.sin((k+1)*.56)*span),.66+breath-k*.075,.48-k*.15];
          m.tri(root,ray(j),ray(j+1),j%2?light:shade);
          m.pole(root,ray(j),.013,light,4,.005);
        }
        for(let i=0;i<3;i++)m.blob(s*(.28-i*.035),.59+breath-i*.04,.21-i*.25,.042,.028,.083,light,7,3);
      }else{
        const ey=1.045+breath,ex=s*(snow?.32:.30);
        m.blob(ex,ey,.38,.11,snow?.101:.134,.080,shade,9,4,s*.022);
        m.blob(ex,ey+.012,.44,.073,.079,.032,snow?'#c2b2ae':'#e4aa83',8,3);
        m.blob(s*.112,.695+breath,.952,.044,.026,.029,ink,7,3);
        for(let k=0;k<3;k++)m.blob(s*(.27+k*.024),.643+breath+k*.009,.845-k*.045,.014,.011,.016,shade,5,3);
        if(snow)for(let j=0;j<3;j++)m.blob(s*(.44-j*.03),.67+breath+j*.065,-.01+j*.12,.145,.17,.18,j===1?light:top,8,4);
      }
    }
    if(newt&&fin){
      m.tri([0,.42+breath,-.4],[0,.58+breath,-1.05],[0,.21+breath,-1.23],light);
    }else if(!newt&&!snow){
      const sway=.04*Math.sin(gait);
      m.tri([-.14,.98+breath,-.28],[.11+sway,1.17+breath,-.44],[.17,1.02+breath,-.15],'#ce7545');
      m.tri([-.14,.98+breath,-.28],[.17,1.02+breath,-.15],[.24,.99+breath,-.10],'#edbc65');
    }
  }
  function draw(m,p,gait,walk,gesture){
    if(p.family==='Napybara'||p.family==='Charjo'){benchmark(m,p,gait,walk,gesture);return;}
    const [w,l,y,h,muzzle,ear,tail]=anatomy[p.body];
    const kind=p.body,feature=p.feature,coat=p.color,accent=p.accent,snow=p.coat==='snow';
    const neck=['deer','goat','bird','owl'].includes(kind)?.22:.065;
    const bob=walk?.045*Math.abs(Math.sin(gait)):.018*Math.sin(gait);
    const effort=(gesture?.frame||0)/8;
    const dip=['brace','cover','slam','bankrise'].includes(gesture?.clip)?effort*.12:0;
    const bodyY=y+bob-dip, headY=bodyY+neck+h*.53, headZ=l*.64;
    const winged=['bird','owl','moth'].includes(kind), swimmer=['fish','seal'].includes(kind);
    const plated=['turtle','beetle','crab'].includes(kind);
    const ball=(x,y,z,rx,ry,rz,c=coat,n=10)=>m.blob(x,y,z,rx,ry,rz,c,n,5);
    const link=(a,b,r,c,end)=>m.pole(a,b,r,c,7,end);
    const fin=(a,b,c,col)=>{m.tri(a,b,c,col);m.tri(a,c,b,col);};
    m.material=8;
    ball(0,bodyY,-.10,w*(snow?1.09:1),w*(snow?1.04:.81),l);
    if(kind!=='snake')ball(0,bodyY-.08,l*.14,w*.72,w*.60,l*.69,accent);
    if(y>.54&&!winged) link([0,bodyY,l*.26],[0,headY,headZ],h*.62,coat,h*.74);
    if(!swimmer&&kind!=='snake'&&kind!=='moth'){
      const pairs=winged?[[1,.24]]:plated?[[1,.19],[-1,.42],[0,.48]]:[[1,.39],[-1,.43]];
      for(const [row,z] of pairs)for(const side of [-1,1]){
        const step=walk?Math.sin(gait+((row*side)>0?Math.PI:0))*.18:0;
        const x=side*w*(plated?1.18:.64), foot=.095+Math.max(0,step)*.62;
        link([side*w*.59,bodyY-.06,row*l*.56],[x,foot,row*z+step],w*.27,coat,w*.18);
        ball(x,foot,row*z+step+.07,w*.24,.085,.135,accent,7);
        if(feature==='spade'||feature==='claw')ball(x*1.30,foot+.10,row*z+step+.19,w*.36,.12,.18,accent,8);
      }
    }
    ball(0,headY,headZ,h,h*.91,h*.94);
    const snoutZ=headZ+h*.62, snoutY=headY-h*.29;
    const beak=kind==='bird'||kind==='owl';
    if(beak){link([0,snoutY,snoutZ],[0,snoutY-.035,snoutZ+muzzle*1.35],h*(feature==='bill'?.78:.58),accent,.02);}
    else{
      ball(0,snoutY,snoutZ,h*.79,h*.48,muzzle,accent);
      ball(0,snoutY+.045,snoutZ+muzzle*.83,h*.30,h*.18,.034,ink,7);
    }
    for(const side of [-1,1]){
      const eyeX=side*h*.58,eyeY=headY+h*.14,eyeZ=headZ+h*.75;
      ball(eyeX,eyeY,eyeZ,h*.26,h*(snow?.22:.29),.050,cream,8);
      ball(eyeX+side*.012,eyeY+.002,eyeZ+.04,h*.16,h*.20,.027,ink,8);
      ball(eyeX+.013,eyeY+.023,eyeZ+.063,.016,.016,.012,cream,6);
      if(ear){
        const base=[side*h*.74,headY+h*.66,headZ-.075], tip=[side*(h*.85+ear*.30),headY+h*.72+ear,headZ-.11];
        if(['round','curl','whisker','brow','wool'].includes(feature)){
          const earX=side*h*.72,earY=headY+h*.61+ear*.47,earZ=headZ-.08;
          ball(earX,earY,earZ,h*.27,ear*.74,.088);
          ball(earX,earY+.007,earZ+.068,h*.18,ear*.49,.029,accent,7);
        }else{
          link(base,tip,h*.35,coat,.025);
          link([base[0],base[1]+.03,base[2]+.074],[tip[0],tip[1]-.03,tip[2]+.02],h*.16,accent,.01);
        }
      }
      if(feature==='antler'||feature==='twist'){
        const a=[side*h*.64,headY+h*.64,headZ-.14], b=[side*(h+.09),headY+.40,headZ-.23];
        link(a,b,.082,accent,.054);
        link(b,[b[0]+side*.10,b[1]+.27,b[2]+.08],.054,cream,.020);
        link(b,[b[0]-side*.15,b[1]+.12,b[2]+.14],.043,accent,.013);
      }
      if(feature==='gills'||feature==='whisker'){
        for(let i=0;i<3;i++)link([side*h*.72,headY-.10+i*.06,headZ],
          [side*(h*1.45+i*.023),headY-.15+i*.12,headZ+(feature==='gills'?-.21:.14)],feature==='gills'?.046:.012,accent,.006);
      }
      if(feature==='tusk')link([side*h*.70,snoutY-.04,snoutZ],[side*h*.83,snoutY+.13,snoutZ+.19],.045,cream,.009);
      if(feature==='ruff'||feature==='wool'||snow){
        for(let j=0;j<3;j++)ball(side*(w*.67+.04),bodyY+.02+j*.10,.12+j*.10,w*.44,w*.42,w*.45,j%2?coat:accent,8);
      }
    }
    if(winged){
      for(const side of [-1,1]){
      const span=kind==='moth'?.79:.48, lift=(walk||kind==='moth'?Math.sin(gait)*.15:0)+effort*.21;
        const root=[side*w*.81,bodyY+.05,.10],tip=[side*(w+span),bodyY+.22+lift,-.36];
        fin(root,tip,[side*(w*.60),bodyY-.13,-l*.95],accent);
        fin(root,[side*(w+span*.82),bodyY+.31+lift,.02],tip,coat);
        if(kind==='moth'){
          const lower=[side*(w+span*.60),bodyY-.03+lift*.40,-.62];
          fin(root,tip,lower,accent);fin(root,lower,[side*w,bodyY-.12,-.41],coat);
          ball(side*(w+span*.47),bodyY+.205+lift*.57,-.29,.119,.060,.135,ink,8);
          ball(side*(w+span*.47),bodyY+.235+lift*.57,-.28,.068,.039,.082,cream,7);
        }
      }
    }
    if(swimmer){
      for(const side of [-1,1]){
        const flipper=[side*(w+.24),.12+.06*Math.sin(gait),.04];
        link([side*w*.55,bodyY-.04,.16],flipper,.12,accent,.032);
      }
    }
    if(plated){
      const shellY=bodyY+.17;
      ball(0,shellY,-.16,w*.97,w*.71,l*.91,accent);
      for(const x of [-w*.52,0,w*.52])for(const z of [-l*.48,-.02,l*.36])
        ball(x,shellY+w*.53-Math.abs(x)*.42,z-.16,w*.27,.075,l*.25,coat,6);
    }
    if(feature==='crest'||feature==='spines'||feature==='horn'||feature==='hood'){
      for(let j=0;j<3;j++){
        const z=headZ-j*.14,base=headY+.12-j*.025;
        link([0,base,z],[.03,base+.27-j*.031,z-.08],.085,accent,.015);
      }
      if(feature==='hood')for(const side of [-1,1])fin([0,headY+.23,headZ-.12],[side*.48,headY+.03,headZ-.25],[side*.32,bodyY-.08,headZ-.26],accent);
    }
    if(tail){
      const turn=Math.sin(gait*.8)*.12, end=-l-tail*.77;
      link([0,bodyY*.94,-l*.70],[turn,bodyY*.68,end],w*.39,coat,w*.13);
      if(kind==='fish'||kind==='seal'){
        for(const side of [-1,1])fin([0,bodyY*.68,end+.08],[side*.24,.21,end-.21],[0,.11,end-.16],accent);
      }else if(['fox','otter','hare','rodent'].includes(kind)){
        ball(turn,bodyY*(feature==='flag'?1.47:.76),end,w*(kind==='fox'?.63:.37),w*.35,tail*.38+.07,accent);
      }
    }
    if(kind==='rodent'&&!snow){
      fin([-.19,bodyY+.36,-.1],[.12,bodyY+.50,-.29],[.17,bodyY+.37,.07],accent);
    }
    if(p.form==='Oldbank Napybara'||p.form==='Driftbank Snoball'){
      for(const side of [-1,1])ball(side*w*.53,bodyY+w*.59,-.25,.125,.14,.27,accent,8);
    }
  }
  function portrait(canvas,profile,mesh){
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const {width,height}=canvas,angle=-.56;
    mesh.at(0,0,0,angle,1);
    draw(mesh,profile,0,false,null);
    const points=[],triangles=[];
    for(let i=0;i<mesh.v.length;i+=30){
      const vertices=[i,i+10,i+20].map(a=>[mesh.v[a],-mesh.v[a+1]+mesh.v[a+2]*.17,mesh.v[a+2]]);
      points.push(...vertices);
      const light=.74+.24*Math.max(0,mesh.v[i+4])+.11*mesh.v[i+5]-.1*mesh.v[i+3];
      const color=mesh.v.slice(i+6,i+9).map(c=>Math.round(Math.min(1,c*light)*255));
      triangles.push({vertices,color,depth:vertices.reduce((n,v)=>n+v[2],0)});
    }
    const low=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1]))];
    const high=[Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
    const scale=Math.min(width*.82/(high[0]-low[0]),height*.74/(high[1]-low[1]));
    const x=width/2-scale*(low[0]+high[0])/2,y=height*.51-scale*(low[1]+high[1])/2;
    const cold=profile.coat==='snow',kiln=profile.biome==='basin',sky=ctx.createLinearGradient(0,0,width*.28,height);
    sky.addColorStop(0,cold?'#aac8da':kiln?'#e2b990':'#accaab');sky.addColorStop(.72,cold?'#f1ecde':kiln?'#f8dfab':'#f3dfad');
    sky.addColorStop(1,cold?'#96b8be':kiln?'#c99e75':'#a7bc89');ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#fff3c9a8';ctx.beginPath();ctx.arc(width*.77,height*.22,height*.14,0,Math.PI*2);ctx.fill();
    for(let i=0;i<2;i++){
      const base=height*(.55+i*.21);ctx.fillStyle=i?'#788d7d50':'#9cae9e70';ctx.beginPath();ctx.moveTo(0,height);
      for(let j=0;j<=8;j++)ctx.lineTo(j*width/8,base-Math.sin(j*1.43+i)*height*.065);
      ctx.lineTo(width,height);ctx.fill();
    }
    ctx.fillStyle='#515a5433';ctx.beginPath();ctx.ellipse(width*.51,y+high[1]*scale-2,width*.29,height*.038,0,0,Math.PI*2);ctx.fill();
    for(const {vertices,color} of triangles.sort((a,b)=>a.depth-b.depth)){
      ctx.fillStyle=ctx.strokeStyle='rgb('+color.join(',')+')';
      ctx.beginPath();vertices.forEach(([px,py],i)=>i?ctx.lineTo(x+px*scale,y+py*scale):ctx.moveTo(x+px*scale,y+py*scale));
      ctx.closePath();ctx.fill();ctx.lineWidth=.4;ctx.stroke();
    }
  }
  return {draw,portrait};
})();
if(typeof module==='object'&&module.exports)module.exports=WildlifeArt;
