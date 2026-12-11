/* Schematic coordinates are latitude/longitude so a rotating globe can reuse the atlas. */
const Mischara=(()=>{
  const ports={
    coast:{name:'Brinewake Quay',land:'Saltwake Isles',water:'Ferry coast',lon:-31,lat:-9,mark:'BQ',
      open:()=>true,home:()=>true,rumor:'The Windlass keeps its first berth here.'},
    forest:{name:'Fernwake Reach',land:'Brambleward',water:'Fernwake Wetlands',lon:-5,lat:-13,mark:'FR',
      open:s=>s.flags.boss,home:s=>s.flags.forest,rumor:'Calm Brinewake’s guardian to reopen the ferry.',deed:'Free the reed spring.'},
    amber:{name:'Amberwilds',land:'Brambleward',water:'Autumn watershed',lon:16,lat:-27,mark:'AW',
      open:s=>s.flags.forest,home:s=>s.amber===2,rumor:'Trace the signal line into Fernwake.',deed:'Find the Napybara tracks and help Mira restore the meadow crossing.'},
    basin:{name:'Kilnstep Basin',land:'Brambleward',water:'Glassfire Basin',lon:30,lat:-6,mark:'KB',
      open:s=>s.flags.forest,home:s=>!!s.surveys.basin,rumor:'Trace the signal line into Fernwake.',deed:'Restore the lower canal.'},
    ridge:{name:'Rimeglass Pass',land:'Winterfold',water:'Frostbound Highlands',lon:43,lat:24,mark:'RP',
      open:s=>!!s.surveys.basin,home:s=>!!s.surveys.ridge,rumor:'Restore the canal at Kilnstep.',deed:'Guide the two sleds safely through the pass.'},
    market:{name:'Bellmarket Sound',land:'Lantern Keys',water:'Tournament port',lon:-11,lat:30,mark:'BS',
      open:s=>!!s.surveys.ridge,home:s=>!!s.surveys.market,rumor:'Reopen the Rimeglass convoy line.',deed:'Settle the charter hearing.'}
  };
  const crossings=[['coast','forest'],['forest','amber'],['forest','basin'],['basin','ridge'],['ridge','market']];
  const critters={
    minnow:{name:'Minnow',kind:'Wrack pup',biome:'Saltwake Isles',look:'Tide pool',favorite:'She rolls over and offers a salt-spotted flipper.',ready:s=>s.projects.nursery===3,
      art:{family:'Minnow',form:'Tide pool pup',body:'seal',feature:'whisker',color:'#8cabb0',accent:'#e6a36c',rig:'fin'}},
    wick:{name:'Wick',kind:'Lamploom',biome:'Fernwake Wetlands',look:'Reed dusk',favorite:'She takes your shadow for a lantern and lands on your wrist.',ready:s=>s.projects.loft===4,
      art:{family:'Wick',form:'Reed dusk Lamploom',body:'moth',feature:'eyespot',color:'#6d7861',accent:'#eabb6d',rig:'wing'}},
    button:{name:'Button',kind:'Lamploom',biome:'Amberwilds',look:'Copperleaf',favorite:'He walks around your thumb three times, then settles in the warmest crease.',ready:s=>s.buttonFriend,
      art:{family:'Button',form:'Copperleaf Lamploom',body:'moth',feature:'eyespot',color:'#a25f43',accent:'#e5aa5c',rig:'wing'}}
  };
  function drawAtlas(canvas,hasPassage,current){
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const {width:w,height:h}=canvas,r=h*.443,cx=w/2,cy=h/2,rad=Math.PI/180;
    const project=(lon,lat)=>{
      const a=(lon-4)*rad,b=lat*rad;
      return [cx+r*Math.sin(a)*Math.cos(b),cy-r*Math.sin(b)];
    };
    const trace=points=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));};
    const disk=(x,y,radius)=>{ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);};
    const land=[
      [[-56,-2],[-47,6],[-29,3],[-23,-1],[-22,-18],[-33,-22],[-45,-16],[-50,-9]],
      [[-20,-5],[-6,3],[11,10],[35,6],[49,-4],[53,-14],[36,-20],[32,-31],[13,-40],[-3,-38],[-13,-25]],
      [[23,16],[26,28],[38,42],[61,45],[73,38],[65,20],[52,14],[39,15]],
      [[-35,26],[-25,35],[-18,44],[-7,42],[4,33],[-3,25],[-17,22]],
      [[-28,49],[-23,57],[-5,60],[4,52],[-10,46]]
    ];
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle='#213e46';disk(cx,cy,r+4);ctx.fill();
    ctx.fillStyle='#386675';disk(cx,cy,r);ctx.fill();
    ctx.save();ctx.clip();
    ctx.strokeStyle='#d4dfc33b';ctx.lineWidth=1;
    for(const lat of [-60,-40,-20,0,20,40,60]){
      trace(Array.from({length:31},(_,i)=>project(-86+i*6,lat)));ctx.stroke();
    }
    for(const lon of [-60,-40,-20,0,20,40,60]){
      trace(Array.from({length:31},(_,i)=>project(lon,-90+i*6)));ctx.stroke();
    }
    land.forEach((outline,i)=>{
      trace(outline.map(([lon,lat])=>project(lon,lat)));ctx.closePath();
      ctx.fillStyle=['#a0b482','#c6a875','#bdcfca','#b2b68a','#9daa86'][i];ctx.fill();
      ctx.strokeStyle='#233d4566';ctx.lineWidth=2;ctx.stroke();
    });
    for(const [start,end] of crossings){
      const a=ports[start],b=ports[end],open=hasPassage(end);
      trace([project(a.lon,a.lat),project(b.lon,b.lat)]);
      ctx.strokeStyle=open?'#fff1bc':'#536856';ctx.lineWidth=open?2:1.5;ctx.setLineDash([4,4]);ctx.stroke();
    }
    ctx.setLineDash([]);
    for(const [id,port] of Object.entries(ports)){
      const [x,y]=project(port.lon,port.lat);
      disk(x,y,id===current?7:4);ctx.fillStyle=id===current?'#ffc274':hasPassage(id)?'#fff3cb':'#607162';ctx.fill();
      ctx.fillStyle='#22393c';ctx.font='bold 12px system-ui';ctx.fillText(port.mark,x+8,y+4);
    }
    ctx.restore();
  }
  return {ports,crossings,critters,drawAtlas};
})();
if(typeof module==='object'&&module.exports)module.exports=Mischara;
