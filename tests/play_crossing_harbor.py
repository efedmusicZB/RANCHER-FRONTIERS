from playwright.sync_api import sync_playwright
from play_bundle import Player,adopt,EVIDENCE,ARTIFACT
import json,hashlib,shutil
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=Player(b,{'width':960,'height':600},[]);adopt(p,'TIDEBLOCK1','Nori')
    p.guide('map');p.click('Set out for')
    p.guide('pool');p.click('Kneel beside the pup')
    for _ in range(40):
        if p.page.evaluate('World.tide()<.26'):p.click('Cast the line')
        if p.state()['projects']['nursery']==2:break
        p.page.wait_for_timeout(140)
    assert p.state()['projects']['nursery']==2;p.close_menus()
    p.guide('clue');p.click('Dampen the brass reed');p.click('Show Kit the answering note')
    for kind in ('rematch','boss'):
        if kind=='boss':p.guide('boss');p.click('Face the shellback')
        for attempt in range(4):
            p.fight()
            if p.state()['flags'][kind]:break
            p.click('Try the bout again')
        assert p.state()['flags'][kind];p.close_menus()
    p.key('m');p.click('Signal for pickup');p.click('Finish expedition');p.close_menus()
    p.guide('works');p.click('Build the Tidepool Nursery')
    assert p.state()['week']==2 and p.state()['projects']['nursery']==3
    p.finish();b.close()
    (EVIDENCE/'crossing-harbor.json').write_text(json.dumps({'sha256':hashlib.sha256(ARTIFACT.read_bytes()).hexdigest(),'input':'scripted normal career, no state edits','week':2,'steps':['found Minnow before visiting shipyard','rescued on ebb','fought Kit at the overlook','calmed Tollback','called pickup','built the nursery']},indent=2)+'\n')
