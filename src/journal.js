// Menus are projections of the live career. Only Career's commands update it.
window.Journal = (() => {
  "use strict";
  const stats = ["LIF", "POW", "INT", "SPD", "DEF"];
  const drills = {
    LIF: ["Sandbar laps", "Stamina on long crossings"],
    POW: ["Capstan pull", "Power behind physical blows"],
    INT: ["Lantern cipher", "Force of ranged skills"],
    SPD: ["Pennant dash", "Accuracy and evasion"],
    DEF: ["Breaker brace", "Protection against damage"]
  };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
  const action = (label, run, detail) => ({label, run, detail});
  const nav = (label, page, detail) => action(label, () => open(page), detail);
  const btn = (key, label, extra="") => '<button type="button" class="jn-btn" data-j="'+esc(key)+'">'+esc(label)+extra+'</button>';
  const hint = value => '<p class="jn-hint">'+esc(value)+'</p>';
  const line = (key,value) => '<div class="jn-line"><span>'+esc(key)+'</span><strong>'+esc(value)+'</strong></div>';
  const badge = value => '<span class="jn-badge">'+esc(value)+'</span>';
  const state = () => App.state;
  const partner = () => state()?.mon;
  const goBack = () => App.mode==="ranch"&&!state().roaming&&!state().debug?App.ranchDesk():open("journal");
  const close = () => App.close();
  function present(title, eyebrow, body, actions=[], back=goBack) {
    App.panel({title, eyebrow, body:'<div class="jn">'+body+'</div>', actions, back});
  }
  function handle(key, cb) {
    const target = document.querySelector('[data-j="'+key+'"]');
    if (target) target.addEventListener("click", cb);
  }
  function run(command, then) {
    try {
      const result = command();
      App.save();
      then(result);
    } catch (error) {
      App.toast(error.message);
    }
  }
  function careerPage(title, text, actions, back) {
    present(title, "RANCH LOG · WEEK "+state().week, hint(text), actions, back);
  }
  function move(id) {
    return window.Battle?.moves?.[id] || {name:id,description:"",cost:"?",range:"?"};
  }
  function moveInfo(id) {
    const tech = move(id);
    return esc(tech.name)+' <small>'+esc(tech.range)+' · '+esc(tech.cost)+' GUTS</small>';
  }
  function portraitBox() {
    return '<canvas class="jn-portrait" width="180" height="160" aria-label="Procedural partner portrait" role="img"></canvas>';
  }
  function drawPortrait(p) {
    const canvas = document.querySelector(".jn-portrait");
    if (canvas && p) paintPortrait(canvas,p);
  }
  function paintPortrait(canvas, p) {
    if(p.body)return WildlifeArt.portrait(canvas,p,new World.Mesh());
    const ctx=canvas.getContext("2d");
    if (!ctx) return;
    ctx.save();
    ctx.scale(canvas.width/180,canvas.height/160);
    const gradient=ctx.createLinearGradient(0,0,180,160);
    gradient.addColorStop(0,"#e5edd2"); gradient.addColorStop(1,"#a8c9b7");
    ctx.fillStyle=gradient; ctx.fillRect(0,0,180,160);
    ctx.strokeStyle="#658f7936";ctx.lineWidth=1;
    for(let r=26;r<130;r+=18){ctx.beginPath();ctx.arc(86,83,r,0,Math.PI*2);ctx.stroke();}
    function ellipse(x,y,rx,ry,color,rot=0) {
      ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,Math.PI*2);ctx.fill();
    }
    function poly(points,color) {
      ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
    }
    const color = v => typeof v==="number"?"#"+Math.round(v).toString(16).padStart(6,"0"):v;
    const body=color(p.color)||"#6f9981", accent=color(p.accent)||"#f3c558", ink="#263e42";
    ellipse(91,131,44,6,"#65867366");
    let eyeX=106,eyeY=78;
    switch (p.rig) {
      case "orb":
        poly([[73,111],[82,129],[64,132]],accent);poly([[99,111],[106,131],[89,132]],accent);
        ellipse(89,83,40,39,body);ellipse(95,79,24,20,accent);eyeX=101;eyeY=79;break;
      case "wing":
      case "drake":
        poly([[81,89],[17,35],[27,77],[62,107]],body);
        poly([[89,86],[139,26],[142,66],[119,91]],accent);
        poly([[65,103],[27,108],[18,82],[16,120],[73,121]],body);
        ellipse(86,102,29,21,body);ellipse(108,75,23,19,body);
        poly([[119,77],[145,82],[120,91]],accent);
        poly([[62,115],[63,132],[80,132]],accent);eyeX=116;eyeY=71;break;
      case "shell":
      case "crawler":
        for (const x of [56,76,97]) {poly([[x,109],[x-12,132],[x-2,132],[x+10,109]],accent);}
        ellipse(80,93,43,32,body);poly([[42,92],[69,63],[85,88],[71,112]],accent);
        ellipse(119,92,19,15,body);eyeX=126;eyeY=89;break;
      case "fin":
        poly([[61,85],[22,57],[29,83],[21,106]],accent);
        poly([[88,71],[93,38],[112,71]],accent);
        ellipse(94,87,40,23,body);poly([[90,92],[78,120],[108,102]],accent);eyeX=118;eyeY=81;break;
      case "plant":
        ellipse(84,99,30,22,body);ellipse(111,86,22,19,body);
        for(const x of [63,90,108]) ellipse(x,118,8,11,body);
        poly([[83,81],[43,51],[71,49],[91,72],[102,36],[116,50],[100,82]],accent);
        eyeX=120;eyeY=84;break;
      case "sprite":
        poly([[73,73],[65,37],[86,61]],accent);poly([[101,66],[117,33],[114,78]],accent);
        ellipse(89,80,26,25,body);ellipse(85,108,18,18,body);
        ellipse(67,104,7,13,accent,-.9);ellipse(106,100,7,13,accent,.7);
        for(const x of [78,92]) ellipse(x,124,7,5,accent);
        eyeX=103;eyeY=77;break;
      case "runner":
        poly([[69,104],[25,93],[40,114],[72,116]],accent);
        for(const x of [65,94,108])poly([[x,103],[x-6,128],[x+3,128],[x+9,104]],body);
        ellipse(85,97,34,17,body,-.12);ellipse(111,78,19,18,body);
        poly([[100,70],[92,36],[112,60]],accent);poly([[111,65],[121,41],[123,69]],body);
        eyeX=119;eyeY=75;break;
      default:
        ellipse(85,98,32,26,body);
        for(const x of [68,97]){ellipse(x,118,13,14,body);ellipse(x+4,128,15,5,accent);}
        ellipse(111,76,23,22,body);
        poly([[99,67],[92,42],[110,58]],accent);ellipse(59,92,14,26,accent,.36);
        eyeX=121;eyeY=73;
    }
    ellipse(eyeX,eyeY,5,6,ink);ellipse(eyeX+1,eyeY-2,1.8,1.8,"#fffada");
    ctx.restore();
  }

  function journal() {
    const s=state(), m=partner();
    const title = m ? esc(m.name) : "Open berth";
    const card='<div class="jn-id">'+(m?portraitBox():"")+'<div>'+badge("WEEK "+s.week)+'<h3>'+title+'</h3><p>'+esc(m?m.form+" · "+Career.condition(m):"Visit the Sealer’s Shrine to meet your partner.")+'</p><p>'+esc(s.rank)+' rank · '+esc(s.coins)+' coins</p></div></div>';
    const surveys=Object.entries(s.trailSurveys||{}).map(([id,stage])=>{
      const [village,habitat,keeper]=Overland.districts[id];
      return line(village,stage===3?'Survey complete':stage===2?'Report to '+keeper:'Observe '+habitat);
    }).join('');
    present("Field journal","TRAVELLING RANCH",card+(surveys?'<h4>Keeper surveys</h4>'+surveys:''),[
      ...(s.trip?[nav("Trail pack","trailPack",s.trip.life+" / "+Career.maxLife(m)+" LIFE")]:[]),
      ...(m?[nav("Partner record","profile",m.stage),nav("Techniques","equipment","Four equipped slots")]:[]),
      nav("Encyclopedia","archive",Career.families.filter(f=>s.discovered.includes(f.name)).length+" breeds met"),
      nav("Mischara atlas","atlas"),nav("Calendar","calendar"),nav("Critter companions","critters"),nav("Ranch album","album"),
      nav("Ranch commissions","projects"),nav("Save & transfer","saves"),nav("Controls & sound","settings")
    ],close);
    drawPortrait(m);
  }
  function profile() {
    const s=state(),m=partner(); if (!m) return journal();
    let body='<div class="jn-id">'+portraitBox()+'<div>'+badge(m.stage)+'<h3>'+esc(m.name)+'</h3><p>'+esc(m.form+" · "+m.temperament)+'</p><p>'+esc(m.variant)+' · '+esc(m.code)+'</p></div></div>';
    body+='<div class="jn-stats">'+stats.map(k=>'<div><small>'+k+'</small><b>'+esc(m.stats[k])+'</b></div>').join("")+'</div>';
    body+='<div class="jn-ledger">'+line("Condition",Career.condition(m))+line("Age / expected lifespan",m.age+" / "+m.lifespan+" weeks")+line("Fatigue · stress · loyalty",[m.fatigue,m.stress,m.loyalty].join(" · "))+line("Personal duels",m.wins+" won · "+m.losses+" lost")+line("Rancher",s.rank+" rank · "+s.coins+" coins")+'</div>';
    body+='<div class="jn-ledger">'+line("Next birthday","Age "+(Math.floor(m.age/Career.birthdayWeeks)+1)*Career.birthdayWeeks+" weeks")+
      line("Time at this berth",s.week-m.residence.since+" weeks")+line("Recent local meals",m.residence.meals.map(v=>"Month "+v).join(" · ")||"None")+'</div>';
    if (m.history.length) body+=hint(m.history[m.history.length-1].text);
    present("Partner record","RANCH LOG · WEEK "+s.week,body,[nav("Choose Techniques","equipment"),nav("Retirement & album","album")]);
    drawPortrait(m);
  }
  function training(advanced=false, last="") {
    const s=state(),m=partner(); if(!m)return journal();
    const allowed = s.flags.echo || s.album.length>0;
    let body=last?'<p class="jn-result" role="status">'+esc(last)+'</p>':hint(m.name+" is ready at the practice rail. Select a drill to preview its effects.");
    body+='<div class="jn-toggle">'+btn("basic",advanced?"Standard":"✓ Standard")+ (allowed?btn("advanced",advanced?"✓ Advanced":"Advanced"):"")+'</div>';
    body+='<div class="jn-drills">'+stats.map(k=>{
      const f=Career.forecast(s,k,advanced);
      return '<button class="jn-drill" data-j="drill-'+k+'"><b>'+k+'</b><span>'+drills[k][0]+'<small>'+drills[k][1]+'</small></span><em>+'+esc(f.gain)+'</em></button>';
    }).join("")+'</div>';
    const actions=[nav("Check partner","profile")],local=Homesteads.schools[s.region];
    if(local&&s.homestead[s.region]===3)actions.unshift(action(local.drill,()=>App.localPractice(),local.name+' · regional practice'));
    if(s.homestead.meal<Homesteads.month(s))actions.push(action('Monthly breakfast',()=>App.morning()));
    if(m.fatigue>=36)body=hint('Mara recommends a rest week. Fatigue '+m.fatigue+'/100.')+body;
    present("Training rail","WEEK "+s.week+" · "+Career.condition(m),body,actions);
    handle("basic",()=>training(false,last));handle("advanced",()=>training(true,last));
    stats.forEach(k=>handle("drill-"+k,()=>confirmDrill(k,advanced)));
  }
  function confirmDrill(stat, advanced) {
    const s=state(),m=partner(),f=Career.forecast(s,stat,advanced);
    const body=hint(m.name+" lines up at the rail.")+'<div class="jn-ledger">'+line(stat+" forecast",m.stats[stat]+" → "+Math.min(999,m.stats[stat]+f.gain))+line("Fatigue","+"+f.fatigue)+line("Stress","+"+f.stress)+line("Calendar","Week "+s.week+" → "+(s.week+1))+'</div>';
    present(drills[stat][0],advanced?"ADVANCED DRILL":"STANDARD DRILL",body,[action("Train · 1 week",()=>run(()=>Career.train(s,stat,advanced),msg=>{if(!s.mon)return album();App.activityResult("train",stat,drills[stat][0],msg);})),action("Choose another drill",()=>training(advanced))],()=>training(advanced));
  }
  function rest(last="") {
    const s=state(),m=partner();if(!m)return journal();
    let body=last?'<p class="jn-result" role="status">'+esc(last)+'</p>':"";
    body+='<div class="jn-id">'+portraitBox()+'<div>'+badge(Career.condition(m))+'<h3>'+esc(m.name)+'</h3><p>'+esc(m.temperament)+' · '+esc(m.stage)+'</p></div></div>';
    body+='<div class="jn-ledger">'+line("Fatigue · stress",m.fatigue+" · "+m.stress)+line("Honey pear",m.fedWeek===s.week?"Enjoyed this week":s.inventory.meal+" in storage")+line("Care",m.careWeek===s.week?"Responded this week":"Available this week")+'</div>';
    if(m.event)body+=hint(m.event.text);
    const actions=[];
    if(m.fedWeek!==s.week) actions.push(action("Offer a honey pear",()=>run(()=>Career.feed(s),rest),"From storage · free time"));
    if(m.careWeek!==s.week&&m.event)for(const response of ["praise","scold"])actions.push(action(response==="praise"?"Praise":"Scold",()=>run(()=>Career.care(s,response),rest),"Respond to this behavior"));
    actions.push(action("Rest · 1 week",()=>careerPage("Turn in for the week",m.name+" will recover fatigue and stress. The calendar will advance from week "+s.week+" to "+(s.week+1)+".",[action("Commit to rest",()=>run(()=>Career.rest(s),msg=>s.mon?App.activityResult("rest",null,"A week at the bunks",msg):album())),action("Stay awake",()=>rest())],()=>rest())));
    actions.push(nav("Open storage","storage"));
    present("Bunk & mess","WEEK "+s.week,body,actions);drawPortrait(m);
  }
  function shop(last="") {
    const s=state();let body=hint(last || "“I pack light. Everything in this crate earns its berth.” — the outfitter");
    body+='<div class="jn-stock">'+Object.entries(Career.items).map(([id,item])=>'<button data-j="buy-'+esc(id)+'" class="jn-stock-row"><span><b>'+esc(item.name)+'</b><small>'+esc(item.description)+'</small></span><strong>'+esc(item.price)+' c</strong></button>').join("")+'</div>';
    present("Outfitter","RANCH STORES · "+s.coins+" COINS",body,[nav("Use an item","storage","Open your pack")]);
    Object.entries(Career.items).forEach(([id])=>handle("buy-"+id,()=>run(()=>Career.buy(s,id),shop)));
  }
  function trailPack(last="") {
    const s=state(),m=partner();
    if(!s.trip||!m)return journal();
    const max=Career.maxLife(m),count=s.trip.pack.length;
    const slots=Array.from({length:Career.packSlots},(_,i)=>'<div class="'+(i<count?'packed':'')+'">'+(i<count?'Potion':'Empty')+'</div>').join("");
    const body=line(m.name+" · LIFE",s.trip.life+" / "+max)+'<div class="pack-slots" aria-label="Five voyage slots">'+slots+'</div>'+
      hint(last||"A Potion restores full LIFE. Repack at the gangway before your next voyage.");
    const actions=[{...action("Drink a Potion",()=>run(()=>Career.use(s,"salve"),trailPack),"Restore full LIFE"),
      disabled:!count||s.trip.life>=max}];
    present("Voyage pack","EXPEDITION SUPPLIES",body,actions);
  }
  function storage(last="") {
    const s=state();
    let body=hint(last || "Select an item to use it on your current partner. Using the pack takes no time.");
    body+='<div class="jn-stock">'+Object.entries(Career.items).map(([id,it])=>'<button class="jn-stock-row" data-j="use-'+esc(id)+'" '+(s.inventory[id]>0&&s.mon&&id!=="salve"?"":"disabled")+'><span><b>'+esc(it.name)+'</b><small>'+esc(it.description)+'</small></span><strong>×'+esc(s.inventory[id]||0)+'</strong></button>').join("")+'</div>';
    present("Storage chest","WEEK "+s.week+" · "+s.coins+" COINS",body,[nav("Shop stock","shop"),nav("Bunk & mess","rest")]);
    Object.keys(Career.items).forEach(id=>handle("use-"+id,()=>run(()=>id==="meal"?Career.feed(s):Career.use(s,id),storage)));
  }
  function equipment(slot=null,last="") {
    const s=state(),m=partner(); if(!m)return journal();
    let body=hint(last || "Technique slots keep their numbers at every distance. Select a slot to change its Technique.");
    body+='<div class="jn-stock">'+m.loadout.map((id,i)=>'<button data-j="slot-'+i+'" class="jn-stock-row '+(i===slot?"jn-current":"")+'"><kbd>'+(i+1)+'</kbd><span><b>'+moveInfo(id)+'</b><small>'+esc(move(id).description)+'</small></span></button>').join("")+'</div>';
    if(slot!==null) body+='<h4>Equip in slot '+(slot+1)+'</h4><div class="jn-toggle">'+m.knownMoves.map((id,i)=>btn("learned-"+i,move(id).name, '<small>'+esc(move(id).cost)+' GUTS · '+esc(move(id).range)+'</small>')).join("")+'</div>';
    present("Technique satchel",m.name.toUpperCase()+" · LOADOUT",body,[nav("Partner record","profile")]);
    m.loadout.forEach((_,i)=>handle("slot-"+i,()=>equipment(i)));
    if(slot!==null)m.knownMoves.forEach((id,i)=>handle("learned-"+i,()=>run(()=>Career.equip(s,slot,id),msg=>equipment(null,msg))));
  }
  function archive(chosen,seal) {
    const s=state(), entries=Career.families;
    const f=entries.find(it=>it.name===chosen)||entries.find(it=>it.name===partner()?.family)||entries[0];
    const index=entries.indexOf(f), form=f.regional.find(it=>it.code===seal)||f.regional[0];
    const profile=Career.generate(form.code);
    const fields=stats.map(k=>k+" "+Number(profile.aptitudes[k]).toFixed(2)+"×").join(" · ");
    const met=entries.filter(it=>s.discovered.includes(it.name)).length;
    let body='<label class="jn-select">Breed <select id="jn-family">'+entries.map((it,i)=>'<option value="'+i+'" '+(it===f?"selected":"")+'>'+esc(it.name)+(s.discovered.includes(it.name)?" · recorded":"")+'</option>').join("")+'</select></label>';
    if(f.regional.length>1)body+='<label class="jn-select">Regional form <select id="jn-form">'+f.regional.map(it=>'<option value="'+it.code+'" '+(it===form?"selected":"")+'>'+esc(it.name+" · "+Wildlife.biomes[it.biome]+(s.forms.includes(it.name)?" · recorded":""))+'</option>').join("")+'</select></label>';
    body+='<figure class="jn-specimen"><canvas class="jn-portrait" width="480" height="220" role="img" aria-label="'+esc(form.name)+' in profile"></canvas><figcaption>'+badge(Wildlife.biomes[form.biome])+'<h3>'+esc(form.name)+'</h3><p>'+esc(form.description)+'</p></figcaption></figure>';
    body+='<div class="jn-ledger">'+line("Breed",f.name)+line("Native biome",Wildlife.biomes[form.biome])+line("Breed home",Wildlife.biomes[f.home])+line("Sealer’s inscription",form.code)+line("Temperament",profile.temperament)+line("Growth aptitudes",fields)+line("Lifespan",profile.lifespan+" weeks")+line("GUTS recovery",profile.gutsRate+" / second")+'</div>';
    body+='<h4>Starting Techniques</h4><div class="jn-tech-list">'+profile.loadout.map(id=>'<div>'+moveInfo(id)+'</div>').join("")+'</div>';
    const signature=Wildlife.signatures[f.name];
    if(signature)body+='<h4>First birthday · Age 12 weeks</h4><p>'+moveInfo(signature)+'</p><p>'+esc(move(signature).description)+'</p>';
    present("Encyclopedia","MISCHARA FIELD GUIDE · "+met+" / "+entries.length+" BREEDS MET",body,[
      action("Previous breed",()=>archive(entries[(index-1+entries.length)%entries.length].name)),
      action("Next breed",()=>archive(entries[(index+1)%entries.length].name)),
    ]);
    document.querySelector("#jn-family").onchange=e=>archive(entries[Number(e.target.value)].name);
    const formSelect=document.querySelector("#jn-form");
    if(formSelect)formSelect.onchange=e=>archive(f.name,e.target.value);
    drawPortrait(profile);
  }
  function atlas(tab="world"){
    const s=state(),atSea=App.mode==="sea",fast=tab==="ranches";
    const current=s.trip?.landing||(s.homestead.home?"cove":s.region);
    const home=s.trip?(s.trip.homeCove?"cove":s.trip.homePort||"coast"):current;
    const entries=Object.entries(Mischara.docks).filter(([id])=>Career.knownDock(s,id));
    const berths=entries.filter(([id])=>Career.canBerth(s,id)).map(([id])=>id);
    const cards=entries.filter(([id])=>!fast||berths.includes(id)).map(([id,port])=>{
      const permit=berths.includes(id),seen=s.landfalls.includes(id);
      const status=id===home?"Home ranch":permit?"Ranch dock":seen?"Discovered":port.minor?"Small landing":"Public dock";
      const note=port.land+(atSea?(fast?" · Fast travel":" · Plot course"):"");
      const contents='<span><span class="atlas-mark">'+port.mark+'</span> <b>'+esc(port.name)+'</b><small>'+esc(note)+'</small></span><strong>'+status+'</strong>';
      return atSea?'<button class="jn-stock-row" data-j="moor-'+id+'">'+contents+'</button>':
        '<div class="jn-stock-row" data-atlas-dock="'+id+'">'+contents+'</div>';
    }).join("");
    const tip=atSea?(fast?"Travel to an earned ranch dock with the same expedition, LIFE and pack.":"Drag to turn the globe. Choose a dock to plot a course."):
      "Drag to turn the globe. Board the Windlass to sail or travel between earned ranch docks.";
    const bar='<div class="atlas-tabs">'+btn("atlas-all",fast?"All landings":"✓ All landings")+btn("atlas-ranches",fast?"✓ Ranch docks":"Ranch docks")+'</div>';
    const body='<canvas class="atlas-globe" width="360" height="222" tabindex="0" aria-label="Rotatable Mischara globe and docks"></canvas>'+
      '<div class="atlas-rotate">'+btn("atlas-west","←")+btn("atlas-east","→")+btn("atlas-north","↑")+btn("atlas-south","↓")+'</div>'+
      hint(tip)+'<p class="atlas-legend">'+(s.trip?.overland?'You · Walking party':'◆ Windlass')+' · Gold home · Mint ranch dock · Cream discovered</p>'+bar+'<div class="jn-stock atlas-ports">'+cards+'</div>';
    present("Mischara atlas","THE WINDLASS · OCEAN CHART",body,[],atSea?close:goBack);
    const choose=id=>{
      if(atSea){
        if(fast)Voyage.fastTravel(id);
        else Voyage.plot(id);
        App.close();
      }else document.querySelector('[data-atlas-dock="'+id+'"]')?.scrollIntoView({block:"nearest"});
    };
    const rotate=Voyage.chart(document.querySelector(".atlas-globe"),{current,home,unlocked:s.landfalls,berths,
      ship:s.trip?.voyage?.position,walker:s.trip?.overland?Overland.point(s.trip.overland.x,s.trip.overland.z):null,privateOpen:s.homestead.cove,onChoose:id=>{if(!fast||berths.includes(id))choose(id);}});
    handle("atlas-west",()=>rotate(-20,0));handle("atlas-east",()=>rotate(20,0));
    handle("atlas-north",()=>rotate(0,15));handle("atlas-south",()=>rotate(0,-15));
    handle("atlas-all",()=>atlas("world"));handle("atlas-ranches",()=>atlas("ranches"));
    entries.forEach(([id])=>handle("moor-"+id,()=>choose(id)));
  }
  function calendar(chosen=state().week){
    const s=state(),canBook=App.mode==="ranch"&&!s.trip&&s.mon,current=chosen===s.week;
    const nextMash=Math.ceil(s.week/12)*12;
    const mashHost=Career.calendarEvents(nextMash).find(e=>e.kind==="mash");
    const selected=Career.calendarEvents(chosen);
    const schedule=Array.from({length:13},(_,i)=>{
      const week=s.week+i,events=Career.calendarEvents(week),month=Math.ceil(week/4);
      const heading=i===0||week%4===1?'<p class="cal-month">Month '+month+'</p>':'';
      const label=events.map(event=>event.kind==="mash"?'<b class="cal-mash">Mischara Mash · '+esc(Mischara.ports[event.region].name)+'</b>':
        '<small>Regional cup · '+esc(Mischara.ports[event.region].name)+'</small>').join("");
      return heading+'<button class="jn-stock-row '+(chosen===week?'jn-current':'')+'" data-j="week-'+week+'" aria-pressed="'+(chosen===week)+'"><span><b>Week '+week+'</b>'+label+'</span>'+
        '<strong>'+(s.planned===week?'Adventure booked':i===0?'Today':'')+'</strong></button>';
    }).join("");
    const actions=canBook?[current?action("Begin an adventure",App.beginRoam,"Meet Pip at the gangway"):
      action(s.planned===chosen?"Keep this booking":"Schedule adventure for week "+chosen,()=>run(()=>Career.schedule(s,chosen),()=>calendar(chosen)),
        "A reminder appears at the Ranch desk")]:[];
    if(canBook&&s.planned!==null)actions.push(action("Clear booking",()=>{s.planned=null;App.save();calendar();}));
    if(App.mode==="sea")selected.forEach(event=>actions.push(action("Plot to "+Mischara.ports[event.region].name,
      ()=>{Voyage.plot(event.region);App.close();},event.kind==="mash"?"Mischara Mash venue":"Regional cup venue")));
    present("Ranch calendar","WEEK "+s.week+" · VIEWING WEEK "+chosen,
      '<div class="cal-feature"><strong>Next Mischara Mash</strong><span>Week '+nextMash+' · '+esc(Mischara.ports[mashHost.region].name)+'</span></div>'+
      hint("Enter in person at the host pavilion. Regional cups run weekly. The Mash rotates every 12 weeks.")+
      '<div class="jn-stock ranch-calendar">'+schedule+'</div>',actions);
    for(let week=s.week;week<=s.week+12;week++)handle("week-"+week,()=>calendar(week));
    document.querySelector('[data-j="week-'+chosen+'"]')?.scrollIntoView({block:"nearest"});
  }
  function critters(){
    const s=state(),atRanch=App.mode==="ranch"&&!s.trip;
    const entries=Object.entries(Mischara.critters).filter(([,entry])=>entry.ready(s));
    const body=hint(entries.length?"Invite one befriended Critter to keep a perch at your current Ranch. They come along when the Windlass moves.":"Pip keeps an empty perch ready. The tidepool rescue is a good place to meet your first Critter.")+
      '<div class="jn-stock">'+entries.map(([id,entry])=>'<button class="jn-stock-row" data-j="critter-'+id+'"><span><b>'+esc(entry.name+" · "+entry.kind)+'</b><small>'+esc(entry.look+" · "+entry.biome)+'</small></span><strong>'+(s.activeCritter===id?"At the Ranch":"Befriended")+'</strong></button>').join("")+'</div>';
    present("Critter companions","THE WINDLASS · PERCH REGISTER",body);
    entries.forEach(([id,entry])=>handle("critter-"+id,()=>{
      const actions=[action("Spend a moment together",()=>{App.close();App.toast(entry.favorite);})];
      if(atRanch&&s.activeCritter!==id)actions.unshift(action("Set up their perch",()=>run(()=>Career.chooseCritter(s,id),critters),"Keep company at the Ranch"));
      present(entry.name,entry.look+" "+entry.kind+" · "+entry.biome,portraitBox()+hint(entry.favorite),actions,critters);
      drawPortrait(entry.art);
    }));
  }
  function album(last="") {
    const s=state(),m=partner();
    let body=last?'<p class="jn-result">'+esc(last)+'</p>':"";
    body+=hint("The crew keeps every retired partner’s record. A successor inherits your coins, discoveries, rank and access to advanced drills.");
    if(s.album.length)body+='<div class="jn-ledger">'+s.album.slice().reverse().map(r=>line(r.name+" · "+r.form,r.age+" weeks · "+r.wins+" wins · "+r.reason)).join("")+'</div>';
    else body+=line("Partners recorded","First journey underway");
    if(m)body+=line("Current partner",m.name+" · age "+m.age+" of "+m.lifespan+" weeks");
    const actions=[];
    if(m)actions.push(action("Visit the retirement berth",()=>confirmRetirement()));
    else actions.push(action("Visit the Shrine",()=>App.adopt()));
    present("Ranch album","CAREER RECORD · RANK "+s.rank,body,actions);
  }
  function confirmRetirement() {
    const s=state(),m=partner();
    const body='<div class="jn-id">'+portraitBox()+'<div><h3>'+esc(m.name)+'</h3><p>'+esc(m.form+" · "+m.age+" weeks")+'</p></div></div>'+hint("You take the long way around the deck together. The final page records "+m.name+"’s journey. Retirement ends this individual’s active career and opens a berth for a new partner.");
    present("A last walk","RETIREMENT BERTH",body,[
      action("Keep travelling together",()=>album()),
      action("Retire "+m.name,()=>run(()=>Career.retire(s),msg=>album(msg)))
    ],()=>album());
    drawPortrait(m);
  }
  function exportFile() {
    const s=state();
    const blob=new Blob([Career.serialize(s)],{type:"application/json"});
    const url=URL.createObjectURL(blob), a=document.createElement("a");
    a.href=url;a.download="rancher-frontiers-"+(s.debug?"sandbox-":"")+"week-"+s.week+".json";
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    App.toast("Career JSON prepared for download.");
  }
  function shareFile(s){
    const file=new File([Career.serialize(s)],'rancher-frontiers-week-'+s.week+'.json',{type:'application/json'});
    return navigator.canShare?.({files:[file]})?file:null;
  }
  function saves() {
    const s=state();
    const body=hint("This browser keeps its own career. Download a backup or transfer the JSON to another device. Choose Import save there to continue.")+
      '<div class="jn-ledger">'+line("Current journal",s?.debug?"Sandbox":s?.mon?s.mon.name+" · week "+s.week:"New career")+'</div>'+
      '<label class="jn-file">Open a career JSON<input id="jn-import-file" type="file" accept=".json,application/json"></label>'+
      '<details class="jn-paste"><summary>Paste or copy save text</summary><textarea id="jn-json" aria-label="Career JSON" rows="4" spellcheck="false" placeholder="Paste career JSON here"></textarea><div class="jn-toggle">'+btn("paste","Read pasted JSON")+(s?btn("copy","Show current JSON"):"")+'</div></details>'+
      '<p id="jn-import-error" class="jn-error" role="alert"></p>';
    const actions=s?[action("Download JSON",exportFile),action("Save now",()=>{const ok=App.save();App.toast(ok===false?"Storage unavailable. Export this career.":"Career saved on this device.");})]:[];
    if(s&&typeof File==='function'&&navigator.canShare){
      try{const file=shareFile(s);if(file)actions.push(action('Share backup',async()=>{
        try{await navigator.share({files:[file],title:'Pocket Pals career'});}
        catch(e){if(e.name!=='AbortError')App.toast('Use Download JSON or copy the save text.');}
      }));}catch{}
    }
    present("Save & transfer","CAREER ARCHIVE",body,actions,App.inTitle?()=>App.title():goBack);
    const fileBox=document.querySelector("#jn-import-file"), area=document.querySelector("#jn-json"),msg=document.querySelector("#jn-import-error");
    async function check(text) {
      try{
        if(text.length>2_000_000) throw Error("The file is too large for a career record.");
        const next=Career.parse(text,Boolean(s?.debug));
        present("Import this career?","TRANSFER PREVIEW",
          hint("Accepting replaces the current "+(next.debug?"sandbox":"career")+" on this device.")+
          '<div class="jn-ledger">'+line("Partner",next.mon?.name||"Open berth")+line("Week",next.week)+line("Rank · region",next.rank+" · "+next.region)+line("Coins",next.coins)+'</div>',[
          action("Keep current career",saves),action("Replace career",()=>{App.replaceState(next);App.toast("Career imported. Week "+next.week+".");})
        ],saves);
      }catch(err){msg.textContent="Import rejected. "+err.message;App.toast("Import rejected. Your current journal is intact.");}
    }
    fileBox.onchange=async()=>{
      const file=fileBox.files[0];if(!file)return;
      if(file.size>2_000_000){msg.textContent="The file is too large for a career record.";fileBox.value="";return;}
      try {await check(await file.text());} catch {msg.textContent="This file could not be read.";}
      fileBox.value="";
    };
    handle("paste",()=>check(area.value));
    handle("copy",()=>{area.value=Career.serialize(s);area.focus();area.select();});
  }
  const labels={interact:"Interact",journal:"Field journal",jump:"Jump",recenter:"Recenter camera",approach:"Approach",retreat:"Retreat",slot1:"Technique 1",slot2:"Technique 2",slot3:"Technique 3",slot4:"Technique 4",confirm:"Confirm",back:"Back",menu:"Menu"};
  const padNames=["A / Cross","B / Circle","X / Square","Y / Triangle","LB","RB","LT","RT","View","Menu","Left stick","Right stick","D-pad up","D-pad down","D-pad left","D-pad right","Guide"];
  function settings() {
    const cfg=App.settings;
    const slider=(key,name,min,max,step)=>'<label class="jn-slider" for="jn-'+key+'"><span>'+name+'</span><input type="range" id="jn-'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+Number(cfg[key])+'"><output for="jn-'+key+'">'+(key==="sensitivity"?Number(cfg[key]).toFixed(1)+"×":Math.round(cfg[key]*100)+"%")+'</output></label>';
    let body=slider("music","Music",0,1,.05)+slider("effects","Effects",0,1,.05)+slider("sensitivity","Camera speed",.4,2,.1);
    body+='<label class="jn-select">Scenery detail<select id="jn-quality"><option value="high">Full effects</option><option value="balanced">Balanced</option><option value="low">Reduced effects</option></select></label>';
    const phone=document.documentElement.classList.contains('touch-ui');
    body+=hint(phone?"Tap ground to walk, drag to look, or tap a landmark to visit. Route book lists every destination. In a duel hold distance with one thumb and tap a Technique with the other.":"Walk with WASD or the left stick. Drag to orbit, or use the right stick. In a duel, approach or retreat to line up the four equipped Techniques.");
    body+=hint('The Mischara Remaster · RF-0.10.0');
    if(window.PocketInstall)body+='<section class="jn-pocket"><h4>Home Screen & offline play</h4><p id="pocket-status" role="status"></p><button id="pocket-update" class="jn-btn" hidden>Save &amp; restart into update</button><button id="pocket-check" class="jn-btn">Check for update</button><p id="pocket-guide"></p><button id="pocket-install" class="jn-btn" hidden>Add to Home Screen</button></section>';
    body+='<details class="jn-mapkeys"><summary>Keyboard bindings</summary><div class="jn-keys">'+Object.entries(cfg.bindings||{}).map(([k,v])=>btn("bind-"+k,labels[k]||k,'<kbd>'+esc(v)+'</kbd>')).join("")+'</div></details>';
    body+='<details class="jn-mapkeys"><summary>Gamepad bindings</summary><div class="jn-keys">'+Object.entries(cfg.padBindings||{}).map(([k,v])=>'<label class="jn-select">'+esc(labels[k]||k)+'<select data-pad="'+esc(k)+'">'+padNames.map((name,i)=>'<option value="'+i+'" '+(i===v?"selected":"")+'>'+name+'</option>').join("")+'</select></label>').join("")+'</div></details>';
    present("Controls & sound","TRAVELLING RANCH",body,[],App.inTitle?()=>App.title():goBack);
    window.PocketInstall?.paint();
    ["music","effects","sensitivity"].forEach(key=>{
      const el=document.querySelector("#jn-"+key);
      el.oninput=()=>{cfg[key]=Number(el.value);el.nextElementSibling.textContent=key==="sensitivity"?cfg[key].toFixed(1)+"×":Math.round(cfg[key]*100)+"%";App.applySettings();};
    });
    const quality=document.querySelector("#jn-quality");quality.value=cfg.quality;
    quality.onchange=()=>{cfg.quality=quality.value;App.applySettings();};
    Object.keys(cfg.bindings||{}).forEach(k=>handle("bind-"+k,e=>{
      const keyText=e.currentTarget.querySelector("kbd");
      keyText.textContent="Press a key…";
      const abort=new AbortController();
      const cancel=()=>{abort.abort();keyText.textContent=cfg.bindings[k];};
      e.currentTarget.addEventListener("blur",cancel,{once:true,signal:abort.signal});
      window.addEventListener("keydown",evt=>{
        evt.preventDefault();evt.stopImmediatePropagation();
        if(evt.code!=="Escape"){cfg.bindings[k]=evt.code;App.applySettings();}
        cancel();
      },{capture:true,once:true,signal:abort.signal});
    }));
    document.querySelectorAll("[data-pad]").forEach(el=>el.onchange=()=>{cfg.padBindings[el.dataset.pad]=Number(el.value);App.applySettings();});
  }
  function projects(){
    const body=Commissions.notes(state()).map(([name,line])=>'<h3>'+esc(name)+'</h3><p>'+esc(line)+'</p>').join('');
    present("Ranch commissions","THE WINDLASS",body,[action("Back to journal",()=>open("journal"))]);
  }
  const pages={journal,atlas,calendar,critters,trailPack,projects,training:()=>training(),rest:()=>rest(),shop:()=>shop(),storage:()=>storage(),profile,equipment:()=>equipment(),archive:()=>archive(),album:()=>album(),saves,settings,
    care:()=>rest(),encyclopedia:()=>archive(),food:()=>rest(),retirement:()=>album(),save:saves};
  function open(page="journal") {
    (pages[page]||journal)();
  }
  return {open,paintPortrait};
})();
