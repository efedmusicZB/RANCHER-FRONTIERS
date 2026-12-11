// Short ranch performances. All time here is visual and never advances the career.
const RaisingArt = (() => {
  const cycle = Math.PI * 2;
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
  const pulse = (t, start, length) => Math.sin(Math.PI * clamp((t - start) / length));
  const neutral = () => ({scaleX:1,scaleY:1,scaleZ:1,pitch:0,roll:0});

  function pose(kind, stat, elapsed, temperament) {
    const t = Math.min(elapsed, 2.8), breath = Math.sin(elapsed * 2.1);
    const mon = neutral(), coach = neutral();
    let x=0, y=0, yaw=-.43, stride=elapsed, moving=false, cheer=0, gesture=null, impact=0;
    if (kind === 'meal') {
      const dip=pulse(t,.18,.69)+pulse(t,1.03,.69);
      mon.pitch=dip*.49;
      mon.scaleY=1-.14*dip;
      x=-.09*dip;
      cheer=.56*pulse(t,.02,1.65);
      y=.16*pulse(t,1.9,.62);
    } else if (kind === 'rest') {
      const settle=smooth(t/.78);
      mon.scaleY=1-settle*.30+.025*breath;
      mon.scaleX=1+.09*settle;
      mon.roll=-.15*settle;
      coach.pitch=.16*settle;
      cheer=.24*settle;
    } else if (kind === 'train') {
      const effort=pulse(t,.46,.80)+pulse(t,1.53,.80);
      const contact=pulse(t,.96,.36)+pulse(t,2.03,.36);
      cheer=pulse(t,.08,.72)+pulse(t,1.21,.72);
      yaw=-.93;
      if(stat==='POW'){
        x=.25*effort; mon.pitch=-effort*.19; impact=contact;
        gesture={clip:'shove',frame:Math.round(effort*8)};
      } else if(stat==='INT'){
        mon.roll=.14*effort; y=.09*effort; impact=contact;
        gesture={clip:'echo',frame:Math.round(effort*8)};
      } else if(stat==='DEF'){
        mon.scaleY=1-.24*effort;mon.scaleX=1+.15*effort;
        gesture={clip:'brace',frame:Math.round(effort*8)};impact=contact;
      } else {
        moving=t<2.48;stride=t*(stat==='SPD'?15:10);
        y=effort*(stat==='SPD'?.22:.47);
        x=-.30*Math.sin(t*cycle)*pulse(t,0,2.48);
        mon.pitch=effort*.16;
      }
    } else {
      mon.roll=.025*breath;
      yaw+=Math.sin(elapsed*.6)*.12;
      if(temperament==='Bold')mon.pitch=.045;
      cheer=.30*pulse(elapsed%6,2,1.1);
    }
    return {mon,coach,x,y,yaw,stride,moving,gesture,impact,cheer};
  }

  function props(m,kind,stat) {
    if(kind==='meal'){
      m.tube(0,0,0,.21,.36,.20,'#b15b43',12);
      m.tube(0,.18,0,.37,.37,.06,'#efbd73',12);
      for(const [x,z,r,c] of [[-.11,.04,.12,'#ed9455'],[.10,.07,.11,'#efbc64'],[.02,-.10,.13,'#8da458']])
        m.blob(x,.25,z,r,r*.88,r,c,7,3);
    }else if(kind==='rest'){
      m.blob(0,.055,0,1.03,.14,.74,'#8d614d',12,3);
      m.blob(0,.10,0,.94,.15,.64,'#e3b574',12,3);
    }else if(kind==='train'){
      if(stat==='SPD'||stat==='LIF'){
        for(const x of [-.48,.48]){
          m.tube(x,0,0,.085,.065,.40,'#b56c46',7);
          m.tube(x,.28,0,.075,.075,.075,'#ffdaa0',7);
        }
        m.pole([-.48,.29,0],[.48,.29,0],.045,'#f5be74',7);
      }else if(stat==='POW'){
        // A rope leads from the brass winding drum toward the pulling partner.
        m.tube(0,0,0,.32,.27,.12,'#795b49',10);
        m.tube(0,.12,0,.18,.18,.39,'#af7953',10);
        for(const y of [.20,.26,.32])m.tube(0,y,0,.196,.196,.054,'#e1bd7e',12);
        m.tube(0,.50,0,.23,.26,.11,'#d29a55',8);
        m.pole([-.32,.55,0],[.32,.55,0],.04,'#765545',8);
        m.pole([.16,.28,0],[.72,.24,-.33],.031,'#e7c890',7);
      }else if(stat==='INT'){
        m.tube(0,0,0,.20,.13,.12,'#887357',8);
        m.pole([0,0,0],[0,.94,0],.055,'#8f6f4d',8);
        m.pole([0,.91,0],[.32,.91,0],.035,'#8f6f4d',8);
        m.tube(.26,.51,0,.11,.16,.27,'#edbf64',6);
        m.tube(.26,.76,0,.21,.075,.12,'#397a78',6);
      }else{
        m.tube(0,0,0,.21,.18,.19,'#846848',8);
        m.tube(0,.18,0,.065,.067,.68,'#956d4e',8);
        const color=stat==='INT'?'#5faaa0':stat==='DEF'?'#648bb1':'#c77353';
        m.blob(0,.83,0,.28,.32,.17,color,8,4);
        m.blob(0,.84,.12,.17,.20,.07,'#f6d998',8,4);
      }
    }
  }
  return {pose,props};
})();
