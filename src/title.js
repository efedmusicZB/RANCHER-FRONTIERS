// The two linocut stamps are drawn from original paths at display resolution.
window.Title = (() => {
  let screen;
  const navy = '#182f37';
  const cream = '#f5e9c9';
  const gold = '#efb65a';

  function stamp(canvas, draw) {
    const size = 144;
    canvas.width = size * 2;
    canvas.height = size * 2;
    const g = canvas.getContext('2d');
    if (!g) return;
    g.scale(2, 2);
    function shape(points, fill, stroke, width = 2) {
      g.beginPath();
      points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
    }
    function line(points, color, width = 2) {
      g.beginPath();
      points.forEach(([x,y], i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
      g.strokeStyle = color; g.lineWidth = width; g.stroke();
    }
    function circle(x,y,r,fill,outline,width = 2) {
      g.beginPath(); g.arc(x,y,r,0,Math.PI*2);
      if(fill) { g.fillStyle=fill; g.fill(); }
      if(outline) { g.strokeStyle=outline; g.lineWidth=width; g.stroke(); }
    }
    draw({g,shape,line,circle});
  }

  function ferry({shape,line,circle}) {
    shape([[72,5],[130,36],[126,92],[72,135],[18,92],[14,36]], navy, cream, 4);
    shape([[72,14],[121,41],[117,88],[72,124],[27,88],[23,41]], null, gold, 2);
    circle(88,49,12,gold);
    shape([[72,24],[77,28],[91,31],[77,37],[73,36]],cream);
    line([[72,25],[67,83]],cream,4);
    shape([[65,38],[62,79],[37,79]],cream);
    shape([[73,48],[93,76],[71,76]],cream);
    shape([[35,84],[52,84],[54,80],[81,80],[84,83],[108,78],[100,89],[52,97]],gold);
    line([[39,99],[51,101],[74,96],[91,96],[101,93]],cream,3);
    line([[52,108],[73,103],[87,103]],cream,2);
  }

  function coast({g,shape,line,circle}) {
    circle(72,72,57,null,navy,2);
    g.save(); g.beginPath(); g.arc(72,72,53,0,Math.PI*2); g.clip();
    for(let i=0;i<9;i++) line([[13,96+i*3],[130,96+i*3]],navy,1);
    circle(90,48,12,'#c06438');
    shape([[10,94],[32,80],[59,82],[70,75],[85,84],[110,89],[135,96],[11,96]],navy);
    shape([[53,80],[59,45],[69,45],[75,82]],navy);
    shape([[56,66],[71,62],[70,56],[57,60]],cream);
    shape([[55,44],[63,37],[72,43]],navy);
    line([[59,46],[69,46]],cream,2);
    line([[60,44],[60,51],[68,51],[68,44]],navy,2);
    line([[24,63],[34,65],[46,62]],navy,2);
    line([[37,54],[43,56],[50,53]],navy,2);
    g.restore();
    for(let i=0;i<32;i++) {
      const a=i*Math.PI/16, l=i%4===0?7:3;
      line([[72+Math.cos(a)*59,72+Math.sin(a)*59],
            [72+Math.cos(a)*(59+l),72+Math.sin(a)*(59+l)]],navy,1.2);
    }
  }

  function hide() {
    if (screen) { screen.remove(); screen = null; }
  }
  function show(host, options) {
    hide();
    screen = document.createElement('section');
    screen.className='rf-title';
    screen.setAttribute('aria-label','Rancher Frontiers title screen');
    screen.innerHTML = `
      <header class="rf-masthead">
        <canvas aria-hidden="true" class="rf-crest"></canvas>
        <span><small>Travelling Ranch</small><strong>The Windlass</strong></span>
      </header>
      <div class="rf-title-body">
        <div class="rf-chapter"><i aria-hidden="true"></i>Chapter One</div>
        <h1 class="rf-logotype" aria-label="Rancher Frontiers"><b>Rancher</b><span><i></i>Frontiers<i></i></span></h1>
        <p class="rf-chapter-name">The Bell at Brinewake</p>
        <nav class="rf-title-nav" aria-label="Main menu"></nav>
      </div>
      <aside class="rf-port"><canvas aria-hidden="true" class="rf-postmark"></canvas><div><small>Port of departure</small><strong>Brinewake Quay</strong></div></aside>
      <footer class="rf-title-footer"><span class="rf-control"><kbd>↑</kbd><kbd>↓</kbd> Select <kbd>↵</kbd> Confirm</span><div class="rf-title-tools"></div></footer>`;
    host.appendChild(screen);
    stamp(screen.querySelector('.rf-crest'),ferry);
    stamp(screen.querySelector('.rf-postmark'),coast);
    const menu = screen.querySelector('nav'), tools=screen.querySelector('.rf-title-tools');
    const buttons = [];
    function add(text, action, parent, style, icon) {
      if(typeof action !== 'function') return;
      const button=document.createElement('button');
      button.type='button'; button.className=style;
      const glyph=document.createElement('i');
      glyph.className='rf-menu-icon'; glyph.setAttribute('aria-hidden','true'); glyph.textContent=icon;
      const label=document.createElement('span'); label.textContent=text;
      button.append(glyph,label);
      if(style==='rf-ticket') {
        const arr=document.createElement('em'); arr.setAttribute('aria-hidden','true'); arr.textContent='➜'; button.append(arr);
      }
      button.addEventListener('click',()=>{window.GameAudio?.unlock();window.GameAudio?.sfx('menu');action();});
      parent.appendChild(button); buttons.push(button);
    }
    if(options.hasSave) add('Continue journey',options.resume,menu,'rf-ticket','◆');
    add(options.hasSave?'New career':'Begin journey',options.newGame,menu,options.hasSave?'rf-menu-row':'rf-ticket',options.hasSave?'＋':'◆');
    add('Import save',options.importSave,menu,'rf-menu-row','⇩');
    add('Settings',options.settings,menu,'rf-menu-row','⚙');
    add('Sandbox',options.sandbox,tools,'rf-tool','◇');
    screen.addEventListener('keydown',event=>{
      const k=event.key;
      if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(k))return;
      const pos=buttons.indexOf(document.activeElement);
      const next=k==='Home'?0:k==='End'?buttons.length-1:(pos+(k==='ArrowUp'||k==='ArrowLeft'?-1:1)+buttons.length)%buttons.length;
      buttons[next]?.focus();event.preventDefault();event.stopPropagation();
    });
    buttons[0]?.focus({preventScroll:true});
  }
  return {show,hide};
})();
