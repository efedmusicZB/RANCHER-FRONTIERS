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
  function draw(m,p,gait,walk,gesture){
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
        const span=kind==='moth'?.79:.48, lift=(walk?Math.sin(gait)*.15:0)+effort*.21;
        const root=[side*w*.81,bodyY+.05,.10],tip=[side*(w+span),bodyY+.22+lift,-.36];
        fin(root,tip,[side*(w*.60),bodyY-.13,-l*.95],accent);
        fin(root,[side*(w+span*.82),bodyY+.31+lift,.02],tip,coat);
        if(kind==='moth')ball(side*(w+span*.47),bodyY+.205+lift*.57,-.29,.107,.074,.13,ink,8);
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
    const {width,height}=canvas,angle=-.65;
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
    const scale=Math.min((width-26)/(high[0]-low[0]),(height-25)/(high[1]-low[1]));
    const x=width/2-scale*(low[0]+high[0])/2,y=height/2-scale*(low[1]+high[1])/2;
    ctx.fillStyle='#c2d8c5';ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#6a91794c';
    for(let radius=28;radius<width;radius+=18){ctx.beginPath();ctx.arc(width/2,height/2,radius,0,Math.PI*2);ctx.stroke();}
    for(const {vertices,color} of triangles.sort((a,b)=>a.depth-b.depth)){
      ctx.fillStyle=ctx.strokeStyle='rgb('+color.join(',')+')';
      ctx.beginPath();vertices.forEach(([px,py],i)=>i?ctx.lineTo(x+px*scale,y+py*scale):ctx.moveTo(x+px*scale,y+py*scale));
      ctx.closePath();ctx.fill();ctx.lineWidth=.4;ctx.stroke();
    }
  }
  return {draw,portrait};
})();
if(typeof module==='object'&&module.exports)module.exports=WildlifeArt;
