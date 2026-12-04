"""Check station approach paths from each home’s arrival point in an isolated scene."""
import os,shutil,json,hashlib
from play_bundle import Player,ARTIFACT,EVIDENCE
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=Player(b,{'width':1000,'height':620},[])
 p.click('Sandbox');p.click('Explore the sandbox')
 data=p.page.evaluate("""()=>{const checks={};for(const home of Object.keys(Moorings.plans)){
   App.state.region=home==='cove'?'basin':home;App.state.homestead.home=home==='cove';App.scene('ranch');
   checks[home]=World.stations().map(s=>{const ok=World.guide(s.id),p=World.destination();
   return {id:s.id,reachable:ok&&Math.hypot(s.x-p.x,s.z-p.z)<=1.9};});
 }return checks;}""")
 for key,sites in data.items():
  print(key,[s for s in sites if not s['reachable']],flush=True)
  assert all(s['reachable'] for s in sites)
 p.finish();b.close()
 (EVIDENCE/'stillwater-routes.json').write_text(json.dumps({'test':'Isolated renderer scene selection and path planner, from each arrival point','stations_per_home':{k:len(v) for k,v in data.items()},'sha256':hashlib.sha256(ARTIFACT.read_bytes()).hexdigest()},indent=2)+'\n')
