const Moorings=(()=>{
  // Chart, training, bunks, shop, shrine, archive, ring, crew and pavilion.
  const plans={
    amber:[[-3,2],[-14,-5],[11,-6],[-10,7],[16,2],[-20,-10],[12,-13],[1,11],[-23,3]],
    coast:[[0,0],[-7,-4],[-7,5],[7,4],[8,-5],[-13,0],[0,-9],[4,9],[-12,-9]],
    forest:[[1,0],[-18,8],[-10,-6],[9,3],[17,-9],[-19,-11],[3,-12],[4,10],[20,5]],
    basin:[[-4,2],[17,-6],[-18,7],[-8,-8],[2,-14],[17,2],[-16,-13],[1,9],[24,-14]],
    ridge:[[0,1],[-16,-10],[18,4],[-16,7],[0,-15],[12,-5],[20,-13],[-3,8],[-23,0]],
    market:[[4,0],[-19,6],[17,-8],[-3,-10],[-20,-12],[23,3],[5,-13],[0,10],[-12,-3]],
    cove:[[-2,3],[-18,-3],[18,-9],[6,1],[-20,-14],[21,3],[0,-15],[-7,9],[11,-17]]
  };
  const names={...Object.fromEntries(Object.entries(Mischara.ports).filter(([,p])=>p.shore).map(([id,p])=>[id,p.name+' Ranch'])),amber:'Maplewind Ranch',coast:'Brinewake Green',forest:'Fernwake Canopy Yard',basin:'Kilnstep Terraces',ridge:'Whitepine Fold',market:'Bellmarket Commons',cove:'Stillwater Beach'};
  function beach(m,k){
    const h=k.height;
    // Sections of exposed sandstone connect over the narrow boat channel.
    const rock=(i,inner,back)=>{
      const a=Math.PI*i/10,rx=inner?5.3:8.1,ry=inner?5.6:8.1;
      return [-7+Math.cos(a)*rx,-3.4+Math.sin(a)*ry+.25*Math.sin(i*1.7),-42+(back?-2.4:1.2)+.4*Math.sin(i)];
    };
    for(let i=0;i<10;i++){
      const j=i+1,a=rock(i,false,false),b=rock(j,false,false),c=rock(j,true,false),d=rock(i,true,false);
      m.quad(a,b,c,d,i%3?'#cf9d78':'#dab391');
      m.quad(a,rock(i,false,true),rock(j,false,true),b,'#e1bd8d');
      m.quad(d,c,rock(j,true,true),rock(i,true,true),'#987867');
      m.quad(rock(i,true,true),rock(j,true,true),rock(j,false,true),rock(i,false,true),'#bd9779');
    }
    for(const [x,z,size] of [[-16,-18,1],[4,-16,.86],[25,-13,1.28],[-24,-6,1.14]]){
      const y=h(x,z),top=[x+.6*size,y+4.6*size,z];
      m.pole([x,y,z],[x+.18*size,y+2.4*size,z],size*.22,'#987c59',8,size*.16);
      m.pole([x+.18*size,y+2.4*size,z],top,size*.16,'#aa8b64',8,size*.14);
      for(let i=0;i<8;i++){
        const a=i*Math.PI*.25+.16,dx=Math.cos(a)*size,dz=Math.sin(a)*size;
        const left=[top[0]+dx*1.5-dz*.4,top[1]+size*.45,top[2]+dz*1.5+dx*.4];
        const right=[left[0]+dz*.8,left[1],left[2]-dx*.8];
        const tip=[top[0]+dx*3.4,top[1]-size*(.45+.4*(i%2)),top[2]+dz*3.4];
        m.tri(top,left,right,i%2?'#579580':'#72a56f');m.tri(left,tip,right,i%2?'#478774':'#609971');
      }
      k.solid(x,z,size*.25);
    }
    const x=-13,z=-15.7,y=h(x,z);
    m.box(x,y,z,2.3,.4,.85,'#ac8a65');
    for(const [offset,size,color] of [[-.42,1,'#ab604b'],[.46,.76,'#548477']]){
      m.tube(x+offset,y+.4,z,.12*size,.17*size,.25*size,color,12);
      m.disk(x+offset,y+.405+.25*size,z,.145*size,.145*size,'#594c3f',12);
    }
    k.person(m,x-1.6,y,z,.6,1,'#cd7659',0,false);
  }
  function draw(m,sites,k,key){
    const at=id=>sites.find(s=>s.id===id),{height:h,path,cottage,person,pennant}=k;
    const road=key==='cove'?'#f4d69b':key==='ridge'?'#cbd4cb':'#dcc294';
    const chart=at('map');
    for(const s of sites.filter(s=>s.id!=='map'))path(m,[[chart.x,chart.z],[s.x*.6,chart.z+(s.z-chart.z)*.38],[s.x,s.z]],1.55,road);
    for(const [id,roof,size] of [['rest','#55877f',1.08],['shop','#cc7450',.90],['archive','#978052',.84],['tournament','#527d82',1.06]]){
      const {x,z}=at(id);cottage(m,x,h(x,z-2.8),z-2.8,size,.12,roof,true);k.solid(x,z-2.8,size*1.8);
    }
    const yard=at('training'),ring=at('rival'),altar=at('shrine');
    for(let i=0;i<4;i++){const x=yard.x-1.5+i,z=yard.z-1.6;m.tube(x,h(x,z),z,.24,.21,.8+.13*i,'#aa8060');}
    k.shrine(m,altar.x,h(altar.x,altar.z-2),altar.z-2,.9);
    for(const side of [-1,1])pennant(m,ring.x+side*3,h(ring.x+side*3,ring.z),ring.z,3.3,'#b95f43');
    m.box(chart.x,h(chart.x,chart.z-1),chart.z-1,1.55,1.3,.22,'#a07c52');
    for(const [id,col] of [['rival','#cd7659'],['crew','#e2bb66'],['shop','#639189']]){
      const {x,z}=at(id);person(m,x+.65,h(x,z),z,.25,1,col,0,false);
    }
    const basket=at('basket'),by=h(basket.x,basket.z);
    m.box(basket.x+.75,by,basket.z,1.48,.11,.9,'#d99166');
    m.tube(basket.x+.55,by+.1,basket.z,.32,.45,.41,'#a98151',10);
    m.tube(basket.x+.55,by+.5,basket.z,.4,.4,.05,'#e6bd7a',10);
    m.blob(basket.x+.15,by+.17,basket.z+.36,.12,.12,.15,'#cd9664',7,3);
    const ship=at('ship'),deck=h(ship.x,ship.z)+.13;
    for(let i=0;i<12;i++){
      const z=ship.z+.8-i*.52,y=deck-i*.045;
      m.box(ship.x,y,z,2.6,.12,.49,i%3?'#ad8059':'#d5a976');
      if(i%4===0)for(const side of [-1,1])m.tube(ship.x+side*1.12,y-3.9,z,.13,.13,4.5,'#745d50',7);
    }
    k.boat(m,3,-1.7,-28,2.9,1.36,'#c65d49');
    k.pennant(m,.55,deck,ship.z+.6,3.1,'#d36a52');
    m.pole([ship.x+1,deck+.58,ship.z-2],[4.5,-1.35,-26.3],.062,'#ba9969',6);
    if(key==='cove'){
      beach(m,k);
      k.boat(m,-4,-2.6,-29,1.3,.83,'#e3a46a');
      for(let i=0;i<9;i++){const x=-26+i*6,z=-18-Math.cos(i*.75)*2;m.blob(x,h(x,z),z,1.1,.65,1.6,'#acb5a2');}
      for(const x of [-11,11]){pennant(m,x,h(x,14),14,3.6,'#8ed5bb');}
      k.bunting(m,[-11,3.3,14],[11,3.3,14],20);
    }
  }
  return {plans,names,draw};
})();
