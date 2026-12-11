// Story, station interactions and device routing for the Windlass.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const A = (label,run,detail) => ({label,run,detail});
  let touch=window.matchMedia('(pointer: coarse)').matches;
  document.documentElement.classList.toggle('touch-ui',touch);
  TouchTravel.viewport();
  const defaults = {
    music:.38, effects:.65, sensitivity:1, sailPace:'cruise', quality:touch?'balanced':'high',
    bindings:{interact:'KeyE',journal:'KeyJ',jump:'Space',recenter:'KeyC',approach:'KeyW',retreat:'KeyS',slot1:'Digit1',slot2:'Digit2',slot3:'Digit3',slot4:'Digit4'},
    padBindings:{confirm:0,back:1,menu:9,jump:2,recenter:3,slot1:0,slot2:2,slot3:3,slot4:1}
  };
  let settings = structuredClone(defaults);
  try {
    const saved = JSON.parse(localStorage.getItem('windlass.settings.1') || '{}');
    settings = {...defaults,...saved,bindings:{...defaults.bindings,...saved.bindings},padBindings:{...defaults.padBindings,...saved.padBindings}};
  } catch {}
  let state, mode='title', pageBack, preview=null, fightKind='', battleFrom='', noticeTimer;
  let currentSave=null, pose=null, near=null, aimId='', device=touch?'touch':'keyboard', sceneSeconds=0, withoutStorage=false;
  let visitId='',lastTrail='',trailTime=0,resetFinger=()=>{},raf=0,lastPaint=0,graphicsLost=false;
  let lastTime=0, lastHUD=0, jump=false, recenter=false, lookX=0, lookY=0, drag=null, padLast=[];
  const held = new Set();
  const locations={ranch:'The Windlass',guest:'Guest ranch',overland:'Mischara trails',...Object.fromEntries(Object.entries(Mischara.docks).map(([id,r])=>[id,r.name]))};
  const homePages={training:'training',rest:'rest',shop:'shop',archive:'archive'};
  const hints={training:'Pick a weekly drill',rest:'Food, care and bunks',shop:'Supplies and equipment',archive:'Meet the families',shrine:'Inscriptions and partners',map:'Plan an expedition',rival:'Kit and her sparring partner',tournament:'Rank trials and prize purse',crew:'Talk with the crew',return:'Close this expedition',clue:'Follow the sound',boss:'Harbor bell',wild:'Optional encounter'};
  const padNames=['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3','↑','↓','←','→','Guide'];
  function prompt(action,padAction=action){
    if(device==='gamepad')return padNames[settings.padBindings[padAction]] || padAction;
    if(device==='touch')return action.startsWith('slot')?action.slice(4):'Visit';
    return (settings.bindings[action]||action).replace(/^Key|^Digit/,'').replace('Arrow','');
  }
  const exploration=()=>Object.hasOwn(locations,mode);
  const modal=()=>!$('#pane-wrap').hidden;
  const groundMode=()=>state.trip?.overland?'overland':state.trip?.guest?'guest':state.trip?.landing||state.region;
  const flag=k=>Boolean(state?.flags?.[k]);
  function toast(text) {
    clearTimeout(noticeTimer); $('#notice').textContent=text || ''; $('#notice').classList.toggle('visible',!!text);
    noticeTimer=setTimeout(()=>$('#notice').classList.remove('visible'),4200);
  }
  function guard(fn) {
    try { return fn(); } catch(e) {toast(e.message || String(e)); console.error(e); }
  }
  function storageFailure() {withoutStorage=true;$('#storage').hidden=false;}
  const trailKey=()=>state?.debug?'windlass.place.sandbox.1':'windlass.place.career.1';
  const trailStamp=()=>[state.mon.id,state.region,state.week,state.trip?.id||0,state.trip?groundMode():'home'].join('/')+(!state.trip&&state.homestead.home?'/cove':'');
  function storeTrail(){
    if(!state?.mon||!exploration()||mode!==(state.trip?groundMode():'ranch'))return;
    if(mode==='overland'){
      const p=World.position(),key=[p.x,p.z,p.yaw,state.trip.id].join('/');
      if(lastTrail!==key){syncWalk();save();lastTrail=key;}
      return;
    }
    const p=World.position(),text=JSON.stringify({stamp:trailStamp(),x:+p.x.toFixed(2),z:+p.z.toFixed(2),yaw:+p.yaw.toFixed(3)});
    if(lastTrail===text)return;
    try{localStorage.setItem(trailKey(),text);lastTrail=text;}catch{storageFailure();}
  }
  function readTrail(){
    if(state.trip?.overland)return state.trip.overland;
    try{
      const p=JSON.parse(localStorage.getItem(trailKey()));
      if(p?.stamp===trailStamp()&&[p.x,p.z,p.yaw].every(Number.isFinite)&&Math.abs(p.x)<=78&&p.z>=-69&&p.z<=42)return p;
    }catch{}
    return null;
  }
  function stopTravel(){Voyage.reset();visitId='';resetFinger();World.stopWalking();$('#trail-pin').hidden=true;}
  function save() {
    if(!state)return;
    try {const success=Career.save(state); if(success===false) storageFailure();}
    catch {storageFailure();}
    if(!state.debug) currentSave=state;
    hud();return !withoutStorage;
  }
  function prepareUpdate(){
    if(mode==='title')return !withoutStorage;
    if(mode!=='ranch'||!state)return false;
    storeTrail();
    if(save())return true;
    toast('Export a backup from Save & transfer before restarting.');
    return false;
  }
  function applySettings() {
    GameAudio.volume(settings.music,settings.effects);
    try{localStorage.setItem('windlass.settings.1',JSON.stringify(settings));}catch{storageFailure();}
    World.setQuality?.(settings.quality);
  }
  function hidePanel(){
    World.endRaisingPerformance?.();
    $('#voyage-host').inert=false;$('#hud').inert=false;$('#pane-wrap').hidden=true;$('#pane').replaceChildren();pageBack=null;held.clear();
  }
  function close(){
    hidePanel();
    if(mode==='battle') Battle.pause(false);
    if(mode==='shrine') { if(state.mon) scene('ranch'); else {title();return;} }
    if(mode==='title'){title();return;}
    if(mode==='ranch'&&!state.mon)return Journal.open('album');
    if(structuredRanch())return ranchDesk();
    $('#world').focus({preventScroll:true});hud();
  }
  function panel({title:heading,eyebrow='',body='',actions=[],back=close,variant='',wide=false}) {
    World.endRaisingPerformance?.();
    held.clear();storeTrail();stopTravel();if(mode==='battle') Battle.pause(true);
    const pane=$('#pane');pane.className=variant || (wide?'wide':'');pageBack=back;
    $('#voyage-host').inert=true;$('#hud').inert=true;$('#pane-wrap').hidden=false;
    pane.innerHTML='<button type="button" class="close-pane" aria-label="Back">×</button><div class="pane-sheet"><p class="pane-kicker">'+esc(eyebrow)+'</p><h2 id="pane-title">'+esc(heading)+'</h2><div class="pane-body">'+body+'</div><div class="actions"></div></div>';
    pane.querySelector('.close-pane').onclick=()=>guard(back);
    const group=pane.querySelector('.actions');
    actions.forEach((action,i)=>{
      const button=document.createElement('button');button.type='button';button.className='action'+(i===0?' primary':'');
      button.innerHTML='<span>'+esc(action.label)+'</span>'+(action.detail?'<small>'+esc(action.detail)+'</small>':'');
      button.disabled=!!action.disabled;button.onclick=()=>{GameAudio.sfx('menu');guard(action.run);};group.append(button);
    });
    pane.scrollTop=0;pane.querySelector(".pane-sheet").scrollTop=0;(group.querySelector('button:not(:disabled)') || pane.querySelector('button')).focus({preventScroll:true});
    $('#marks').replaceChildren();
  }
  function renderState() {
    return {privateOpen:state?.homestead?.cove,partner:mode==='shrine'?preview:state?.mon,region:state?.region||'coast',cleared:flag('boss'),surveys:state?.surveys,homestead:state?.trip?{...state.homestead,home:mode==='guest'&&state.trip.landing==='cove'}:state?.homestead,projects:state?.projects,atlasSeed:state?.atlasSeed,amber:state?.amber,buttonFriend:state?.buttonFriend,critter:Mischara.critters[state?.activeCritter]?.art,quality:settings.quality,touch,battle:mode==='battle'?Battle.view():null};
  }
  function scene(name,where=null){
    hidePanel();clearTimeout(noticeTimer);$('#notice').classList.remove('visible');Title.hide();mode=name;near=null;aimId='';sceneSeconds=0;$('#interaction').replaceChildren();$('#marks').replaceChildren();
    stopTravel();$('#game').dataset.scene=name;
    if(name==='sea')Voyage.show(state,{save,land:dest=>guard(()=>landfall(dest)),atlas:()=>Journal.open('atlas'),
      menu:pauseExplore,note:toast,quality:()=>settings.quality,pace:()=>settings.sailPace,
      setPace:value=>{settings.sailPace=value;applySettings();},beach:()=>{Career.beach(state);openTrail();},hasMail:()=>state.flotsam.includes(state.region),
      salvage:()=>{toast(Career.salvage(state));save();GameAudio.sfx('discovery');}});
    else{Voyage.hide();World.scene(name==='guest'?'ranch':name,renderState());if(where)World.restore(where);}
    GameAudio.scene(name==='sea'?'coast':name==='guest'?'ranch':name);$('#hud').hidden=!exploration();$('#battle-host').hidden=name!=='battle';hud();
  }
  function resume(next){
    state=next;
    if(!state.mon) return shrine();
    scene(state.trip?.voyage?'sea':state.trip?groundMode():'ranch',readTrail());
    if(mode==='ranch'&&Homesteads.mealDue(state)&&!state.debug){state.roaming=false;return morning();}
    if(structuredRanch())return ranchDesk();
    toast('Week '+state.week+' · '+state.mon.name+' is with you.');
  }
  function replaceState(next){state=next;try{localStorage.removeItem(trailKey());}catch{}lastTrail='';save();resume(next);}
  function title(){
    hidePanel();mode='title';preview=null;
    try{currentSave=Career.load(false)||currentSave;}catch(e){toast(e.message);}
    state=currentSave || Career.newGame();
    scene('title');
    Title.show($('#title-host'),{hasSave:!!currentSave,resume:()=>resume(currentSave),
      newGame:()=>currentSave?panel({eyebrow:'Harbor register',title:'Start a new career?',body:'<p>Adopting a new partner here replaces the saved career. You can export your current journey first.</p>',actions:[A('Export current career',()=>Journal.open('saves')),A('Start new career',newCareer)],back:title}):newCareer(),
      settings:()=>Journal.open('settings'),importSave:()=>Journal.open('saves'),sandbox:launchSandbox});
  }
  function newCareer(){state=Career.newGame();shrine();}
  function shrine(code=Career.examples[0]){
    if(typeof code!=='string') code=code.code;
    preview=Career.generate(code);scene('shrine');GameAudio.sfx('shrine');
    const examples=Career.examples.slice(0,3).map(c=>typeof c==='string'?c:c.code);
    const draw=()=>{
      const p=preview;
      const choices=examples.map(c=>{const m=Career.generate(c);return '<button class="seed" data-seed="'+esc(c)+'"><b>'+esc(m.family)+'</b><small>'+esc(m.temperament)+'</small></button>';}).join('');
      panel({eyebrow:'The Windlass · Sealer’s Shrine',title:'Who answers your call?',variant:'shrine',
        body:'<p>Three brass seals rest on the rail. Pick one, or inscribe a word of your own.</p><div class="seeds">'+choices+'</div><label class="code-field">Sealer’s inscription<input id="inscription" maxlength="10" spellcheck="false" autocomplete="off" value="'+esc(code)+'" aria-describedby="format"></label><div class="inline-controls"><button id="reveal">Reveal inscription</button><button id="roll">Reroll</button></div><p id="format" class="mini-meta">10 letters or digits · A–Z, 0–9</p><div class="form-msg" id="seed-error" role="status"></div><div class="stamp">'+esc(p.variant || 'Coastal form')+'</div><h3 style="margin:7px 0 0">'+esc(p.form)+' <small style="font:13px var(--sans)"> · '+esc(p.temperament)+'</small></h3><label class="code-field">Partner name<input id="mon-name" maxlength="24" value="'+esc(p.form)+'"></label>',
        actions:[A('Adopt partner',()=>{
          if($('#inscription').value.trim().toUpperCase()!==code){$('#seed-error').textContent='Reveal this inscription before adopting.';return;}
          const returning=state.album.length>0;Career.adopt(state,code,$('#mon-name').value.trim()||p.form);save();scene('ranch');
          if(Homesteads.mealDue(state)){
            const welcome=returning?'Mara sets a place beside the tide charts your predecessors brought home.':'The ferry bell rings twice. A shellback shoulders the gate. “My brother has passengers aboard,” Kit says. “I’ll move it.” Mara sets down the bowls. “Let your partner listen first.”';
            GameAudio.sfx('bell');morning(welcome);return;
          }
          story('A new berth','Mara','Welcome aboard, '+state.mon.name+'. Your predecessors left us the tide charts and the drills. Now we get to find out how you like to travel.');
        },'Together from week '+state.week)],back:()=>{if(state.album?.length){scene('ranch');}else title();}});
      function reveal(raw){
        const next=raw.trim().toUpperCase();
        try{preview=Career.generate(next);code=next;World.scene('shrine',renderState());GameAudio.sfx('shrine');draw();}
        catch(e){$('#seed-error').textContent=e.message;}
      }
      $('#inscription').oninput=e=>{e.target.value=e.target.value.toUpperCase();$('#seed-error').textContent=/^[A-Z0-9]{10}$/.test(e.target.value)?'':'Enter ten letters or digits.';};
      $('#inscription').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();reveal(e.target.value);}};
      $('#reveal').onclick=()=>reveal($('#inscription').value);
      $('#roll').onclick=()=>reveal(Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[n%36]).join(''));
      document.querySelectorAll('[data-seed]').forEach(el=>el.onclick=()=>reveal(el.dataset.seed));
    };draw();
  }
  function objective(){
    if(!state?.mon)return ['Welcome a partner at the Shrine.','shrine'];
    if(mode==='overland'){
      const p=World.position(),e=Overland.district(p.x,p.z),stage=state.trailSurveys?.[e.id]||0;
      return stage===1?['Observe the Wildlife at '+e.data[1]+'.','habitat-'+e.id]:stage===2?['Bring your observation to '+e.data[2]+'.','village-'+e.id]:
        [stage===3?'Follow the shore or visit another settlement.':'Meet '+e.data[2]+' at '+e.data[0]+'.','village-'+e.id];
    }
    if(mode==='guest')return ['Visit the grounds or return to the Windlass.','ship'];
    if(Mischara.docks[mode]?.minor)return state.islandJobs.includes(mode)?
      ['Walk to the lookout or continue sailing.','wild']:['Visit '+Mischara.docks[mode].speaker+' by the shore station.','islandVisit'];
    if(mode==='cove')return ['Visit the beach ranch or return to the Windlass.','return'];
    const school=state.trip&&Homesteads.schools[mode],lesson=state.homestead[mode];
    if(school&&state.trip.dispatch!==1&&(lesson===1||lesson===2))return lesson===1?['Watch with your partner at the '+school.place+'.','witness']:['Answer '+school.keeper+' at the marker or school.','witness'];
    if(Career.regions[mode]?.shore)return Career.canRanch(state,mode)?['Walk the wildlife trail or sail onward.','wild']:
      state.sounded.includes(mode)?['Help the keeper to earn a ranch berth.','shoreKeeper']:['Read the shore marker and meet the keeper.','shoreWatch'];
    if(mode==='amber')return state.amber===0?['Look for tracks at Otterstone shallows.','amberTracks']:
      state.amber===1?['Show Mira where the herd used to cross.','amberCrossing']:
      ['The meadow crossing is open. Visit the roost or return to the landing.',state.buttonFriend?'return':'amberCritter'];
    if(mode==='ranch'&&state.region==='amber')return ['Visit the meadow or board the Windlass.','ship'];
    if(Frontiers.sites[mode]){
      if(!Career.accessible(state,mode))return ['Visit the local keeper or follow the trail.','shoreKeeper'];
      if(state.trip?.convoy)return ['The sleds are waiting. Return to the beacon hut.','clue'];
      if(state.trip?.dispatch===1){const n=Career.dispatchPost(state);return ['Find the courier at '+Frontiers.chart(mode,state.atlasSeed)[n].name+'.','post'+n];}
      if(state.surveys[mode])return ['Walk the outer trail or return to the Windlass.','return'];
      return [{basin:'Help Nera at the water lift.',ridge:'Guide the two sleds from the beacon hut.',market:'Bring the crew’s case to the charter hall.'}[mode],'clue'];
    }
    if(mode==='ranch'&&state.homestead.home)return ['Have tea with Kit, or choose your next outing.','kettle'];
    if(mode==='ranch'&&Frontiers.sites[state.region])return ['Visit the '+Career.regions[state.region].water.toLowerCase()+' or plot your next passage.','map'];
    if(mode==='forest'&&!flag('boss'))return ['Meet the keeper or explore the reed beds.','shoreKeeper'];
    if(mode==='forest')return flag('forest')?['Bring the reed sample home.','return']:['Trace the missing birdsong.','clue'];
    if(flag('boss')) {
      if(state.region==='coast' && mode==='coast')return ['The ferry is running. Return to the Windlass.','return'];
      if(state.region==='coast')return ['Board the ferry for Fernwake Reach.','map'];
      if(!flag('forest'))return ['Explore the reed beds of Fernwake.','map'];
      return state.rank==='E'?['Enter the Tide Cup or sail on to Kilnstep Basin.','tournament']:['The Kilnstep canal is open at the tide chart.','map'];
    }
    if(!flag('echo')) {
      if(mode==='coast')return ['Follow the second note to the overlook.','clue'];
      if(!flag('practice'))return ['Meet Kit at the practice rail.','rival'];
      return ['Take the shore trail to the bell.','map'];
    }
    if(!flag('rematch'))return ['Bring the new Technique to Kit.','rival'];
    return mode==='coast'?['Answer the shellback’s bell charge.','boss']:['Return to Brinewake’s bell slip.','map'];
  }
  function hud(){
    if(!exploration()||!state)return;
    $('#place-kind').textContent=(state.debug?'SANDBOX · ':'')+(mode==='ranch'?'Travelling Ranch · '+locations[state.region]:mode==='guest'?'Regional ranch visit':'Field expedition');
    const home=mode==='ranch',h=state.homestead,m=state.mon;
    $('#route').textContent=home&&!state.roaming?'Ranch desk':'Route book';
    $('#morning').hidden=!home||!m;
    if(home&&m){
      const hungry=h.meal<Homesteads.month(state),tired=m.fatigue>=36;
      $('#morning').classList.toggle('due',hungry||tired);
      $('#morning').textContent='Month '+Homesteads.month(state)+' · '+(tired?'Mara recommends rest':hungry?'Breakfast is served':'Morning rounds');
    }
    $('#place').textContent=mode==='guest'?Mischara.docks[state.trip.landing].name:home?Moorings.names[h.home?'cove':state.region]:locations[mode];$('#week').textContent='Week '+String(state.week).padStart(2,'0');$('#coins').textContent=state.coins+' coins';
    $('#partner-name').textContent=state.mon?.name || 'Open berth';
    $('#partner-condition').textContent=state.mon?state.mon.form+' · '+(state.trip?state.trip.life+'/'+Career.maxLife(state.mon)+' LIFE':Career.condition(state.mon)):'Visit the Shrine';
    $('#objective span').textContent=objective()[0];
    if(mode==='overland'){
      const p=World.position(),e=Overland.district(p.x,p.z),closest=World.stations()[0];
      $('#place-kind').textContent='MISCHARA · ON THE TRAIL';
      $('#place').textContent=closest&&Overland.near(closest,p)<10?closest.name:Mischara.ports[e.id].name;
    }
    $('#world-controls').textContent=device==='touch'?'Tap ground to walk · Drag to look':device==='gamepad'?'Left stick  Walk   ·   Right stick  Look   ·   Confirm  Interact':'WASD  Walk   ·   Drag / ← →  Look   ·   Space  Jump   ·   E  Interact   ·   M  '+(home&&!state.roaming?'Ranch desk':'Route book');
  }
  function visit(site){
    if(!exploration()||modal()||!site)return;
    if(site.id==='companion')return companion();
    const p=World.position();
    if(Math.hypot(site.x-p.x,site.z-p.z)<=1.9){stopTravel();interact(site.id);return;}
    if(World.guide(site.id)){visitId=site.id;toast('Walking to '+site.name);}
    else toast('The way is blocked. Choose a closer point on the trail.');
  }
  const structuredRanch=()=>mode==='ranch'&&state?.mon&&!state.roaming&&!state.debug;
  function beginRoam(){
    if(Homesteads.mealDue(state)&&!state.debug)return morning();
    state.roaming=true;save();scene('ranch');toast('Explore together. Find the Windlass to set sail.');
  }
  function endRoam(){
    if(state.trip)return pickup();
    state.roaming=false;save();scene('ranch');ranchDesk();
  }
  function ranchDesk(){
    const s=state,h=s.homestead,m=s.mon;
    if(!m)return shrine();
    if(Homesteads.mealDue(s)&&!s.debug)return morning();
    const tired=m.fatigue>=36;
    const cards=[['training','Train','Five drills · 1 week'],['rest','Rest, feed & care',tired?'Mara recommends rest':'Bunks & treats'],
      ['calendar','Calendar',s.planned===s.week?'Outing planned today':'Cups and bookings'],['shop','Shop',s.coins+' coins'],['storage','Pack','Use supplies'],['profile','Partner record',m.stage],
      ['rival','Practice with Kit','Free spar'],['atlas','Mischara atlas','Routes and ranch berths']];
    const buttons=cards.map(([id,label,note])=>'<button class="route-card" data-route="'+id+'"><b>'+label+'</b><small>'+esc(note)+'</small></button>').join('');
    panel({eyebrow:Moorings.names[h.home?'cove':s.region]+' · Month '+Homesteads.month(s)+' · Week '+s.week,title:'Ranch desk',variant:'raising-card desk',
      body:'<h3 class="raising-name">'+esc(m.name)+'</h3><p>'+esc(m.form+' · '+Career.condition(m)+' · Fatigue '+m.fatigue+'/100')+'</p>'+
        (tired?'<p class="raising-warning">Mara feels a tremor in those legs. A rest week will ease the strain.</p>':'')+'<div class="route-list">'+buttons+'</div>',
      actions:[A(s.planned===s.week?'Start planned adventure':'Adventure',beginRoam,'Explore the Ranch together'),A('Field journal',()=>Journal.open('journal')),A('Save & transfer',()=>Journal.open('saves')),A('Return to title',()=>{save();title();})],back:ranchDesk});
    World.raisingPerformance?.('idle');
    document.querySelectorAll('[data-route]').forEach(el=>el.onclick=()=>{const id=el.dataset.route;GameAudio.sfx('menu');guard(()=>id==='rival'?rival():Journal.open(id));});
  }
  function activityResult(kind,stat,heading,msg){
    if(!state.mon)return Journal.open('album');
    const next=()=>Homesteads.mealDue(state)&&!state.debug?morning():ranchDesk();
    panel({eyebrow:'Ranch log · Week '+state.week,title:heading,variant:'raising-card activity-result',body:'<p class="jn-result" role="status">'+esc(msg)+'</p>',
      actions:[A('Begin week '+state.week,next,Homesteads.mealDue(state)?'Monthly breakfast':'Ranch desk')],back:next});
    World.raisingPerformance?.(kind,stat);
  }
  function morning(introduction=''){
    const s=state,m=s.mon;if(!m)return shrine();
    const month=Homesteads.month(s),due=Homesteads.mealDue(s);
    const serve=dish=>{
      const msg=Homesteads.breakfast(s,dish);save();GameAudio.sfx('feed');
      panel({eyebrow:m.name+' · Month '+month,title:'The first bowl',variant:'raising-card activity-result',body:'<p>'+esc(msg)+'</p>',
        actions:[A('Begin the week',()=>structuredRanch()?ranchDesk():close(),'Calendar unchanged')],back:close});
      World.raisingPerformance?.('meal');
    };
    const actions=due?Object.entries(Homesteads.monthlyMenu(s)).map(([id,d])=>{
      const effects=[d.fatigue&&'Fatigue −'+d.fatigue,d.stress&&'stress −'+d.stress,d.loyalty&&'loyalty +'+d.loyalty].filter(Boolean);
      const note=[d.price?d.price+' coins':'Crew provisions',...effects,m.temperament===d.favorite?'favorite · extra loyalty':'',id==='regional'?'counts toward birthday adaptation':''].filter(Boolean).join(' · ');
      return {...A(d.label,()=>serve(id),note),disabled:s.coins<d.price};
    }):[A('Bunks & rest',()=>Journal.open('rest')),A('Back to the Ranch',close)];
    panel({eyebrow:'Month '+month+' · Week '+((s.week-1)%4+1)+' of 4 · '+s.coins+' coins',title:due?'Breakfast on the Windlass':'Morning rounds',variant:'raising-card'+(due?' required-meal':''),
      body:(introduction?'<p>'+esc(introduction)+'</p>':'')+'<p>'+esc(due?'Mara rings a spoon against the pot. '+m.name+' finds its place beside you. Choose a bowl for the month.':m.fatigue>=36?'Mara recommends rest. Fatigue '+m.fatigue+'/100.':'This month’s bowls are drying on the rail. Honey pears are a supplementary treat.')+'</p>',actions,back:due?()=>{}:close});
    World.raisingPerformance?.('idle');
  }
  function localPractice(onTrail=false){
    const s=state,t=Homesteads.schools[s.region];if(!t||s.homestead[s.region]!==3)return;
    panel({eyebrow:t.keeper+' · '+t.name,title:t.drill,body:'<p>'+esc(s.mon.name)+' has a place at the local practice. Gain up to '+t.gain+' '+t.stat+', take '+t.cost+' fatigue. '+(onTrail?'Return after practice. The outing adds 7 fatigue and uses one week in total.':'The drill uses one week.')+'</p>',
      actions:[A('Train with '+t.keeper,()=>{const msg=Career.localDrill(s,onTrail);save();if(onTrail)scene('ranch');activityResult('train',t.stat,t.drill,msg);},'1 week'),A(onTrail?'Keep exploring':'Leave the week open',close)]});
  }
  function basket(){
    const s=state,m=s.mon;if(!m)return shrine();
    const h=s.homestead,play=s.week%2===1;
    if(h.visit===s.week)return story('Beside the basket','Pip',m.name+' has fallen asleep on the folded sail. Pip steps around the noisy board.');
    const answer=right=>{
      if(!right)return story('A second look','Pip',play?'Its eyes follow the cork, even while you scratch its chin.':'It leans past the cork toward the shade of your sleeve.');
      h.visit=s.week;m.loyalty=Math.min(100,m.loyalty+2);save();story('A little time together','Pip',play?m.name+' bats the cork straight into my tea. Keep the cork. I’ll change my shirt. Loyalty +2.':m.name+' folds itself against your side. We leave the sail up until the shade moves. Loyalty +2.');
    };
    panel({eyebrow:'Free time · Partner’s basket',title:play?'The cork in the basket':'A square of shade',body:'<p>'+esc(m.name)+(play?' knocks a cork loose, then watches where it rolls.':' lets the cork roll past and lays its cheek on a folded sail.')+'</p>',actions:[A('Roll the cork back',()=>answer(play)),A('Sit beside the sail',()=>answer(!play)),A('Leave quietly',close)]});
  }
  function fieldLesson(id){
    const s=state,h=s.homestead,t=Homesteads.schools[s.region];
    if(!s.trip||!t)return;
    if(id==='seam'){
      if(s.region!=='basin'||h.forest!==3||h.basin!==3||!s.surveys.basin)return;
      panel({eyebrow:'Beyond the shell cleft',title:'Stillwater Beach',body:'<p>The stone opens onto a sheltered inlet. Two cups sit upside down under a skiff. Kit wipes the salt off the small one. “Mine. He kept it all this time.”</p><p>Her brother left a mooring here. Bring the Ranch when this expedition ends, and keep the inlet off the public chart.</p>',actions:[A('Tie our ribbon to the mooring',()=>{h.cove=true;save();GameAudio.sfx('discover');story('A berth of our own','Kit','When we choose to move here, I’ll bring the kettle. Look for our beach on the globe from now on.');}),A('Leave the cups as they are',close)]});return;
    }
    function answer(){
      panel({eyebrow:t.name,title:s.region==='forest'?'At the water’s edge':'At the pressure gate',body:'<p>'+esc(t.sight)+'</p><p>'+esc(t.question)+'</p>',actions:t.choices.map((c,i)=>A(c,()=>{
        const msg=Homesteads.lesson(s,'answer',i);save();
        if(h[s.region]!==3)return panel({eyebrow:t.keeper,title:'Look again',body:'<p>'+esc(msg)+'</p>',actions:[A('Try another approach',answer),A('Keep exploring',close)]});
        GameAudio.sfx('discover');
        panel({eyebrow:t.keeper,title:t.drill,body:'<p>'+esc(msg)+'</p>'+(s.region==='basin'?'<p>Nera lowers her voice. “Past the Amber Aqueduct, look for blue shells. Follow them northwest.”</p>':''),
          actions:[A('Join local practice',()=>localPractice(true),'Ends this outing · one week total'),A('Keep exploring',close)]});
      }))});
    }
    if(id==='witness'){
      if(h[s.region]===1)return panel({eyebrow:t.name,title:t.place,body:'<p>'+esc(t.keeper)+' follows you to the marker. '+esc(s.mon.name)+' stops first.</p>',actions:[A('Keep still and listen',()=>{Homesteads.lesson(s,'watch');save();answer();}),A('Carry on',close)]});
      return h[s.region]===2?answer():story(t.place,'Field notebook',t.sight);
    }
    if(h[s.region]===0)return panel({eyebrow:t.keeper,title:t.name,body:'<p>Visitors can watch from outside the practice rail. The keeper draws her partner close when she sees Kit’s ferry jacket.</p>',actions:[A('Ask to earn a place',()=>{const words=Homesteads.lesson(s,'ask');save();story(t.name,t.keeper,words);}),A('Pass by',close)]});
    if(h[s.region]===1)return story(t.name,t.keeper,'Meet me at the '+t.place+'. Bring your partner.');
    if(h[s.region]===2)return answer();
    panel({eyebrow:t.keeper,title:'Your place on the rail',body:'<p>'+esc(t.drill+' is yours. Join today’s practice here, or train from the Ranch desk while we are moored in this region.'+(s.region==='basin'?' Beyond the Amber Aqueduct, follow the blue shells northwest. Kit’s brother kept a second set of mooring ropes there.':''))+'</p>',actions:[A('Join local practice',()=>localPractice(true)),A('Keep exploring',close)]});
  }
  function routeBook(walk=false){
    if(structuredRanch())return ranchDesk();

    const points=World.stations().filter(p=>!p.secret), target=objective()[1];
    const cards=points.map(p=>'<button class="route-card" data-route="'+esc(p.id)+'"><b>'+(p.id===target?'◇ ':'')+esc(p.name)+'</b><small>'+esc(hints[p.id]||(p.id==='scout'?'Read the signal and take a dispatch':p.id.startsWith('post')?'Outer trail beacon':'Visit station'))+'</small></button>').join('');
    const routeHint=device==='touch'?'Tap a place to walk there and visit. Tap other ground to change course.':'Select a place to walk there with your partner. Move manually to leave the path.';
    const landActions=mode==='overland'?[A('Study the globe',()=>Journal.open('atlas')),
      ...(Overland.shore(Overland.point(World.position().x,World.position().z),false,2.5)?[A('Board the Windlass here',()=>{syncWalk();Career.launch(state);save();scene('sea');},'Coastal tender · Same expedition')]:[])]:[];
    panel({eyebrow:locations[mode]+' · wayfinding',title:'Route book',wide:true,body:'<p>'+esc(objective()[0])+' '+routeHint+'</p><div class="route-list">'+cards+'</div>',actions:[A('Back to the trail',close),...landActions,...(mode==='ranch'?[A('Return to raising',endRoam,'No week cost')]:[]),...(state.trip?[A('Signal for pickup',pickup,'Finish outing · 1 week')]:[])]});
    document.querySelectorAll('[data-route]').forEach(el=>el.onclick=()=>{const id=el.dataset.route;close();aimId=id;
      const site=points.find(p=>p.id===id);
      if(device==='touch')visit(site);else {World.guide(id);toast('Walking to '+site.name);}
    });
  }
  const passages={
    amber:'Copper leaves pass on the tide. A wide herd trail vanishes behind the first bend. Mira’s pennant flies above the old windbreak.',
    basin:'Apricot cliffs fall away to a row of idle water lifts. A boatwright waves a cracked glass vane at Pip. The lower canal has run dry.',
    ridge:'Fir shadows cross the snow. Three old signal lamps mark a convoy route above the lake, and the Office horn is drawing its guides off course.',
    market:'Pennants fly from the signal tower. Every ferry charter in the sound passes over Vale’s desk. Kit asks to show her the crew’s ledger.'
  };
  const surveys={
    basin:{title:'Water for the lower canal',person:'Nera · Boatwright',choices:[['spillway','Vent the spillway','Learn Crosswind and reopen the canal'],['kiln','Bank the kiln','Learn Keel Brace and reopen the canal']]},
    ridge:{title:'Lights across the white pass',person:'Alba · Convoy guide',choices:[['lamps','Lead with the lamps','Three honey pears and the other regional Technique'],['horns','Retune the horns','Three bitterleaf tonics and the other regional Technique']]},
    market:{title:'Who holds the charter?',person:'Vale · Signal office',choices:[['charts','Release the charts','Every boat can read the public charts'],['crew','Give the crew the tower','Local pilots take the signal watch']]}
  };
  function scout(){
    const reading=Career.surveyMark(state);save();
    const index=Career.dispatchPost(state),post=Frontiers.chart(mode,state.atlasSeed)[index];
    const dispatch=state.trip.dispatch;
    panel({eyebrow:surveys[mode].person,title:'The signal reading',body:'<p>'+esc(reading)+'</p><p>'+
      (dispatch===2?'The courier is safe. The signal keeper has logged this delivery.':'A courier waits at '+esc(post.name)+'. Their lamp answers '+esc(Frontiers.calls[post.signal])+'. Match it there or escort the freight past the wild challenger.')+'</p>',
      actions:[...(dispatch===0?[A('Take the courier dispatch',()=>{Career.takeDispatch(state);save();close();toast('Dispatch accepted · '+post.name);},'Same expedition')]:[]),A('Follow the reading',close)]});
  }
  function fieldPost(index){
    const post=Frontiers.chart(mode,state.atlasSeed)[index],wanted=Career.dispatchPost(state);
    if(state.trip.dispatch!==1||wanted!==index){
      const props={
        basin:[['A cracked cup','Set it under the drip','A mud Mon edges out of the drain, drinks, then nudges the cup back under the drip.'],['A hot tile','Turn it over','Underneath, a kiln worker scratched two leaning figures. Kit traces their joined hands.'],['A glass lens','Catch the sunlight','Your partner chases a green reflection across the ochre wall.']],
        ridge:[['A mitten','Hang it on the marker','A guide on the far shelf raises one bare hand in thanks.'],['A snow bell','Brush off the rime','One clear note brings a white moth out of the wool lining.'],['Fresh tracks','Match the little strides','Your partner fits its feet into four tiny dents, then bounds out in its own pattern.']],
        market:[['A chalk ring','Roll a loose washer','It wobbles to the center. Someone up on the viaduct applauds.'],['An empty pennant line','Tie a scrap of ribbon','A deckhand answers with a ribbon of the same color.'],['A brass speaking tube','Hum into the mouthpiece','Three stalls away a child hums the last note back.']]
      }[mode][index];
      return panel({eyebrow:post.name,title:props[0],body:'<p>'+esc(state.trip.dispatch===2&&wanted===index?'The courier is already below the bend.':state.mon.name+' stops here and looks up at you.')+'</p>',actions:[A(props[1],()=>story(props[0],state.mon.name+' · Along the way',props[2])),A('Continue along the trail',close)]});
    }
    const finish=method=>{const msg=Career.deliver(state,index,method);save();GameAudio.sfx('discovery');story('Freight under way',post.name,msg);};
    if(state.trip.courierWin)return finish('duel');
    const answers=Frontiers.calls.map((call,i)=>A('Signal '+call,()=>{if(i===post.signal)finish('signal');else {GameAudio.sfx('miss');toast('The courier repeats '+Frontiers.calls[post.signal]+'. Answer here.');}}));
    panel({eyebrow:post.name,title:'A light beyond the bend',body:'<p>The courier has shuttered the lamp. The wrong flash would guide the freight into the shallows. Your partner watches a challenger on the short path.</p>',
      actions:[...answers,A('Escort the freight in a duel',()=>startBattle('escort'),'Higher purse and a tonic'),A('Back to the trail',close)]});
  }
  function passageResult(words){
    save();const here=World.position();scene(mode,here);GameAudio.sfx('discovery');
    panel({eyebrow:surveys[mode].person,title:surveys[mode].title,body:'<p>'+esc(words)+'</p>',
      actions:[A('Stay and see the crossing',close),A('Signal for pickup',pickup,'Finish outing · 1 week')]});
  }
  function convoyHut(message=''){
    const s=state,q=s.trip.convoy;
    const signal=act=>{
      const result=Career.convoySignal(s,act);save();
      if(result.result)return passageResult(result.result);
      GameAudio.sfx(result.hint?'reject':'bell');convoyHut(result.hint||'');
    };
    if(!q)return panel({eyebrow:'Rimeglass · Alba',title:'Two sleds, one span',body:'<p>The mail sled has stopped nose to nose with a timber team across the cut. Each blocks the other’s exit. There’s one passing pocket cut into the stone. Alba hands you the shutters.</p><p>“Pick a signal they both trust. Then get my drivers home.”</p>',actions:surveys.ridge.choices.map(([id,label,reward])=>A(label,()=>signal(id),reward))});
    const stops=[['west','West gate'],['span','Single span'],['east','East gate'],['pocket','Passing pocket'],['clear','Safely across']];
    const board=stops.map(([id,name])=>{const names=['mail','timber'].filter(k=>Convoy.position(q,k)===id);
      return '<div class="convoy-stop '+id+'"><small>'+name+'</small><b>'+esc(names.map(k=>k==='mail'?'Mail sled':'Timber sled').join(' + ')||'—')+'</b></div>';}).join('');
    panel({eyebrow:'Alba · '+(q.signal==='lamps'?'Lamp shutters':'Tuned horns'),title:'Guide the crossing',body:'<div class="convoy-board">'+board+'</div><p role="status">'+esc(message||'Each signal moves one sled one stop. Pull one aside to let the other pass.')+'</p>',
      actions:[A('Signal the mail sled',()=>signal('mail')),A('Signal the timber sled',()=>signal('timber')),A('Open the passing pocket',()=>signal('pocket')),A('Leave the signals set',close)]});
  }
  function fieldClue(){
    const s=state,detail=surveys[mode],choice=s.surveys[mode];
    if(choice)return story(detail.title,detail.person,{
      spillway:'Water runs between the new beds. Nera’s daughter is stamping muddy footprints along the bank.',
      kiln:'Glassworkers hang the first cool panes above the channel. Nera tips a cup of clean water against the sill.',
      lamps:'A mail driver hangs her spare lantern beside the passing pocket. Even through snow you can see the bend.',
      horns:'Two answering notes come up from below. The timber team waits in the pocket until the mail runners pass.',
      charts:'A child copies the tide table from the open board for her father’s boat.',
      crew:'Someone has chalked six names on the watchboard. Vale has the dawn shift.'}[choice]);
    if(!Career.accessible(state,mode))return story('A quiet stretch of coast','Pip',Career.regions[mode].rumor+' The shore keeper can still give us a berth.');
    if(mode==='ridge')return convoyHut();
    if(!s.trip.reading){Career.surveyMark(s);save();}
    if(mode==='market'&&!flag('charter')){
      const witness=s.homestead.letter&&s.homestead.basin===3;
      return panel({eyebrow:detail.person,title:'The signal trial',body:'<p>'+esc(s.homestead.letter===1?'Kit’s brother takes the witness bench in his ferry coat. ':s.homestead.letter===2?'The clerk reads the unsigned testimony. A familiar ferry coat hangs in the gallery. ':'Kit lays the broken relay sleeve on Vale’s desk. ')+'Vale turns the bell key in her hand. “When the fog came down I lost two boats. Tell me who answers for the third if I hand this over.”</p><p>'+esc(witness?'Nera has come with her closure order. Her countersignature connects the bell to the dry canal.':'Dialfin watches the key. Kit proposes a crossing under a partner’s own signal, with the pilots as witnesses.')+'</p>',
        actions:[...(witness?[A('Call Nera to the stand',()=>{Career.witnessCase(s);save();storyToCharter();},'Use the signed closure order and ferry testimony')]:[]),A('Challenge Vale and Dialfin',()=>startBattle('warden')),A('Leave the hall',close)]});
    }
    const brief=mode==='basin'?'The wheel is bucking. Nera’s daughter waits with a seed tray by the lower beds. Across the cut, the kiln workers have one firing left. Vent the spillway to water the beds first, or bank the kiln to cool the glass and release the water slowly.': 'The pilots have carried their case. Vale slides the key across the bench. “Who holds it tomorrow morning?” Kit turns to you.';
    panel({eyebrow:detail.person,title:detail.title,body:'<p>'+esc(brief)+'</p>',actions:detail.choices.map(([id,label,reward])=>A(label,()=>passageResult(Career.survey(s,id)),reward))});
  }
  function storyToCharter(){
    panel({eyebrow:'Bellmarket · Public hearing',title:'The second signature',body:'<p>Nera lays her forefinger on the date. “The tower said the canal was safe to close. I signed it. Ask the people who hauled the water.” A pilot in the gallery takes off his cap. Vale sets down the bell key.</p>',actions:[A('Set the terms of the charter',fieldClue),A('Take a moment outside',close)]});
  }
  function atGangway(){
    const p=World.position(),ship=World.stations().find(s=>s.id==='ship');
    return mode==='ranch'&&(state.roaming||state.debug)&&ship&&Math.hypot(ship.x-p.x,ship.z-p.z)<=2.1;
  }
  function map(){
    if(mode==='guest')return landing();
    if(!atGangway()){
      const ship=World.stations().find(s=>s.id==='ship');
      return panel({eyebrow:'Pip · Departure chart',title:'Meet me at the gangway',
        body:'<p>The red sail is flying at the north edge of the yard. Pip is holding the plank for you.</p>',
        actions:[A('Walk to the Windlass',()=>{close();visit(ship);}),A('Stay here',close)]});
    }
    const slots=Career.packSlots,limit=Math.min(slots,state.inventory.salve);
    const options=Array.from({length:limit+1},(_,i)=>'<option value="'+i+'" '+(i===limit?'selected':'')+'>'+i+'</option>').join('');
    panel({eyebrow:'Windlass · Gangway',title:'Ready to cast off?',
      body:'<p>Steer yourself or plot a course from the helm. Pip recommends Brinewake, then Fernwake. Every landing is open to peaceful visitors.</p>'+
        '<label class="jn-select">Potions in the five-slot pack <select id="potion-count">'+options+'</select></label>'+
        '<p>Each Potion fills one slot and restores full LIFE. The expedition spends one week when you return.</p>',
      actions:[A('Cast off',()=>{
        if(!atGangway())return map();
        const home=Career.canRanch(state,state.region)?state.region:'coast';
        Career.beginTrip(state,home,state.homestead.home,Number($('#potion-count').value));openSea();
      }),A('Study the globe',()=>Journal.open('atlas')),A('Stay ashore',close)]});
  }
  function openSea(){
    Career.castOff(state);save();scene('sea');
  }
  function landfall(dest){
    const fresh=Career.land(state,dest);save();scene(dest);GameAudio.sfx('discovery');
    const district=Overland.districts[Mischara.docks[dest].region];
    const arrival=passages[dest]||Mischara.docks[dest].clue||(dest==='forest'?'Tall alder crowns close over the water. Pip listens for the reeds.':
      dest==='coast'?'A bell calls the ferry home.':'A trail board points inland to '+district[0]+'. '+district[2]+' has marked a Wildlife crossing.');
    panel({eyebrow:'Windlass · '+locations[dest],title:(fresh?'Discovered ':'Landfall at ')+locations[dest],
      body:'<p>'+esc(arrival)+'</p><p>'+esc(state.mon.name)+' is first down the plank.</p>',
      actions:[A('Walk inland',startWalk,district[0]+' · World trail'),A('Step ashore',close,'Visit the harbor district'),...(Career.canBerth(state,dest)?[A('Visit the regional ranch',visitRegionalRanch,'Keep expedition active')]:[]),...(dest==='forest'&&flag('boss')&&!state.homestead.letter?[A('Read the letter with Kit',letter)]:[])]});
  }
  function syncWalk(){
    if(mode!=='overland'||!state.trip?.overland)return;
    const {x,z,yaw}=World.position();Object.assign(state.trip.overland,{x:Overland.wrap(x),z,yaw});
  }
  function openTrail(){save();scene('overland',state.trip.overland);}
  function startWalk(){
    if(mode==='ranch'&&!state.trip){
      const count=Math.min(Career.packSlots,state.inventory.salve);
      const options=Array.from({length:count+1},(_,i)=>'<option value="'+i+'">'+i+'</option>').join('');
      panel({title:'Set out on foot?',eyebrow:Mischara.ports[state.region].name+' · Trailhead',
        body:'<p>The coastal path meets the inland road. Signal for the Windlass from any beach.</p><label class="jn-select">Pack Potions<select id="trail-potions">'+options+'</select></label>',
        actions:[A('Take the landward trail',()=>{
          Career.beginTrip(state,state.region,state.homestead.home,Number($('#trail-potions').value));
          Career.startWalk(state);openTrail();
        },'Finish the expedition for one week'),A('Stay at the ranch',close)]});
      $('#trail-potions').value=String(count);return;
    }
    if(mode==='guest')state.trip.guest=false;
    Career.startWalk(state);openTrail();
  }
  function trailSite(site){
    syncWalk();
    const {port,kind}=site,e=Overland.entry(port);
    if(kind==='gate'){
      return panel({title:site.name,eyebrow:'District gate',body:'<p>The harbor path leads to the gangway and the local quarter.</p>',
        actions:[A('Enter '+site.name,()=>{Career.enterDistrict(state,port);save();scene(port);}),A('Stay on the trail',close)]});
    }
    const [village,habitat,keeper,clue,result]=e.data,phase=state.trailSurveys?.[port]||0;
    const ready=phase<3&&kind===(phase===1?'habitat':'village');
    const copy=phase===3?result:kind==='village'?phase===2?'The keeper unfolds the map and waits for your observation.':keeper+' points out '+habitat+' on a hand-painted board. '+clue:
      phase===1?state.mon.name+' goes still beside you. '+clue:'There are fresh tracks here. Ask '+keeper+' at '+village+' about them.';
    panel({eyebrow:village+' · '+(kind==='habitat'?'Wildlife survey':keeper),title:site.name,body:'<p>'+esc(copy)+'</p>',
      actions:[...(ready?[A(['Take the survey','Record the observation','Mark the keeper’s map'][phase],()=>{
        Career.surveyTrail(state,port,kind);save();GameAudio.sfx('discovery');
        story(site.name,keeper,[clue,'The observation is in your Field Journal. Return to '+village+'.',result+' The keeper pays eight coins.'][phase]);
      })]:[]),A('Back to the trail',close)]});
  }
  function visitRegionalRanch(){
    Career.visitRanch(state);save();scene('guest');
    toast('Visiting this ranch. Your home berth and voyage remain the same.');
  }
  function leaveRegionalRanch(){
    state.trip.guest=false;save();scene(state.trip.landing);
  }
  function landing(){
    const id=state.trip.landing,place=Mischara.docks[id],home=Mischara.docks[state.trip.homeCove?'cove':state.trip.homePort||'coast'];
    const earned=Career.canBerth(state,id),sameHome=id===(state.trip.homeCove?'cove':state.trip.homePort);
    const relocate=()=>panel({eyebrow:'Ranch berth · '+place.name,title:'Make this your home ranch?',
      body:'<p>The Windlass will unload here and the expedition will end. '+esc(place.name)+' becomes your home ranch for future outings.</p>',
      actions:[A('Relocate ranch here',()=>returnTrip(false,id),'Finish outing · 1 week'),A('Keep the current home',landing)]});
    panel({eyebrow:'Windlass · '+place.name,title:'At the gangway',
      body:'<p>Home berth: '+esc(home.name)+'. Sail onward with your current LIFE and supplies, or take the crew straight home.</p>',
      actions:[A('Cast off again',openSea,'Same expedition'),
        A('Finish expedition',()=>returnTrip(),'Return to '+home.name+' · 1 week'),
        ...(earned&&mode!=='guest'?[A('Visit the regional ranch',visitRegionalRanch,'Keep expedition active')]:[]),
        ...(earned&&!sameHome?[A('Make this the home ranch',relocate,'Finish outing and relocate')]:[]),
        ...(mode==='guest'?[A('Walk back to the landing',leaveRegionalRanch)]:[]),A('Keep exploring',close)]});
  }
  function islandVisit(){
    const dock=Mischara.docks[state.trip.landing];
    if(!dock.minor)return;
    if(state.islandJobs.includes(state.trip.landing))return story(dock.name,dock.speaker,dock.result);
    panel({eyebrow:dock.speaker+' · '+dock.name,title:'A call from shore',body:'<p>'+esc(dock.clue)+'</p>',
      actions:[A(dock.task,()=>{const text=Career.islandJob(state);save();GameAudio.sfx('discovery');story(dock.name,dock.speaker,text);}),A('Keep walking',close)]});
  }
  function islandWildlife(){
    const dock=Mischara.docks[state.trip.landing];
    if(dock.name!=='Tern Arch')return story('A quiet lookout',dock.name,'A '+dock.breed+' pauses beside the headland and returns to the shore.');
    panel({eyebrow:'Tern Arch · Wildlife',title:'The Old Watch of Tern Arch',
      body:'<p>An elder Overlook spreads pale wings across the sandstone. The surveyor can hear her call from here. There is room to leave her in peace.</p>',
      actions:[A('Challenge the Old Watch',()=>startBattle('arch')),A('Leave her roost undisturbed',close)]});
  }
  function shoreWatch(){
    const region=state.region,port=Career.regions[region];
    panel({eyebrow:port.water,title:'The shore marker',
      body:'<p>'+esc(port.shore?port.deed:state.mon.name+' pauses at the high-water sign. The crest of the last tide sits lower than the harbor path.')+'</p>',
      actions:[A('Record the shoreline',()=>{
        Career.chartShore(state);save();story('Filed in the chart','Pip','Take these notes to the harbor keeper. They can show us where a ranch would stand without crowding the trail.');
      }),A('Carry on',close)]});
  }
  function shoreKeeper(){
    const region=state.region,port=Career.regions[region];
    if(Career.canRanch(state,region))return story('A berth in the ledger','Harbor keeper','Your flag has a place on our chart. See you when the Windlass comes back.');
    if(!state.sounded.includes(region))return story('Read the shore first','Harbor keeper','Walk to the field marker with your partner. If you can read the old high-water line, we can work out where to put the long ropes.');
    panel({eyebrow:port.water,title:'Room for the Windlass',
      body:'<p>'+esc(port.shore?port.deed:'The keeper asks for help replacing the worn landing markers and keeping freight clear of the wildlife trail.')+'</p>',
      actions:[A(port.work||'Set the new landing markers',()=>{
        const note=Career.charterShore(state);save();GameAudio.sfx('discovery');story('Ranch berth earned','Harbor keeper',note);
      }),A('Carry on',close)]});
  }
  function companion(){
    const m=state.mon;if(!m)return;
    const name=m.name,condition=Career.condition(m);
    const pet=m.temperament==='Bold'?'braces for one firm scratch, then shuffles closer for another.':m.temperament==='Curious'?'sniffs your fingertips, bumps your palm and bounces back.':'rests against your hand until you move first.';
    const site=World.position();
    const nearby=World.stations().filter(s=>!['return','wild','rival','boss'].includes(s.id))
      .map(s=>({s,d:Math.hypot(s.x-site.x,s.z-site.z)})).filter(({s,d})=>d<=(s.secret?4:14)).sort((a,b)=>a.d-b.d)[0]?.s;
    const reply=()=>{const f=[...Career.families,...Career.legacyFamilies].find(f=>f.name===m.family);story('A word between friends',name,
      (m.fatigue>=55?name+' leans close and shuts both eyes while you speak. A quiet week sounds good.':(f?.description||name+' turns toward you.')+' At the sound of its name, it comes back to your side.')+(state.trip?' The landing is still behind you.':''));};
    panel({eyebrow:'Trail companions · '+m.temperament,title:name,body:'<p>'+esc(m.form+' · '+condition)+'</p>',actions:[
      A('Pet '+name,()=>{close();World.pet();GameAudio.call(m);toast(name+' '+pet);}),
      A('Talk to '+name,reply),
      ...(World.canRide()?[A(World.mounted()?'Dismount':'Ride together',()=>{close();toast(World.toggleRide()?'You settle onto '+name+'’s back.':'You slide down beside '+name+'.');})]:[]),
      ...(nearby?[A('Investigate nearby',()=>{close();World.investigate(nearby);aimId=nearby.id;toast(name+' noses toward '+nearby.name+'. Follow along and interact there.');},nearby.name)]:[]),
      A('Open trail pack',()=>Journal.open(state.trip?'trailPack':'storage'),'Treats and supplies'),A('Keep walking',close)]});
  }
  function amberScene(site){
    const mon=state.mon.name;
    if(site==='amberTracks'){
      return panel({eyebrow:'Amberwilds · Otterstone shallows',title:'Where the herd crossed',
        body:'<p>'+esc(mon)+' lowers their nose to a series of round prints over the dry stones. Below, rushing water has scoured the muddy cut.</p>',
        actions:[...(state.amber===0?[A('Trace the prints',()=>{
          const note=Career.amberTrail(state,'observe');save();GameAudio.sfx('discovery');story('A bank trail','Field notes',note);
        })]:[]),A('Leave the bank',close)]});
    }
    if(site==='amberCrossing'){
      if(state.amber===2)return story('The herd passes at dusk','Mira','We put the windbreak key under the kettle. Bring the Windlass back whenever you like.');
      return panel({eyebrow:'Mira · Meadow keeper',title:'A place above the flood',
        body:'<p>“I could drive the herd away from the oat beds,” Mira says. “But they were here first. Show me the crossing they used before the spring wash.”</p>',
        actions:[...(state.amber===1?[A('Set stones along the herd trail',()=>{
          const pose=World.position(),note=Career.amberTrail(state,'brace');save();scene('amber',pose);
          GameAudio.sfx('discovery');story('Maplewind Ranch','Mira',note);
        },'Establish the Amberwilds ranch berth')]:[]),A('Look back toward the shallows',close)]});
    }
    if(state.buttonFriend)return story('The empty roost','Field notes','Button’s old maple perch is warm in the morning sun.');
    return panel({eyebrow:'Amberwilds · Copperleaf roost',title:'A lamp among the leaves',
      body:'<p>A moth the color of late autumn taps your sleeve. '+(state.amber===2?'With the wash quiet, he keeps the lamp lit long enough to find a warm fold in your scarf.':'The stones rattle in the wash and he slips away. Try back once the crossing settles.')+'</p>',
      actions:[...(state.amber===2?[A('Welcome Button aboard',()=>{
        const note=Career.amberTrail(state,'befriend');save();GameAudio.sfx('discovery');story('A berth for Button','Pip',note);
      })]:[]),A('Leave the roost',close)]});
  }
  function pickup(){
    const trip=state.trip;if(!trip)return;
    panel({eyebrow:'Windlass · Pickup pennant',title:'Finish this expedition?',body:'<p>Pip can bring the skiff to you. Returning spends one week and keeps your discoveries.</p>'+(trip.convoy?'<p>The sleds will reset at their gates for the next outing.</p>':'')+(trip.dispatch===1?'<p>The unfinished delivery closes without its reward.</p>':''),
      actions:[A('Finish expedition',()=>returnTrip(),'1 week'),A('Keep exploring',close)]});
  }
  function returnTrip(loss=false,dest=null){
    const text=Career.endTrip(state,dest);save();scene('ranch');
    activityResult('idle',null,loss?'Home by the short trail':'Back aboard',text);
  }
  function rival(){
    const rematch=flag('echo')&&!flag('rematch');
    panel({eyebrow:'Kit · Ferry runner',title:rematch?'One more round':'At the practice rail',
      body:rematch?'<div class="story-quote">“You think there’s a note inside the bell? Show me. I’ll come in just like I did before.”</div><p>Watch for Kit’s commitment. The overlook Technique can spoil it. A well-timed starter attack can win here too.</p>':'<div class="story-quote">“I know that slip. I know how fast a ferry line can snap. Ready? Watch my windup.”</div><p>Kit spends hard on lunges. Watch the tell, then punish the recovery. A spar takes no time off the calendar.</p>',
      actions:[A(rematch?'Duel Kit again':'Practice with Kit',()=>startBattle(rematch?'rematch':'practice'),'No week cost'),A('Review Techniques',()=>Journal.open('equipment')),A('Step away',close)]});
  }
  function clue(){
    if(surveys[mode])return fieldClue();
    if(mode==='forest'){
      if(!flag('boss'))return story('The line in the reeds','Pip','The braid matches a line on Kit’s boat. She’s at Brinewake if we feel like following the story. The shore keeper here can give us a safe berth.');
      if(flag('forest'))return story('The reeds sing again','Pip','A pair of small fins parts the rushes. Where the copper clamp used to sit, the reeds bend freely in the current.');
      return panel({eyebrow:'Fernwake Reach · Reed beds',title:'The quiet reeds',body:'<p>'+esc(state.mon.name)+' follows a ripple against the current. A copper sampler has pinched the reed bed shut. Its seal bears the Office of Tides crest.</p><div class="story-quote">“First the bell, now the whole river. Who’s collecting these songs?” — Pip</div>',actions:[A('Free the reeds and collect a sample',()=>{const r=Career.discover(state,'forest');save();GameAudio.sfx('discovery');story('Birdsong on the water','Pip',r);})]});
    }
    if(flag('echo'))return story('Two notes, one bell','Mara','The brass sleeve is stamped OFFICE OF TIDES. The high note is theirs. Your partner knows its answer now.');
    panel({eyebrow:'Brinewake Quay · The overlook',title:'Listen past the bell',body:'<p>Out on the slip, the shellback lowers its head at the first toll. It only charges when a thinner note comes back from the cliff. '+esc(state.mon.name)+' turns toward a vibrating brass pipe.</p><div class="story-quote">“The tide office fitted a second reed to the harbor bell. Listen to what happens if we damp it.” — Mara</div>',actions:[
      A('Dampen the brass reed',()=>{const msg=Career.discover(state,'echo');save();GameAudio.sfx('discovery');
        panel({eyebrow:'Field discovery · Technique',title:'An answer to the bell',body:'<p>'+esc(msg)+'</p><p>Mara taps the rail. Your partner sends a short pulse back along it. Kit’s long windup leaves time to use the same response in a duel.</p>',actions:[A('Show Kit the answering note',()=>startBattle('rematch'),'Free rematch here at the overlook'),A('Check equipped Techniques',()=>Journal.open('equipment')),A('Return to the trail',close)]});},'Follow your partner’s ear'),
      A('Listen to both notes',()=>{GameAudio.sfx('bell');toast('A low toll, then a bright metallic answer from the cliff.');})]});
  }
  function story(heading,speaker,words){
    panel({eyebrow:speaker,title:heading,body:'<p>'+esc(words)+'</p>',actions:[A('Continue',close)]});
  }
  function boss(){
    if(flag('boss'))return story('The quiet slip','Brinewake Quay','The shellback floats on its back beside the loading gate. The ordinary tide bell rings once. This time it hardly stirs.');
    if(!flag('rematch'))return story('A second note','Closed ferry slip',flag('echo')?'Kit waits by the rail. Show her how the pulse works before approaching the shellback together.':'The shellback blocks the landing, pacing between two notes. From above the slip you could see where the second one comes from.');
    panel({eyebrow:'Harbor encounter · Bell slip',title:'The shellback at the gate',body:'<p>Kit holds the release rope. Draw the shellback away from the resonator so she can lift it free. The bell warns of a charge. Move back during the tell, or interrupt it. Strike as the creature tires.</p>',actions:[A('Face the shellback',()=>startBattle('boss')),A('Leave the gate',close)]});
  }
  function scoutCard(kind,rank=Career.entryRank(state)){
    const o=Battle.opponent(kind,rank),stats=o.stats;
    const total=Object.values(stats).reduce((a,b)=>a+b,0),own=Object.values(state.mon.stats).reduce((a,b)=>a+b,0);
    const trail=state.trip?'<p>'+esc(state.mon.name)+' enters with '+state.trip.life+' / '+Career.maxLife(state.mon)+' LIFE. '+(kind==='tournament'||kind==='mash'?'':state.trip.wildPrize?'The crew already collected this outing’s wild purse.':'The first wild victory this outing earns 8 coins.')+'</p>':'';
    return trail+'<div class="scout-line"><b>'+esc(o.name)+' · '+o.hp+' HP</b><span>'+Object.entries(stats).map(([k,v])=>k+' '+v).join(' · ')+'</span><small>Five-stat total '+total+' · '+esc(state.mon.name)+' '+own+'</small></div>';
  }
  function atVenue(){
    const site=World.stations().find(s=>s.id==='tournament'),p=World.position();
    return exploration()&&site&&Math.hypot(site.x-p.x,site.z-p.z)<=2.1;
  }
  function tournament(chosen=Career.entryRank(state)){
    if(!atVenue())return toast('Visit the cup pavilion in person.');
    const highest=Career.entryRank(state),rank=Career.ranks.includes(chosen)?chosen:highest,cup=Career.cups[rank];
    const starts=Career.calendarEvents(state.week).filter(event=>event.region===state.region);
    const options=Career.ranks.slice(0,Career.ranks.indexOf(highest)+1).map(k=>'<option '+(k===rank?'selected':'')+'>'+k+'</option>').join('');
    const events=starts.map(event=>{
      const mash=event.kind==='mash';
      return {...A(mash?'Enter the Mischara Mash':'Enter the '+cup.title,()=>{
        if(atVenue())startBattle('tournament',rank,event);
      },mash?'C rank or higher · 1 week':'1 week total · includes the outing'),disabled:mash&&(rank!==highest||Career.ranks.indexOf(rank)<2)};
    });
    panel({eyebrow:Career.regions[state.region].name+' · Week '+state.week,title:'Cup pavilion',
      body:'<label class="jn-select">Cup division <select id="cup-rank">'+options+'</select></label>'+scoutCard(starts.some(event=>event.kind==='mash')?'mash':'tournament',rank)+
        '<p>'+esc(cup.scout)+'</p><p>'+(starts.length?'Enter today or scout in a free exhibition. A cup at your current rank can earn promotion.':'The scored cup is at '+esc(Career.regions[Career.calendarEvents(state.week)[0].region].name)+' this week. Exhibition practice is open.')+'</p>',
      actions:[...events,A('Scout in a free exhibition',()=>startBattle('exhibition',rank),'No week, purse or rank change'),A('Check the calendar',()=>Journal.open('calendar')),A('Leave the ring',close)]});
    $('#cup-rank').onchange=e=>tournament(e.target.value);
  }
  function letter(){
    const sign=choice=>{state.homestead.letter=choice;save();story('In the mail pouch','Kit',choice===1?'Kit writes her brother’s name in her own careful hand. “He asked to speak. I keep forgetting he gets to choose that too.”':'Kit folds the page along the old crease and tears off the signature. “They can hear his words. He gets to choose when they hear his voice.”');};
    panel({eyebrow:'Kit · Personal mail',title:'The name at the bottom',body:'<p>Kit unfolds a letter so often handled the ink has worn through. Her brother has written down who ordered the second bell.</p><div class="story-quote">“He left me two copies. One with his name. One without. I thought he wanted me to keep him safe. Maybe he wanted somebody to listen.”</div><p>The letter will travel to the charter hearing in Bellmarket.</p>',
      actions:[A('Save him a seat at the hearing',()=>sign(1)),A('Send the unsigned testimony',()=>sign(2)),A('Leave the letter with Kit',close)]});
  }
  function crew(){
    const m=state.mon?.name||'Your partner';
    if(flag('boss')&&!state.homestead.letter)return letter();
    if(state.homestead.letter&&state.surveys.market)return story('The letter comes home','Kit',state.homestead.letter===1?'My brother got a place at the hearing. They gave him all afternoon. First thing he did was whistle that stupid little tune we used to sing over the engine.':'They read his words aloud without calling his name. He listened in the back row. When the pilots stood up he stood with them.');
    if(state.homestead.cove)return story('An address in pencil','Kit','My brother asked what to put on the passenger list. I told him one berth for me. The beach stays off the timetable. '+m+' can lead him in when we want company.');
    if(state.homestead.basin===3)return story('The unsigned copy','Kit','Nera gave my brother his pay back. He framed the apology and bought a kettle with the coins. West of the Amber Aqueduct there are blue shells in stone. He used to follow them when he needed a day nobody could book.');
    const words=state.projects.loft===4?m+' brought back our night pilots. We can read the mail flags from the loft now.':state.projects.nursery===3?m+' found Minnow a berth. Look under the striped awning. She still perks up when she hears those footsteps.':flag('forest')?'I heard the birds again this morning. '+m+' found the clamp before I even saw the reeds bend.':flag('boss')?m+' held that shellback long enough for Kit to pull the collar off. The ferry made the morning tide.':flag('echo')?'Tell '+m+' I can hear the two notes now. I kept blaming the animal. My brother says it used to swim alongside his boat.':'Pip found a frost-pale pawprint on the old chart. The inscription beneath it reads SNOBALL001. Ten marks, like the others.';
    story('Tea on the aft deck',flag('boss')?'Kit · Ferry runner':'Pip · Deckhand',words);
  }
  function commission(action,heading){
    const msg=Commissions.act(state,action),where=World.position();save();scene(mode,where);GameAudio.sfx('discovery');
    story(heading,state.mon.name+' · Field log',msg);
  }
  function works(){
    const q=state.projects,entries=Commissions.notes(state);
    const actions=[];
    if(q.nursery===0)actions.push(A('Take the pool-pup rescue',()=>commission('offerNursery','A berth for Minnow'),'Brinewake Quay'));
    if(q.nursery===2)actions.push(A('Build the Tidepool Nursery',()=>commission('buildNursery','Minnow signs on'),'Reward · new Ranch station'));
    if(q.nursery===3&&flag('boss')&&q.loft===0)actions.push(A('Take the night-mail commission',()=>commission('offerLoft','A light left on'),'Fernwake Reach'));
    if(q.loft===3)actions.push(A('Build the Lantern Loft',()=>commission('buildLoft','First light on deck'),'Reward · new station and Starfall Stamp'));
    let words='“There’s a pool pup caught behind the eelgrass at Brinewake. That awning won’t hold another tide. Get her out and I’ll turn these planks into a proper nursery.” — Pip';
    if(q.nursery===2)words='Minnow taps the hull from inside the sling. Pip unfolds a striped awning. “Hold this corner. She’ll have a place to swim before supper.”';
    else if(q.nursery===3)words=q.loft===3?'A watchwing glides over the Windlass. Kit catches its lamp. “Our own light. They can find the ship wherever we take her.”':q.loft===4?'Pip counts two new berths in the ship’s book. From the loft Wick answers with one sleepy blink.':'“Fernwake’s night mail used to travel by mothlight. Only the little one came back. She’s still looking for something.” — Kit';
    panel({eyebrow:'Ranch commissions · Pip and Kit',title:'Windlass shipyard',body:'<div class="story-quote">'+esc(words)+'</div>'+entries.map(([n,t])=>'<p><b>'+esc(n)+'</b><br>'+esc(t)+'</p>').join(''),actions:[...actions,A('Back to the Ranch',close)]});
  }
  function wrackPool(){
    if(state.projects.nursery===0)return panel({eyebrow:'Brinewake · Wrack Pool',title:'Something under the eelgrass',body:'<p>'+esc(state.mon.name)+' stops at the edge. A pair of round eyes slips under at every swell. Pip drops his pack. “Give me your scarf. I can twist us a line.”</p>',actions:[A('Kneel beside the pup',()=>{Commissions.act(state,'findMinnow');save();wrackPool();}),A('Leave her some space',close)]});
    panel({eyebrow:'Brinewake · Field rescue',title:'Minnow in the wrack',body:'<p>'+esc(state.mon.name)+' noses a little sea Mon through a mat of wrack. The water sets her down for a moment between swells. Cast when the gauge reaches the pale strip, or bring the cork sling from the Net Rack.</p><div class="tide-gauge"><i></i></div><p id="tide-word" role="status">Watch the water.</p>',
      actions:[A('Cast the line',()=>{if(World.tide()<=.34)commission('ebb','On the ebb');else{GameAudio.sfx('miss');toast('The swell lifts the line. Wait for low water.');}}),...(state.projects.float?[A('Float Minnow out in the sling',()=>commission('rescueFloat','One small passenger'))]:[]),A('Leave the pool',close)]});
  }
  function commissionStation(id){
    const q=state.projects,m=esc(state.mon.name);
    if(id==='works')return works();
    if(id==='pool')return wrackPool();
    if(id==='net')return q.float?story('The empty peg','Net Rack','Your cork sling is ready at the Wrack Pool.'):panel({eyebrow:'Brinewake · Net maker',title:'The cork sling',body:'<p>Four corks keep this loose net on the surface. You can lift a frightened pup here even at the top of a swell.</p>',actions:[A('Borrow the cork sling',()=>commission('float','Four corks and a towline')),A('Leave the rack',close)]});
    if(id==='nursery')return panel({eyebrow:'Home aboard the Windlass',title:'Tidepool Nursery',body:'<p>Minnow rolls over to show '+m+' the pale spots on her belly. '+(q.rescue==='ebb'?'Pip kept the line you threw on the ebb.':'The four corks from her sling hang from the awning.')+'</p><p>'+ (q.harvest===state.week?'The pear tree flowers again next week.':'A honey pear hangs within reach. Take it and settle your partner beside the pool.')+'</p>',actions:[...(q.harvest!==state.week?[A('Pick a honey pear',()=>commission('harvest','A quiet minute together'),'Free this week')]:[]),A('Back to the Ranch',close)]});
    if(id==='wick')return q.loft===1?panel({eyebrow:'Fernwake · Night mail',title:'The unlit beacon',body:'<p>A moth with a lantern-bright belly crawls out of the dead beacon. Wick taps '+m+' twice, flies a little way toward the alder and waits for you.</p>',actions:[A('Follow Wick',()=>commission('follow','A strand of pale silk')),A('Leave the beacon',close)]}):story('An empty wick','Unlit Beacon','A thin wingbeat travels toward the Alder Hollow.');
    if(id==='silk')return q.silk?story('The last strand','Alder Hollow','Wick is carrying the silk toward the Night Roost.'):panel({eyebrow:'Fernwake · Alder Hollow',title:'What would a watchwing carry?',body:'<p>Wick ignores the glossy red shed and the brittle cane. She rubs her cheek against the pale river silk. Overhead, a larger wing beats against the old mail roost.</p>',actions:[A('Lift the river silk',()=>commission('silk','A lining for the nest')),A('Offer the red shed',()=>{GameAudio.sfx('menu');toast('Wick shies away. The red shed scratches her wings.');}),A('Leave the hollow',close)]});
    if(id==='roost')return panel({eyebrow:'Fernwake · Night Roost',title:'The last watchwing',body:'<p>The sentinel spreads its wings across a torn nest. Wick answers from '+m+'’s shoulder. A soft lining would give her a reason to come down. The sentinel will also recognize a partner that can answer its signal in a duel.</p><p>A loss in the field brings the expedition home. Your findings stay in the log.</p>',actions:[...(q.silk?[A('Line the nest with river silk',()=>commission('nest','Two lights at the roost'))]:[]),A('Challenge the watchwing',()=>startBattle('nightWatch')),A('Leave the roost',close)]});
    if(id==='loft')return panel({eyebrow:'Home aboard the Windlass',title:'Lantern Loft',body:'<p>Wick circles the signal lamp. '+(q.watch==='bout'?'The sentinel recognizes your stance from the roost.':'Your river silk still lines the upper nest.')+' Starfall Stamp is in your partner’s learned Techniques.</p>',actions:[A('Equip a Technique',()=>Journal.open('equipment')),A('Spar with the watchwing',()=>startBattle('loftSpar'),'No week cost'),A('Back to the Ranch',close)]});
  }
  function interact(id=World.near()?.id){
    if(!exploration()||modal())return;
    if(id==='companion')return companion();
    if(!id)return toast('Move beside your partner or a landmark to interact.');
    if(id==='trailhead')return startWalk();
    if(mode==='overland'){
      const site=World.stations().find(s=>s.id===id);
      if(site&&Overland.near(site,World.position())<2.1)return trailSite(site);
      return;
    }
    if(id==='ship')return map();
    if(id==='islandVisit')return islandVisit();
    if(id==='wild'&&Mischara.docks[mode]?.minor)return islandWildlife();
    if(mode==='guest'&&['training','rest','shop','rival'].includes(id))return story('A visit to the ranch',locations[state.trip.landing],
      'The crew is still travelling. Use the gangway to sail on or end the expedition before opening the weekly ranch ledger.');
    if(mode==='guest'&&id==='map')return landing();
    if(id==='critter')return Journal.open('critters');
    if(id==='shoreWatch')return shoreWatch();
    if(id==='shoreKeeper')return shoreKeeper();
    if(['amberTracks','amberCrossing','amberCritter'].includes(id))return amberScene(id);
    if(['school','witness','seam'].includes(id))return fieldLesson(id);
    if(id==='basket')return basket();
    if(id==='kettle')return panel({eyebrow:'Stillwater Beach · Free time',title:'Two cups and a kettle',body:'<p>Kit sets the chipped cup on the driftwood and the little green one beside it. “He taught me the crossing here. Kept making the tea too strong.”</p>',actions:[
      A('Sit until the tide turns',()=>story('The kettle goes quiet','Kit',state.homestead.letter===1?'“He signed his name. I used to think that would be the hard part. Tomorrow I’m going to ask him to come for tea.” She gives you the chipped cup.':state.homestead.letter===0?'“His letter is still in my jacket. I can carry it another day.” Kit watches a turnstone hop between the cups before she pours.':'“He asked me to leave his name off the paper. I did. But he’d know which cup was his.” She fills the green one and turns its handle toward the water.')),
      A('Let your partner greet her',()=>story('The third guest','Kit',state.mon.name+' sniffs the kettle and settles at her feet. Kit breaks the last biscuit neatly in half. “All right. We’ll need another tin.”')),A('Leave her the quiet',close)]});
    if(homePages[id])return Journal.open(homePages[id]);
    if(['works','pool','net','nursery','wick','silk','roost','loft'].includes(id))return commissionStation(id);
    if(/^post[0-2]$/.test(id))return fieldPost(Number(id.slice(4)));
    const handlers={crew,map,rival,boss,clue,scout,tournament,return:landing,wild:wildEncounter,
      shrine:()=>state.mon?panel({eyebrow:'Sealer’s Shrine',title:'The inscription rail',body:'<p>'+esc(state.mon.name)+' recognizes the light here. The field guide records the breeds you can summon.</p>',actions:[A('Read the Encyclopedia',()=>Journal.open('archive')),A('Visit the album',()=>Journal.open('album'))]}):shrine()};
    handlers[id]?.();
  }
  function wildEncounter(){
    const encounter=mode==='coast'?'wild':mode;
    const subject=Wildlife.profile(Wildlife.wild[mode]||Career.regions[mode].breed,mode);
    if(Career.sightWildlife(state))save();
    const tells={
      coast:'Pebblekip scratches a patch of bare sand, then digs in for a close fight.',
      forest:'Mosswake circles the reed bed, keeping open water between you.',
      basin:'Cinderhide leans its weight into the next charge. Watch the feet.',
      ridge:'Frostwing backpedals through powder. Expect a gust from range.',
      market:'Pennant stamps twice. Kit recognizes that tell from the practice rail.',
      amber:'Drowsybank flattens its ears and plants all four feet. Give the herd room if you pass.'
    };
    panel({eyebrow:'Wildlife · '+subject.form,title:Battle.opponent(encounter).name+' on the path',
      body:scoutCard(encounter)+'<p>'+esc(tells[mode]||'The animal turns toward the trail. It will leave you alone if you give it space.')+' There is room to walk around. You can retreat from this bout. A loss ends the outing and returns you to the Ranch.</p>',
      actions:[A('Accept the challenge',()=>startBattle(encounter)),A('Walk around',close)]});
  }
  function startBattle(kind,selectedRank=null,event=null){
    storeTrail();if(mode!=='battle')pose=World.position();battleFrom=mode==='battle'?battleFrom:mode;fightKind=kind;
    const receipt=state.mon.id+'-'+Date.now().toString(36);
    const ordinary=['wild','forest','basin','ridge','market','amber','escort','nightWatch'].includes(kind)||Career.regions[kind]?.shore||kind==='arch';
    const encounter=event?.kind==='mash'?'mash':kind==='exhibition'?'tournament':kind==='escort'?state.region:['nightWatch','loftSpar'].includes(kind)?'watchwing':kind;
    const trailFight=!!state.trip&&(ordinary||kind==='boss'||kind==='warden'||event);
    const outing=trailFight?state.trip:null;
    const saveDamage=outing?life=>{
      outing.life=life;
      save();
    }:null;
    Battle.start({kind:encounter,initialLife:outing?.life,onDamage:saveDamage,exhibition:kind==='exhibition',rank:selectedRank||Career.entryRank(state),mon:state.mon,host:$('#battle-host'),onEnd:out=>{
      const result=out.outcome==='draw'?'tie':out.outcome;
      if(event){
        const notes=Career.completeCup(state,event,selectedRank,result,receipt);
        save();scene('ranch');GameAudio.sfx(out.win?'victory':'loss');
        return activityResult('idle',null,event.kind==='mash'?'Mischara Mash results':'Cup results',notes+' '+out.summary);
      }
      if(kind==='exhibition'){
        scene(battleFrom,pose);
        return panel({eyebrow:'Cup pavilion · Free exhibition',title:'Scouting notes',body:'<p>'+esc(out.summary)+'</p><p>'+esc(Career.cups[Career.entryRank(state)].scout)+'</p>',actions:[A('Review cup entry',tournament),A('Back to the Ranch',close)]});
      }
      const resultText=Career.battleResult(state,kind==='loftSpar'?'fieldwork':ordinary?'wild':kind,result,receipt);
      if(trailFight)state.trip.life=out.life;
      const sentHome=trailFight&&result==='loss';
      if(kind==='escort'&&out.win&&state.trip)state.trip.courierWin=true;
      const roost=kind==='nightWatch'&&out.win?Commissions.act(state,'watchBout'):'';
      const extra=sentHome?Career.endTrip(state):'';
      save();scene(sentHome?'ranch':battleFrom,sentHome?null:pose);GameAudio.sfx(out.win?'victory':'loss');
      let body='<p>'+esc(resultText)+'</p><p>'+esc(out.summary)+'</p>';
      if(trailFight&&!sentHome)body+='<p>Trail LIFE '+state.trip.life+' / '+Career.maxLife(state.mon)+'. Potions restore full LIFE between encounters.</p>';
      if(roost)body+='<p>'+esc(roost)+' Return to the shipyard to build the Lantern Loft.</p>';
      if(extra)body+='<p>'+esc(extra)+'</p>';
      let heading=out.win?'Victory on the deck':out.outcome==='escape'?'Called back safely':out.outcome==='draw'?'An even match':'Time to regroup';
      let actions=[A(sentHome?'Back to the Ranch':'Back to the trail',close)];
      if(kind==='boss'&&out.win){
        heading='The ferry bell rings true';
        body+='<p>Kit lifts the brass sleeve free. The second note dies. Tollback eases into the shallows, and the first ferry slips past its shoulder.</p><div class="story-quote">“My brother always rang once to say hello. They taught it to be afraid of the answer.” — Kit</div><p>The sleeve carries an Office of Tides seal. Pip spots the same mark on cargo bound for Fernwake. Passage is open at the outing chart.</p>';
        actions=[A('Visit the reopened slip',close)];
      }else if(kind==='warden'&&out.win){actions=[A('Set the terms of the charter',fieldClue),A('Back to the trail',close)];}
      else if(kind==='rematch'&&out.win){body+='<div class="story-quote">“You heard it before I did. Let me take the release rope.” — Kit</div>';}
      else if(kind==='escort'&&out.win){actions=[A('Bring the freight through',()=>{close();fieldPost(Career.dispatchPost(state));})];}
      else if(!out.win&&!sentHome&&kind!=='tournament'&&out.outcome!=='escape'){
        actions.push(A('Try the bout again',()=>startBattle(kind),'No week cost'));
      }
      panel({eyebrow:'Duel result · '+(kind==='tournament'?'Cup circuit':'Frontier circuit'),title:heading,body,actions});
    }});
    scene('battle');
  }
  function pauseBattle(){
    if(!Battle.isActive())return;
    const actions=[A('Resume duel',close)];
    if(['practice','wild','forest','basin','ridge','market','amber','escort','nightWatch','loftSpar','exhibition'].includes(fightKind)||Career.regions[fightKind]?.shore||fightKind==='arch')actions.push(A('Call partner back',()=>Battle.escape()));
    const controls=touch?'Hold a distance button with your left thumb. Tap a Technique with your right.':'Approach or retreat with W/S or the arrow keys. Use 1–4 for Techniques.';
    panel({eyebrow:'Duel paused',title:'Take a breath',body:'<p>'+controls+' During a Technique both fighters commit to the shot. SPEED helps defenders dodge or block. Answer a charge before the camera cuts. At timeout, the higher remaining HP percentage wins. Equal percentages draw.</p>',actions,back:close});
  }
  function launchSandbox(){
    try{state=Career.load(true)||Career.newGame(true);}catch{state=Career.newGame(true);storageFailure();}if(!state.mon)Career.adopt(state,Career.examples[0],'Scout');
    scene('ranch');sandbox();
  }
  function sandbox(){
    if(!state.debug)return;
    const options=Career.families.map(f=>'<option value="'+esc(f.code)+'" '+(f.name===state.mon?.family?'selected':'')+'>'+esc(f.name)+'</option>').join('');
    panel({eyebrow:'Isolated save · Sandbox',title:'Playtest bench',body:'<p>Choose a subject for an isolated playtest. Time skips and chapter shortcuts apply to the sandbox career.</p><label>Family <select id="debug-family">'+options+'</select></label><label> Opponent <select id="debug-kind">'+['practice','rematch','boss','wild','forest','basin','ridge','market','amber','warden','tournament'].map(k=>'<option>'+k+'</option>').join('')+'</select></label><label>Frontier <select id="debug-region">'+Object.entries(Career.regions).map(([id,r])=>'<option value="'+id+'">'+r.name+'</option>').join('')+'</select></label><label>Cup rank <select id="debug-rank">'+Career.ranks.map(r=>'<option>'+r+'</option>').join('')+'</select></label>',actions:[
      A('Summon selected family',()=>{const code=$('#debug-family').value;if(state.mon)Career.retire(state);Career.adopt(state,code,Career.generate(code).family);save();sandbox();}),
      A('Advance five weeks',()=>{const msg=Career.advanceDebug(state,5);save();sandbox();toast(msg);}),
      A('Face selected opponent',()=>{const kind=$('#debug-kind').value;if(!state.mon)return toast('Summon a partner first.');if(['rematch','boss'].includes(kind))unlockSandbox();if(kind==='warden'){sandboxPort('market');Career.beginTrip(state);Career.surveyMark(state);scene('market');}startBattle(kind,$('#debug-rank')?.value||'E');}),
      A('Visit selected frontier',()=>{const dest=$('#debug-region').value;sandboxPort(dest);save();scene('ranch');}),
      A('Explore the sandbox',close),A('Return to title',title)]});
  }
  function sandboxPort(dest){
    if(!state.debug)throw Error('Sandbox command requires a sandbox career.');
    if(state.trip)Career.endTrip(state);unlockSandbox();
    if(['basin','ridge','market'].includes(dest)&&!flag('forest')){
      Career.travel(state,'forest');Career.beginTrip(state);Career.discover(state,'forest');Career.endTrip(state);
    }
    for(const [region,choice,needed] of [['basin','spillway',['ridge','market']],['ridge','lamps',['market']]]){
      if(needed.includes(dest)&&!state.surveys[region]){
        Career.travel(state,region);Career.beginTrip(state);Career.surveyMark(state);Career.survey(state,choice);Career.endTrip(state);
      }
    }
    Career.travel(state,dest);
  }
  function unlockSandbox(){
    if(!state.debug)throw Error('Sandbox command requires a sandbox career.');
    if(!flag('echo')){Career.beginTrip(state);Career.discover(state,'echo');Career.endTrip(state);}
    if(!flag('rematch'))Career.battleResult(state,'rematch','win');
    if(!flag('boss'))Career.battleResult(state,'boss','win');
    save();
  }
  function pauseExplore(){
    const origin=mode==='sea'?Mischara.docks[state.trip.homeCove?'cove':state.trip.homePort||'coast']:null;
    panel({eyebrow:'Windlass · Travel desk',title:'Journey menu',body:'<p>Week '+state.week+' · '+esc(locations[mode]||(mode==='sea'?'Under sail':''))+'</p>',
      actions:[A(mode==='sea'?'Return to helm':'Resume walking',close),...(origin?[A('Return to '+origin.name,pickup,'Finish outing · 1 week'),A('Check the voyage pack',()=>Journal.open('trailPack'))]:[]),...(mode==='ranch'?[A('Return to raising',endRoam,'No week cost')]:[]),A('Open field journal',()=>Journal.open('journal')),A('Save & transfer',()=>Journal.open('saves')),A('Controls & sound',()=>Journal.open('settings')),...(state.debug?[A('Sandbox bench',sandbox)]:[]),A('Return to title',()=>{save();title();})]});
  }
  function focusMove(amount){
    const root=modal()?$('#pane'):$('#title-host');
    const buttons=[...root.querySelectorAll('button:not(:disabled),input:not(:disabled),select,summary,textarea')].filter(el=>el.offsetParent!==null);
    const i=buttons.indexOf(document.activeElement);buttons[(i+amount+buttons.length)%buttons.length]?.focus();
  }
  function back(){
    if(modal()){guard(pageBack||close);return;}
    if(mode==='battle')return pauseBattle();if(exploration()||mode==='sea')pauseExplore();
  }
  window.addEventListener('keydown',e=>{
    if(!touch||!(/^(INPUT|TEXTAREA)$/.test(e.target.tagName)))device='keyboard';GameAudio.unlock();
    if(e.code==='Escape'){e.preventDefault();if(!e.repeat)back();return;}
    const editing=/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
    if(modal()){
      if(!editing&&['ArrowDown','ArrowUp'].includes(e.code)){e.preventDefault();focusMove(e.code==='ArrowDown'?1:-1);}
      return;
    }
    if(mode==='title'||editing)return;
    if(['Tab','F5','F11','F12'].includes(e.code)||e.ctrlKey||e.metaKey||e.altKey)return;
    held.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault();
    if(e.repeat)return;
    const k=settings.bindings;
    if(mode==='battle'){for(let i=0;i<4;i++)if(e.code===k['slot'+(i+1)])Battle.attack(i);return;}
    if(mode==='sea'){
      if(e.code===k.interact)guard(Voyage.disembark);
      if(e.code===k.journal)Journal.open('journal');
      if(e.code==='KeyM')Journal.open('atlas');
      return;
    }
    if(!exploration())return;
    if(e.code===k.interact || e.code==='Enter'){e.preventDefault();guard(()=>interact());}
    else if(e.code===k.journal)Journal.open('journal');
    else if(e.code==='KeyM')routeBook();
    else if(e.code===k.jump)jump=true;
    else if(e.code===k.recenter)recenter=true;
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  const blur=()=>{held.clear();stopTravel();drag=null;jump=recenter=false;lookX=lookY=0;storeTrail();if(mode==='sea')save();if(mode==='battle'&&!modal())pauseBattle();};
  function suspend(){blur();cancelAnimationFrame(raf);raf=0;lastTime=lastPaint=0;GameAudio.suspend();}
  function wake(){if(!graphicsLost&&!document.hidden&&!raf){lastTime=lastPaint=0;raf=requestAnimationFrame(frame);}}
  window.addEventListener('blur',blur);window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',wake);
  document.addEventListener('freeze',suspend);document.addEventListener('resume',wake);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else wake();});
  window.addEventListener('orientationchange',blur);
  window.matchMedia('(orientation: landscape)').addEventListener('change',()=>{if(touch)blur();});
  window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen'){
    device='touch';touch=true;document.documentElement.classList.add('touch-ui');
  }GameAudio.unlock();},{capture:true});
  const canvas=$('#world');canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&exploration()&&!modal()){drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();graphicsLost=true;suspend();toast('Graphics interrupted. Your journey is paused.');});
  canvas.addEventListener('webglcontextrestored',()=>{try{World.recover(renderState());graphicsLost=false;lastViewport='';wake();toast('Graphics restored.');}catch{toast('Reopen the game to restore the graphics. Your saved career is available.');}});
  canvas.addEventListener('pointermove',e=>{if(drag){lookX-=(e.clientX-drag[0])*.006;lookY+=(e.clientY-drag[1])*.004;drag=[e.clientX,e.clientY];}});
  canvas.onlostpointercapture=canvas.onpointerup=()=>{drag=null;};
  resetFinger=TouchTravel.bind(canvas,{canWalk:()=>exploration()&&!modal(),orbit:(dx,dy)=>{lookX-=dx*.006;lookY+=dy*.004;},
    walk:(x,y)=>{
      const face=World.siteAt(x,y);
      if(face){visit(face);return;}
      const point=World.groundAt(x,y);
      if(!point){toast('Tap the trail below the horizon, or choose Route book.');return;}
      const site=World.stations().find(s=>Math.hypot(s.x-point.x,s.z-point.z)<=1.5);
      if(site){visit(site);return;}
      visitId='';if(!World.walkTo(point))toast('The way is blocked. Tap a closer patch of ground.');
    }});
  function padInput(dt){
    let pad;try{pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean);}catch{}
    if(!pad){if(device==='gamepad')device=touch?'touch':'keyboard';padLast=[];return {x:0,z:0,rx:0,ry:0};}
    const now=pad.buttons.map(b=>b.pressed),edge=n=>now[n]&&!padLast[n];const map=settings.padBindings;
    const axis=n=>Math.abs(pad.axes[n]||0)>.18?pad.axes[n]:0;
    if(now.some(Boolean)||axis(0)||axis(1)||axis(2)||axis(3)){device='gamepad';GameAudio.unlock();}
    if(modal()||mode==='title'){
      if(edge(12)||edge(14))focusMove(-1);else if(edge(13)||edge(15))focusMove(1);
      if(edge(map.back))back();else if(edge(map.confirm))document.activeElement?.click();
    }else if(mode==='battle'){
      if(edge(map.menu))pauseBattle();
      else for(let i=0;i<4;i++)if(edge(map['slot'+(i+1)]))Battle.attack(i);
    }else if(mode==='sea'){
      if(edge(map.back)||edge(map.menu))pauseExplore();
      else if(edge(5))Journal.open('atlas');
      else if(edge(map.confirm))guard(Voyage.disembark);
    }else if(exploration()){
      if(edge(map.confirm))guard(()=>interact());if(edge(map.back))pauseExplore();if(edge(map.menu))Journal.open('journal');
      if(edge(map.jump))jump=true;if(edge(map.recenter))recenter=true;if(edge(5))routeBook();
    }
    padLast=now;return {x:axis(0),z:-axis(1),rx:-axis(2)*dt*2.4,ry:axis(3)*dt*1.4};
  }
  function updateMarkers(){
    const marks=$('#marks');if(modal())return;
    marks.setAttribute('aria-hidden',String(!touch));
    const chosen=[];const goal=objective()[1];
    const list=World.markers().sort((a,b)=>(b.id===goal)-(a.id===goal)||a.distance-b.distance);
    for(const p of list){
      if(chosen.length>=(touch?3:4))break;
      let mark=marks.querySelector('[data-site="'+p.id+'"]');
      if(!mark||mark.tagName!==(touch?'BUTTON':'SPAN')){
        mark?.remove();mark=document.createElement(touch?'button':'span');mark.className='marker';mark.dataset.site=p.id;
        if(touch){mark.type='button';mark.setAttribute('aria-label','Visit '+p.name);mark.onclick=()=>visit(World.stations().find(s=>s.id===p.id));}
        mark.append(document.createElement('span'));marks.append(mark);
      }
      const label=(p.id===goal?'◇ ':'')+p.name;
      if(mark.firstChild.textContent!==label)mark.firstChild.textContent=label;
      mark.hidden=false;
      const width=mark.offsetWidth,half=width*.5,left=Math.max(half+4,Math.min(marks.clientWidth-half-4,p.x));
      mark.style.left=left+'px';mark.style.top=p.y+'px';
      const rect=mark.getBoundingClientRect();
      if(chosen.some(q=>rect.left<q.rect.right+5&&rect.right+5>q.rect.left&&rect.top<q.rect.bottom+3&&rect.bottom+3>q.rect.top)){mark.remove();continue;}
      chosen.push({id:p.id,rect});
    }
    for(const el of [...marks.children])if(!chosen.some(p=>p.id===el.dataset.site))el.remove();
    const item=World.near(),box=$('#interaction');
    if(item?.id!==near?.id||box.dataset.device!==device){
      box.dataset.device=device;box.replaceChildren();if(item){const btn=document.createElement('button');btn.className='near';btn.innerHTML='<kbd>'+esc(prompt('interact','confirm'))+'</kbd>'+esc(item.name);btn.onclick=()=>guard(()=>interact());box.append(btn);}
      near=item;
    }
  }
  let hudSignature='',lastViewport='';
  function frame(time){
    raf=0;if(document.hidden)return;
    raf=requestAnimationFrame(frame);
    if(structuredRanch()&&!modal())ranchDesk();
    const on=!modal(),size=canvas.clientWidth+'x'+canvas.clientHeight;
    const interval=touch?(on||mode==='shrine'?1000/30:1000/12):0;
    if(size===lastViewport&&lastPaint&&time-lastPaint+.8<interval)return;
    const dt=lastTime?Math.min(.1,Math.max(0,(time-lastTime)/1000)):0;
    lastTime=lastPaint=time;
    const gauge=document.querySelector('.tide-gauge i');
    if(gauge){const t=World.tide();gauge.style.left=(t*97)+'%';const label=t<=.34?'Ebb · cast now':'Swell · wait for the water to drop';const word=$('#tide-word');if(word.textContent!==label)word.textContent=label;}
    const pad=padInput(dt),k=settings.bindings,pressed=(...keys)=>keys.some(key=>held.has(key))?1:0;
    if(mode==='battle'&&on)Battle.tick(dt,{approach:Math.max(pressed(k.approach,'ArrowUp','ArrowRight','KeyD'),pad.x,pad.z),retreat:Math.max(pressed(k.retreat,'ArrowDown','ArrowLeft','KeyA'),-pad.x,-pad.z)});
    if(mode==='sea'){
      Voyage.tick(dt,{x:pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+pad.x,
        z:pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')+pad.z,now:time,active:on});
      return;
    }
    const x=pressed('KeyD')-pressed('KeyA')+pad.x,z=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')+pad.z;
    const input=on?{x,z,sprint:pressed('ShiftLeft','ShiftRight'),jump,recenter,lookX:(lookX+dt*1.9*(pressed('ArrowLeft')-pressed('ArrowRight'))+pad.rx)*settings.sensitivity,lookY:(lookY+pad.ry)*settings.sensitivity}:{};
    const frozen=(mode==='battle'||mode==='overland')&&!on&&size===lastViewport;
    if(!frozen)World.tick(mode==='battle'&&!on?0:dt,input,renderState());
    lastViewport=size;
    if(mode==='battle')Battle.paintStage();sceneSeconds+=dt;lookX=lookY=0;jump=recenter=false;
    if(exploration()&&on){
      if(mode==='overland')syncWalk();
      if(x||z)visitId='';
      const target=World.destination(),pin=$('#trail-pin');
      const point=touch&&target?World.floorPoint(target.x,target.z):null;
      pin.hidden=!point;if(point){pin.style.left=point.x+'px';pin.style.top=point.y+'px';}
      if(visitId){
        const site=World.stations().find(s=>s.id===visitId),p=World.position();
        if(site&&Math.hypot(site.x-p.x,site.z-p.z)<=1.65){stopTravel();guard(()=>interact(site.id));}
        else if(!target){visitId='';toast('Walk closer to visit this landmark.');}
      }
      if(time-trailTime>4500){storeTrail();trailTime=time;}
      if(time-lastHUD>140){
        updateMarkers();
        const sig=[mode,state.week,state.coins,state.mon?.id,state.mon?.form,objective()[0],device,mode==='overland'?World.stations()[0]?.id:''].join('/');
        if(sig!==hudSignature){hud();hudSignature=sig;}lastHUD=time;
      }
    }
  }
  $('#objective').onclick=$('#route').onclick=routeBook;$('#openJournal').onclick=$('#menu').onclick=()=>Journal.open('journal');
  $('#jump-touch').onclick=()=>{jump=true;};$('#center-touch').onclick=()=>{recenter=true;};
  $('#travel-menu').onclick=pauseExplore;$('#morning').onclick=morning;
  window.App={prepareUpdate,get state(){return state;},get mode(){return mode;},get inTitle(){return mode==='title';},settings,applySettings,save,scene,panel,title,toast,close,morning,beginRoam,ranchDesk,activityResult,localPractice,prompt,pauseBattle,replaceState,adopt:shrine};
  try{World.init(canvas);applySettings();title();wake();}
  catch(error){panel({eyebrow:'Startup',title:'The game could not start',body:'<p>'+esc(error.message)+'</p>',actions:[A('Retry',()=>location.reload())]});console.error(error);}
})();
