// A release is a walk command only if the same finger stayed on the canvas.
const TouchTravel = (() => {
  function bind(canvas,{canWalk,walk,orbit}){
    let finger=null,dragging=false,startX=0,startY=0,lastX=0,lastY=0,pressedAt=0;
    const active=new Set();
    function reset(){finger=null;dragging=false;active.clear();}
    canvas.addEventListener('pointerdown',event=>{
      if(event.pointerType==='mouse'||!canWalk())return;
      active.add(event.pointerId);
      if(active.size>1){finger=null;return;}
      finger=event.pointerId;dragging=false;pressedAt=event.timeStamp;
      startX=lastX=event.clientX;startY=lastY=event.clientY;
      canvas.setPointerCapture(finger);
    });
    canvas.addEventListener('pointermove',event=>{
      if(event.pointerId!==finger||!canWalk())return;
      if(!dragging&&Math.hypot(event.clientX-startX,event.clientY-startY)<9)return;
      dragging=true;
      orbit(event.clientX-lastX,event.clientY-lastY);
      lastX=event.clientX;lastY=event.clientY;
    });
    canvas.addEventListener('pointerup',event=>{
      active.delete(event.pointerId);
      if(event.pointerId!==finger)return;
      const tapped=!dragging&&event.timeStamp-pressedAt<550&&Math.hypot(event.clientX-startX,event.clientY-startY)<9;
      finger=null;
      if(tapped&&canWalk()){
        const rect=canvas.getBoundingClientRect();
        walk(event.clientX-rect.left,event.clientY-rect.top);
      }
    });
    for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,event=>{
      active.delete(event.pointerId);if(finger===event.pointerId)finger=null;
    });
    // WebKit also dispatches native gesture events. Only claim the play surfaces:
    // the sheet and text fields retain their normal editing and scrolling gestures.
    const game=canvas.closest('#game');
    const playSurface=target=>target instanceof Element&&!!target.closest('#world,#hud,#marks,#battle-host');
    const suppress=event=>{
      if(document.documentElement.classList.contains('touch-ui')&&playSurface(event.target)&&event.cancelable)event.preventDefault();
    };
    for(const name of ['gesturestart','gesturechange','gestureend','contextmenu','dragstart']){
      game.addEventListener(name,suppress,{passive:false});
    }
    return reset;
  }
  function viewport(){
    const v=window.visualViewport;
    function size(){
      if(v&&Math.abs(v.scale-1)>.02)return;
      document.documentElement.style.setProperty('--visible-height',(v?.height||window.innerHeight)+'px');
      document.documentElement.style.setProperty('--visible-top',(v?.offsetTop||0)+'px');
    }
    window.addEventListener('resize',size);v?.addEventListener('resize',size);v?.addEventListener('scroll',size);size();
  }
  return {bind,viewport};
})();
