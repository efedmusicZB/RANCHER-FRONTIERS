// Helm UI for the same planet shown in the journal's chart.
const Voyage=(()=>{
  const ports=Object.entries(Mischara.ports).map(([id,p])=>({id,label:p.mark,position:Planet.dock(p.chart)}));
  const byId=Object.fromEntries(ports.map(port=>[port.id,port]));
  let host,canvas,trip,callbacks,select,helm,dockButton,salvageButton,breaker,life;
  let legs=[],angle=[0,0],finger=null,lastDraw=0,lastSaved=0,time=0;
  const awake=()=>!!host&&!host.hidden;
  function signpost(region){
    const p=Mischara.ports[region].chart;
    return Planet.dock([Planet.wrap(p[0]+6),p[1]]);
  }
  function reset(){finger=null;angle=[0,0];}
  function plot(id){
    const berth=byId[id];
    if(!trip||!berth)return;
    const route=Planet.course(trip.voyage.position,berth.position);
    if(!route.length)return callbacks.note('The tide chart could not find open water from here. Steer back into the channel.');
    legs=route;trip.voyage.target=id;select.value=id;lastDraw=0;callbacks.save();
  }
  function manual(x,y){reset();angle=[x,y];stopCourse();}
  function stopCourse(){
    if(!trip?.voyage.target)return;
    trip.voyage.target=null;legs=[];select.value='';callbacks.save();
  }
  function show(s,handlers){
    host=document.querySelector('#voyage-host');
    host.hidden=false;trip=s.trip;callbacks=handlers;lastDraw=lastSaved=time=0;legs=[];reset();
    host.innerHTML='<canvas class="sea-globe" width="400" height="280" aria-label="Navigable ocean and moving Windlass"></canvas>'+
      '<header class="sea-ledger"><div><small>THE WINDLASS</small><strong id="sea-fix"></strong></div><span id="sea-life"></span>'+
      '<button type="button" data-sea="chart">Globe</button><button type="button" data-sea="menu">Menu</button></header>'+
      '<div class="sea-plot"><label for="sea-course">Plot course</label><select id="sea-course"><option value="">Choose a landing</option></select></div>'+
      '<div class="sea-helm" aria-label="Manual helm"><button type="button" data-x="0" data-y="1" aria-label="Steer north">↑</button>'+
      '<button type="button" data-x="-1" data-y="0" aria-label="Steer west">←</button>'+
      '<button type="button" data-x="0" data-y="-1" aria-label="Steer south">↓</button>'+
      '<button type="button" data-x="1" data-y="0" aria-label="Steer east">→</button></div>'+
      '<div class="sea-dock"><button type="button" data-sea="salvage" hidden>Recover lost mail</button><button type="button" data-sea="land" disabled>Approach a landing</button></div>'+
      '<p class="sea-tip" role="status"></p>';
    canvas=host.querySelector('canvas');helm=host.querySelector('.sea-helm');select=host.querySelector('select');
    dockButton=host.querySelector('[data-sea="land"]');salvageButton=host.querySelector('[data-sea="salvage"]');
    breaker=host.querySelector('.sea-tip');life=host.querySelector('#sea-life');
    for(const p of ports){const option=document.createElement('option');option.value=p.id;option.textContent=Mischara.ports[p.id].name;select.append(option);}
    select.onchange=()=>select.value?plot(select.value):stopCourse();
    host.querySelector('[data-sea="chart"]').onclick=callbacks.atlas;
    host.querySelector('[data-sea="menu"]').onclick=callbacks.menu;
    dockButton.onclick=()=>{const here=closest();if(here)callbacks.land(here.id);};
    salvageButton.onclick=()=>{if(mailInReach())callbacks.salvage();};
    for(const button of helm.querySelectorAll('button')){
      const x=Number(button.dataset.x),y=Number(button.dataset.y);
      button.onpointerdown=e=>{e.preventDefault();manual(x,y);finger=e.pointerId;button.setPointerCapture(e.pointerId);};
      button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{if(e.pointerId===finger)reset();};
      button.onclick=e=>{if(e.detail===0&&!finger){manual(x,y);setTimeout(reset,150);}};
    }
    if(trip.voyage.target)plot(trip.voyage.target);
    paint();
  }
  function closest(){
    if(!trip?.voyage)return null;
    return ports.find(port=>Planet.distance(trip.voyage.position,port.position)<.067)||null;
  }
  function mailInReach(){
    return !callbacks?.hasMail()&&Planet.distance(trip.voyage.position,signpost(trip.region))<.053;
  }
  function paint(){
    if(!awake()||!trip?.voyage)return;
    const {position,target}=trip.voyage;
    const scale=Math.min(1,390/Math.max(host.clientWidth,host.clientHeight,1));
    const width=Math.max(180,Math.round(host.clientWidth*scale)),height=Math.max(140,Math.round(host.clientHeight*scale));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const [lon,lat]=Planet.coord(position),here=closest();
    host.querySelector('#sea-fix').textContent=Math.abs(Math.round(lat))+'° '+(lat<0?'S':'N')+' · '+Math.abs(Math.round(lon))+'° '+(lon<0?'W':'E');
    life.textContent=trip.life+' LIFE';
    dockButton.disabled=!here;
    dockButton.textContent=here?'Land at '+Mischara.ports[here.id].name:'Approach a landing';
    salvageButton.hidden=!mailInReach();
    breaker.textContent=target?'Following plotted course · steer to take over':'Steer with arrows or plot a course. Land when the ship is close.';
    const signal=callbacks.hasMail()?[]:[{position:signpost(trip.region),label:'Lost mail',color:'#ffd78f'}];
    const ships=[{position:Planet.dock([Planet.wrap(lon+13+Math.sin(time*.32)*6),Mischara.ports[trip.region].chart[1]]),label:'Packet boat',color:'#efaf83'}];
    const pod={position:Planet.dock([Planet.wrap(lon-12+Math.sin(time*.45)*3),Mischara.ports[trip.region].chart[1]]),
      label:'Seal pod',color:'#c1e5d6'};
    Planet.view(canvas,position,{zoom:3.15,ports,focus:target,ship:position,path:legs,signals:[...signal,...ships,pod]});
  }
  function tick(dt,{x=0,z=0,now,active}){
    if(!awake()||!trip?.voyage||!active)return;
    time+=dt;
    x+=angle[0];z+=angle[1];
    let p=trip.voyage.position,next=p;
    if(x||z){
      stopCourse();
      next=Planet.steer(p,x,z,dt*.48);
      if(next===p)next=x&&z?Planet.steer(p,x,0,dt*.48):p;
    }else if(legs.length){
      next=Planet.toward(p,legs[0],dt*.60);
      if(next===legs[0]){
        legs.shift();
        if(!legs.length)stopCourse();
      }
    }
    trip.voyage.position=next;
    if(now-lastDraw>65||!lastDraw){paint();lastDraw=now;}
    if(next!==p&&now-lastSaved>1400){callbacks.save();lastSaved=now;}
  }
  function hide(){
    if(host){host.hidden=true;host.replaceChildren();}
    reset();trip=null;legs=[];
  }
  function chart(canvas,{current,unlocked=[],onChoose}={}){
    const position=byId[current]?.position||byId.coast.position;
    let [lon,lat]=Planet.coord(position);
    let hit,drag;
    function draw(){
      hit=Planet.view(canvas,Planet.point(lon,lat),{ports:ports.map(port=>({...port,
        color:unlocked.includes(port.id)?'#ffd890':'#f7f5d1'})),focus:current});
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
  return {show,hide,tick,reset,chart,plot,closest,mailInReach};
})();
