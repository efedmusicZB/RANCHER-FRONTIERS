// Original scores and synthesized one-shots. A single scheduler owns the music bus.
window.GameAudio = (() => {
  let context, musicBus, effectsBus, master, noiseBuffer, scheduler, roomSend;
  let current = 'title', step = 0, nextNote = 0, music = .55, effects = .75;
  const scenes = {
    title: {bpm:86, bass:[50,46,53,48], melody:[69,0,72,74,0,69,65,0,67,0,65,62,0,64,65,0]},
    ranch: {bpm:94, bass:[53,50,46,48], melody:[69,0,67,65,0,60,0,62,65,0,69,0,67,0,64,0]},
    coast: {bpm:102, bass:[50,53,48,46], melody:[62,69,0,72,0,74,72,0,67,0,65,0,69,0,64,0]},
    forest: {bpm:78, bass:[52,48,50,47], melody:[71,0,0,67,0,74,0,72,0,67,64,0,0,66,0,69]},
    basin: {bpm:100, bass:[48,43,46,43], melody:[67,0,70,0,72,74,0,67,0,65,0,62,67,0,0,0]},
    ridge: {bpm:74, bass:[50,57,55,48], melody:[78,0,0,74,0,81,0,78,76,0,0,71,0,74,0,0]},
    market: {bpm:119, bass:[48,53,50,55], melody:[72,76,0,79,0,77,74,0,67,0,71,74,0,72,0,67]},
    shrine: {bpm:68, bass:[50,48,46,45], melody:[74,0,81,0,0,77,0,76,0,72,0,0,69,0,77,0]},
    battle: {bpm:142, bass:[45,45,41,43], melody:[69,0,0,67,0,65,0,72,0,69,0,0,67,0,64,0]},
  };
  function level(v, fallback) { return Number.isFinite(v) ? Math.max(0,Math.min(1,v)) : fallback; }
  function volume(m,e) {
    music=level(m,music); effects=level(e,effects);
    if(context) {
      const t=context.currentTime;
      musicBus.gain.setTargetAtTime(music*.34,t,.03);
      effectsBus.gain.setTargetAtTime(effects*.49,t,.03);
    }
  }
  async function unlock() {
    try {
      if(!context) {
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio) return false;
        context=new Audio();
        musicBus=context.createGain(); effectsBus=context.createGain();
        master=context.createDynamicsCompressor();
        master.threshold.value=-16; master.ratio.value=7; master.knee.value=12;
        master.connect(context.destination); musicBus.connect(master); effectsBus.connect(master);
        // Two short early reflections give the brass, wood and air different depths.
        roomSend=context.createGain();roomSend.gain.value=.34;
        for(const [seconds,pan,level] of [[.046,-.52,.52],[.084,.64,.34]]){
          const delay=context.createDelay(.15),reflection=context.createGain(),filter=context.createBiquadFilter();
          delay.delayTime.value=seconds;reflection.gain.value=level;filter.type='lowpass';filter.frequency.value=2600;
          roomSend.connect(delay);delay.connect(filter);filter.connect(reflection);
          if(context.createStereoPanner){
            const stereo=context.createStereoPanner();stereo.pan.value=pan;reflection.connect(stereo);stereo.connect(effectsBus);
          }else reflection.connect(effectsBus);
        }
        noiseBuffer=context.createBuffer(1,Math.floor(context.sampleRate*.7),context.sampleRate);
        const samples=noiseBuffer.getChannelData(0);
        let seed=183871;
        for(let i=0;i<samples.length;i++) {seed=(Math.imul(seed,1664525)+1013904223)>>>0; samples[i]=seed/2147483648-1;}
        musicBus.gain.value=music*.34; effectsBus.gain.value=effects*.49;
      }
      if(context.state==='suspended'||context.state==='interrupted') await context.resume();
      if(!scheduler){ nextNote=context.currentTime+.035; scheduler=setInterval(sequence,60); }
      return context.state==='running';
    } catch { return false; }
  }
  function note(midi) {return 440*Math.pow(2,(midi-69)/12);}
  function tone(bus, at, hz, duration, type, amp, endHz=hz, attack=.008) {
    if(!context || !(hz>0)) return;
    const osc=context.createOscillator(), gain=context.createGain();
    osc.type=type; osc.frequency.setValueAtTime(hz,at);
    if(endHz!==hz)osc.frequency.exponentialRampToValueAtTime(Math.max(12,endHz),at+duration*.85);
    gain.gain.setValueAtTime(.0001,at); gain.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),at+attack);
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    osc.connect(gain);gain.connect(bus);osc.start(at);osc.stop(at+duration+.01);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }
  function noise(bus,at,hz,duration,amp,type='bandpass',endHz=hz,attack=.018) {
    const source=context.createBufferSource(), filter=context.createBiquadFilter(), gain=context.createGain();
    source.buffer=noiseBuffer;source.loop=duration>.69;filter.type=type;filter.frequency.setValueAtTime(hz,at);filter.Q.value=.78;
    if(endHz!==hz)filter.frequency.exponentialRampToValueAtTime(endHz,at+duration*.94);
    gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(amp,at+Math.min(attack,duration*.42));
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    source.connect(filter);filter.connect(gain);gain.connect(bus);source.start(at);source.stop(at+duration+.01);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  }
  function sequence() {
    if(!context||context.state!=='running'||document.hidden)return;
    const score=scenes[current]||scenes.ranch, delta=30/score.bpm;
    if(nextNote<context.currentTime-.08)nextNote=context.currentTime+.02;
    while(nextNote<context.currentTime+.13) {
      const i=step%16, bar=Math.floor(step/8)%4, at=nextNote, bass=score.bass[bar], battle=current==='battle';
      if(i%4===0)tone(musicBus,at,note(bass-12),delta*(battle?2.4:3.6),'sine',battle?.37:.25);
      if(i%2===(battle?0:1)) {
        const arp=[0,7,12,7][Math.floor(i/2)%4];
        tone(musicBus,at,note(bass+arp),delta*1.8,'triangle',battle?.07:.115);
      }
      if(score.melody[i]) {
        const f=note(score.melody[i]), dur=delta*(current==='shrine'?3.5:1.65);
        tone(musicBus,at,f,dur,current==='forest'?'sine':'triangle',battle?.12:.17);
        if(!battle)tone(musicBus,at+.026,f*2,dur*.65,'sine',.04);
      }
      if(battle) {
        if(i%4===0 || i===11)tone(musicBus,at,128,.16,'sine',.38,46);
        if(i%4===2)noise(musicBus,at,1250,.12,.15);
        if(i%2===1)noise(musicBus,at,5700,.045,.09,'highpass');
      } else if(current==='coast'||current==='title') {
        if(step%16===0)noise(musicBus,at,620,delta*4,.13,'lowpass');
      } else if(current==='forest'&&step%24===6) {
        tone(musicBus,at,1430,.16,'sine',.045,1730);
        tone(musicBus,at+.19,1710,.13,'sine',.035,1480);
      } else if(current==='ranch'&&step%32===22)tone(musicBus,at,784,1.2,'sine',.035);
      step++; nextNote+=delta;
    }
  }
  function scene(name) {
    const value=scenes[name]?name:'ranch';
    if(value===current)return;
    current=value;step=0;if(context)nextNote=context.currentTime+.06;
  }
  function sfx(name='menu') {
    if(!context||context.state!=='running'||effects===0)return;
    const at=context.currentTime, b=effectsBus;
    const ping=(n,delay=0,duration=.17,amp=.23)=>tone(b,at+delay,note(n),duration,'sine',amp);
    const chime=(notes,delay=.105)=>notes.forEach((n,i)=>ping(n,i*delay,.4,.23));
    const knock=(t,weight)=>{
      noise(b,t,3100,.042,weight*.63,'bandpass',710,.002);
      tone(b,t+.003,160,.16,'triangle',weight*.55,53,.002);
      tone(b,t+.016,89,.22,'sine',weight*.62,40,.004);
      noise(roomSend,t+.012,660,.13,weight*.34,'lowpass',210,.008);
    };
    const bronze=(t,f,volume)=>{
      for(const [ratio,gain,decay] of [[.5,.18,1.16],[1,.40,1.26],[1.205,.13,1.02],[2.412,.11,.69],[3.03,.07,.50],[4.19,.045,.32]]){
        tone(b,t,f*ratio,decay,'sine',gain*volume,f*ratio*.999,.003);
        tone(roomSend,t+.01,f*ratio*1.003,decay*.86,'sine',gain*volume*.62);
      }
      noise(b,t,2050,.042,volume*.18,'bandpass',800,.002);
    };
    switch(String(name).toLowerCase()) {
      case 'bell':case 'boss':
        bronze(at,292,.93);bronze(at+.23,438,.47);
        break;
      case 'charge':
        // The rival paws the deck. The boss has a separate paired harbor toll.
        knock(at,.50);knock(at+.114,.35);
        noise(b,at+.12,370,.37,.23,'bandpass',1100,.13);
        break;
      case 'reveal':case 'shrine':case 'summon': chime([62,69,74,77,81],.12);break;
      case 'victory':case 'win':case 'promotion':chime([62,65,69,72,74],.11);break;
      case 'discover':case 'evolve':case 'discovery':chime([74,77,81,86]);break;
      case 'loss':case 'draw':case 'defeat':chime([62,60,57],.16);break;
      case 'interrupt':
        knock(at,.68);noise(b,at,4700,.085,.28,'highpass',3300,.002);
        tone(b,at+.016,1174,.19,'sine',.32,587,.003);
        tone(roomSend,at+.036,1760,.25,'sine',.19,880,.003);
        break;
      case 'wither':case 'echo':
        for(const [offset,f,a] of [[0,698,.26],[.052,523,.17],[.11,349,.12]]){
          tone(b,at+offset,f,.21,'sine',a,f*.54,.008);
          tone(roomSend,at+offset,f*1.5,.26,'triangle',a*.48,f*.75,.006);
        }
        noise(b,at,1220,.12,.13,'bandpass',350);break;
      case 'cast':
        tone(b,at,275,.13,'triangle',.23,1060,.006);
        noise(b,at,910,.12,.18,'bandpass',2900,.029);break;
      case 'focus':
        tone(b,at,392,.095,'sine',.24,587,.013);
        tone(roomSend,at+.022,588,.12,'sine',.15,880,.018);break;
      case 'projectile':case 'ranged':
        noise(b,at,4100,.13,.38,'highpass',1200,.003);
        for(const [delay,f] of [[.012,1070],[.037,1510],[.053,2050]])
          tone(b,at+delay,f,.13,'sine',.12,f*.68,.002);
        tone(b,at+.006,174,.11,'sine',.26,81);break;
      case 'heavy':case 'crit':case 'slam':
        knock(at,1.12);noise(b,at+.03,1050,.29,.52,'bandpass',220,.009);
        tone(b,at+.043,96,.33,'sine',.62,39);
        for(const [dt,hz] of [[.071,650],[.108,985],[.152,1100]])
          noise(roomSend,at+dt,hz,.07,.26,'bandpass',hz*.68,.002);
        break;
      case 'anchor-lift':
        noise(b,at,420,.22,.28,'bandpass',1280,.04);
        tone(b,at+.14,116,.25,'triangle',.21,295,.045);
        break;
      case 'anchor-land':
        knock(at,.91);
        noise(b,at+.023,3300,.24,.30,'highpass',760,.016);
        tone(roomSend,at+.073,103,.35,'sine',.24,46,.022);
        break;
      case 'hollow-call':
        for(const [delay,hz] of [[0,392],[.18,587]]){
          tone(b,at+delay,hz,.22,'sine',.27,hz*.96,.018);
          tone(roomSend,at+delay,hz*2.01,.27,'triangle',.095,hz*1.96,.029);
        }
        break;
      case 'hit':case 'strike':case 'attack':knock(at,.86);break;
      case 'starcast':
        chime([69,76,81,88],.105);
        break;
      case 'starcrash':
        knock(at,.83);tone(b,at,116,.29,'sine',.54,36);noise(b,at,2700,.24,.23);
        [81,88,93].forEach((n,i)=>tone(b,at+.045+i*.066,note(n),.29,'triangle',.14));break;
      case 'guard':
        noise(b,at,1800,.052,.36,'bandpass',820,.002);
        tone(b,at,710,.105,'triangle',.31,386,.002);break;
      case 'swing':
        noise(b,at,520,.105,.22,'bandpass',2200,.025);break;
      case 'miss':case 'dodge':case 'whoosh':
        noise(b,at,2650,.23,.30,'bandpass',440,.035);
        noise(roomSend,at+.035,2000,.18,.19,'bandpass',600);break;
      case 'reject':case 'error':case 'cancel':ping(47,0,.09,.25);ping(44,.07,.14,.18);break;
      case 'rest':case 'feed':case 'care':chime([72,76],.1);break;
      case 'train':case 'training':tone(b,at,150,.12,'triangle',.32,57);ping(74,.13,.3);break;
      case 'retreat':case 'approach':case 'step':noise(b,at,650,.06,.13);break;
      default:ping(74,0,.07,.20);ping(81,.025,.1,.11);
    }
  }
  function suspend(){
    if(scheduler){clearInterval(scheduler);scheduler=null;}
    if(context?.state==='running')context.suspend().catch(()=>{});
  }
  function call(profile,intent='greet'){
    if(!context||context.state!=='running'||!profile?.body)return;
    const motif=profile.family==='Charjo'?[440,660,480]:profile.coat==='snow'?[235,320]:
      profile.family==='Napybara'?[179,238,187]:['owl','bird','moth'].includes(profile.body)?[860,1080,780]:[360,490];
    const t=context.currentTime,strong=intent==='attack',step=strong?.058:.106;
    motif.forEach((hz,i)=>{
      const pitch=hz*(strong?.84:1);
      tone(effectsBus,t+i*step,pitch,step*1.7,'sine',strong?.24:.20,pitch*(i===0?1.23:.78),.018);
      tone(roomSend,t+i*step,pitch*2.02,step*1.3,'triangle',.065,pitch*1.67,.015);
    });
  }
  return {unlock,scene,sfx,volume,suspend,call};
})();
