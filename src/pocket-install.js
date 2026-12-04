// Embedded in the hosted edition. The standalone file never registers a worker.
window.PocketInstall=(()=>{
  let ready=false,failure=false,prompt=null;
  function paint(){
    const status=document.querySelector('#pocket-status');
    if(!status)return;
    status.textContent=ready?'Offline copy ready on this device.':failure?'Offline copy unavailable. Keep your connection or download the standalone HTML.':'Preparing an offline copy…';
    const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
    document.querySelector('#pocket-guide').textContent=standalone?'Opened from your Home Screen.':/iPhone|iPad|iPod/.test(navigator.userAgent)?'In Safari, use Share → Add to Home Screen. Open the icon once online and check this status.':'In your browser menu, choose Install app or Add to Home screen. Open the icon once online and check this status.';
    const button=document.querySelector('#pocket-install');button.hidden=!prompt||standalone;
    button.onclick=async()=>{const event=prompt;prompt=null;paint();if(event){await event.prompt();await event.userChoice;}};
  }
  addEventListener('beforeinstallprompt',event=>{event.preventDefault();prompt=event;paint();});
  addEventListener('appinstalled',()=>{prompt=null;paint();});
  async function install(){
    try{
      if(!isSecureContext||!('serviceWorker' in navigator))throw Error();
      const url=new URL('./sw.js',location.href);
      const registration=await navigator.serviceWorker.register(url,{scope:'./',updateViaCache:'none'});
      const worker=registration.installing;
      if(worker)worker.addEventListener('statechange',()=>{
        if(worker.state==='redundant'&&!registration.active){failure=true;paint();}
      });
      await navigator.serviceWorker.ready;ready=true;
    }catch{failure=true;}
    paint();
  }
  window.addEventListener('load',install,{once:true});
  return {paint};
})();
