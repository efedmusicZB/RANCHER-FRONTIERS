// The duel solver owns the clock and positions. This choreography supplies the visible
// footwork between distance marks, including the return step after a committed blow.
(() => {
  'use strict';
  const TAU=Math.PI*2;
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
  const ease=(v)=>{const t=clamp(v);return t*t*(3-2*t);};
  const ramp=(t,a,b)=>ease((t-a)/(b-a));
  const mix=(a,b,t)=>a+(b-a)*t;
  const clock=b=>b.elapsed+(b.finishTime||0);
  const hits=b=>b.impacts || [];
  function recoil(b,f){
    const side=f===b.player?'enemy':'player';
    const impact=hits(b).filter(e=>e.side===side&&e.kind!=='miss').at(-1);
    if(!impact)return {bend:0,flinch:0,lift:0,flash:0};
    const age=clock(b)-impact.start,weight=impact.heavy||impact.crit?1.45:.84;
    const bend=weight*Math.sin(age*25)*Math.exp(-10*age);
    return {bend,flinch:clamp(1-age*5)*weight,lift:weight*.15*Math.sin(Math.PI*clamp(age*4)),
      flash:clamp(1-age*8)*(impact.guarded?.24:.84)};
  }
  function lunge(f){
    const a=f.action,m=a?.spec,t=f.progress;
    if(!m || f.stun>0 || !['contact','charge'].includes(m.style))return 0;
    if(f.phase==='windup')return ramp(t,m.charge?.77:m.id==='bankrise'?.62:m.id==='starfall'?.48:m.id==='slam'?.55:.30,.985);
    if(f.phase==='recovery')return 1-ramp(t,.04,m.charge?.62:.72);
    return 0;
  }
  function pose(b,f,side,time){
    const player=f===b.player,sign=player?1:-1,them=player?b.enemy:b.player;
    const a=f.action,m=a?.spec,id=m?.id,t=f.progress;
    const wind=f.phase==='windup',returning=f.phase==='recovery',stunned=f.stun>0;
    const travel=lunge(f),both=lunge(them),capGap=m?.charge?Math.min(b.gap,a.lockedGap||b.gap):b.gap;
    const gap=Math.max(0,capGap-(b.kind==='boss'?1.48:1.07));
    const touch=gap*travel/Math.max(1,travel+both);
    const load=m?.charge?.48:id==='slam'?.38:.22;
    const set=wind&&!stunned?Math.sin(Math.PI*clamp(t/(m?.charge?.85:.67))):0;
    const heavy=m?.charge||id==='slam'||id==='starfall'||id==='bankrise';
    const spring=id==='slam'&&wind?1.35*ramp(t,.21,.55)*(1-ramp(t,.66,.96)):0;
    const hit=recoil(b,f),walk=Math.abs(f.movement)>.05;
    const beat=clock(b)*(walk?10:2.9)+(player?.3:1.75);
    const settle=returning&&!stunned?Math.sin(Math.PI*clamp(t/.28))*(heavy?.21:.11):0;
    const active=wind||returning;
    let x=f.distance+sign*(touch-load*set-hit.bend*.35);
    let y=.065+spring+hit.lift+(walk?.045*Math.abs(Math.sin(beat)):0);
    let yaw=sign*1.32, pitch=(active?.24:0)*travel-set*.23-hit.bend*.48;
    let roll=hit.bend*sign*.09;
    const reach=heavy?.22:.14;
    let sx=1+set*.10-travel*.055,sy=1-set*.22-settle*.64+travel*.055-hit.flinch*.10;
    let sz=1+set*.09+travel*reach+settle*.24;
    if(id==='snap'){yaw+=sign*(wind?-.65*set+1.05*travel:.98*travel);y+=.17*travel;}
    if(id==='jab'){pitch+=.13*travel;roll+=sign*set*.1;}
    if(id==='shove')yaw-=sign*.26*travel;
    if(m?.style==='projectile'||m?.style==='utility'){
      const cast=wind?ramp(t,0,.51)*(1-ramp(t,.51,.83)):0;
      sy-=cast*.12;y+=wind?.10*Math.sin(t*Math.PI):0;pitch+=cast*.16;
      if(returning)pitch-=.15*(1-ramp(t,0,.48));
    }
    if(stunned){sy-=.09;pitch-=.29*clamp(f.stun/.3);roll+=.10*Math.sin(clock(b)*17)*clamp(f.stun/.5);}
    let z=player?.11:-.11;
    if(f.miss>0&&returning&&m?.charge){z-=.42*f.miss;pitch+=.15*f.miss;}
    const shot=b.shot;
    if(shot){
      const attacker=b[shot.side], active=f===attacker;
      const approach=ramp(shot.t,0,shot.impactAt), after=ramp(shot.t,shot.impactAt,shot.duration);
      const coil=Math.sin(Math.PI*approach), release=1-after;
      const hand=shot.turn%2?1:-1;
      if(active){
        if(id==='bankrise'){
          const charge=wind?ramp(t,.50,.91):release;
          y+=.48*Math.sin(charge*Math.PI);pitch-=.58*coil;
          roll+=.18*hand*Math.sin(approach*TAU);sy-=.20*coil;sx+=.21*coil;
        }
        if(id==='starfall'){
          const height=wind?1.90*Math.sin(Math.PI*ramp(t,.12,.985)):0;
          y+=height;pitch+=wind?-.60*Math.sin(Math.PI*t)+.68*ramp(t,.68,.99):.46*release;
          yaw+=sign*(wind?3.20*ramp(t,.19,.76):3.20)*release;
          sy+=.17*ramp(approach,.34,.73)*release;sx-=.085*coil;
        }
        if(id==='snap'){yaw+=sign*2.72*approach*release;y+=.31*coil;roll-=.30*hand*coil;}
        if(id==='shove'||m?.charge){pitch+=.28*travel;z+=hand*.22*coil;}
        if(id==='jab'){yaw-=hand*.50*coil;pitch+=.17*travel;}
        if(id==='slam'){
          const crouch=wind?Math.sin(Math.PI*clamp(t/.29)):0,land=returning?release:0;
          yaw+=sign*.48*spring;pitch-=.32*spring;roll+=hand*.19*spring;
          sy-=.16*crouch+.22*land;sx+=.16*crouch+.19*land;sz+=.11*land;
        }
        if(m?.style==='projectile'){
          yaw+=hand*.42*coil;pitch-=.22*coil;roll+=hand*.20*coil;
          y+=coil*(id==='flare'?.50:.14);sx+=coil*.07;
        }
        if(m?.style==='utility'||m?.style==='guard'){sy+=.18*coil;y+=.26*coil;yaw+=hand*.55*coil;}
        if(id==='drain'){
          const inhale=wind?ramp(t,0,.26)*(1-ramp(t,.32,.52)):0;
          const sing=wind?Math.sin(Math.PI*ramp(t,.34,.94)):0;
          sx+=.22*inhale-.08*sing;sy+=.18*sing-.18*inhale;pitch+=.36*sing-.22*inhale;
          roll+=hand*.12*Math.sin(approach*TAU)*release;
        }
        if((shot.result==='miss'||shot.result==='dodge')&&after>0){pitch+=.28*Math.sin(Math.PI*after);z+=hand*.28*Math.sin(Math.PI*after);}
      }else{
        const response=ramp(approach,.53,.98)*release;
        if(shot.result==='dodge'||shot.result==='evaded'){
          z+=hand*(shot.result==='dodge'?1.18:.45)*response;
          y+=.33*response;roll-=hand*.39*response;yaw+=hand*.46*response;
        }else if(shot.result==='block'){
          sy-=.23*response;sx+=.12*response;pitch-=.33*response;
          yaw+=sign*.65*response;x-=sign*.21*response;
        }else if(shot.result==='miss'){pitch-=.23*response;z+=hand*.23*response;}
        else if(shot.id==='drain'&&shot.resolved){
          const stagger=Math.sin(Math.PI*after);
          roll+=sign*.22*stagger;sy-=.12*stagger;
        }
      }
    }
    if(b.done){
      const finish=ramp(b.finishTime||0,.04,.62),lost=f.hp<=0;
      if(lost){pitch+=.99*finish;sy-=.36*finish;y+=.18*finish;roll+=sign*.27*finish;x-=sign*.25*finish;}
      else if(b.outcome?.reason==='ko'){pitch-=.18*finish;sy+=.08*finish;}
    }
    return {x,y,z,yaw,scaleX:sx,scaleY:sy,scaleZ:sz,roll,pitch,
      cycle:beat+(wind?t*5:0),moving:walk||wind&&travel>.15,flash:hit.flash};
  }

  // These strokes use tapered facets, leaving the models readable through a burst.
  const sun=['#cc4f31','#ffab42','#fff1ad','#fffbe1'];
  const surf=['#176f82','#39c8c3','#a1fff0','#fffbd8'];
  const dusk=['#68539a','#aa7fdb','#f6cfff','#fff5df'];
  const mint=['#427b70','#8fce69','#d9f1ad','#fff6d8'];
  function diamond(m,x,y,z,dx,dy,dz,width,color,light){
    const side=[-dy,dx,.09],len=Math.hypot(...side)||1;
    const w=side.map(v=>v*width/len), tip=[x+dx,y+dy,z+dz], tail=[x-dx*.65,y-dy*.65,z-dz*.65];
    const l=[x+w[0],y+w[1],z+w[2]],r=[x-w[0],y-w[1],z-w[2]],crest=[x,y,z+width*.72];
    m.tri(tip,l,crest,light);m.tri(tip,crest,r,color);m.tri(tail,crest,l,color);m.tri(tail,r,crest,light);
  }
  function ring(m,x,y,z,rx,ry,rz,width,start,end,col,segments=18){
    const point=(a,q)=>[x+Math.cos(a)*rx*q,y+Math.sin(a)*ry*q,z+Math.sin(a)*rz*q];
    const inner=1-width/Math.max(.01,Math.abs(rx),Math.abs(ry),Math.abs(rz));
    for(let i=0;i<segments;i++){
      const a=mix(start,end,i/segments),b=mix(start,end,(i+1)/segments);
      m.quad(point(a,inner),point(a,1),point(b,1),point(b,inner),col);
    }
  }
  function chime(m,x,y,r,width,col,angle=0){
    const n=14, pt=(t,r)=>[x+.51*Math.cos(t+angle*.22)*r,y+r*Math.sin(t),r*Math.cos(t)];
    for(let i=0;i<n;i++){const a=TAU*i/n,b=TAU*(i+1)/n;
      m.quad(pt(a,r-width),pt(a,r),pt(b,r),pt(b,r-width),col);}
  }
  function slash(m,x,y,z,rad,ang,tone,sign){
    const steps=10;
    const edge=(t,k)=>{const a=ang+t*2.25,r=rad-k*.17*Math.sin(t*Math.PI);
      return [x+Math.cos(a)*r*sign,y+Math.sin(a)*r*.75,z+t*.27];};
    for(let i=0;i<steps;i++){const a=i/steps,b=(i+1)/steps;
      m.quad(edge(a,0),edge(b,0),edge(b,1),edge(a,1),tone);}
  }
  function tell(m,b,f,s,t,sign,detail){
    const bell=s.id==='bell', start=f.distance,end=start+sign*(f.action.lockedGap||b.gap);
    const y=.092, size=bell?.64:.42,reach=ramp(t,0,.22);
    const tint=bell?'#ed6c43':'#d78a39', line=bell?'#ffcd69':'#fff0ac';
    const run=Math.max(.1,Math.abs(end-start)-.65);
    for(const side of [-1,1]){
      const zz=side*size,to=start+sign*run*reach;
      m.quad([start,y,zz],[to,y,zz],[to,y,zz+side*.055],[start,y,zz+side*.055],tint);
      if(detail)m.quad([start,y+.003,zz],[to,y+.003,zz],[to,y+.003,zz+side*.022],[start,y+.003,zz+side*.022],line);
    }
    // The last chevron shows where the locked rush was aimed, even as the defender retreats.
    const count=Math.max(1,Math.floor(run/1.2));
    for(let i=0;i<count;i++){
      const frac=(i+.55)/count;if(frac>reach)continue;
      const x=start+sign*run*frac,z=.27, tip=x+sign*.30;
      for(const side of [-1,1])m.quad([x,y+.008,side*z],[x+sign*.13,y+.008,side*z],
        [tip+sign*.12,y+.008,0],[tip,y+.008,0],i===count-1?line:tint);
    }
    const pulse=(clock(b)*(bell?1.9:2.5))%1;
    ring(m,start,y+.02,0,.72+pulse,.0,.62+pulse,.06*(1-pulse)+.012,0,TAU,line);
    if(bell){const r=.51+.4*Math.sin(t*Math.PI);
      chime(m,start,1.42,r,.06,line,t*3);
      if(detail)chime(m,start-sign*.25,1.42,r*1.2,.045,tint,-t*3);
    }
  }
  function cast(m,b,f,s,t,sign,detail){
    const other=f===b.player?b.enemy:b.player;
    const utility=s.style==='utility',flare=s.id==='flare';
    const pal=f.profile.family==='Charjo'?(f.profile.coat==='estuary'?mint:sun):f.profile.coat==='snow'?surf:s.id==='drain'?dusk:s.id==='dart'?mint:flare?sun:surf;
    const from=f.distance+.5*sign,to=other.distance-.24*sign;
    const flight=clamp((t-.26)/.74), yAt=u=>1.16+Math.sin(Math.PI*u)*(flare?1.02:utility?.04:.16);
    if(t<.39){
      const size=.05+.23*ramp(t,0,.26);
      diamond(m,from,1.2,.24*sign,.28*sign,.01,0,size,pal[1],pal[3]);
      chime(m,from,1.2,.62*(1-t*.95),.035,pal[2],t);
    }
    if(t<.25)return;
    if(utility){
      for(let j=0;j<(detail?3:2);j++){
        const u=flight-j*.14;if(u<0)continue;
        const x=mix(from,to,u),r=.24+.40*Math.sin(u*Math.PI*.7)+j*.05;
        chime(m,x,yAt(u),r,.075-j*.012,pal[j+1],TAU*t);
        if(s.id==='drain'){
          const a=TAU*(u*.85+j/3),h=yAt(u)+Math.sin(a)*r;
          diamond(m,x+.5*Math.cos(a)*r,h,Math.cos(a)*r,.04*sign,.13,0,.068,surf[1],dusk[3]);
        }
      }
    }else{
      const x=mix(from,to,flight),y=yAt(flight);
      const length=flare?.30:s.id==='dart'?.60:.41;
      diamond(m,x,y,.22,sign*length,0,0,flare?.22:.13,pal[1],pal[3]);
      for(let j=0;j<(detail?4:2);j++){
        const ua=clamp(flight-j*.065),ub=clamp(flight-(j+1)*.065),ra=(1-j*.22)*(flare?.17:.088);
        if(ua===ub)continue;
        const ax=mix(from,to,ua),bx=mix(from,to,ub);
        m.quad([ax,yAt(ua)+ra,.19],[bx,yAt(ub)+ra*.67,.19],[bx,yAt(ub)-ra*.67,.19],[ax,yAt(ua)-ra,.19],pal[j<2?1:0]);
      }
    }
  }
  function impact(m,b,event,detail){
    const age=clock(b)-event.start,heavy=event.heavy||event.interrupt||event.crit;
    const life=heavy?.65:.43,t=clamp(age/life);
    if(t>=1)return;
    const sign=event.side==='player'?1:-1;
    const x=event.point-sign*.44,y=1.13,z=.52;
    if(event.guarded){
      const r=.67+.24*t, pal=['#5bc6c3','#d5fff1','#f4c76b'];
      for(let j=0;j<6;j++){
        const a=TAU*j/6+.15;
        ring(m,x,1.16,z,r,r*.99,0,.07*(1-t)+.01,a,a+.83,pal[j%3],3);
      }
      chime(m,x,1.1,r*(1+t*.6),.038*(1-t),pal[1],t);return;
    }
    if(event.kind==='miss'){
      if(t<.8)slash(m,x,1.25,-.25,.65+.5*t,-.98+t*.7,'#c1d5bf',sign);
      return;
    }
    const pal=event.id==='echo'||event.id==='slam'?surf:event.id==='drain'?dusk:event.id==='dart'?mint:sun;
    const size=(event.guarded?.63:heavy?1.38:.86)*(1-t);
    if(t<.62){
      const r=(.24+ramp(t,0,.26)*.41)*size;
      const spin=event.id==='echo'?.33:-.21;
      for(let j=0;j<8;j++){
        const a=j*TAU/8+spin,l=r*(j%2?.85:1.55);
        const dx=Math.cos(a)*l,dy=Math.sin(a)*l,w=.22*size;
        m.tri([x-Math.sin(a)*w,y+Math.cos(a)*w,z],[x+dx,y+dy,z+.02],[x+Math.sin(a)*w,y-Math.cos(a)*w,z],pal[1]);
        m.tri([x-.10*size,y-.08*size,z+.03],[x+dx*.68,y+dy*.68,z+.04],[x+.10*size,y+.09*size,z+.03],pal[3]);
      }
    }
    if(event.id==='bankrise'){
      const snow=b[event.side].profile.coat==='snow',pal=snow?['#c3e8f6','#effaff']:['#b16e39','#ffe8a1'];
      for(let j=0;j<(detail?13:7);j++){
        const a=j*2.399,r=.43+t*2.3,lift=Math.sin(t*Math.PI)*(.40+j%4*.23);
        const px=x+Math.cos(a)*r,pz=Math.sin(a)*r*.8;
        m.blob(px,.18+lift,pz,.19*(1-t),.23*(1-t),.15*(1-t),pal[j%2],5,2);
      }
      ring(m,x,.12,0,.6+t*2.6,0,.52+t*1.90,.12*(1-t),0,TAU,pal[1]);
    }
    if(event.id==='starfall'){
      for(let j=0;j<(detail?10:6);j++){
        const a=j*2.4,rad=.40+t*2.1;
        diamond(m,x+Math.cos(a)*rad,.26+Math.sin(t*Math.PI)*(.68+j%3*.38),Math.sin(a)*rad,0,.24*(1-t),0,.115*(1-t),'#fd996e','#fff2ae');
      }
      ring(m,x,.14,0,.43+t*2.12,0,.36+t*1.61,.11*(1-t),0,TAU,'#b0f6da');
    }
    if(event.id==='slam'){
      // A low crown of spray with a second wake arriving behind the landing.
      for(let j=0;j<(detail?10:6);j++){
        const a=j*2.4,rad=.33+1.56*t,crest=Math.sin(t*Math.PI)*(.6+j%3*.33);
        diamond(m,x+Math.cos(a)*rad,.20+crest,Math.sin(a)*rad,
          Math.cos(a)*.18*(1-t),.27*(1-t),Math.sin(a)*.18*(1-t),.10*(1-t),surf[1],surf[3]);
      }
      if(t>.25){const wake=ramp(t,.25,1),r=.30+wake*2.05;
        ring(m,x,.13,0,r,0,r*.86,.085*(1-wake),0,TAU,'#ffc77c');}
    }
    if(event.id==='drain'&&event.gutsLost>0){
      const caster=b[event.side].distance+sign*.45;
      for(let j=0;j<(detail?4:2);j++){
        const u=clamp((t-j*.085)/.73);
        if(u<=0||u>=1)continue;
        const px=mix(x,caster,u),arc=Math.sin(u*Math.PI);
        diamond(m,px,y+arc*(.43+j*.13),.24+arc*(j%2?.39:-.39),
          -sign*.23,.045,0,.10*arc,surf[1],dusk[3]);
      }
    }
    const count=detail?(heavy?13:8):5;
    for(let j=0;j<count;j++){
      const a=j*2.399+sign*.7,r=.12+t*(heavy?1.85:1.14)*(.67+(j%4)*.12);
      const dx=Math.cos(a),dy=Math.sin(a),px=x+dx*r,py=y+dy*r+.22*t-.57*t*t;
      if(py<.10)continue;
      diamond(m,px,py,z+.18*Math.sin(a*2),dx*size*.25,dy*size*.25,0,size*.048,pal[1],pal[j%2?2:3]);
    }
    if(heavy||event.kind==='utility'){
      const r=.59+(1-(1-t)**2)*(heavy?1.85:1.18),width=(1-t)*.12;
      for(let j=0;j<3;j++){const a=j*TAU/3+sign*t*.26;
        ring(m,x,.105,0,r,0,r*.79,width,a,a+1.65,pal[j===2?1:2],7);}
    }
    if(event.interrupt){
      for(const d of [-1,1])slash(m,x,y+.06,z+.06,1.2-.2*t, .14+d*1.9+t*.6,pal[2],d);
    }
  }
  function effects(m,b,time,detail=true){
    if(!b)return;
    for(const f of [b.player,b.enemy])if(f.ward>0){const radius=1.0+.065*Math.sin(clock(b)*7);chime(m,f.distance,1.0,radius,.08,'#93f5d1',0);ring(m,f.distance,.09,0,radius,0,radius*.85,.06,0,TAU,'#8cddb9');}
    for(const f of [b.player,b.enemy]){
      const s=f.action?.spec;if(!s)continue;
      const sign=f===b.player?1:-1,t=f.progress;
      if(f.phase==='windup'){
        if(s.id==='slam'){
          const p=pose(b,f,null,time),lift=ramp(t,.20,.56),fall=ramp(t,.65,.98);
          if(t>.2&&t<.86){const r=.30+lift*.83;
            ring(m,f.distance,.11,0,r,0,.85*r,.07*(1-fall),0,TAU,surf[2]);}
          if(fall>0){
            for(const d of [-1,1]){
              const x=p.x+sign*(.30+d*.28),y=p.y+.57;
              m.tri([x,y,.24],[x-sign*.22,y+.74*fall,.24],[x+sign*.10,y+.25,.23],d>0?surf[2]:sun[2]);
            }
          }
        }
        if(s.id==='bankrise'){
          const snow=f.profile.coat==='snow',p=pose(b,f,null,time);
          const bank=ramp(t,.04,.54);
          for(let j=0;j<(detail?7:4);j++){
            const a=j*TAU/7+t*2,rad=.68+bank*.42;
            const x=p.x+Math.cos(a)*rad,z=Math.sin(a)*rad;
            const y=.18+bank*(.32+j%3*.24);
            if(snow)diamond(m,x,y,z,.08,.24+bank*.14,.05,.085,'#91c4d0','#f6f5db');
            else{
              const dx=Math.cos(a)*.22,dz=Math.sin(a)*.22;
              m.tri([x-dx,y-.12,z-dz],[x+dz*.54,y+.035,z-dx*.54],[x+dx,y+.16,z+dz],j%2?'#df9052':'#ab6142');
              m.tri([x-dx,y-.12,z-dz],[x+dx,y+.16,z+dz],[x-dz*.54,y+.02,z+dx*.54],'#edbd6d');
            }
          }
        }
        if(s.id==='starfall'){
          const p=pose(b,f,null,time),target=f===b.player?b.enemy:b.player;
          const r=.58+.75*ramp(t,.04,.61),ground=target.distance;
          for(let j=0;j<5;j++){
            const a=j*TAU/5+time*1.67;
            diamond(m,p.x+Math.cos(a)*r,p.y+1.05+Math.sin(a)*.55,Math.sin(a)*r,0,.22,0,.092,'#ffa66a','#fff4b9');
            const u=j*TAU/5-Math.PI/2,v=u+TAU*2/5,l=.74+ramp(t,.3,.86)*.57;
            const from=[ground+Math.cos(u)*l,.13,Math.sin(u)*l],to=[ground+Math.cos(v)*l,.13,Math.sin(v)*l];
            m.pole(from,to,.028,'#ffe198',4);
          }
          if(t>.40){for(let j=0;j<3;j++)slash(m,p.x-.21*j*sign,p.y+.83+.18*j,.25,.83+j*.14,-1.42+t*2.1+j*.47,['#ffdc82','#ff9963','#adf8db'][j],sign);}
        }
        if(s.style==='guard'){chime(m,f.distance,1.0,.55+.55*t,.10,'#b0e8bc',0);continue;}
        if(s.charge)tell(m,b,f,s,t,sign,detail);
        if(s.style==='projectile'||s.style==='utility')cast(m,b,f,s,t,sign,detail);
        else if(t>.60){
          const p=pose(b,f,null,time),size=s.charge?1.1:s.id==='slam'?.95:.73;
          slash(m,p.x+sign*.44,p.y+.81,.49,size,-1.6+t*1.45,s.charge?'#ffa85d':'#fff5c8',sign);
          if(detail&&s.charge){
            for(let j=0;j<4;j++){const y=.35+j*.24,len=(1+j*.22)*ramp(t,.67,.92);
              m.tri([p.x,.08+y,.17],[p.x-sign*len*1.5,y+.06,-.27],[p.x-sign*len*.38,y+.14,.14],j%2?'#f9d399':'#fff3c5');}
          }
        }
      }
      if(f.phase==='recovery'&&f.stun>.12){
        const a=clock(b)*5,x=f.distance;
        for(let j=0;j<3;j++){
          const phi=a+j*TAU/3;diamond(m,x+Math.cos(phi)*.5,2.2,Math.sin(phi)*.4,0,.10,0,.06,'#ffc86a','#fff2c6');
        }
      }
    }
    hits(b).forEach(event=>impact(m,b,event,detail));
  }
  function camera(b,time){
    let shakeX=0,shakeY=0,push=0;
    for(const e of hits(b)){
      if(e.kind==='miss')continue;
      const age=clock(b)-e.start;
      if(age>.55)continue;
      const strength=e.heavy||e.crit||e.interrupt?1:.41;
      const envelope=Math.exp(-age*13)*strength,sign=e.side==='player'?1:-1;
      shakeX+=sign*.11*envelope*Math.cos(age*73);shakeY+=.062*envelope*Math.sin(age*60+.57);
      push+=.28*strength*(1-ramp(age,0,.45));
    }
    for(const f of [b.player,b.enemy]){
      if(f.phase==='windup'&&f.action?.spec.charge)push+=.42*ramp(f.progress,.22,.79);
    }
    return {shakeX:clamp(shakeX,-.18,.18),shakeY:clamp(shakeY,-.11,.11),push:Math.min(.63,push)};
  }
  // Keep the same screen direction across cuts. A close attack is filmed beside
  // the feet. Projectiles begin over the caster's shoulder and finish beside the target.
  function shotCamera(b,poses){
    const s=b.shot;
    if(!s || b.done)return null;
    const index=s.side==='player'?0:1, sign=index===0?1:-1;
    const a=poses[index],d=poses[1-index],id=s.id,style=b[s.side].action?.spec?.style;
    const attack=clamp(s.t/s.impactAt),follow=ramp(s.t,s.impactAt,s.duration);
    const side=s.turn%2?1:-1, height=b.kind==='boss'&&index===1?1.7:1.26;
    const between=(a.x+d.x)/2, gap=Math.abs(d.x-a.x);
    let eye,at,fov;
    const reaction=s.resolved || attack>.79;
    if(reaction){
      const wide=s.result==='miss'||s.result==='dodge'||s.result==='evaded';
      if(wide){
        eye=[d.x+sign*(2.15+.75*follow),2.08+.52*follow,4.7+follow];
        at=[d.x-sign*.65,1.06,d.z*.55];fov=.87;
      }else if(s.result==='block'||s.result==='ward'){
        const center=s.result==='ward'?a.x:d.x;
        eye=[center+sign*1.76,1.12+follow*.34,4.28];at=[center,.99,d.z*.35];fov=.79;
      }else if(id==='drain'){
        const x=mix(a.x,d.x,.59-.13*follow);
        eye=[x+sign*.90,1.85+.28*follow,4.6+gap*.35];
        at=[x,1.41,d.z*.35];fov=.87;
      }else if(id==='slam'){
        const x=mix(a.x,d.x,.49);
        eye=[x+sign*1.12,1.45+follow*.41,5.30+gap*.16];
        at=[x,1.42+a.y*.48,d.z*.32];fov=.86;
      }else{
        const x=style==='contact'||style==='charge'?mix(a.x,d.x,.61):d.x-sign*.32;
        eye=[x+sign*(1.32+follow*.80),1.40+follow*.43,4.38+follow*.42];
        at=[x,1.20+Math.min(.3,d.y),d.z*.33];fov=.79;
      }
    }else if(id==='slam'){
      const rise=ramp(attack,.16,.62),focus=mix(a.x,d.x,.18+rise*.11);
      eye=[focus-sign*1.45,1.00+rise*.78,5.16+rise*.86];
      at=[focus,1.34+.85*a.y,0];fov=.89;
    }else if(id==='drain'){
      const followNote=ramp(attack,.26,.76),focus=mix(a.x,d.x,.12+.48*followNote);
      eye=[focus-sign*(1.96-followNote*1.42),1.60+followNote*.41,4.72+gap*.20];
      at=[focus+sign*.12,1.30,0];fov=.86;
    }else if(id==='starfall'){
      const pan=ramp(attack,.12,.78);
      eye=[a.x-sign*(1.75-pan*.85),1.02+pan*1.62,4.5+pan*.82];
      at=[mix(a.x,d.x,.14),1.12+a.y*.65,0];fov=.87;
    }else if(style==='projectile'||style==='utility'){
      const drift=ramp(attack,.22,.80), focus=mix(a.x,d.x,.12+drift*.46);
      eye=[focus-sign*(2.8-drift*1.65),2.20+side*.24+drift*.37,3.36+drift*1.08];
      at=[focus+sign*.45,1.23+(id==='flare'?.38*drift:0),0];fov=.89;
    }else if(style==='guard'){
      eye=[a.x-sign*1.44,1.21,3.45];at=[a.x,1.14,0];fov=.77;
    }else{
      const center=mix(a.x,between,.29+attack*.40);
      eye=[center-sign*(1.52+side*.28),1.10+attack*.68,3.55+Math.min(2.5,gap*.23)];
      at=[center+.13*sign,height,0];fov=.83;
    }
    const beat=camera(b,s.t);
    eye[0]+=beat.shakeX;eye[1]+=beat.shakeY;
    return {eye,at,fov};
  }
  const api={pose,effects,camera,shotCamera};
  globalThis.DuelArt=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
