/* The tide ledger. All numeric balancing and family traits are original prototype data. */
(function (root) {
  'use strict';
  const commissions=root.Commissions || (typeof require==='function'?require('./commissions.js'):null);
  const crossing=typeof Convoy==='undefined'?require('./convoy.js'):Convoy;
  const homes=typeof Homesteads==='undefined'?require('./homesteads.js'):Homesteads;
  const wildlife=typeof Wildlife==='undefined'?require('./wildlife.js'):Wildlife;
  const mischara=typeof Mischara==='undefined'?require('./mischara.js'):Mischara;
  const planet=typeof Planet==='undefined'?require('./planet.js'):Planet;
  const landMap=typeof Overland==='undefined'?require('./overland.js'):Overland;
  const VERSION=2, SAVE_VERSION=4, birthdayWeeks=12, packSlots=5;
  const LEGACY=1;
  const STATS = ['LIF','POW','INT','SPD','DEF'];
  const RIGS = ['brute','runner','sprite','orb','wing','drake','shell','fin','crawler','plant'];
  const PLANS = {
    bruiser: {moves:['jab','shove','bolt','slam'], rates:[1.1,1.35,.8,.85,1.15], guts:7},
    skirmisher: {moves:['snap','dart','bolt','flare'], rates:[.92,.85,1.18,1.35,.94], guts:9},
    disruptor: {moves:['jab','drain','dart','shove'], rates:[1.08,.94,1.3,1.02,.97], guts:8}
  };
  // Family, rig, duel plan, coat, accent, field note, and later forms in growth order.
  const lineages = [
    ['Suezo','orb','disruptor','e3bb45','638351','Its eye follows the smallest ripple before its body turns.'],
    ['Hare','runner','skirmisher','ca805e','f4ca9f','Long ears tilt toward a rival just before a springing step.'],
    ['Jell','brute','bruiser','58b8b7','bddb79','A supple body pools at rest and rises like a breaker in a bout.'],
    ['Mocchi','sprite','bruiser','ef9d9b','92bc64','It kneads warm earth into a sleeping hollow.'],
    ['Golem','brute','bruiser','a48f78','829595','It listens to the dock through broad stone feet.'],
    ['Tiger','runner','skirmisher','629bb4','e5e8d5','A tireless trail runner that drinks from cold springs.'],
    ['Pixie','wing','disruptor','da8e85','9fbbb8','A quick turn scatters pollen from its wings.'],
    ['Plant','plant','disruptor','739551','df9a9d','Its flowers close just before the mist reaches camp.'],
    ['Naga','crawler','bruiser','8f78a4','d2ae8f','It anchors its coils before shoving through brush.'],
    ['Monol','brute','disruptor','757688','d8b361','Fine markings catch the light as it leans into the wind.'],
    ['Gali','sprite','disruptor','bd8742','d47a68','It hangs motionless until a gust lifts its golden fringe.'],
    ['Zuum','drake','bruiser','7ab07a','ddd28a','A sun-warmed crawler that likes the center of the trail.'],
    ['Dino','drake','bruiser','8196a7','ecaf82','Heavy prints mark its patient patrol around the stable.'],
    ['Worm','crawler','disruptor','a2af63','e1ba6d','It feels footsteps through the soil with a ring of tiny feet.'],
    ['Henger','brute','disruptor','93a7aa','dd9653','Its plated joints hum against the frequency of a harbor bell.'],
    ['Dragon','drake','bruiser','b85254','ebbe7c','Its wings shade a broad swath of meadow when stretched.'],
    ['Niton','shell','bruiser','afa787','528e88','It carries a rim of salt on an exceptionally tough shell.'],
    ['Undine','fin','disruptor','71a8ba','b6d5e2','It reads reflections as other creatures read tracks.'],
    ['Arrowhead','shell','bruiser','c27660','dfbd84','It tests unfamiliar paths with one large claw.'],
    ['Gaboo','brute','bruiser','a3ac96','c48d84','A broad smile often precedes a startling tackle.'],
    ['Phoenix','wing','skirmisher','e88742','f2c153','It rises on warm currents without a sound.'],
    ['Ducken','wing','skirmisher','edd07b','ad7153','Its broad feet make a cheerful clatter on wet boards.'],
    ['Joker','sprite','disruptor','796981','ddd3b8','Its still silhouette hides a sharp sense of timing.'],
    ['Kato','runner','skirmisher','c0aa98','94868a','It takes a small bow after an especially deft dodge.'],
    ['Baku','brute','bruiser','b78069','ead3ac','A sleeper that wakes instantly at the scent of supper.'],
    ['Centaur','runner','bruiser','b39978','8095ad','It counts even strides up the steepest trail.'],
    ['Durahan','brute','bruiser','8b97ab','d1ab67','Its plates chime quietly as it settles into a guard.'],
    ['Beaclon','shell','bruiser','a89867','6e9c95','A shell ridge makes a fine lever for rolling fallen logs.'],
    ['Zilla','fin','bruiser','8ba9ae','d6be9e','Its flippers leave wide marks in the river clay.'],
    ['Mew','sprite','skirmisher','cca88a','bcb6a0','This stitched-looking companion bounces on its heels.'],
    ['Bulbasaur','plant','disruptor','75b398','b17695','The bulb drinks dawn mist before the rancher wakes.','Ivysaur','Venusaur'],
    ['Charmander','drake','bruiser','e69859','eac875','Its tail traces a bright curve through the dusk.','Charmeleon','Charizard'],
    ['Squirtle','shell','bruiser','77b7c4','b78967','It polishes salt from its shell after a coastal ramble.','Wartortle','Blastoise'],
    ['Chikorita','plant','disruptor','afc986','73954b','Its leaf dips toward the most fragrant meadow.','Bayleef','Meganium'],
    ['Cyndaquil','runner','bruiser','879c99','dc8e56','A small nose tests the wind between glowing shoulder spikes.','Quilava','Typhlosion'],
    ['Totodile','drake','bruiser','72b8c9','da7971','A rolling gait gives way to a sudden barrel of teeth.','Croconaw','Feraligatr'],
    ['Treecko','drake','skirmisher','78ba78','e59677','It balances on its heels and sights along the horizon.','Grovyle','Sceptile'],
    ['Torchic','wing','skirmisher','e59b56','f0cf83','Warm down fluffs out when the road turns chilly.','Combusken','Blaziken'],
    ['Mudkip','fin','bruiser','77acc8','ebad78','Its head fin trembles at the first hint of an upstream current.','Marshtomp','Swampert'],
    ['Beldum','orb','disruptor','7a9cab','d8927c','It hovers in silence until iron in the soil draws it aside.','Metang','Metagross'],
    ['Bagon','drake','bruiser','78a8bd','b5b6ac','It scrambles onto flat rocks to practice taking flight.','Shelgon','Salamence'],
    ['Eevee','runner','skirmisher','b38968','efdab2','A thick ruff lifts when it hears its rancher call.','Espeon'],
    ['Trapinch','crawler','disruptor','d99a66','cabc94','It makes tiny sand funnels wherever the path grows dry.','Vibrava','Flygon'],
    ['Torkoal','shell','bruiser','cd8b63','807c80','It breathes out a warm plume before exerting itself.'],
    ['Pichu','sprite','skirmisher','e7cb6e','826e67','Two long ears quiver at distant thunder.','Pikachu','Raichu'],
    ['Scyther','wing','bruiser','88ac70','dac89a','Its forearms cut reeds cleanly enough to braid into rope.','Scizor'],
    ['Gastly','orb','disruptor','9987ab','d2a2c0','It gathers along the cool edge of evening fog.','Haunter','Gengar'],
    ['Lapras','fin','disruptor','6ca8c0','a4a5a1','It answers faraway buoys with a humming call.'],
    ['Snorlax','brute','bruiser','728f92','ded1af','It chooses a shady bend wherever the crew stops for lunch.'],
    ['Magikarp','fin','skirmisher','db8b62','dfba68','Its splashing hides surprising bursts of speed.','Gyarados'],
    ['Mareep','runner','disruptor','e0d4a5','89a2bb','Soft fleece lifts in a sea breeze charged with static.','Flaaffy','Ampharos'],
    ['Oddish','plant','disruptor','777eae','75a674','It stirs the ground and resettles by moonlight.','Gloom','Vileplume'],
    ['Geodude','orb','bruiser','9e9688','c7b99a','It props itself on the rail to watch waves break.','Graveler','Golem'],
    ['Sandshrew','shell','bruiser','d7b87e','9f8d63','Rain beads on its overlapping sandy plates.','Sandslash'],
    ['Swablu','wing','skirmisher','86b3c4','e2dfcd','Its feather tufts catch mist like little sails.','Altaria'],
    ['Aron','shell','bruiser','8e9ca5','687c80','A metallic nose taps the seams of the dock.','Lairon','Aggron'],
    ['Shroomish','plant','disruptor','bfac78','8caa75','It tucks itself under long grass until the rain passes.','Breloom'],
    ['Dratini','crawler','skirmisher','9aaad4','e4cfb7','Its slender body makes a blue line through shallow water.','Dragonair','Dragonite'],
    ['Zubat','wing','disruptor','898ab2','be8aab','It measures a cave mouth with short, clear calls.','Golbat','Crobat'],
    ['Vulpix','runner','skirmisher','c98667','e7b281','Its curled tails fan outward to balance on steep ground.','Ninetales']
  ];
  const cap = (x,hi=100) => Math.max(0,Math.min(hi,x));
  function check(ok, message) { if (!ok) throw new Error(message); }
  function hash(text) {
    let value=2166136261;
    for (const c of text) value=Math.imul(value^c.charCodeAt(0),16777619);
    return value>>>0;
  }
  function seeded(seed) {
    return () => {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    };
  }
  const presets={Suezo:'BRASSBUOY1',Hare:'SALTSWIFT1',Jell:'TIDEBLOCK1',Beldum:'STEVESTONE',Treecko:'LEAFCAPER1',Torchic:'EMBERWING1'};
  const legacyFamilies=lineages.map(([name,rig,plan,color,accent,description,...later],i)=>{
    const base=PLANS[plan];
    const code=presets[name] || (name.toUpperCase()+'COASTAL000').slice(0,10);
    const aptitudes=Object.fromEntries(STATS.map((s,j)=>[s,+(base.rates[j]+((i*7+j*3)%5-2)*.035).toFixed(2)]));
    return {name,code,rig,plan,color:'#'+color,accent:'#'+accent,description,forms:[name,...later],
      lineage:i<30?'Ranch':'Frontier',aptitudes,lifespan:56+(i*7)%25,gutsRate:base.guts+(i%3)*.25,
      temperament:{bruiser:'Bold',skirmisher:'Curious',disruptor:'Watchful'}[plan],loadout:[...base.moves]};
  });
  const legacyCodes=new Map(legacyFamilies.map(f=>[f.code,f]));
  const examples=wildlife.examples;
  const families=wildlife.breeds.map((breed,i)=>{
    const plan=PLANS[breed.plan];
    const aptitudes=Object.fromEntries(STATS.map((stat,j)=>[stat,+(plan.rates[j]+((i*7+j*3)%7-3)*.035).toFixed(2)]));
    return {...breed,regional:breed.forms,forms:breed.forms.map(form=>form.name),aptitudes,
      lifespan:60+(i*7)%25,gutsRate:plan.guts+(i%3)*.25,
      temperament:{bruiser:'Bold',skirmisher:'Curious',disruptor:'Watchful'}[breed.plan],loadout:[...plan.moves]};
  });
  const seals=new Map(families.flatMap(f=>f.regional.map(form=>[form.code,{f,form}])));
  const allFamilies=[...families,...legacyFamilies];
  const growthForms={Napybara:'Oldbank Napybara',Snoball:'Driftbank Snoball'};
  function formAt(base,age){
    if(base.version===LEGACY){
      const forms=legacyFamilies.find(f=>f.name===base.family).forms;
      return forms[Math.min(forms.length-1,age>=12?2:age>=5?1:0)];
    }
    return base.regionalForm||base.nativeForm;
  }
  const signatureAt=(base,age)=>base.version!==LEGACY&&age>=birthdayWeeks?wildlife.signatures[base.family]:undefined;
  function familyForms(f){return f.regional?[...f.forms,...f.forms.map(name=>growthForms[name]).filter(Boolean)]:f.forms;}

  const variants=['Suncoast','Highland','Rainwood'];
  const hues=[[0,0,0],[8,-8,16],[-13,9,2]];
  function coat(color,variant) {
    const rgb=hues[variant].map((delta,i)=>cap(parseInt(color.slice(1+i*2,3+i*2),16)+delta,255).toString(16).padStart(2,'0'));
    return '#'+rgb.join('');
  }
  // v2 inscriptions retain the original 25-entry modulus, including arbitrary words.
  const voyageFamilies=families.slice(0,25);
  function generate(input,version) {
    const code=String(input ?? '').trim().toUpperCase();
    check(/^[A-Z0-9]{10}$/.test(code),'Enter exactly ten letters or digits.');
    const named=seals.get(wildlife.aliases[code]||code);
    version??=named&&!voyageFamilies.includes(named.f)?3:VERSION;
    const seed=hash('rancher-frontiers/inscription/v'+version+'/'+code),random=seeded(seed);
    const legacy=version===LEGACY;
    const pool=version===VERSION?voyageFamilies:families;
    const seal=!legacy&&named&&pool.includes(named.f)?named:null;
    const f=legacy?(legacyCodes.get(code)||legacyFamilies[seed%legacyFamilies.length]):(seal?.f||pool[seed%pool.length]);
    const pick=random(),variation=Math.floor(pick*3);
    const form=legacy?null:(seal?.form||f.regional[0]);
    const aptitudes={},stats={};
    for(const s of STATS){
      aptitudes[s]=+(f.aptitudes[s]+(random()-.5)*.14).toFixed(2);
      stats[s]=Math.round(aptitudes[s]*81+random()*20+7);
    }
    return {version,code,family:f.name,form:form?.name||f.name,variant:form?wildlife.biomes[form.biome]:variants[variation],
      ...(form?{nativeForm:form.name,biome:form.biome,home:f.home,body:f.body,feature:f.feature,coat:form.coat||null}:{}),
      rig:f.rig,color:form?.color||coat(f.color,variation),accent:form?.accent||f.accent,temperament:f.temperament,stats,aptitudes,
      gutsRate:f.gutsRate,lifespan:f.lifespan+Math.floor(random()*5)-2,
      loadout:[...f.loadout],knownMoves:[...f.loadout]};
  }
  function randomCode(){
    const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    return Array.from({length:10},()=>alphabet[Math.floor(Math.random()*36)]).join('');
  }
  const endurance={base:70,perLif:.85};
  function maxLife(mon){return Math.round(endurance.base+mon.stats.LIF*endurance.perLif);}
  const items={
    salve:{name:'Potion',price:9,description:'Restore full LIFE. Each Potion uses one of five voyage slots.'},
    meal:{name:'Honey pear',price:4,description:'One supplementary treat each week. Relieves 8 fatigue and adds 3 loyalty.'},
    tonic:{name:'Bitterleaf tonic',price:8,description:'Relieves 18 fatigue and 5 stress immediately.'},
    charm:{name:'Braided lead',price:18,description:'Equip for +10 DEF. Stays with the ranch when a Mon retires.'}
  };
  const cups={
    E:{title:'Tide Cup',name:'Vela',purse:28,habit:'ranged',rig:'wing',color:'#965c93',accent:'#a6ebe1',hp:125,strength:98,rate:8.5,scout:'Vela circles at midrange for a Lantern Flare. Pressure her into spending on a Shoulder Check.'},
    D:{title:'Reed Cup',name:'Thistle',purse:36,habit:'wither',rig:'plant',color:'#88a064',accent:'#f6cd77',hp:142,strength:105,rate:8.5,scout:'Thistle follows a drain with a damaging hit. Its low guard leaves room for a heavy counter. Strike from beyond seven metres, or spend before the pulse.'},
    C:{title:'Breakwater Cup',name:'Knuckle',purse:46,habit:'rival',rig:'brute',color:'#b8857c',accent:'#e6d596',hp:174,strength:123,rate:9.8,scout:'Knuckle throws a straight follow-up after the lunge. Save an interrupt for the charge. Switch attacks after two hits with the same Technique.'},
    B:{title:'Gale Cup',name:'Gimbal',purse:58,habit:'kite',rig:'fin',color:'#8b9bb1',accent:'#e2ac60',hp:185,strength:132,rate:9.6,scout:'Gimbal spends on Crosswind to drive you out, then fires a flare down the lane. Crowd its rail after the gust.'},
    A:{title:'Beacon Cup',name:'Bronzehorn',purse:74,habit:'breaker',rig:'shell',color:'#ad8655',accent:'#b3d5c0',hp:208,strength:147,rate:10.2,scout:'Bronzehorn sets its ward every fourth attack if it has the GUTS. Hold your heavy blow until the ward expires.'},
    S:{title:'Frontier Crown',name:'Mistral',purse:95,habit:'captain',rig:'drake',color:'#57909d',accent:'#deb88b',hp:237,strength:158,rate:10.7,scout:'Mistral reads a repeated attack. Below half HP it changes from ranged pressure to a close pursuit. Save an interrupt for the lunge.'}
  };
  const ranks=Object.keys(cups);
  function entryRank(s){return s.mon?.cupRank || 'E';}
  const regions=mischara.ports,docks=mischara.docks;
  const surveyChoices={basin:['spillway','kiln'],ridge:['lamps','horns'],market:['charts','crew']};
  const accessible=(s,region)=>Object.hasOwn(regions,region)&&regions[region].open(s);
  const canRanch=(s,region)=>Object.hasOwn(regions,region)&&(regions[region].home(s)||s.charters?.includes(region));
  const residence=(region,week)=>({region,since:week,meals:[]});
  function settle(s){
    if(s.mon&&s.mon.residence.region!==s.region)s.mon.residence=residence(s.region,s.week);
  }
  function regionalLook(mon,form){
    const breed=families.find(f=>f.name===mon.family);
    const native=breed?.regional.find(entry=>entry.name===form);
    if(!native)return;
    Object.assign(mon,{regionalForm:form,form,biome:native.biome,variant:wildlife.biomes[native.biome],
      color:native.color,accent:native.accent,coat:native.coat||null});
  }
  function birthday(s,m){
    let text=' '+m.name+' celebrates birthday '+(m.age/birthdayWeeks)+'.';
    if(m.version===LEGACY)return text;
    const log=m.residence, lastMonth=Math.ceil((s.week-1)/4);
    const local=families.find(f=>f.name===m.family).regional.find(form=>form.biome===log.region);
    const fed=[lastMonth-1,lastMonth].every(month=>log.meals.includes(month));
    if(local&&local.name!==m.form&&s.week-log.since>=8&&fed){
      regionalLook(m,local.name);once(s.forms,m.form);
      record(s,'Birthday adaptation: '+m.form+'.');
      text+=' Two local meals and eight weeks here helped your partner adapt into '+m.form+'.';
    }
    return text;
  }
  function schedule(s,weekNumber){
    atHome(s);check(Number.isSafeInteger(weekNumber)&&weekNumber>s.week&&weekNumber<=s.week+12,'Choose a future week from the calendar.');
    s.planned=weekNumber;
  }
  function calendarEvents(weekNumber){
    const circuit=mischara.circuit;
    const regional={kind:'cup',week:weekNumber,region:circuit[(weekNumber-1)%circuit.length]};
    if(weekNumber%12)return [regional];
    return [regional,{kind:'mash',week:weekNumber,region:circuit[(weekNumber/12-1)%circuit.length]}];
  }
  function chartShore(s){
    check(s.trip&&!s.trip.voyage,'Land first to read the shore.');
    if(!s.sounded.includes(s.region)){once(s.sounded,s.region);sightWildlife(s);}
  }
  function charterShore(s){
    check(s.trip&&!s.trip.voyage&&s.sounded.includes(s.region)&&!canRanch(s,s.region),'Read the local field marker before asking for a ranch berth.');
    once(s.charters,s.region);s.coins+=12;
    record(s,'Established a ranch berth at '+regions[s.region].name+'.');
    return 'The keeper signs the berth ledger. This ranch is now available for fast travel. +12 coins.';
  }
  function relocate(s,dest){
    atHome(s);
    check(canRanch(s,dest),'Earn a ranch berth here during an expedition first.');
    check(!s.roaming,'Return to the Ranch desk to relocate.');
    s.region=dest;s.homestead.home=false;settle(s);
    return 'The Windlass is home at '+regions[dest].name+'.';
  }
  function sightWildlife(s,region=s.region,breed=wildlife.wild[region]||regions[region].breed){
    check(s.trip,'Find wild Mons on an expedition.');
    const subject=wildlife.profile(breed,region);
    if(!subject||s.forms.includes(subject.form))return false;
    once(s.discovered,subject.family);once(s.forms,subject.form);
    record(s,'Recorded '+subject.form+' in the field guide.');
    return true;
  }
  function amberTrail(s,action){
    check(s.trip?.region==='amber','Sail to the Amberwilds to follow the tracks.');
    if(action==='observe'){
      check(s.amber===0,'The tracks are already in your field notes.');
      s.amber=1;sightWildlife(s);
      return 'The Napybara crossed over the dry stones above the current. Find Mira by the washed-out meadow crossing.';
    }
    if(action==='brace'){
      check(s.amber===1,'Study the tracks first so you can show Mira where the herd used to cross.');
      s.amber=2;s.coins+=16;
      return 'The herd tests the stepping stones at dusk. Mira ties a ranch ribbon to the old windbreak. Amberwilds berth earned. +16 coins.';
    }
    check(action==='befriend'&&s.amber===2&&!s.buttonFriend,'Open the meadow crossing before inviting Button aboard.');
    s.buttonFriend=true;s.activeCritter='button';
    return 'Button settles in the sail’s warm fold. You can visit him at the Ranch.';
  }
  function chooseCritter(s,id){
    atHome(s);
    check(id===null||(Object.hasOwn(mischara.critters,id)&&mischara.critters[id].ready(s)),'Befriend this Critter first.');
    s.activeCritter=id;
  }
  function inherited(s){
    if(s.surveys.ridge)return ['gust','brace'];
    if(s.surveys.basin)return [s.surveys.basin==='spillway'?'gust':'brace'];
    return [];
  }
  const flags=['practice','echo','rematch','boss','forest','tournament','charter'];
  function newGame(debug=false){
    return {version:SAVE_VERSION,debug:debug===true,week:1,region:'coast',roaming:false,rank:'E',coins:32,mon:null,
      flags:Object.fromEntries(flags.map(k=>[k,false])),inventory:{meal:2,tonic:1,charm:0,salve:1},
      atlasSeed:0,deliveries:0,planned:null,landfalls:['coast'],sounded:[],charters:[],flotsam:[],islandJobs:[],mashes:0,amber:0,buttonFriend:false,activeCritter:null,projects:commissions.blank(),homestead:homes.blank(),surveys:{},album:[],discovered:[],forms:[],trip:null,tripNumber:0,lastBout:null};
  }
  function uniqueID(){
    if (root.crypto?.randomUUID) return root.crypto.randomUUID();
    return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);
  }
  function once(list,item){if(!list.includes(item)) list.push(item);}
  function record(s,text){
    if(!s.mon) return;
    s.mon.history.push({week:s.week,text});
    if(s.mon.history.length>48) s.mon.history.shift();
  }
  function nameOK(name){return typeof name==='string'&&name.trim().length>0&&name.length<=24&&!/[<>&"'`\x00-\x1f\x7f]/.test(name);}
  function adopt(s,code,name){
    check(!s.mon,'Retire your current partner at the Ranch first.');
    const profile=generate(code), nickname=String(name||profile.family).trim();
    check(nameOK(nickname),'Choose a name of 1–24 letters, numbers or plain text without markup.');
    if(!s.atlasSeed)s.atlasSeed=hash('windlass/atlas/'+profile.code)||1;
    s.mon={...profile,residence:residence(s.region,s.week),...(profile.version!==LEGACY?{regionalForm:profile.nativeForm}:{}),id:uniqueID(),name:nickname,age:0,fatigue:0,stress:0,loyalty:42,stage:'Newborn',
      gear:null,cupRank:'E',wins:0,losses:0,ties:0,history:[],fedWeek:0,careWeek:0,
      event:{kind:'effort',text:'Your partner stands still while you fasten its lead.'}};
    if(s.flags.echo) once(s.mon.knownMoves,'echo');
    if(s.projects.loft===4)once(s.mon.knownMoves,'starfall');
    inherited(s).forEach(id=>once(s.mon.knownMoves,id));
    once(s.discovered,profile.family); once(s.forms,profile.form);
    record(s,'Arrived at the Sealer’s Shrine.');
    return nickname+' stepped off the seal and chose to follow you.';
  }
  function partner(s){check(s.mon,'Meet your partner at the Shrine first.');return s.mon;}
  function atHome(s){check(!s.trip,'Return from this outing before making a Ranch commitment.');return partner(s);}
  function stage(m){return m.age<5?'Newborn':m.age<12?'Growing':m.age<m.lifespan-8?'Prime':'Elder';}
  function condition(m){return m.stress>=60?'Uneasy':m.fatigue>=68?'Worn out':m.fatigue>=36?'Winded':m.loyalty>=70?'Trusting':'Bright';}
  function retire(s,reason='retired'){
    const m=atHome(s);
    s.album.push({id:m.id,name:m.name,family:m.family,form:m.form,age:m.age,wins:m.wins,losses:m.losses,week:s.week,reason:reason==='lifespan'?'lifespan':'retired'});
    s.mon=null;s.roaming=false;
    return m.name+' rests their head against your hand one last time by the paddock gate. Their portrait joins the Ranch album. Every successor can use advanced drills.';
  }
  function week(s,action){
    const m=partner(s);
    s.roaming=false;
    s.week++; m.age++; m.stage=stage(m);
    record(s,action);
    if(s.planned!==null&&s.planned<s.week)s.planned=null;
    let result=' Week '+s.week+' begins.';
    if(m.age%birthdayWeeks===0)result+=birthday(s,m);
    const next=formAt(m,m.age);
    const signature=signatureAt(m,m.age);
    if(signature&&!m.knownMoves.includes(signature)){
      m.knownMoves.push(signature);
      result+=' '+m.name+' learned a breed Technique. Equip it from the field journal.';
    }
    if(m.form!==next){
      m.form=next; once(s.forms,next); record(s,'Growth day: became '+next+'.');
      result+=' '+m.name+' took on a mature form: '+next+'.';
    }
    if(m.age===m.lifespan-8||m.age===m.lifespan-2) result+=' Elder season. '+(m.lifespan-m.age)+' weeks remain; the album is open for retirement.';
    if(m.age>=m.lifespan) result+=' '+retire(s,'lifespan');
    if(s.mon&&m.fatigue>=36)result+=' Mara feels the tremor in '+m.name+'’s legs. “Rest this week.” Fatigue '+m.fatigue+'/100.';
    if(s.week%4===1)result+=' The new month’s breakfast is ready at the Ranch.';
    return result;
  }
  function localDrill(s,onTrail=false){
    if(onTrail)check(s.trip&&s.trip.region===s.region,'Visit the local trainer on an outing.');
    const m=onTrail?partner(s):atHome(s),t=homes.schools[s.region];check(t&&s.homestead[s.region]===3,'Earn an invitation from the local trainer.');
    const before=m.stats[t.stat];m.stats[t.stat]=Math.min(999,before+t.gain);m.fatigue=cap(m.fatigue+t.cost);
    const result=t.keeper+' trained '+m.name+'. '+t.stat+' +'+(m.stats[t.stat]-before)+', fatigue +'+t.cost+'. ';
    if(onTrail){record(s,t.drill+' at '+t.name+'.');return result+endTrip(s);}
    return result+week(s,t.drill+' at '+t.name+'.');
  }
  function forecast(s,stat,advanced=false){
    const m=atHome(s); check(STATS.includes(stat),'Choose one of the five training stats.');
    if(advanced) check(s.flags.echo||s.album.length,'Learn the Echo drill at the overlook, or raise a successor.');
    const stageFactor={Newborn:1,Growing:1.22,Prime:1.1,Elder:.72}[m.stage];
    const gain=Math.max(1,Math.round((advanced?12:8)*m.aptitudes[stat]*stageFactor*(1-m.fatigue/170)));
    return {gain:Math.min(999-m.stats[stat],gain),fatigue:advanced?21:12,stress:advanced?7:3};
  }
  function train(s,stat,advanced=false){
    const m=atHome(s),v=forecast(s,stat,advanced);
    m.stats[stat]+=v.gain; m.fatigue=cap(m.fatigue+v.fatigue);m.stress=cap(m.stress+v.stress);
    m.event=m.stress>=42?{kind:'mischief',text:'Your partner knocks the marker aside and cuts the last corner.'}:{kind:'effort',text:'Your partner stays for one last repetition after the whistle.'};
    return m.name+' gained '+v.gain+' '+stat+' and '+v.fatigue+' fatigue.'+week(s,'Practiced '+stat+' at the training yard.');
  }
  function rest(s){
    const m=atHome(s),before=m.fatigue;
    m.fatigue=cap(m.fatigue-36);m.stress=cap(m.stress-18);m.loyalty=cap(m.loyalty+2);
    m.event={kind:'effort',text:'Your partner brings its folded blanket back to the bunk.'};
    return m.name+' slept through the tide. Fatigue '+before+' → '+m.fatigue+'.'+week(s,'Rested by the paddock.');
  }
  function feed(s){
    const m=partner(s);
    check(m.fedWeek!==s.week,'Your partner has already eaten this week.');
    check(s.inventory.meal>0,'Pick up a honey pear at the shop.');
    s.inventory.meal--; m.fedWeek=s.week; m.fatigue=cap(m.fatigue-8);m.loyalty=cap(m.loyalty+3);
    return m.name+' nibbles the honey pear. Loyalty +3, fatigue eased. The week stays open.';
  }
  function care(s,action){
    const m=atHome(s);
    check(['praise','scold'].includes(action),'Choose praise or a firm correction.');
    check(m.careWeek!==s.week,'Your partner has already heard your response this week.');
    m.careWeek=s.week;
    const appropriate=(action==='praise')===(m.event.kind==='effort');
    m.loyalty=cap(m.loyalty+(appropriate?5:-2));m.stress=cap(m.stress+(appropriate?-5:3));
    return appropriate?m.name+' understands your response and comes closer. Loyalty +5.':m.name+' seems puzzled by that response. Loyalty −2.';
  }
  function buy(s,id){
    check(!s.trip,'The outfitter restocks at the Ranch.');
    check(Object.hasOwn(items,id),'Unknown item.');check(s.coins>=items[id].price,'You need more coins for that.');
    s.coins-=items[id].price;s.inventory[id]++;return 'Packed '+items[id].name+' for '+items[id].price+' coins.';
  }
  function use(s,id){
    if(id==='meal')return feed(s);
    const m=id==='charm'?atHome(s):partner(s);
    if(id==='salve'){
      const pack=s.trip?.pack,index=pack?.indexOf('potion')??-1;
      check(index>=0,'Pack Potions before casting off.');
      const before=s.trip.life,limit=maxLife(m);
      check(before<limit,'Your partner already has full LIFE.');
      pack.splice(index,1);s.trip.life=limit;
      return m.name+' drinks the Potion. LIFE '+before+' → '+limit+' / '+limit+'.';
    }
    check(Object.hasOwn(items,id)&&s.inventory[id]>0,'Your storage holds none of that item.');
    if(id==='charm'){
      check(!m.gear,'Already wearing the braided lead.');
      const gain=Math.min(10,999-m.stats.DEF);
      m.gear=id;m.stats.DEF+=gain;
      return m.name+' wears the braided lead. DEF +'+gain+'.';
    }
    s.inventory.tonic--;m.fatigue=cap(m.fatigue-18);m.stress=cap(m.stress-5);
    return 'Bitterleaf medicine eased fatigue by up to 18 and stress by up to 5.';
  }
  function beginTrip(s,homePort=null,homeCove=false,count=Math.min(packSlots,s.inventory.salve)){
    atHome(s);
    if(homePort!==null)check(canRanch(s,homePort),'Leave from an established ranch berth.');
    check(!homeCove||(homePort&&s.homestead.cove),'Stillwater has no charted berth.');
    check(integer(count,0,packSlots)&&count<=s.inventory.salve,'Choose up to five stocked Potions.');
    s.inventory.salve-=count;
    if(s.planned===s.week)s.planned=null;
    s.trip={id:++s.tripNumber,region:s.region,landing:homeCove?'cove':s.region,guest:false,visits:{},life:maxLife(s.mon),homePort,homeCove,pack:Array(count).fill('potion'),voyage:null,week:s.week,wildPrize:false,reading:false,dispatch:0,courierWin:false};
    return 'Outing opened. Return safely whenever you like; the entire trip costs one week on return.';
  }
  function endTrip(s,destination=null){
    check(s.trip,'You are already home.');const m=partner(s),trip=s.trip;
    if(destination!==null){
      check(!trip.voyage&&trip.landing===destination&&canBerth(s,destination),'Make landfall at an earned ranch berth before relocating.');
      s.region=docks[destination].region;s.homestead.home=destination==='cove';
    }else if(trip.homePort){
      s.region=trip.homePort;s.homestead.home=trip.homeCove;
    }
    s.inventory.salve+=s.trip.pack.length;
    s.trip=null;settle(s);s.roaming=false;m.fatigue=cap(m.fatigue+7);m.loyalty=cap(m.loyalty+1);
    m.event={kind:'effort',text:'Your partner waits by the gate until the whole crew is home.'};
    return 'Back at the Ranch. The outing used one week; fatigue +7.'+week(s,'Returned with the travelling Ranch.');
  }
  function discover(s,what){
    const m=partner(s);
    check(s.trip,'Set out on an expedition to investigate.');
    if(what==='echo'){
      check(s.region==='coast','Find the overlook above the harbor.');check(!s.flags.echo,'You already know the overlook drill.');
      s.flags.echo=true;once(m.knownMoves,'echo');m.loadout[3]='echo';s.coins+=12;
      record(s,'Found the second bell and learned Echo.');
      return 'Two bells, a beat apart! The hidden relay is calling the harbor Mon. Your partner learned Echo in slot 4. Interrupt a winding attack at its listed range. Advanced drills opened. +12 coins.';
    }
    check(what==='forest'&&s.region==='forest'&&s.flags.boss,'Speak to Kit at Brinewake before tracing the relay.');check(!s.flags.forest,'You have already traced these marks.');
    s.flags.forest=true;s.inventory.tonic+=2;s.coins+=16;
    record(s,'Traced the relay cable into the Rainwood.');
    return 'The relay cable runs into these roots. Someone marked it for collection. You recover two bitterleaf tonics and 16 coins.';
  }
  function checkPort(s,region){
    check(Object.hasOwn(regions,region),'Unknown destination.');
    check(accessible(s,region),region==='forest'?'Calm the harbor guardian to restart the ferry.':'The crew needs a new chart for this crossing.');
  }
  const canBerth=(s,id)=>id==='cove'?s.homestead.cove:canRanch(s,id);
  const knownDock=(s,id)=>Object.hasOwn(docks,id)&&(!docks[id].private||canBerth(s,id));
  function rememberLanding(s,id){
    const trip=s.trip,region=docks[id].region;
    if(region!==s.region){
      trip.visits[s.region]={reading:trip.reading,dispatch:trip.dispatch===1?1:0,courierWin:trip.courierWin,
        ...(trip.convoy?{convoy:trip.convoy}:{})};
      const notes=trip.visits[region];
      delete trip.visits[region];
      trip.reading=notes?.reading||false;
      trip.courierWin=notes?.courierWin||false;
      if(trip.dispatch!==2)trip.dispatch=notes?.dispatch||0;
      if(notes?.convoy)trip.convoy=notes.convoy;else delete trip.convoy;
    }
    trip.region=s.region=region;trip.landing=id;trip.guest=false;
    const fresh=!s.landfalls.includes(id);
    once(s.landfalls,id);
    if(fresh)record(s,'Made landfall at '+docks[id].name+'.');
    return fresh;
  }
  function sail(s,region){
    check(s.trip,'Begin an outing before sailing on.');checkPort(s,region);
    check(s.region!==region,'You are already at this landing.');
    rememberLanding(s,region);
    return 'Landfall at '+regions[region].name+'. '+s.mon.name+' has '+s.trip.life+' / '+maxLife(s.mon)+' LIFE.';
  }
  function castOff(s){
    check(s.trip&&!s.trip.voyage,'Make landfall before casting off again.');
    check(!s.trip.overland,'Reach the shore before boarding.');
    s.trip.guest=false;
    s.trip.voyage={position:planet.dock(docks[s.trip.landing].chart),target:null,heading:0};
  }
  function dockable(s,id){
    return !!(s.trip?.voyage&&knownDock(s,id)&&planet.distance(s.trip.voyage.position,planet.dock(docks[id].chart))<.063);
  }
  function land(s,id){
    check(dockable(s,id),'Bring the Windlass close to the landing.');
    s.trip.voyage=null;
    return rememberLanding(s,id);
  }
  function startWalk(s){
    const t=s.trip;
    check(t&&!t.voyage&&!t.guest&&!t.overland,'Leave from a public trailhead.');
    const {gate,village}=landMap.entry(t.landing);
    t.overland={...gate,yaw:Math.atan2(landMap.wrap(gate.x-village.x),gate.z-village.z)};
  }
  function beach(s){
    const v=s.trip?.voyage,p=v&&landMap.shore(v.position,true,2.5);
    check(p,'Approach a beach to go ashore.');
    s.trip.overland={...landMap.project(p),yaw:0};
    s.trip.voyage=null;
  }
  function launch(s){
    const p=s.trip?.overland,wet=p&&landMap.shore(landMap.point(p.x,p.z),false,2.5);
    check(wet,'Walk down to the water to board.');
    s.trip.voyage={position:wet,target:null,heading:0};
    delete s.trip.overland;
  }
  function enterDistrict(s,id){
    const p=s.trip?.overland;
    check(p&&knownDock(s,id)&&landMap.near(p,landMap.entry(id).gate)<=2.1,'Reach the district gate first.');
    delete s.trip.overland;return rememberLanding(s,id);
  }
  function surveyTrail(s,id,kind){
    const p=s.trip?.overland,e=Object.hasOwn(regions,id)&&landMap.entry(id);
    const phase=s.trailSurveys?.[id]||0;
    check(e&&p&&phase<3&&kind===(phase===1?'habitat':'village')&&landMap.near(e[kind],p)<=2.1,'Visit the marked place with your partner.');
    (s.trailSurveys??={})[id]=phase+1;
    if(phase===1)sightWildlife(s,id,id==='basin'?'Charjo':regions[id].breed||wildlife.wild[id]);
    if(phase===2){s.coins+=8;record(s,'Walked the keeper’s circuit at '+e.data[0]+'.');}
  }
  function fastDock(s,id){
    check(s.trip?.voyage&&knownDock(s,id)&&canBerth(s,id),'Fast travel is available between earned ranch docks from the Windlass.');
    s.trip.voyage.position=planet.dock(docks[id].chart);
    s.trip.voyage.target=null;
  }
  function visitRanch(s){
    check(s.trip&&!s.trip.voyage&&canBerth(s,s.trip.landing),'Earn the local ranch berth to visit.');
    s.trip.guest=true;
  }
  function islandJob(s){
    const id=s.trip?.landing;
    const dock=docks[id];
    check(dock?.minor&&!s.trip.voyage&&!s.islandJobs.includes(id),'This shore task has already been recorded.');
    once(s.islandJobs,id);s.coins+=15;
    const subject=wildlife.profile(dock.breed,s.region);
    if(subject){once(s.discovered,subject.family);once(s.forms,subject.form);}
    record(s,'Helped '+dock.speaker+' at '+dock.name+'.');
    return dock.result+' +15 coins.';
  }
  function salvage(s){
    check(s.trip?.voyage&&!s.flotsam.includes(s.region),'The lost mail pouch has already been collected here.');
    once(s.flotsam,s.region);s.coins+=9;
    return 'The pouch contains damp tide notes and 9 coins. Pip hangs the notes out to dry.';
  }
  function travel(s,region){
    atHome(s);checkPort(s,region);
    s.region=region;settle(s);return 'The Windlass docks at '+regions[region].name+'. '+s.mon.name+' steps onto the landing.';
  }
  function surveyMark(s){
    check(s.trip&&surveyChoices[s.region],'Visit the survey station on an outing.');
    s.trip.reading=true;
    return {basin:'The glass vane points west. Air reaches the lift before the pressure horn.',ridge:'Three lamps shine through the snow. The distant horn crosses their path.',market:'The relay ledger lists every crossing your crew reopened.'}[s.region];
  }
  function dispatchPost(s){
    check(s.trip&&surveyChoices[s.region],'Dispatches are posted on the inland route.');
    return (s.atlasSeed%3+s.trip.id)%3;
  }
  function takeDispatch(s){
    dispatchPost(s);check(s.trip.dispatch===0,'This dispatch is already in the log.');
    s.trip.dispatch=1;
  }
  function deliver(s,post,method){
    check(s.trip?.dispatch===1&&dispatchPost(s)===post,'Find the courier named in this dispatch.');
    check(['signal','duel'].includes(method),'Choose a route for the courier.');
    if(method==='duel')check(s.trip.courierWin===true,'Win the escort bout first.');
    const reward=method==='duel'?27:19;
    s.trip.dispatch=2;s.deliveries++;s.coins+=reward;s.inventory[method==='duel'?'tonic':'meal']++;
    record(s,'Escorted a courier through '+regions[s.region].name+'.');
    return 'The courier makes the crossing. +'+reward+' coins and one '+(method==='duel'?'bitterleaf tonic.':'honey pear.');
  }
  function convoySignal(s,action){
    check(s.trip?.region==='ridge'&&!s.surveys.ridge,'The convoy has already crossed.');
    const trip=s.trip;
    if(!trip.convoy){
      check(['lamps','horns'].includes(action),'Choose a signal at the hut.');
      trip.reading=true;trip.convoy=crossing.start(action);return {};
    }
    const step=crossing.move(trip.convoy,action);
    if(!step.next)return step;
    trip.convoy=step.next;
    if(step.next.mail===2&&step.next.timber===2){
      const result=survey(s,step.next.signal);
      delete trip.convoy;return {result};
    }
    return {};
  }
  function witnessCase(s){
    check(s.trip?.region==='market'&&s.homestead.letter&&s.homestead.basin===3&&s.surveys.ridge&&!s.flags.charter,'Bring Nera’s countersigned order and the ferry testimony to the hearing.');
    s.trip.reading=true;s.flags.charter=true;
    record(s,'Entered the closure order and ferry testimony at the charter hearing.');
  }
  function survey(s,choice){
    const m=partner(s),region=s.region;
    check(s.trip&&s.trip.reading,'Take a reading at the marked station first.');
    check(surveyChoices[region]?.includes(choice),'Choose a recorded course.');
    check(!s.surveys[region],'The crew has already recorded this crossing.');
    check(accessible(s,region),'Start the main route at Brinewake before operating the relay equipment.');
    if(region==='ridge')check(s.trip.convoy?.mail===2&&s.trip.convoy?.timber===2&&s.trip.convoy.signal===choice,'Guide both sleds across first.');
    if(region==='market')check(s.flags.charter,'Complete the signal trial with Vale first.');
    s.surveys[region]=choice;
    let result;
    if(region==='basin'){
      const move=choice==='spillway'?'gust':'brace';
      once(m.knownMoves,move);m.loadout[3]=move;s.coins+=18;
      result=(move==='gust'?'The canal lifts run. A boatwright teaches Crosswind, a ranged push.':'The kiln runs quietly. A glassworker teaches Keel Brace, a guard against the next hit.')+' Equipped in slot 4. +18 coins. Passage to Rimeglass is open.';
    }else if(region==='ridge'){
      const move=inherited(s).find(id=>!m.knownMoves.includes(id));
      if(move){once(m.knownMoves,move);m.loadout[3]=move;}
      const reward=choice==='lamps'?'meal':'tonic';s.inventory[reward]+=3;
      result='The convoy crosses under its own signals. The lookout teaches the remaining regional Technique. Three '+(reward==='meal'?'honey pears':'tonics')+' go aboard. Bellmarket has offered you a berth.';
    }else{
      s.coins+=65;result='Vale signs the new charter. '+(choice==='charts'?'Tide charts hang beside every public slip.':'A local signal crew takes the tower watch.')+' The Windlass receives 65 coins and an open berth at the cup pavilion.';
    }
    record(s,result.split('. ')[0]+'.');return result;
  }
  function equip(s,slot,move){
    const m=partner(s);check(Number.isInteger(slot)&&slot>=0&&slot<4,'Choose slot 1 through 4.');
    check(m.knownMoves.includes(move),'Your partner has not learned that Technique.');
    const old=m.loadout.indexOf(move);
    if(old!==-1)m.loadout[old]=m.loadout[slot];
    m.loadout[slot]=move;return 'Technique assigned to slot '+(slot+1)+'.';
  }
  function battleResult(s,kind,outcome,boutId){
    if(boutId&&s.lastBout===boutId)return 'This bout is already in the ledger.';
    const m=partner(s);
    check(['practice','rematch','boss','wild','tournament','warden','fieldwork'].includes(kind),'Unknown bout.');
    check(['win','loss','tie','escape'].includes(outcome),'Unknown bout result.');
    if(kind==='tournament') atHome(s);
    if(kind==='warden')check(s.trip?.region==='market'&&s.surveys.ridge&&s.trip.reading,'Read the relay ledger before the signal trial.');
    if(kind==='rematch')check(s.flags.echo,'Follow the bell to the overlook first.');
    if(kind==='boss')check(s.flags.rematch,'Finish the rival rematch first.');
    if(boutId){check(typeof boutId==='string'&&boutId.length<=100,'Invalid bout receipt.');s.lastBout=boutId;}
    if(outcome!=='escape')m[{win:'wins',loss:'losses',tie:'ties'}[outcome]]++;
    record(s,kind+' bout: '+outcome+'.');
    let message='',reward=0;
    if(kind==='practice'){if(!s.flags.practice&&outcome==='win')reward=18;s.flags.practice=true;}
    if(outcome==='win'){
      if(kind==='rematch'&&!s.flags.rematch){s.flags.rematch=true;reward=22;}
      if(kind==='boss'&&!s.flags.boss){s.flags.boss=true;reward=40;}
      if(kind==='warden'&&!s.flags.charter){s.flags.charter=true;reward=28;}
      if(kind==='wild'&&s.trip&&!s.trip.wildPrize){s.trip.wildPrize=true;reward=8;}
      if(kind==='tournament'){
        const entered=entryRank(s),index=ranks.indexOf(entered);
        reward=cups[entered].purse;
        if(index<ranks.length-1){
          m.cupRank=ranks[index+1];
          if(index+1>ranks.indexOf(s.rank))s.rank=m.cupRank;
          s.flags.tournament=true;
          message+=' Promoted to '+m.cupRank+'. '+m.name+' qualified for the '+cups[m.cupRank].title+' and its '+cups[m.cupRank].purse+'-coin purse.';
        }else message+=' '+m.name+' defended the Frontier Crown.';
      }
      m.loyalty=cap(m.loyalty+1);
    }
    if(reward){s.coins+=reward;message+=' Earned '+reward+' coins.';}
    if(kind==='tournament'){m.fatigue=cap(m.fatigue+12);message+=week(s,'Entered the tournament.');}
    return (m.name+' · '+{win:'Victory',loss:'Defeat',tie:'Draw',escape:'Escaped'}[outcome]+'.'+message).trim();
  }
  function completeCup(s,event,rank,outcome,receipt){
    if(receipt&&s.lastBout===receipt)return 'This bout is already in the ledger.';
    const mon=partner(s);
    check(!s.trip?.voyage&&calendarEvents(s.week).some(e=>e.kind===event.kind&&e.region===s.region&&e.week===event.week),
      'Travel to the host venue during the listed week.');
    check(ranks.includes(rank)&&ranks.indexOf(rank)<=ranks.indexOf(entryRank(s)),'Choose a cup your partner qualifies for.');
    if(event.kind==='mash')check(rank===entryRank(s)&&ranks.indexOf(rank)>=2,'The Mash starts at C rank.');
    const win=outcome==='win',fullRank=rank===entryRank(s),promotion=win&&fullRank&&event.kind==='cup';
    check(['win','loss','tie'].includes(outcome),'A scored bout is required.');
    const result=battleResult(s,'fieldwork',outcome,receipt);
    let message='';
    if(win){
      s.coins+=cups[rank].purse+(event.kind==='mash'?40:0);
      if(event.kind==='mash'){s.mashes++;message=' MISCHARA MASH won!';}
      if(promotion&&rank!=='S'){
        mon.cupRank=ranks[ranks.indexOf(rank)+1];
        if(ranks.indexOf(mon.cupRank)>ranks.indexOf(s.rank))s.rank=mon.cupRank;
        s.flags.tournament=true;message=' Promoted to '+mon.cupRank+' rank.';
      }
    }
    mon.fatigue=cap(mon.fatigue+12);
    return result+message+(s.trip?' '+endTrip(s):week(s,'Entered the '+(event.kind==='mash'?'Mischara Mash.':'regional cup.')));
  }
  function advanceDebug(s,weeks){
    check(s.debug===true,'Time controls belong to the sandbox.');
    check(Number.isInteger(weeks)&&weeks>=1&&weeks<=200,'Choose 1 to 200 weeks.');
    atHome(s);let result;
    for(let i=0;i<weeks&&s.mon;i++) result=rest(s);
    return result;
  }

  // Files contain plain data. Rebuild canonical recipes from the inscription, and
  // validate mutable fields before a caller gets a replacement career.
  const need=(ok)=>check(ok,'This file contains invalid career data.');
  const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
  const short=(x,n)=>typeof x==='string'&&x.length<=n&&!/[<>\x00-\x1f\x7f]/.test(x);
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const names=new Set(allFamilies.map(f=>f.name)),formNames=new Set(allFamilies.flatMap(familyForms));
  function validSet(list,allowed){
    return Array.isArray(list)&&list.length<=allowed.size&&new Set(list).size===list.length&&list.every(k=>allowed.has(k));
  }
  function readMon(source,weekNumber,careerRank,home,oldCareer){
    need(object(source));
    const m=source;
    need([LEGACY,VERSION,3].includes(m.version));
    const base=generate(source.code,m.version);
    need(m.family===base.family);
    need(nameOK(m.name)&&short(m.id,100)&&/^[a-z0-9-]+$/i.test(m.id));
    need(integer(m.age,0,base.lifespan-1)&&m.age<weekNumber);
    const stageName=stage({...base,age:m.age});
    const form=base.version===LEGACY?formAt(base,m.age):m.regionalForm||base.nativeForm;
    need(familyForms(allFamilies.find(f=>f.name===base.family)).includes(form)&&
      (m.form===form||(oldCareer&&m.form===growthForms[form]))&&m.stage===stageName);
    if(base.version!==LEGACY){
      need(families.find(f=>f.name===base.family).forms.includes(form));
      regionalLook(base,form);
    }
    const stay=m.residence??residence(home,weekNumber);
    need(object(stay)&&Object.hasOwn(regions,stay.region)&&integer(stay.since,1,weekNumber)&&
      Array.isArray(stay.meals)&&stay.meals.length<=2&&new Set(stay.meals).size===stay.meals.length&&
      stay.meals.every(v=>integer(v,1,Math.ceil(weekNumber/4))));
    const stats={};
    for(const stat of STATS){need(integer(m.stats?.[stat],1,999));stats[stat]=m.stats[stat];}
    for(const key of ['fatigue','stress','loyalty'])need(integer(m[key],0,100));
    for(const key of ['wins','losses','ties'])need(integer(m[key],0,99999999));
    for(const key of ['careWeek','fedWeek'])need(integer(m[key],0,weekNumber));
    need(m.gear===null||m.gear==='charm');
    const required=[...base.knownMoves,signatureAt(base,m.age)].filter(Boolean);
    const known=[...new Set([...(Array.isArray(m.knownMoves)?m.knownMoves:[]),...(oldCareer?required:[])])];
    need(Array.isArray(m.knownMoves)&&new Set(m.knownMoves).size===m.knownMoves.length&&validSet(known,new Set([...required,'echo','gust','brace','starfall',
      ...(base.family==='Napybara'&&m.age>=5?['bankrise']:[])]))&&required.every(id=>known.includes(id)));
    need(validSet(m.loadout,new Set(m.knownMoves))&&m.loadout.length===4);
    need(object(m.event)&&['effort','mischief'].includes(m.event.kind)&&short(m.event.text,200));
    need(Array.isArray(m.history)&&m.history.length<=48&&m.history.every(h=>object(h)&&integer(h.week,1,weekNumber)&&short(h.text,240)));
    // Early v1 files only recorded the E-to-D promotion. A personal win receipt
    // identifies the promoted Mon without granting its successor that ribbon.
    const cupRank=m.cupRank ?? (careerRank!=='E' && m.history.some(h=>h.text==='tournament bout: win.')?'D':'E');
    need(ranks.includes(cupRank)&&ranks.indexOf(cupRank)<=ranks.indexOf(careerRank));
    return {...base,id:m.id,name:m.name,form,residence:{...stay,meals:[...stay.meals]},stage:stageName,age:m.age,stats,cupRank,
      fatigue:m.fatigue,stress:m.stress,loyalty:m.loyalty,gear:m.gear,wins:m.wins,losses:m.losses,ties:m.ties,
      fedWeek:m.fedWeek,careWeek:m.careWeek,event:{kind:m.event.kind,text:m.event.text},
      loadout:[...m.loadout],knownMoves:known,history:m.history.map(h=>({week:h.week,text:h.text}))};
  }
  function parse(text,debug=false){
    check(typeof text==='string'&&text.length<=4000000,'Choose a career JSON file smaller than 4 MB.');
    let raw;try{raw=JSON.parse(text);}catch{throw new Error('This file is not valid JSON. Your career is intact.');}
    need(object(raw));
    check([LEGACY,VERSION,3,SAVE_VERSION].includes(raw.version),'Unsupported career version.');
    const oldCareer=raw.version!==SAVE_VERSION;
    check(raw.debug===(debug===true),'Career and sandbox files must be opened in their own mode.');
    const s=newGame(debug);
    if(raw.trailSurveys!==undefined){
      need(object(raw.trailSurveys));s.trailSurveys={};
      for(const [id,n] of Object.entries(raw.trailSurveys)){
        need(Object.hasOwn(regions,id)&&integer(n,1,3));s.trailSurveys[id]=n;
      }
    }
    s.atlasSeed=raw.atlasSeed??(raw.mon?hash('windlass/atlas/'+raw.mon.code)||1:0);
    need(raw.roaming===undefined||typeof raw.roaming==='boolean');s.roaming=raw.roaming??false;
    s.deliveries=raw.deliveries??0;
    need(integer(s.atlasSeed,0,4294967295)&&integer(s.deliveries,0,9999999));
    need(integer(raw.week,1,9999999)&&integer(raw.coins,0,99999999)&&Object.hasOwn(regions,raw.region)&&ranks.includes(raw.rank));
    Object.assign(s,{week:raw.week,coins:raw.coins,region:raw.region,rank:raw.rank});
    s.projects=commissions.read(raw.projects,s.week);s.homestead=homes.read(raw.homestead,s.week);
    for(const k of flags){
      const value=k==='charter'&&raw.flags?.charter===undefined?false:raw.flags?.[k];need(typeof value==='boolean');s.flags[k]=value;
    }
    s.planned=raw.planned??null;s.mashes=raw.mashes??0;
    need((s.planned===null||integer(s.planned,s.week,s.week+12))&&integer(s.mashes,0,9999999));
    const shoreNames=new Set(Object.keys(regions));
    for(const key of ['landfalls','sounded','charters','flotsam']){
      const list=raw[key]??(key==='landfalls'?[...new Set(['coast',raw.region])]:[]);
      need(validSet(list,key==='landfalls'?new Set(Object.keys(docks)):shoreNames));s[key]=[...list];
    }
    need(s.charters.every(id=>s.sounded.includes(id))&&s.sounded.every(id=>s.landfalls.includes(id)||oldCareer));
    s.islandJobs=raw.islandJobs??[];
    need(validSet(s.islandJobs,new Set(Object.keys(docks).filter(id=>docks[id].minor)))&&s.islandJobs.every(id=>s.landfalls.includes(id)));
    s.amber=raw.amber??0;s.buttonFriend=raw.buttonFriend??false;s.activeCritter=raw.activeCritter??null;
    need(integer(s.amber,0,2)&&typeof s.buttonFriend==='boolean'&&(!s.buttonFriend||s.amber===2));
    need(s.activeCritter===null||(Object.hasOwn(mischara.critters,s.activeCritter)&&mischara.critters[s.activeCritter].ready(s)));
    const surveys=raw.surveys===undefined?{}:raw.surveys;need(object(surveys));
    for(const [region,choice] of Object.entries(surveys)){need(Object.hasOwn(surveyChoices,region)&&surveyChoices[region].includes(choice));s.surveys[region]=choice;}
    need((!s.surveys.basin||s.flags.forest)&&(!s.surveys.ridge||s.surveys.basin)&&(!s.flags.charter||s.surveys.ridge)&&(!s.surveys.market||s.flags.charter));
    need((!s.flags.rematch||s.flags.echo)&&(!s.flags.boss||s.flags.rematch)&&(!s.flags.forest||s.flags.boss)&&((s.rank!=='E')===s.flags.tournament));
    for(const k of Object.keys(items)){
      const value=k==='salve'&&raw.inventory?.salve===undefined?0:raw.inventory?.[k];
      need(integer(value,0,9999999));s.inventory[k]=value;
    }
    need(validSet(raw.discovered,names)&&validSet(raw.forms,formNames));
    s.discovered=[...raw.discovered];s.forms=[...raw.forms];
    need(Array.isArray(raw.album)&&raw.album.length<=20000);
    s.album=raw.album.map(a=>{
      need(object(a)&&short(a.id,100)&&/^[a-z0-9-]+$/i.test(a.id)&&nameOK(a.name)&&s.discovered.includes(a.family));
      need(familyForms(allFamilies.find(f=>f.name===a.family)).includes(a.form)&&s.forms.includes(a.form));
      need(integer(a.age,0,100)&&integer(a.week,1,s.week)&&integer(a.wins,0,99999999)&&integer(a.losses,0,99999999)&&['retired','lifespan'].includes(a.reason));
      return {id:a.id,name:a.name,family:a.family,form:a.form,age:a.age,week:a.week,wins:a.wins,losses:a.losses,reason:a.reason};
    });
    const archivedIds=new Set(s.album.map(a=>a.id));need(archivedIds.size===s.album.length);
    if(raw.mon!==null){
      s.mon=readMon(raw.mon,s.week,s.rank,raw.trip?.homePort||s.region,oldCareer);
      if(oldCareer&&s.forms.includes(raw.mon.form))once(s.forms,s.mon.form);
      need(!archivedIds.has(s.mon.id)&&s.discovered.includes(s.mon.family)&&s.forms.includes(s.mon.form));
      need(!s.mon.knownMoves.includes('starfall')||s.projects.loft===4);
      need(!s.mon.knownMoves.includes('echo')||s.flags.echo);
      for(const id of ['gust','brace'])need(!s.mon.knownMoves.includes(id)||inherited(s).includes(id));
      need(!s.mon.gear||s.inventory.charm>0);
    }
    need(integer(raw.tripNumber,0,99999999));s.tripNumber=raw.tripNumber;
    if(raw.trip!==null){
      const t=raw.trip;need(!!s.mon&&object(t)&&t.id===s.tripNumber&&t.id>0&&t.region===s.region&&t.week===s.week&&typeof t.wildPrize==='boolean');
      need(t.reading===undefined||typeof t.reading==='boolean');
      need(integer(t.dispatch??0,0,2)&&(t.courierWin===undefined||typeof t.courierWin==='boolean'));
      const life=t.life===undefined?maxLife(s.mon):t.life;need(integer(life,1,maxLife(s.mon)));
      const homePort=t.homePort??null,homeCove=t.homeCove??false;
      need((homePort===null||canRanch(s,homePort))&&typeof homeCove==='boolean'&&(!homeCove||(homePort&&s.homestead.cove)));
      const pack=t.pack??Array(Math.min(packSlots,s.inventory.salve)).fill('potion');
      need(Array.isArray(pack)&&pack.length<=packSlots&&pack.every(item=>item==='potion'));
      if(t.pack===undefined)s.inventory.salve-=pack.length;
      const landing=t.landing??s.region,guest=t.guest??false;
      need(knownDock(s,landing)&&(docks[landing].region===s.region||(landing==='cove'&&homeCove)));
      need(typeof guest==='boolean'&&(!guest||(!t.voyage&&canBerth(s,landing))));
      const visits={};
      const cached=t.visits??{};
      need(object(cached));
      for(const [id,entry] of Object.entries(cached)){
        need(Object.hasOwn(regions,id)&&id!==s.region&&object(entry)&&typeof entry.reading==='boolean'&&
          typeof entry.courierWin==='boolean'&&integer(entry.dispatch,0,1));
        const record={reading:entry.reading,courierWin:entry.courierWin,dispatch:entry.dispatch};
        if(entry.convoy!==undefined){
          need(id==='ridge'&&entry.reading&&!s.surveys.ridge&&crossing.valid(entry.convoy)&&!(entry.convoy.mail===2&&entry.convoy.timber===2));
          record.convoy={...entry.convoy};
        }
        visits[id]=record;
      }
      const v=t.voyage??null;
      if(v)need(object(v)&&Array.isArray(v.position)&&v.position.length===3&&v.position.every(Number.isFinite)&&
        Math.abs(Math.hypot(...v.position)-1)<.0001&&(oldCareer||planet.sea(v.position))&&
        (v.target===null||knownDock(s,v.target))&&
        (v.heading===undefined||(Number.isFinite(v.heading)&&Math.abs(v.heading)<=Math.PI*2)));
      const voyage=v?{position:planet.sea(v.position)?[...v.position]:planet.dock(docks[landing].chart),
        target:v.target,heading:v.heading??0}:null;
      if(voyage&&!voyage.target){
        const old=Object.values(docks).find(d=>d.previousChart&&planet.distance(planet.dock(d.previousChart),voyage.position)<1e-7);
        if(old)voyage.position=planet.dock(old.chart);
      }
      s.trip={id:t.id,region:t.region,landing,guest,visits,life,homePort,homeCove,pack:[...pack],voyage,week:t.week,
        wildPrize:t.wildPrize,reading:t.reading??false,dispatch:t.dispatch??0,courierWin:t.courierWin??false};
      if(t.overland!==undefined){
        const p=t.overland;
        need(!voyage&&!guest&&object(p)&&[p.x,p.z,p.yaw].every(Number.isFinite)&&Math.abs(p.x)<=180*landMap.units&&landMap.dry(p.x,p.z));
        s.trip.overland={x:p.x,z:p.z,yaw:p.yaw};
      }
      if(t.convoy!==undefined){
        need(t.region==='ridge'&&s.surveys.basin&&s.trip.reading&&!s.surveys.ridge&&crossing.valid(t.convoy)&&!(t.convoy.mail===2&&t.convoy.timber===2));
        const {signal,mail,timber,pocket}=t.convoy;s.trip.convoy={signal,mail,timber,pocket};
      }
    }
    need(raw.lastBout===null||short(raw.lastBout,100));s.lastBout=raw.lastBout;
    return s;
  }
  function serialize(s){return JSON.stringify(s,null,2);}
  function saveKey(debug){return debug?'rancher-frontiers.sandbox.v1':'rancher-frontiers.career.v1';}
  function save(s){
    try {root.localStorage.setItem(saveKey(s.debug),serialize(s));}
    catch {throw new Error('Browser storage unavailable. Your session is playable; export JSON to keep it.');}
    return 'Career saved.';
  }
  function load(debug=false){
    let data;
    try{data=root.localStorage.getItem(saveKey(debug));}
    catch{throw new Error('Browser storage unavailable. Use manual JSON export this session.');}
    return data===null?null:parse(data,debug);
  }
  const api={VERSION:SAVE_VERSION,birthdayWeeks,packSlots,calendarEvents,schedule,completeCup,castOff,dockable,land,fastDock,knownDock,canBerth,visitRanch,islandJob,chartShore,charterShore,salvage,maxLife,sail,canRanch,relocate,amberTrail,sightWildlife,chooseCritter,legacyFamilies,familyForms,STATS,RIGS,cups,ranks,entryRank,regions,accessible,surveyMark,survey,convoySignal,witnessCase,dispatchPost,takeDispatch,deliver,items,families,examples,newGame,generate,randomCode,adopt,localDrill,forecast,condition,train,rest,feed,care,buy,use,beginTrip,endTrip,discover,travel,equip,battleResult,retire,advanceDebug,serialize,parse,save,load};
  root.Career=api;
  Object.assign(api,{startWalk,beach,launch,enterDistrict,surveyTrail});
  if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
