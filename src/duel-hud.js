// Pictograms are engraved from paths in a 40-unit square. They remain legible at card size.
window.DuelHUD=(()=>{
  const glyphs={
    starfall:['M20 3 24 14 36 15 27 23 30 35 20 28 10 35 13 23 4 15 16 14Z','M5 35 12 30 M29 8 35 4'],
    jab:['M5 26 16 15 21 19 26 13 34 21 22 33 16 29 10 31Z','M5 13 13 10 M5 20 11 17'],
    snap:['M7 27 Q18 24 21 8 L27 12 25 20 34 22 33 26 17 29 10 33Z','M7 20 Q14 18 15 12'],
    shove:['M7 13 16 13 23 20 16 27 7 27 13 20Z','M22 10 33 20 22 30'],
    bolt:['M22 4 8 23 18 22 14 36 33 15 23 16Z'],
    slam:['M20 10 20 31 M13 17 27 17 M6 22 Q8 31 20 33 Q32 31 34 22 M6 22 7 28 M34 22 33 28','M23 7 A3 3 0 1 1 17 7 A3 3 0 1 1 23 7'],
    dart:['M9 31 17 18 33 7 23 23 9 31Z','M10 29 5 35 M16 26 28 13'],
    flare:['M20 3 Q20 12 27 16 Q28 12 29 10 Q40 29 25 33 Q29 25 21 20 Q22 27 15 33 Q3 29 10 18 Q10 22 13 22 Q11 15 20 3Z'],
    drain:['M7 14 Q14 20 20 14 Q27 8 33 14 M7 21 Q14 27 20 21 Q27 15 33 21 M13 28 20 34 27 28'],
    echo:['M6 17 12 17 18 12 18 28 12 23 6 23Z','M22 13 Q30 20 22 27 M27 8 Q40 20 27 32'],
    gust:['M4 13 Q12 17 26 9 36 6 33 12 Q30 19 12 20 M6 25 Q18 20 31 22 Q26 29 18 30'],
    brace:['M20 4 32 10 30 24 Q26 32 20 36 Q12 31 10 24 L8 10Z','M14 19 19 24 27 14'],
    rush:['M4 29 20 11 20 17 33 11 25 25 26 19 15 27 16 22Z'],
    bell:['M8 28 Q13 24 13 16 A7 7 0 0 1 27 16 Q27 24 32 28Z','M17 31 Q20 35 23 31 M20 7 20 5 M5 16 Q5 10 9 8 M35 16 Q35 10 31 8']
  };
  function icon(canvas,id){
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    canvas.width=80;canvas.height=80;ctx.scale(2,2);
    ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=2.35;
    ctx.strokeStyle='#286360';ctx.fillStyle='#79a893';
    (glyphs[id]||glyphs.jab).forEach(path=>{
      const stroke=new Path2D(path);
      if(path.endsWith('Z'))ctx.fill(stroke);ctx.stroke(stroke);
    });
  }
  function portrait(canvas,profile){window.Journal?.paintPortrait(canvas,profile);}
  function labels(root,b){
    if(!window.World?.project)return;
    const alive=new Set(),clock=b.elapsed+b.finishTime;
    for(const hit of b.impacts){
      const age=clock-hit.start;if(age>1.05)continue;
      const key=hit.side+hit.start;alive.add(key);
      let el=[...root.children].find(n=>n.dataset.hit===key);
      if(!el){
        el=document.createElement('div');el.className='bt-impact';el.dataset.hit=key;
        const tag=hit.interrupt?'Interrupt':hit.braced?'Braced':hit.crit?'Critical':hit.guarded?'Blocked':hit.kind==='miss'?'':hit.heavy?'Heavy hit':'';
        const small=document.createElement('small');small.textContent=tag;
        const number=document.createElement('b');number.textContent=hit.kind==='miss'?(hit.defense==='dodge'?'Dodge':hit.defense==='evaded'?'Evaded':'Miss'):'−'+hit.damage;
        el.dataset.type=hit.interrupt?'interrupt':hit.side==='enemy'?'hurt':'hit';
        el.append(small,number);root.append(el);
      }
      const stage=World.project(hit.point,1.72+age*.70,0);
      if(stage){
        const direction=hit.side==='player'?1:-1;
        el.style.left=(stage.x+direction*24)+'px';el.style.top=stage.y+'px';
        el.style.transform='translate(-50%,-100%) scale('+(1+.25*Math.exp(-age*13))+')';
        el.style.opacity=String(Math.max(0,Math.min(1,(1.05-age)*4)));
      }
    }
    for(const el of root.children)if(!alive.has(el.dataset.hit))el.remove();
  }
  return {icon,portrait,labels};
})();
