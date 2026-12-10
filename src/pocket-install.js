// A loaded game stays in memory when another tab installs a release.
window.PocketInstall=(()=>{
  let registration=null,ready=false,prompt=null,notice='',checking=false;
  let changed=false,requested=false,lastCheck=0;
  const workers=navigator.serviceWorker;
  const safe=()=>window.App?.mode==='title'||window.App?.mode==='ranch';
  const pending=()=>changed||!!registration?.waiting;
  function paint(){
    const status=document.querySelector('#pocket-status');
    if(!status)return;
    status.textContent=pending()?(safe()?'Update ready. Restart here when you are ready.':'Update ready. Finish this outing or return to the title to restart.'):
      notice||(ready?'Offline copy ready on this device.':'Preparing an offline copy…');
    const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
    document.querySelector('#pocket-guide').textContent=standalone?'Opened from your Home Screen.':/iPhone|iPad|iPod/.test(navigator.userAgent)?'In Safari, use Share → Add to Home Screen. Open the icon once online and check this status.':'In your browser menu, choose Install app or Add to Home screen. Open the icon once online and check this status.';
    const button=document.querySelector('#pocket-install');button.hidden=!prompt||standalone;
    button.onclick=async()=>{const event=prompt;prompt=null;paint();if(event){await event.prompt();await event.userChoice;}};
    const restart=document.querySelector('#pocket-update'),check=document.querySelector('#pocket-check');
    if(restart){
      restart.hidden=!pending();restart.disabled=requested||!safe();restart.onclick=apply;
    }
    if(check){
      check.hidden=!registration||pending();check.disabled=checking;
      check.textContent=checking?'Checking…':'Check for update';check.onclick=()=>checkRelease(true);
    }
  }
  function apply(){
    if(!pending()||!safe()||!window.App?.prepareUpdate())return;
    if(changed){location.reload();return;}
    const waiting=registration?.waiting;
    if(!waiting)return;
    requested=true;paint();waiting.postMessage('apply-pocket-update');
  }
  async function checkRelease(manual=false){
    if(!registration||checking||registration.installing||(!manual&&Date.now()-lastCheck<60000))return;
    checking=true;lastCheck=Date.now();notice='';paint();
    try{
      await registration.update();
      if(manual&&!registration.installing&&!pending())notice='Offline copy ready on this device. No newer release found.';
    }catch{notice=ready?'Offline copy ready on this device. Update check needs a connection.':'Update check needs a connection.';}
    finally{checking=false;paint();}
  }
  function watch(worker){
    if(!worker)return;
    worker.addEventListener('statechange',()=>{
      if(worker.state==='redundant'){
        requested=false;
        notice=registration.active?'Offline copy ready on this device. The new release could not be cached. Check again shortly.':'Offline copy unavailable. Open again while connected.';
      }
      paint();
    });
  }
  addEventListener('beforeinstallprompt',event=>{event.preventDefault();prompt=event;paint();});
  addEventListener('appinstalled',()=>{prompt=null;paint();});
  async function install(){
    try{
      if(!isSecureContext||!workers)throw Error();
      let controller=workers.controller;
      workers.addEventListener('controllerchange',()=>{
        if(controller&&workers.controller!==controller){
          changed=true;
          if(requested&&safe()&&window.App.prepareUpdate()){location.reload();return;}
        }
        controller=workers.controller;requested=false;paint();
      });
      registration=await workers.register('./sw.js',{scope:'./',updateViaCache:'none'});
      watch(registration.installing);
      registration.addEventListener('updatefound',()=>{notice='';watch(registration.installing);paint();});
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkRelease();});
      addEventListener('online',()=>checkRelease(true));
      await workers.ready;ready=true;paint();
      // An existing registration may already have checked during navigation.
      checkRelease();
    }catch{notice='Offline copy unavailable. Keep your connection or download the standalone HTML.';}
    paint();
  }
  addEventListener('load',install,{once:true});
  return {paint};
})();
