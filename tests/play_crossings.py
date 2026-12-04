"""One uninterrupted UI journey from a Kilnstep fixture into the Bellmarket hearing."""
import hashlib
import json
import os
import shutil
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from play_bundle import Player,ARTIFACT,EVIDENCE

with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),
        args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    p=Player(browser,{'width':1120,'height':720},[])
    boundary=p.page.evaluate("""()=>{const s=Career.newGame();Career.adopt(s,'BRASSBUOY1','Fenn');
        Career.beginTrip(s);Career.discover(s,'echo');Career.battleResult(s,'rematch','win','r');
        Career.battleResult(s,'boss','win','b');Career.endTrip(s);Career.travel(s,'forest');
        Career.beginTrip(s);Career.discover(s,'forest');Career.endTrip(s);Career.travel(s,'basin');
        return Career.serialize(s);}""")
    f=Path(tmp)/'crossing.json';f.write_text(boundary)
    p.click('Import save');p.page.locator('#jn-import-file').set_input_files(str(f));p.click('Replace career')
    p.guide('crew');p.click('Send the unsigned testimony');p.close_menus()
    def depart():
        p.guide('map');p.click('Set out for')
    def finish():
        p.click('Signal for pickup');p.click('Finish expedition');p.close_menus()
    def sail(name):
        p.guide('map');p.click('Sail to '+name);p.click('Explore the Ranch');depart()
    initial=p.state()['week']
    depart();p.guide('school');p.click('Ask to earn a place');p.close_menus()
    p.guide('witness');p.click('Keep still and listen')
    p.click('Force the singing');p.click('Try another approach');p.click('Bleed the trapped')
    p.click('Keep exploring');assert p.state()['homestead']['basin']==3
    p.guide('clue');p.click('Bank the kiln');finish()
    sail('Rimeglass Pass');p.guide('clue');p.click('Retune the horns')
    p.click('Signal the timber sled');p.click('Signal the timber sled')
    assert 'far gate is occupied' in p.page.locator('#pane-wrap').inner_text()
    p.click('Open the passing pocket');p.screen('crossing-sleds')
    middle=p.state();p.page.reload();p.click('Continue journey');assert p.state()==middle
    p.guide('clue');p.click('Signal the mail sled');p.click('Signal the mail sled');p.click('Signal the timber sled')
    assert p.state()['surveys']['ridge']=='horns';finish()
    sail('Bellmarket Sound');p.guide('clue');p.click('Call Nera');p.screen('crossing-hearing')
    p.click('Set the terms of the charter');p.click('Give the crew the tower');finish()
    assert p.state()['week']==initial+3 and p.state()['surveys']['market']=='crew'
    before=p.state();p.guide('tournament');p.click('Scout in a free exhibition')
    assert p.page.evaluate("Battle.view().kind==='tournament'&&Battle.view().exhibition")
    p.key('Escape');p.click('Call partner back');p.click('Review cup entry')
    assert before==p.state()
    p.finish();browser.close()
    (EVIDENCE/'crossing-journey.json').write_text(json.dumps({'sha256':hashlib.sha256(ARTIFACT.read_bytes()).hexdigest(),
        'start':'imported Kilnstep-arrival fixture','partner':before['mon']['name'],'weeks':before['week']-initial,
        'findings':['answered at the inspection gate, including retry','visited water lift first','blocked sled received local feedback',
        'cold page reload preserved occupied passing pocket','unsigned testimony and closure order resolved hearing','cup exhibition preserved whole career'],
        'surveys':before['surveys']},indent=2)+'\n')
