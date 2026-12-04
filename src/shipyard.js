// Field landmarks and the permanent additions to the Windlass.
window.Shipyard=(()=>{
  'use strict';
  const tau=Math.PI*2;
  const minnow={family:'Minnow',form:'Minnow',rig:'fin',color:'#72b9b2',accent:'#efbf8e'};
  const moth={family:'Wick',form:'Wick',rig:'wing',color:'#bb91bf',accent:'#ffe1a2'};
  const sentinel={family:'Watchwing',form:'Watchwing',rig:'wing',color:'#617e9d',accent:'#f4b879'};
  function sites(scene,q){
    if(!q)return [];
    const rows=[];
    if(scene==='ranch'){
      rows.push(['works','Windlass shipyard',8,12]);
      if(q.nursery===3)rows.push(['nursery','Tidepool Nursery',14,9]);
      if(q.loft===4)rows.push(['loft','Lantern Loft',-4.5,13]);
    }else if(scene==='coast'&&q.nursery<=1){
      rows.push(['pool','Wrack Pool',-12,7]);if(q.nursery===1)rows.push(['net','Net Rack',6,6]);
    }else if(scene==='forest'&&q.loft>=1&&q.loft<3){
      rows.push(['wick','Unlit Beacon',-4,6]);
      if(q.loft>=2)rows.push(['silk','Alder Hollow',-12,1],['roost','Night Roost',9,-8]);
    }
    return rows.map(([id,name,x,z])=>({id,name,x,z}));
  }
  function lamp(m,x,y,z,scale,on){
    m.at(x,y,z,0,scale);
    m.material=2;m.tube(0,0,0,.12,.10,1.58,'#806351',7);
    m.material=3;m.tube(0,1.52,0,.32,.27,.14,'#bc9267',8);
    m.material=on?7:6;m.tube(0,1.65,0,.22,.22,.40,on?'#ffe4a0':'#84959e',8);
    m.material=3;m.tube(0,2.04,0,.34,.075,.26,'#4e7e80',7);m.material=0;m.pose=null;
  }
  function pool(m,x,y,z,r){
    m.material=5;m.tube(x,y,z,r,r*.96,.16,'#b69c80',14);
    m.material=1;m.tube(x,y+.16,z,r*.9,r*.9,.04,'#6cbbb0',14);
    m.material=0;
    for(let j=0;j<9;j++){
      const a=j*tau/9;m.blob(x+Math.cos(a)*r*.94,y+.19,z+Math.sin(a)*r*.88,.23,.15,.24,j%2?'#a99b83':'#ded0a2',7,3);
    }
  }
  function staticArt(m,scene,q,k){
    if(!q)return;const h=k.height;
    if(scene==='ranch'){
      k.path(m,[[0,10],[4,12],[8,12]],1.7,'#dfc797');
      const y=h(8,11);m.material=2;m.box(8,y,10.7,2.6,.22,1.0,'#a97653');
      for(const x of [7,9])m.box(x,y,10.7,.18,1.0,.22,'#79604c');
      m.box(8,y+.94,10.7,2.62,.18,.90,'#cda878');m.material=4;
      m.box(8,y+1.12,10.7,1.13,.03,.59,'#f6db9f');m.material=0;
      k.person(m,9.3,h(9.3,11.5),11.5,-1.52,1,'#cf9060',0,false);
      if(q.nursery===3){
        const x=14,z=9,ground=h(x,z);
        k.path(m,[[8,12],[11,12],[14,9]],1.5,'#d3c497');pool(m,x+.9,ground,z-1.2,1.2);
        for(const dx of [-1.8,1.8])for(const dz of [-1.7,1.15]){
          m.material=2;m.tube(x+dx,ground,z+dz,.074,.11,2.7,'#805f49');
        }
        m.material=10;
        for(let j=0;j<6;j++){
          const a=x-1.95+j*.65, b=a+.65;
          m.quad([a,ground+2.64,z+1.35],[b,ground+2.64,z+1.35],[b,ground+3.25,z-.26],[a,ground+3.25,z-.26],j%2?'#71b7a0':'#ffdfa3');
          m.quad([a,ground+3.25,z-.26],[b,ground+3.25,z-.26],[b,ground+2.62,z-1.85],[a,ground+2.62,z-1.85],j%2?'#64a18e':'#eabd82');
        }
        m.material=0;k.tree(m,x+2.9,ground,z-.9,.87,'#82a96d');
        for(let j=0;j<7;j++){const a=j*2.4;m.blob(x+2.9+Math.sin(a)*.62,ground+2.06+j%3*.2,z-.9+Math.cos(a)*.66,.13,.17,.14,'#efb46c',6,3);}
      }
      if(q.loft===4){
        const x=-5,z=15,y=h(x,z);
        k.path(m,[[0,10],[-2,11],[-4.5,13]],1.58,'#d8b78d');
        m.material=2;m.box(x,y,z,3.0,.30,2.55,'#916b56');
        for(const dx of [-1.05,1.05])for(const dz of [-.83,.83])m.box(x+dx,y+.2,z+dz,.2,3.34,.2,'#89674d');
        m.material=6;m.box(x,y+1.26,z,1.91,1.65,1.59,'#568484');
        m.material=2;m.box(x,y+3.38,z,2.85,.18,2.48,'#cbab79');
        m.material=7;m.tube(x,y+3.55,z,.66,.67,.85,'#ffe7a7',8);
        m.material=3;m.tube(x,y+4.36,z,1.51,.12,1.12,'#677d97',8);
        m.material=0;k.pennant(m,x+1.6,y,z+1.2,4.5,'#dba675');lamp(m,x+1.35,y,z-1.3,.89,true);
      }
    }else if(scene==='coast'&&q.nursery<=1){
      pool(m,-12,h(-12,7),7,1.73);const y=h(6,6);
      for(const x of [5.2,6.8])m.pole([x,y,5.3],[x,y+1.71,5.3],.083,'#856755');
      for(let i=0;i<7;i++){let x=5.2+i*.27;m.pole([x,y+.60,5.3],[x,y+1.6,5.3],.02,'#c1a376',4);}
      for(let j=0;j<4;j++)m.pole([5.2,y+.62+j*.31,5.3],[6.8,y+.62+j*.31,5.3],.02,'#c1a376',4);
      if(!q.float)m.tube(6.6,y+.13,6,.36,.36,.22,'#ecad61',8);
    }else if(scene==='forest'&&q.loft>0){
      lamp(m,-4.75,h(-4.75,6),6,1.13,q.loft>=3);
      if(q.loft>=2){
        k.tree(m,-12.8,h(-12.8,1),1,1.03,'#697f75');
        for(let j=0;j<6;j++)m.pole([-13,h(-12,1)+.25,1+j*.12],[-12,h(-12,1)+.55,1.2+j*.1],.022,'#eadbbd',4);
        const y=h(9,-9);m.material=2;m.tube(9,y,-9,.34,.27,1.57,'#926d50',7);
        m.tube(9,y+1.55,-9,.45,.80,.36,'#d1a975',10);m.material=0;
      }
    }
  }
  function tide(t){return .5+.5*Math.sin(t*1.67);}
  function actors(scene,q,t,epoch,k){
    if(!q)return;
    const h=k.height, draw=k.actor;
    if(scene==='coast'&&q.nursery<=1)
      draw(minnow,-12,7,Math.sin(t*.65)*.32+.6,.70,t*2.1,false,'mon',h(-12,7)+.13+tide(t)*.24);
    if(scene==='ranch'&&q.nursery===3)
      draw(minnow,14.7+Math.sin(t*.4)*.29,7.8+Math.cos(t*.4)*.22,t*.4+.3,.76,t*2.3,false,'mon',h(14.7,7.8)+.2);
    if(scene==='forest'&&q.loft>0&&q.loft<3){
      const f=q.loft===1?0:Math.min(1,epoch/7);
      const x=-4-8*f,z=6-5*f;
      draw(moth,x,z,f<1?-2.2:.42,.55,t*4,true,'mon',h(x,z)+1.03+.18*Math.sin(t*3.3));
      if(q.loft===2)draw(sentinel,9,-9,-.15,1.04,t*.81,false,'mon',h(9,-9)+1.73);
    }
    if(scene==='ranch'&&q.loft===4)draw(moth,-4.46,14.8,.35,.53,t*3,true,'mon',h(-5,15)+3.48+.13*Math.sin(t*2));
  }
  return {sites,staticArt,actors,tide};
})();
