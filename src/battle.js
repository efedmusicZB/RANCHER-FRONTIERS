/* Brine Circuit combat. Distances are deck metres, timings are active seconds. */
(() => {
  'use strict';
  const moves = {};
  function technique(id, name, range, cost, force, stat, style, windup, recovery, description, extra = {}) {
    moves[id] = {id, name, range, cost, force, stat, style, windup, recovery, description, ...extra};
  }
  technique('jab','Tap Strike','Near',11,14,'POW','contact',.17,.37,'A quick opening jab. Cheap enough to use after a heavy swing.');
  technique('snap','Heel Flick','Near',12,16,'SPD','contact',.19,.32,'A fast turning kick. Pushes the opponent away.',{push:.55});
  technique('shove','Shoulder Check','Near / Mid',25,20,'POW','contact',.37,.66,'A driving check. Interrupts a winding charge and pushes it back.',{push:1.2,interrupt:true});
  technique('bolt','Salt Bolt','Mid / Far',19,18,'INT','projectile',.34,.58,'A straight shot across the deck. Strongest in a recovery opening.');
  technique('slam','Anchor Drop','Near',35,39,'POW','contact',.63,.9,'A heavy two-footed impact. Costs a third of your GUTS.',{push:.8});
  technique('dart','Reed Needle','Mid / Far',12,13,'SPD','projectile',.23,.43,'A quick long-range dart to keep pressure on a moving target.');
  technique('flare','Lantern Flare','Mid / Far',33,37,'INT','projectile',.56,.82,'An arcing burst. Save enough GUTS to use it after a miss or stagger.');
  technique('drain','Hollow Note','Near / Mid',19,12,'INT','utility',.30,.6,'A hollow pulse. Withers 18 enemy GUTS, delaying its next attack.',{wither:18});
  technique('echo','Echo Break','Any',17,17,'INT','utility',.16,.46,'Answer a charge during its windup. Interrupts, Withers, and exposes the attacker.',{wither:12,interrupt:true});
  technique('gust','Crosswind','Mid / Far',22,22,'SPD','projectile',.39,.57,'A compressed wind blade travels down the lane and drives the opponent back.',{push:1.35});
  technique('brace','Keel Brace','Any',16,0,'DEF','guard',.22,.35,'Brace for 2.8 seconds. Absorb 60% of the next hit and hold your ground.');
  technique('rush','Breakwater Lunge','Near / Mid',36,32,'POW','charge',1.34,1.7,'A committed lunge. Retreat 1.25 m after the tell or interrupt.',{charge:true,push:.8});
  technique('bell','Bell Rush','Any',38,47,'POW','charge',1.85,2.35,'The bell sends a heavy charge straight ahead. Retreat 1.25 m during the tell or interrupt.',{charge:true,push:1});
  technique('starfall','Starfall Stamp','Near / Mid',38,44,'POW','contact',1.15,1.06,'Spring above a lantern constellation and drive both feet into the deck. A fast defender can block the landing.',{push:1.35});
  technique('bankrise','Bankrise','Near / Mid',40,45,'POW','contact',1.30,1.12,
    'Only Napybara can turn a stamping run into a rising wave of river stones. Snoball carries powder snow in its wake.',{push:1.40});
  const defenseTypes = {starfall:'block',bankrise:'block',
    jab:'dodge', snap:'dodge', shove:'block', bolt:'dodge', slam:'block', dart:'dodge',
    flare:'block', drain:'block', echo:'block', gust:'dodge', brace:'guard', rush:'block', bell:'block'
  };
  const attackBeats = {jab:.49,snap:.61,shove:.66,bolt:.66,slam:.96,dart:.53,flare:.94,drain:.74,echo:.50,gust:.78,brace:.55};
  for(const move of Object.values(moves)){
    move.defense=defenseTypes[move.id];
    if(attackBeats[move.id])move.windup=attackBeats[move.id];
  }
  const opponents = {
    watchwing:['Watchwing','Night-mail sentinel','watch','wing','#687fa1','#f4c783',137,103,9.1],
    practice:   ['Nix','Quay practice','rival','runner','#b46d4e','#ffe3a2',128,91,7.8],
    rematch:    ['Nix','Quay rematch','rival','runner','#b46d4e','#ffe3a2',173,103,8.3],
    boss:       ['Tollback','The harbor bell','bell','shell','#448f87','#ffc26c',170,104,10],
    wild:       ['Pebblekip','Coastal encounter','brawler','runner','#80964d','#f7d18a',83,77,7],
    tournament: ['Vela','E-class qualifier','ranged','wing','#965c93','#a6ebe1',125,98,8.5],
    warden:     ['Dialfin','Office signal trial','captain','fin','#5289a1','#f1bd72',192,128,9.6],
    basin:      ['Cinderhide','Volcanic encounter','breaker','brute','#bc6854','#eec47b',144,108,8.7],
    ridge:      ['Frostwing','Alpine encounter','kite','wing','#88b9c7','#e9e2b0',153,115,9.2],
    market:     ['Pennant','Dockside exhibition','rival','runner','#957197','#efd3a2',164,119,9.3],
    arch:       ['Old Watch','Tern Arch encounter','kite','wing','#8694ad','#e5daad',208,142,10],
    amber:      ['Drowsybank','Amberwilds meadow','breaker','brute','#b08055','#dba350',142,108,7.4],
    forest:     ['Mosswake','Forest encounter','ranged','drake','#446b59','#d2dc87',127,96,8.5]
  };
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const band = gap => gap < 3.5 ? 'Near' : gap <= 6.8 ? 'Mid' : 'Far';
  const windows = {'Near':[0,3.85], 'Mid':[3.15,7.15], 'Far':[6.45,20],
    'Near / Mid':[0,7.15], 'Mid / Far':[3.15,20], 'Any':[0,20]};
  function inRange(move, gap) {
    const [low,high] = windows[move.range];
    return gap >= low && gap <= high;
  }
  function fighter(name,profile,stats,hp,rate,x,loadout) {
    return {name,rig:profile.rig,color:profile.color,accent:profile.accent,form:profile.form,profile,
      family:profile.family,temperament:profile.temperament, stats, hp, hpMax:hp, guts:55,rate,distance:x,
      phase:'idle', progress:0, move:'contact', action:null, stun:0, hit:0, miss:0, loadout,
      lastDamage:'',lastAttack:'',movement:0,attackCount:0,previousMove:'',repeats:0,guard:0,ward:0};
  }
  // POW, INT, SPD and DEF offsets express a fighter’s habit within its strength band.
  const builds={ranged:[-9,8,5,-9],wither:[-6,5,-1,-10],rival:[8,-8,0,-6],
    kite:[-13,5,10,-13],breaker:[9,-15,-14,4],captain:[2,4,0,-8],
    bell:[9,-12,-15,4],brawler:[5,-12,-4,-8],watch:[-6,5,4,-8]};
  function opponent(kind,rank='E'){
    const cup=kind==='tournament'||kind==='mash'?globalThis.Career?.cups?.[rank]:null;
    const world=typeof Mischara==='undefined'?require('./mischara.js'):Mischara;
    const port=world.ports[kind],shore=port?.shore;
    const tier=shore?world.circuit.indexOf(kind):0;
    const [name,title,habit,rig,color,accent,hp,strength,rate]=cup&&kind==='mash'
      ? ['Meridian','MISCHARA MASH · '+rank,'captain','drake','#547a8d','#f8bf77',cup.hp+17,cup.strength+9,cup.rate+.45]
      : cup? [cup.name,rank+' · '+cup.title,cup.habit,cup.rig,cup.color,cup.accent,cup.hp,cup.strength,cup.rate]
      : opponents[kind]||(shore?[port.breed,port.name,'breaker','brute',port.palette,'#dcc18f',118+tier*8,78+tier*5,8+tier*.2]:opponents.practice);
    const [pow,int,spd,def]=builds[habit];
    const stats={LIF:Math.round((hp-70)/.85),POW:strength+pow,INT:strength+int,SPD:strength+spd,DEF:strength+def};
    return {name,title,habit,rig,color,accent,hp,rate,stats};
  }
  function create(kind,mon,rng=Math.random,rank='E',initialLife) {
    const {name,title,habit,rig,color,accent,hp,rate,stats:enemyStats}=opponent(kind,rank);
    const stats = mon.stats;
    const maxLife = (globalThis.Career || require('./career.js')).maxLife(mon);
    const player = fighter(mon.name,mon,stats,maxLife,mon.gutsRate,-2.4,mon.loadout.slice());
    if(initialLife!==undefined)player.hp=clamp(initialLife,1,player.hpMax);
    player.guts=clamp(61-(mon.fatigue || 0)*.26,35,75);
    const wildlife=typeof Wildlife==='undefined'?require('./wildlife.js'):Wildlife;
    const habitat=kind==='wild'?'coast':kind;
    const world=typeof Mischara==='undefined'?require('./mischara.js'):Mischara;
    const species=wildlife.wild[habitat]||world.docks[habitat]?.breed;
    const anatomy=species?wildlife.profile(species,habitat):{};
    const opponentProfile={name,rig,color,accent,form:name,family:name,...anatomy,temperament:habit==='ranged'?'Watchful':'Bold'};
    const enemy = fighter(name,opponentProfile,enemyStats,hp,rate,2.4,[]);
    return {kind,rank,title,habit,rng,player,enemy,shot:null,turn:0,blocks:0,dodges:0,time:60,elapsed:0,paused:false,done:false,gap:4.8,band:'Mid',
      decision:.85, aiCount:0,bell:false,fx:null,log:'Read the distance. Watch their feet.',event:0,logStyle:'',logAge:0,
      exploits:0, evades:0, interrupts:0, damageTaken:0, impacts:[], impactHold:0, finishTime:0, outcome:null};
  }
  function note(s,message,style='') {s.log=message; s.logStyle=style; s.logAge=0; s.event++;}
  function sound(s,name) {if(s.audio) globalThis.GameAudio?.sfx(name);}
  const castSounds={starfall:'starcast',slam:'anchor-lift',drain:'hollow-call',echo:'echo'};
  const hitSounds={starfall:'starcrash',slam:'anchor-land',drain:'wither'};
  function startShot(s,attacker){
    const defender=attacker===s.player?s.enemy:s.player;
    const action=attacker.action, move=action.spec;
    const opening=defender.phase==='recovery' && (defender.action.duration>=.8 || defender.stun>0);
    const interrupted=!!(move.interrupt && defender.phase==='windup' && defender.action.spec.charge);
    const read=attacker===s.player && (s.habit==='rival' || s.kind==='tournament'&&['B','A','S'].includes(s.rank)) && attacker.previousMove===move.id && attacker.repeats>=2;
    const speed=(defender.stats.SPD-attacker.stats.SPD)/(defender.stats.SPD+attacker.stats.SPD+45);
    const defensiveChance=clamp((move.defense==='block'?.14:.105)+speed*.60,.035,.52);
    const roll=s.rng();
    let result='hit';
    if(move.style==='guard')result='ward';
    else if(move.charge && s.gap-action.lockedGap>=1.25)result='evaded';
    else if(interrupted)result='interrupt';
    else if(defender.ward>0 || read)result='block';
    else if(!opening && roll>.982)result='miss';
    else if(!opening && roll>1-defensiveChance-.018)result=move.defense;
    const impactAt=Math.max(.001,action.duration-action.t);
    const follow=move.charge?.43:move.force>=32?.44:move.style==='guard'?.22:.27;
    s.shot={side:attacker===s.player?'player':'enemy',id:move.id,turn:++s.turn,result,opening,
      read,t:0,impactAt,follow,duration:impactAt+follow,resolved:false};
    attacker.movement=defender.movement=0;
    return s.shot;
  }
  function select(s,actor,move) {
    if(s.paused || s.done || !move) return false;
    const player = actor===s.player;
    if(s.shot){
      if(player)note(s,s.shot.side==='enemy'?'Defending • watch the incoming Technique':'Committed • finish this Technique','blocked');
      return false;
    }
    if(actor.phase !== 'idle'){
      if(player) note(s,actor.phase==='windup'?'Committed • finish this Technique':'Recovering • wait for the next beat','blocked');
      return false;
    }
    if(!inRange(move,s.gap)){
      if(player) note(s,'Range • '+move.name+' needs '+move.range,'blocked');
      return false;
    }
    if(actor.guts<move.cost){
      if(player) note(s,'Low GUTS • '+move.name+' needs '+move.cost,'low');
      return false;
    }
    actor.guts-=move.cost;
    actor.move=move.style; actor.phase='windup'; actor.progress=0;
    actor.action={spec:move,t:0,duration:move.windup,lockedGap:s.gap};
    actor.lastAttack=move.name; actor.attackCount++;
    if(player) note(s,move.name+' • committed','accept');
    if(move.charge){
      s.bell=move.id==='bell';
      note(s,move.name+'! Back away or interrupt.','tell');
      sound(s,s.bell?'bell':'charge');
    }else {
      startShot(s,actor);
      sound(s,castSounds[move.id]||(move.style==='contact'?'swing':move.style==='guard'?'focus':'cast'));
      if(s.audio)globalThis.GameAudio?.call?.(actor.profile,'attack');
    }
    return true;
  }
  function feedback(s,side,kind,move,point,details={}) {
    const start=s.elapsed, id=move.id, heavy=move.force>=32;
    const event={side,kind,id,point,start,heavy,...details,progress:0};
    s.fx=event;
    // Hold a weighty contact for a few display frames. An exact pause also
    // freezes this timer, keeping action and sound cues aligned on resume.
    if(kind!=='miss')s.impactHold=Math.max(s.impactHold,details.interrupt||details.crit?.068:heavy?.050:.018);
    s.impacts=s.impacts.filter(f=>start-f.start<.8).concat(event).slice(-4);
  }
  function recovery(actor,length,spec) {
    actor.action={spec,t:0,duration:length,lockedGap:actor.action?.lockedGap};actor.phase='recovery';actor.progress=0;
  }
  function resolve(s,actor,target) {
    const action=actor.action, m=action.spec, player=actor===s.player, side=player?'player':'enemy';
    const shot=s.shot || startShot(s,actor);
    shot.resolved=true;
    if(m.style==='guard'){
      actor.ward=2.8;recovery(actor,m.recovery,m);note(s,'Braced • next hit softened for 2.8 seconds','accept');sound(s,'guard');return;
    }
    const point=target.distance;
    const evade=shot.result==='evaded', dodge=shot.result==='dodge';
    const opening=shot.opening, interrupt=shot.result==='interrupt';
    const miss=evade||dodge||shot.result==='miss';
    recovery(actor,m.recovery,m);
    if(m.charge) s.bell=false;
    if(miss){
      actor.miss=1;
      if(evade && !player) s.evades++;
      if(dodge)s.dodges++;
      note(s,evade?'Charge evaded • punish the recovery':dodge?target.name+' dodges '+m.name:m.name+' missed','miss');
      feedback(s,side,'miss',m,point,{defense:shot.result});sound(s,'miss');return;
    }
    // Nix spots a repeated approach. Alternating two moves resets the read immediately.
    const guarded=shot.result==='block';
    actor.repeats=actor.previousMove===m.id ? actor.repeats+1 : 1;
    actor.previousMove=m.id;
    if(guarded){target.guard=1;s.blocks++;}
    const crit=!interrupt && !guarded && s.rng()<.065;
    const ratio=clamp((actor.stats[m.stat]+65)/(target.stats.DEF+65),.48,2.5);
    const braced=target.ward>0;
    const damage=Math.max(1,Math.round(m.force*ratio*(opening?1.5:1)*(crit?1.42:1)*(braced?.40:guarded?(shot.read?.16:.28):1)));
    target.hp=Math.max(0,target.hp-damage);target.hit=1;target.lastDamage=m.name;
    const drain=guarded?0:(m.wither||0);
    const gutsLost=Math.min(drain,target.guts);
    target.guts-=gutsLost;
    if(braced)target.ward=0;
    if(m.push&&!guarded)target.distance+=m.push*(player?1:-1);
    if(interrupt){
      const stopped=target.action.spec;
      recovery(target,stopped.recovery+.35,stopped);target.stun=target.action.duration;s.bell=false;
      if(player)s.interrupts++;
    }
    if(player && opening && !guarded)s.exploits++;
    if(!player)s.damageTaken+=damage;
    const effect=braced?'Braced':guarded?(shot.read?'Read! Switch Techniques':target.name+' blocks'):interrupt?'Interrupt':opening?'Opening':crit?'Critical':m.name;
    note(s,effect+' • '+damage+' damage'+(gutsLost?' · −'+Number(gutsLost.toFixed(1))+' GUTS':''),player?'hit':'hurt');
    feedback(s,side,m.style,m,point,{crit,interrupt,guarded,braced,defense:shot.result,damage,gutsLost});
    const impactSound=hitSounds[m.id]||(m.force>=32||crit?'heavy':m.style==='utility'?'wither':m.style==='projectile'?'projectile':'hit');
    sound(s,guarded?'guard':interrupt?'interrupt':impactSound);
  }
  function advanceActor(s,a,b,dt,live=true) {
    a.ward=Math.max(0,a.ward-dt);a.guard=Math.max(0,a.guard-dt*2);a.hit=Math.max(0,a.hit-dt*3.3);a.miss=Math.max(0,a.miss-dt*2.9);a.stun=Math.max(0,a.stun-dt);
    if(live)a.guts=Math.min(100,a.guts+a.rate*dt*(a.phase==='idle'?1:.35));
    if(!a.action) return;
    a.action.t+=dt;
    a.progress=Math.min(1,a.action.t/a.action.duration);
    if(a.progress<1)return;
    if(a.phase==='windup')resolve(s,a,b);
    else {a.phase='idle';a.action=null;a.progress=0;}
  }
  function ai(s,dt) {
    const a=s.enemy;
    if(a.phase!=='idle') {a.movement=0;return;}
    const gap=s.gap;
    let toward=gap>4.8?1:gap<2.7?-.38:0;
    if(s.habit==='watch')toward=gap<4.4?-.85:gap>6.8?.75:0;
    if(s.habit==='ranged')toward=gap<4.3?-.85:gap>6.4?.58:0;
    if(s.habit==='brawler'||s.habit==='breaker')toward=gap>2.9?1:0;
    if(s.habit==='wither')toward=gap>4.2?1:gap<2.1?-.5:0;
    if(s.habit==='kite')toward=gap<6.85?-.88:gap>8.1?.7:0;
    if(s.habit==='captain')toward=a.guts>59?(gap>3?1:0):gap<5.4?-.83:0;
    const elite=s.kind==='tournament'&&['B','A','S'].includes(s.rank);
    const pursuit=elite&&s.rank==='S'&&a.hp<=a.hpMax*.50;
    if(pursuit)toward=gap>2.9?1:0;
    a.movement=-toward;a.distance-=toward*(elite?3.13:2.55)*dt;
    s.decision-=dt;
    if(s.decision>0)return;
    let id;
    if(s.habit==='rival'){
      if(s.kind==='tournament'&&s.rank==='C'&&s.aiCount%2===1&&a.guts>=25)id=gap<=3.85?'jab':'bolt';
      else if(a.guts>=36 && gap<=7.15)id='rush';
      else if(a.guts>22 && gap<3.7)id='jab';
      else if(gap>7.15 && a.guts>47)id='bolt';
    } else if(s.habit==='bell'){
      if(a.guts>=38 && s.aiCount%3!==2)id='bell';
      else if(a.guts>=23 && s.aiCount%3===2)id=gap<3.85?'jab':'bolt';
    } else if(s.habit==='watch'){
      if(s.aiCount%3===0&&a.guts>=36&&gap<=7.15)id='rush';
      else if(a.guts>=25&&gap>=3.15)id=s.aiCount%3===1?'gust':'dart';
      else if(a.guts>=25&&gap<=3.85)id='shove';
    } else if(s.habit==='wither'){
      if(s.aiCount%2===0 && gap<=7.15 && a.guts>=20 && s.player.guts>17)id='drain';
      else if(a.guts>=26 && gap<=7.15)id='shove';
      else if(a.guts>31 && gap>=3.15)id='bolt';
    } else if(s.habit==='breaker'){
      if(elite&&a.guts>=43&&!a.ward&&s.aiCount%4===0&&s.player.attackCount>0)id='brace';
      else if(a.guts>=36 && gap<=7.15 && s.aiCount%3!==1)id='rush';
      else if(a.guts>=27 && gap<3.85)id='jab';
      else if(a.guts>=48 && gap>6.8)id='bolt';
    } else if(s.habit==='captain'){
      if(pursuit&&a.guts>=36&&gap<=7.15&&s.aiCount%3===1)id='rush';
      else if(pursuit&&gap<=3.85&&a.guts>=35)id='slam';
      else if(elite&&!pursuit&&a.guts>=31&&s.aiCount%3===1&&gap>=3.15)id='gust';
      else if(a.guts>=52 && gap<=7.15 && s.aiCount%2===0)id='rush';
      else if(a.guts>=40 && gap>=3.15)id='flare';
      else if(a.guts>=29 && gap<=3.85)id='shove';
      else if(a.guts>=24 && gap<=6.5 && s.player.guts>=17 && a.previousMove!=='drain')id='drain';
    } else if(s.habit==='ranged' || s.habit==='kite'){
      if(s.habit==='kite'&&a.guts>=28&&gap>=3.15&&s.aiCount%3===0)id='gust';
      else if(gap<3.85 && a.guts>=25)id='shove';
      else if(a.guts>=37 && s.aiCount%3===0)id='flare';
      else if(a.guts>=20)id='dart';
    } else if(a.guts>=35 && gap<3.85)id='slam';
    else if(a.guts>=15 && gap<3.85)id='jab';
    else if(a.guts>=35 && gap>6.7)id='bolt';
    if(id && select(s,a,moves[id])) {s.aiCount++;s.decision=s.habit==='ranged'?.68:.55;}
    else s.decision=.12;
  }
  function axes(s) {
    const a=s.player,b=s.enemy;
    a.distance=clamp(a.distance,-7,6);b.distance=clamp(b.distance,-6,7);
    const gap=b.distance-a.distance;
    if(gap<1.25) {
      const mid=clamp((a.distance+b.distance)/2,-6.375,6.375);
      a.distance=mid-.625;b.distance=mid+.625;
    }
    s.gap=b.distance-a.distance;s.band=band(s.gap);
  }
  function finish(s,reason) {
    if(s.done)return;
    s.done=true;s.bell=false;
    const delta=s.player.hp*s.enemy.hpMax-s.enemy.hp*s.player.hpMax;
    const outcome=reason==='escape'?'escape':delta===0?'draw':delta>0?'win':'loss';
    let summary=reason==='escape'?'You called your partner back safely.':
      reason==='time'?'Time • '+Math.round(100*s.player.hp/s.player.hpMax)+'% to '+Math.round(100*s.enemy.hp/s.enemy.hpMax)+'% HP. '+(delta===0?'Exact tie.':'Higher remaining HP fraction takes the bout.'):
      (outcome==='win'?s.enemy.lastDamage:s.player.lastDamage)+' decided the bout.';
    if(s.interrupts || s.exploits || s.evades) summary+=' '+s.interrupts+' interrupted · '+s.evades+' evaded · '+s.exploits+' recovery hits.';
    else if(outcome==='loss')summary+=' Step back during a charge, then attack during recovery.';
    s.outcome={kind:s.kind,win:outcome==='win',life:s.player.hp,outcome,reason,summary,move:s.player.lastAttack,
      exploits:s.exploits,interrupts:s.interrupts,evades:s.evades,elapsed:s.elapsed};
  }
  function step(s,dt,input={}) {
    if(s.done || s.paused || dt<=0)return;
    dt=Math.min(dt,.1);
    if(s.impactHold>0){
      const hold=Math.min(dt,s.impactHold);
      s.impactHold-=hold;dt-=hold;
      if(dt<=0)return;
    }
    const player=s.player,enemy=s.enemy;
    if(!s.shot){
      const axis=clamp((Number(input.approach)||0)-(Number(input.retreat)||0),-1,1);
      player.movement=axis*(player.phase==='idle'?1:player.phase==='recovery'?.37:0);
      player.distance+=player.movement*(3.55+Math.min(300,player.stats.SPD)*.0035)*dt;
      ai(s,dt);axes(s);
      for(const f of [player,enemy]){
        if(!s.shot && f.phase==='windup' && f.action.spec.charge && f.action.duration-f.action.t<=.36)
          startShot(s,f);
      }
    }
    if(s.shot){
      const shot=s.shot;
      const attacker=shot.side==='player'?player:enemy, defender=attacker===player?enemy:player;
      shot.t+=dt;
      advanceActor(s,attacker,defender,dt,false);
      if(shot.t>=shot.duration && shot.resolved)s.shot=null;
    }else{
      advanceActor(s,player,enemy,dt);
      if(enemy.hp>0)advanceActor(s,enemy,player,dt);
      s.time=Math.max(0,s.time-dt);
    }
    axes(s);s.logAge+=dt;
    if(s.fx && (s.fx.progress+=dt*2.75)>=1)s.fx=null;
    s.elapsed+=dt;
    if(player.hp<=0 || enemy.hp<=0)finish(s,'ko');else if(s.time<=0)finish(s,'time');
  }
  let current=null,host=null,end=null,onDamage=null,els={},pointerAxis=0,displayTimer=0,lastEvent=-1;
  const fingers=new Map();
  function releaseMovement(){
    fingers.clear();pointerAxis=0;
    for(const btn of host?.querySelectorAll('[data-d]')||[])delete btn.dataset.held;
  }
  function $q(sel){return host.querySelector(sel);}
  function paint() {
    const s=current;if(!host || !s)return;
    for(const [prefix,a] of [['p',s.player],['e',s.enemy]]){
      els[prefix+'HP'].style.transform='scaleX('+a.hp/a.hpMax+')';
      els[prefix+'G'].style.transform='scaleX('+a.guts/100+')';
      els[prefix+'Value'].textContent=a.hp+' / '+a.hpMax;
      els[prefix+'Trace'].style.transform='scaleX('+a.hp/a.hpMax+')';
      els[prefix+'Gval'].textContent=Math.floor(a.guts)+' GUTS';
    }
    if(s.kind==='tournament'&&s.rank==='S')
      $q('.bt-opp .bt-rider').textContent=s.enemy.hp<=s.enemy.hpMax*.5?'CROWN · CLOSE PURSUIT':'CROWN · LONG GUARD';
    els.time.textContent='0:'+String(Math.ceil(s.time)%60).padStart(2,'0');
    if(s.time>59)els.time.textContent='1:00';
    els.band.textContent=s.band+' · '+s.gap.toFixed(1)+' m';
    els.marker.style.left=clamp(s.gap/14*100,2,98)+'%';
    els.feed.textContent=s.log;els.feed.dataset.style=s.logStyle;
    const en=s.enemy;
    const tell=!s.shot && en.phase==='windup' && en.action.spec.charge;
    const open=en.phase==='recovery' && en.action.duration>=.8;
    els.tell.hidden=!!s.shot || !(tell || open);
    els.cinema.hidden=!s.shot || s.done;
    if(s.shot){
      const shot=s.shot,m=moves[shot.id],attacker=s[shot.side];
      const words={hit:'Impact',block:'Blocked',miss:'Miss',evaded:'Out of reach',dodge:'Sidestep',interrupt:'Interrupted',ward:'Guard set'};
      els.cinema.querySelector('small').textContent=shot.resolved?words[shot.result]:attacker.name;
      els.cinema.querySelector('b').textContent=m.name;
      els.cinema.dataset.side=shot.side;
    }
    els.tell.classList.toggle('opening',open);
    if(tell)els.tell.textContent=(s.bell?'BELL RUSH':'LUNGE')+'  /  RETREAT OR INTERRUPT';
    else if(open)els.tell.textContent='OPENING  /  STRIKE NOW';
    s.player.loadout.forEach((id,i)=>{
      const m=moves[id],btn=els.cards[i];
      const state=s.shot?(s.shot.side==='player'?'Committed':'Defending'):s.player.phase!=='idle'?(s.player.phase==='windup'?'Committed':'Recovery'):!inRange(m,s.gap)?'Out of range':s.player.guts<m.cost?'Low GUTS':'Ready';
      btn.dataset.avail=state;btn.querySelector('small').textContent=state;
    });
    els.pause.hidden=!s.paused;
    if(s.done){els.tell.hidden=false;els.tell.classList.toggle('opening',s.outcome?.win);
      els.tell.textContent=s.outcome?.reason==='ko'?'KNOCKOUT':'TIME';}
    promptKeys();
  }
  function promptKeys(){
    if(!host||!globalThis.App)return;
    els.cards.forEach((btn,i)=>{
      const prompt=App.prompt('slot'+(i+1));
      if(btn.querySelector('.bt-key').textContent!==prompt)btn.querySelector('.bt-key').textContent=prompt;
    });
  }
  function plate(side){
    return '<div class="bt-plate bt-'+side+'"><canvas class="bt-seal" width="118" height="106" aria-hidden="true"></canvas><div class="bt-vitals"><div class="bt-rider"></div><div class="bt-name"></div><div class="bt-statline"><b>HP</b><span class="bt-val"></span></div><div class="bt-bar"><em></em><i></i></div><div class="bt-energy"><div class="bt-bar guts"><i></i></div><div class="bt-gval"></div></div></div></div>';
  }
  function mount() {
    if(!host)return;
    host.innerHTML='<div class="btl-layer"><div class="bt-top">'+plate('own')+
      '<div class="bt-clock"><small>DUEL CLOCK</small><b></b><button class="bt-menu" aria-label="Pause duel" title="Pause duel">Ⅱ</button></div>'+plate('opp')+
      '</div><div class="bt-banner" hidden></div><div class="bt-cinema" hidden><small></small><b></b></div><div class="bt-floaters" aria-hidden="true"></div><div class="bt-console"><div class="bt-range"><strong></strong><div class="bt-track"><i></i></div><div class="bt-walk"><button data-d="-1">← Retreat</button><button data-d="1">Approach →</button></div></div><div class="bt-feed" aria-live="polite"></div><div class="bt-hand"></div></div><div class="bt-paused" hidden>DUEL PAUSED</div></div>';
    els={cards:[]};
    for(const [prefix,sel,a] of [['p','.bt-own',current.player],['e','.bt-opp',current.enemy]]){
      const plate=$q(sel);
      plate.querySelector('.bt-name').textContent=a.name;
      plate.querySelector('.bt-rider').textContent=prefix==='p'?'YOUR PARTNER':current.title;
      DuelHUD.portrait(plate.querySelector('canvas'),a.profile);
      els[prefix+'Trace']=plate.querySelector('.bt-bar em');
      els[prefix+'Value']=plate.querySelector('.bt-val');els[prefix+'HP']=plate.querySelector('.bt-bar i');
      els[prefix+'Gval']=plate.querySelector('.bt-gval');els[prefix+'G']=plate.querySelector('.guts i');
    }
    els.time=$q('.bt-clock b');els.feed=$q('.bt-feed');els.band=$q('.bt-range strong');
    els.cinema=$q('.bt-cinema');els.floaters=$q('.bt-floaters');$q('.bt-menu').onclick=()=>App.pauseBattle();
    els.marker=$q('.bt-track i');els.tell=$q('.bt-banner');els.pause=$q('.bt-paused');
    let hand=$q('.bt-hand');
    current.player.loadout.forEach((id,i)=>{
      const m=moves[id],btn=document.createElement('button');
      btn.className='btl-card';btn.dataset.slot=i;
      btn.innerHTML='<span class="bt-key">'+(i+1)+'</span><canvas class="bt-glyph" aria-hidden="true"></canvas><span class="bt-tech">'+m.name+'</span><span class="bt-terms">'+m.range+' · '+m.cost+' G</span><small></small>';
      DuelHUD.icon(btn.querySelector('canvas'),id);
      btn.title=m.description+(m.defense==='guard'?'':' Fast defenders can '+m.defense+' this move.');
      let lastTouch=-Infinity;
      btn.onpointerdown=e=>{
        if(e.pointerType==='mouse')return;
        e.preventDefault();lastTouch=performance.now();attack(i);
      };
      btn.onclick=e=>{if(!e.detail||performance.now()-lastTouch>800)attack(i);};
      els.cards.push(btn);hand.append(btn);
    });
    for(const button of host.querySelectorAll('[data-d]')){
      function sync(){
        pointerAxis=[...fingers.values()].at(-1)||0;
        for(const btn of host?.querySelectorAll('[data-d]')||[]){
          if(Number(btn.dataset.d)===pointerAxis)btn.dataset.held='true';else delete btn.dataset.held;
        }
      }
      button.onpointerdown=e=>{if(current?.paused)return;e.preventDefault();button.setPointerCapture(e.pointerId);fingers.set(e.pointerId,Number(button.dataset.d));sync();};
      button.onlostpointercapture=button.onpointercancel=button.onpointerup=e=>{fingers.delete(e.pointerId);sync();};
    }
    paint();
  }
  function attack(index){
    if(!current || !Number.isInteger(index) || index<0 || index>3)return false;
    const ok=select(current,current.player,moves[current.player.loadout[index]]);
    paint();return ok;
  }
  function endBout(){
    const outcome=current.outcome,callback=end;
    if(host)host.innerHTML='';
    releaseMovement();current=host=end=onDamage=null;els={};
    if(callback)callback(outcome);
  }
  function start(options){
    current=create(options.kind,options.mon,options.rng,options.rank,options.initialLife);current.audio=true;current.exhibition=options.exhibition===true;
    host=options.host || null;end=options.onEnd;onDamage=options.onDamage;releaseMovement();displayTimer=0;lastEvent=-1;mount();return current;
  }
  function tick(dt,input={}){
    if(!current || current.paused)return;
    if(current.done){
      current.finishTime+=Math.min(dt,.1);
      if(current.finishTime>=.87)endBout();
      return;
    }
    if(pointerAxis)input={...input,approach:pointerAxis>0,retreat:pointerAxis<0};
    const previousLife=current.player.hp;
    step(current,dt,input);
    if(onDamage&&current.player.hp>0&&current.player.hp<previousLife)onDamage(current.player.hp);
    if(current.done){paint();return;}
    displayTimer+=dt;
    if(displayTimer>=.07 || current.event!==lastEvent){paint();lastEvent=current.event;displayTimer=0;}
  }
  function pause(value){if(current){current.paused=!!value;releaseMovement();paint();}}
  function escape(){
    if(!current || current.done || !current.exhibition&&!['practice','forest','basin','ridge','market','amber','wild','watchwing','arch'].includes(current.kind)&&!globalThis.Career?.regions[current.kind]?.shore)return false;
    finish(current,'escape');endBout();return true;
  }
  const api={start,tick,attack,pause,escape,view:()=>current,isActive:()=>!!current,moves,
    paintStage:()=>{if(current&&els.floaters)DuelHUD.labels(els.floaters,current);},
    opponent,rules:{create,select,step,inRange,finish}};
  globalThis.Battle=api;
  if(typeof module!=='undefined' && module.exports)module.exports=api;
})();
