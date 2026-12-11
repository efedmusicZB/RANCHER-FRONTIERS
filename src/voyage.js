// Helm UI for the same planet shown in the journal's chart.
const Voyage=(()=>{
  const entries=Object.entries(Mischara.docks).map(([id,d])=>({id,label:d.mark,position:Planet.dock(d.chart)}));
  const byId=Object.fromEntries(entries.map(port=>[port.id,port]));
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  let host,canvas,deckCanvas,state,trip,callbacks,select,helm,dockButton,salvageButton,breaker,life,mate,fix;
  let legs=[],angle=[0,0],finger=null,lastDraw=0,lastSaved=0,time=0,speed=0,flow=0,moored=null,departing=null;
  let view3D=false,readout=0,available=[],steering=false;
  const paces={drift:.024,cruise:.052,passage:.16};
  const awake=()=>!!host&&!host.hidden;
  function signpost(id){
    const p=byId[id].position;
    const [lon,lat]=Planet.coord(p);
    return Planet.dock([Planet.wrap(lon+6),lat,90]);
  }
  function reset(){finger=null;angle=[0,0];}
  function plot(id){
    const berth=byId[id];
    if(!trip||!berth||!Career.knownDock(state,id))return;
    if(Planet.distance(trip.voyage.position,berth.position)<.036){moor(berth);paint();return;}
    const route=Planet.course(trip.voyage.position,berth.position);
    if(!route.length)return callbacks.note('The tide chart could not find a sea lane. Try steering farther offshore.');
    departing=closest()?.id||null;moored=null;
    legs=route;trip.voyage.target=id;select.value=id;lastDraw=0;callbacks.save();
  }
  function stopCourse(){
    legs=[];
    if(!trip?.voyage.target)return;
    trip.voyage.target=null;select.value='';callbacks.save();
  }
  function manual(x,y){reset();angle=[x,y];takeHelm();}
  function takeHelm(){
    if(moored){departing=moored;moored=null;}
    stopCourse();
  }
  function fastTravel(id){
    if(!trip)return;
    Career.fastDock(state,id);legs=[];select.value='';speed=0;
    moored=id;departing=null;paint();callbacks.save();
  }
  function show(s,handlers){
    host=document.querySelector('#voyage-host');host.hidden=false;
    state=s;trip=s.trip;callbacks=handlers;lastDraw=lastSaved=readout=time=speed=flow=0;legs=[];moored=null;
    reset();available=entries.filter(entry=>Career.knownDock(s,entry.id));
    steering=false;
    host.innerHTML='<div class="sea-picture"></div>'+
      '<header class="sea-ledger"><div><small id="sea-fix"></small><strong id="sea-course-state"></strong></div><span id="sea-life"></span>'+
      '<button type="button" data-sea="chart">Globe</button><button type="button" data-sea="menu">Menu</button></header>'+
      '<div class="sea-plot"><label for="sea-course">Course</label><select id="sea-course"><option value="">Manual helm</option></select><select id="sea-pace" aria-label="Sailing pace"><option value="drift">Drift</option><option value="cruise">Cruise</option><option value="passage">Passage</option></select></div>'+
      '<div class="sea-helm" aria-label="Manual helm"><button type="button" data-x="0" data-y="1" aria-label="Sail ahead">↑</button>'+
      '<button type="button" data-x="-1" data-y="0" aria-label="Turn to port">←</button>'+
      '<button type="button" data-x="0" data-y="-1" aria-label="Back astern">↓</button>'+
      '<button type="button" data-x="1" data-y="0" aria-label="Turn to starboard">→</button></div>'+
      '<div class="sea-dock"><button type="button" data-sea="salvage" hidden>Recover lost mail</button><button type="button" data-sea="land" disabled>Approach a dock</button></div>'+
      '<p class="sea-tip" role="status"></p>';
    const picture=host.querySelector('.sea-picture');
    if(!deckCanvas)deckCanvas=document.createElement('canvas');
    deckCanvas.className='sea-globe';
    deckCanvas.setAttribute('aria-label','The Windlass sailing in three dimensions');
    canvas=document.createElement('canvas');canvas.className='sea-globe';canvas.width=360;canvas.height=280;
    canvas.setAttribute('aria-label','Navigable ocean chart');
    picture.append(deckCanvas,canvas);SeaView.init(deckCanvas);chooseView();
    helm=host.querySelector('.sea-helm');select=host.querySelector('select');
    dockButton=host.querySelector('[data-sea="land"]');salvageButton=host.querySelector('[data-sea="salvage"]');
    breaker=host.querySelector('.sea-tip');life=host.querySelector('#sea-life');mate=host.querySelector('#sea-course-state');
    fix=host.querySelector('#sea-fix');
    for(const p of available){
      const option=document.createElement('option');option.value=p.id;option.textContent=Mischara.docks[p.id].name;select.append(option);
    }
    select.onchange=()=>select.value?plot(select.value):stopCourse();
    const pace=host.querySelector('#sea-pace');pace.value=callbacks.pace();
    pace.onchange=()=>callbacks.setPace(pace.value);
    host.querySelector('[data-sea="chart"]').onclick=callbacks.atlas;
    host.querySelector('[data-sea="menu"]').onclick=callbacks.menu;
    dockButton.onclick=disembark;
    salvageButton.onclick=()=>{if(mailInReach())callbacks.salvage();};
    for(const button of helm.querySelectorAll('button')){
      const x=Number(button.dataset.x),y=Number(button.dataset.y);
      button.onpointerdown=e=>{e.preventDefault();manual(x,y);finger=e.pointerId;button.setPointerCapture(e.pointerId);};
      button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{if(e.pointerId===finger)reset();};
      button.onclick=e=>{if(e.detail===0&&!finger){manual(x,y);setTimeout(reset,150);}};
    }
    departing=closest()?.id||null;
    if(trip.voyage.target)plot(trip.voyage.target);
    paint();
  }
  function closest(){
    if(!trip?.voyage)return null;
    let near=null,best=.063;
    for(const berth of available){
      const gap=Planet.distance(trip.voyage.position,berth.position);
      if(gap<best){near=berth;best=gap;}
    }
    return near;
  }
  function disembark(){
    if(!awake()||dockButton.disabled)return;
    const here=closest();if(here)callbacks.land(here.id);else callbacks.beach();
  }
  function mailInReach(){
    return !callbacks?.hasMail()&&Planet.distance(trip.voyage.position,signpost(trip.landing))<.035;
  }
  function chooseView(){
    view3D=SeaView.available();host.dataset.renderer=view3D?'webgl':'chart';
    deckCanvas.hidden=!view3D;canvas.hidden=view3D;
  }
  function traffic(position){
    const [lon,lat]=Planet.coord(position),anchor=byId[trip.landing].position;
    const approach=available.filter(p=>Planet.distance(position,p.position)<.30);
    const boat=Planet.steered(anchor,Math.cos(time*.23),Math.sin(time*.23),.10);
    const mail=callbacks.hasMail()?null:signpost(trip.landing);
    return {port:approach.sort((a,b)=>Planet.distance(a.position,position)-Planet.distance(b.position,position))[0],
      flotsam:mail&&Planet.distance(position,mail)<.29?mail:null,
      visitors:Planet.sea(boat)?[{position:boat,yaw:lon*.1+lat*.1+time*.19}]:[]};
  }
  function say(element,text){if(element.textContent!==text)element.textContent=text;}
  function paint(){
    if(!awake()||!trip?.voyage)return;
    const {position,target,heading}=trip.voyage;
    const [lon,lat]=Planet.coord(position),here=closest(),local=traffic(position);
    let mood;
    if(view3D!==SeaView.available())chooseView();
    if(view3D){
      mood=SeaView.render({position,heading,partner:state.mon,time,speed,flow,quality:callbacks.quality(),...local});
    }else{
      Planet.view(canvas,position,{zoom:3.15,ports:available,focus:target,ship:position,path:legs,
        signals:local.flotsam?[{position:local.flotsam,label:'Mail'}]:[]});
    }
    if(time-readout>.095||readout===0){
      readout=time;
      say(fix,Math.abs(Math.round(lat))+'° '+(lat<0?'S':'N')+' · '+Math.abs(Math.round(lon))+'° '+(lon<0?'W':'E'));
      say(life,trip.life+' LIFE');
      const beach=!here&&Planet.height(lon,lat)>-6&&Overland.shore(position,true,2.5);
      dockButton.disabled=!here&&!beach;say(dockButton,here?'Land at '+Mischara.docks[here.id].name:beach?'Land on this beach':'Approach a coast');
      salvageButton.hidden=!mailInReach();
      say(mate,moored?'Moored at '+Mischara.docks[moored].name:target?'Course to '+Mischara.docks[target].name:'The Windlass');
      const note=moored?'Gangway ready. Steer to cast off again.':target?'Steer to take over.':salvageButton.hidden&&local.flotsam?'Mail pennant nearby. Approach to recover it.':'↑ Ahead · ← → Turn · ↓ Astern';
      say(breaker,(mood?state.mon.name+' is '+mood+'. ':'')+note);
    }
  }
  function moor(berth){
    trip.voyage.position=berth.position;trip.voyage.target=null;legs=[];select.value='';
    moored=berth.id;departing=null;speed=0;readout=0;callbacks.save();
  }
  function headToward(from,to){
    const {east,north}=Planet.basis(from);
    return Math.atan2(dot(to,east),dot(to,north));
  }
  function tick(dt,{x=0,z=0,now,active}){
    if(!awake()||!trip?.voyage||!active)return;
    time+=dt;
    x+=angle[0];z+=angle[1];
    if(moored&&!steering&&(x||z))takeHelm();
    steering=!!(x||z);
    const {voyage}=trip,p=voyage.position;
    let next=p,heading=voyage.heading;
    const pace=paces[callbacks.pace()]||paces.cruise;
    if((x||z)&&!moored){
      stopCourse();
      heading+=Math.max(-1,Math.min(1,x))*dt*1.62;
      const throttle=z<0?-.48:z>0?1:.62;
      speed+=(pace*throttle-speed)*Math.min(1,dt*3.6);
      next=Planet.steer(p,Math.sin(heading),Math.cos(heading),dt*speed);
      if(next===p)speed=0;
    }else if(legs.length){
      speed=Math.min(pace*1.18,Math.max(0,speed)+dt*pace*1.9);
      const targetHeading=headToward(p,legs[0]);
      heading+=Math.atan2(Math.sin(targetHeading-heading),Math.cos(targetHeading-heading))*Math.min(1,dt*4.5);
      next=Planet.toward(p,legs[0],dt*speed);
      if(next===legs[0])legs.shift();
    }else speed=0;
    voyage.heading=Math.atan2(Math.sin(heading),Math.cos(heading));voyage.position=next;
    if(next!==p)flow=(flow+Planet.distance(p,next)*68)%1600;
    if(departing&&Planet.distance(next,byId[departing].position)>.085)departing=null;
    const here=closest();
    if(here&&here.id!==departing&&(!voyage.target||voyage.target===here.id)&&!moored&&
        (Planet.distance(next,here.position)<.036||voyage.target===here.id&&!legs.length))moor(here);
    const interval=view3D?(callbacks.quality()==='low'?44:31):68;
    if(now-lastDraw>interval||!lastDraw){paint();lastDraw=now;}
    if((next!==p||steering)&&now-lastSaved>1400){callbacks.save();lastSaved=now;}
  }
  function hide(){
    if(host){host.hidden=true;host.replaceChildren();}
    reset();trip=null;legs=[];
  }
  function chart(canvas,{current,unlocked=[],berths=[],ship=null,walker=null,home,privateOpen=false,onChoose}={}){
    const position=walker||ship||byId[current]?.position||byId.coast.position;
    const ports=entries.filter(entry=>!Mischara.docks[entry.id].private||privateOpen);
    let [lon,lat]=Planet.coord(position);
    let hit,drag;
    function draw(){
      hit=Planet.view(canvas,Planet.point(lon,lat),{ports:ports.map(port=>({...port,
        color:port.id===home?'#ffd175':berths.includes(port.id)?'#a9efd2':unlocked.includes(port.id)?'#fff2c7':'#c0c8bd'})),focus:current,ship,signals:walker?[{position:walker,label:'You',color:'#ffd276'}]:[],globe:true});
    }
    function rotate(dx,dy){lon=Planet.wrap(lon+dx);lat=Math.max(-85,Math.min(85,lat+dy));draw();}
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary)return;drag={x:e.clientX,y:e.clientY,total:0,id:e.pointerId};canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      drag.total+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;
      rotate(-dx*.64,dy*.64);
    });
    canvas.addEventListener('pointerup',e=>{
      if(drag?.id!==e.pointerId)return;
      const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.x)*canvas.width/rect.width,y=(e.clientY-rect.y)*canvas.height/rect.height;
      if(drag.total<7&&onChoose){
        const closest=ports.map(p=>[p,hit(p.position)]).filter(([,p])=>p)
          .map(([p,q])=>[p.id,Math.hypot(q[0]-x,q[1]-y)]).sort((a,b)=>a[1]-b[1])[0];
        if(closest&&closest[1]<19)onChoose(closest[0]);
      }
      drag=null;
    });
    canvas.addEventListener('pointercancel',()=>drag=null);
    canvas.addEventListener('keydown',e=>{
      const steer={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,15],ArrowDown:[0,-15]}[e.key];
      if(steer){e.preventDefault();e.stopPropagation();rotate(...steer);}
    });
    draw();return rotate;
  }
  return {show,hide,tick,reset,chart,plot,fastTravel,closest,mailInReach,disembark};
})();
