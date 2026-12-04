"""Play monthly meals, field apprenticeships and the hidden home through the bundled UI."""
import hashlib,json,os,shutil
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright
from play_bundle import Player,ARTIFACT,EVIDENCE

def run():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        p=Player(browser,{'width':1280,'height':720},[])
        p.click('Sandbox');p.click('Explore the sandbox')
        p.page.locator('#morning').click();p.click('Share the honey cakes');p.close_menus()
        assert p.state()['homestead']['meal']==1
        start=p.page.evaluate('World.position()')
        for _ in range(4):
            p.guide('training');p.click('Capstan pull');p.click('Train · 1 week');p.close_menus()
        assert p.state()['week']==5 and start==p.page.evaluate('World.position()')
        assert 'rest' in p.page.locator('#morning').inner_text().lower()
        p.page.locator('#morning').click();p.screen('monthly-table');p.click('Ladle the kelp broth');p.close_menus()
        p.guide('basket')
        p.click('Roll the cork back');p.close_menus();assert p.state()['homestead']['visit']==5
        def port(dest):
            p.key('Escape');p.click('Sandbox bench');p.page.locator('#debug-region').select_option(dest);p.click('Visit selected frontier')
        def depart():
            p.guide('map');p.click('Set out for')
        def home():
            p.guide('return');p.click('Finish expedition');p.close_menus()
        def lesson(region,wrong,right):
            p.guide('school');p.click('Ask to earn a place');p.close_menus()
            p.guide('witness');p.click('Keep still and listen');p.close_menus()
            p.guide('school');p.click(wrong);p.close_menus();assert p.state()['homestead'][region]==2
            p.guide('school');p.click(right);p.close_menus();assert p.state()['homestead'][region]==3
        port('forest')
        p.guide('crew');p.click('Send the unsigned testimony');p.close_menus()
        depart();lesson('forest','ferry whistle','keep the reed steady')
        week=p.state()['week'];p.guide('school');p.click('Join local practice');p.click('Train with Iona');p.close_menus()
        assert p.state()['week']==week+1 and p.state()['trip'] is None
        p.guide('training');p.click('Silent crossings');p.click('Train with Iona');p.close_menus()
        port('basin');depart();lesson('basin','Force the singing','Bleed the trapped')
        p.guide('scout');p.click('Follow the reading');p.close_menus()
        p.guide('clue');p.click('Vent the spillway');p.close_menus()
        p.key('m');assert p.page.locator('[data-route="seam"]').count()==0;p.close_menus()
        p.guide('post0');p.close_menus();p.walk('seam',timeout=120);p.key('e')
        p.click('Tie our ribbon');p.close_menus();home()
        assert p.page.locator('#place').inner_text()=='Stillwater Beach'
        p.screen('stillwater-home')
        with Image.open(EVIDENCE/'stillwater-home.png') as shot:
            # An obstructed arrival camera once filled the play area with solid foliage.
            assert min(ImageStat.Stat(shot.convert('RGB').crop((330,120,950,560))).stddev)>10
        p.guide('kettle');p.click('Sit until the tide turns');assert 'name off the paper' in p.page.locator('#pane-wrap').inner_text();p.close_menus()
        p.guide('training');p.click('Spillway footing');p.click('Train with Nera');p.close_menus()
        final=p.state()
        assert p.page.evaluate('Career.parse(Career.serialize(App.state),true)')==final
        p.finish();browser.close()
    (EVIDENCE/'homesteads.json').write_text(json.dumps({'sha256':hashlib.sha256(ARTIFACT.read_bytes()).hexdigest(),'input':'scripted keyboard/mouse; sandbox selected Fernwake and Basin','week':final['week'],'ledger':final['homestead'],'desk_position_unchanged':True},indent=2)+'\n')
if __name__=='__main__':run()
