import os,json,time,pathlib
from playwright.sync_api import sync_playwright
P=pathlib.Path('docs/qa');P.mkdir(parents=True,exist_ok=True)
url='http://localhost:8787'
seed=[{'id':'b1','date':'2026-07-02','from':'Auburn','to':'Dadeville','miles':21.5,'category':'Business','purpose':'Client meeting','entity':'ACME','notes':'private payroll note'},{'id':'p1','date':'2026-07-03','from':'Home','to':'Park','miles':5.1,'category':'Personal','purpose':'Personal trip','entity':'','notes':''}]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
 def context(w,h):
  c=b.new_context(viewport={'width':w,'height':h},is_mobile=w<701,has_touch=w<701,accept_downloads=True)
  c.add_init_script("""(() => {let cb=null, reject=null;let clock=Date.now()-100000;Object.defineProperty(navigator,'geolocation',{value:{watchPosition(ok,err){cb=ok;reject=err;return 1},clearWatch(){cb=null}}});window.emitGPS=(lat,lon,t,accuracy=5)=>cb?.({coords:{latitude:lat,longitude:lon,accuracy,speed:5},timestamp:Date.now()+t});window.denyGPS=()=>reject?.({code:1});})()""")
  pg=c.new_page();pg.set_default_timeout(5000);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.goto(url)
  pg.evaluate('''(trips)=>{localStorage.setItem('mv_user',JSON.stringify({name:'Beta Test Driver',email:'test@example.com',phone:'5550100',referralCode:'TEST'}));localStorage.setItem('mv_trips',JSON.stringify(trips));localStorage.setItem('mv_businesses',JSON.stringify({ACME:{full:'Acme Business',color:'#007AFF',light:'#e5efff'}}));}''',seed)
  pg.reload();pg.get_by_text('Start GPS trip',exact=True).wait_for();return c,pg,errors
 def nav(pg,name):pg.get_by_role('button',name=name,exact=True).last.click()
 for w,h in [(320,640),(375,667),(393,852),(430,932),(768,900),(1440,900)]:
  c,pg,err=context(w,h)
  for tab in ['Home','Trips','Reports','More' if w<701 else 'Settings']:
   nav(pg,tab);pg.wait_for_timeout(150)
   overflow=pg.evaluate('''()=>({body:document.documentElement.scrollWidth>innerWidth, offenders:[...document.querySelectorAll('.vault-content button,.vault-content input,.vault-content select')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&(r.right>innerWidth+2||r.left< -2)}).map(e=>e.innerText.slice(0,50))})''')
   print('LAYOUT',w,tab,overflow,flush=True);assert not overflow['body'] and not overflow['offenders']
   if w in [393,1440]:pg.screenshot(path=str(P/f'{w}-{tab}.png'))
  assert not err,err
  if w==393:
   pg.get_by_role('switch',name='Show Personal').click();nav(pg,'Trips');assert 'Personal trip' not in pg.locator('body').inner_text()
   nav(pg,'More');pg.get_by_role('switch',name='Dark Mode').click();pg.reload();assert pg.locator('html').get_attribute('data-theme')=='dark';pg.screenshot(path=str(P/'393-dark.png'))
   nav(pg,'Reports');pg.get_by_text('Export & send',exact=True).click();pg.get_by_label('Send to').select_option('Payroll');pg.get_by_label('Email address').fill('payroll@example.com');pg.get_by_role('button',name='Save recipient').click();assert 'Contact saved' in pg.locator('body').inner_text()
   pg.get_by_label('File format').select_option('csv')
   with pg.expect_download() as dl:pg.get_by_role('button',name='Download files').click()
   assert 'payroll' in dl.value.suggested_filename;csv=pathlib.Path(dl.value.path()).read_text();assert 'Business' in csv and 'Personal' not in csv and 'private payroll note' not in csv
   pg.screenshot(path=str(P/'393-payroll.png'));pg.get_by_role('button',name='Done',exact=True).click()
   nav(pg,'Home');pg.get_by_text('Start GPS trip',exact=True).click();pg.wait_for_timeout(150);pg.evaluate('emitGPS(32.6,-85.5,-20000)');pg.evaluate('emitGPS(32.6002,-85.5,-19000)');pg.evaluate('emitGPS(32.61,-85.49,-1000)');pg.wait_for_timeout(200)
   state=pg.evaluate("JSON.parse(localStorage.getItem('mv_active_route_v2'))");assert state['gaps']==1 and len(state['segments'])==2 and state['meters']<30,state
   pg.screenshot(path=str(P/'393-gps-gap.png'));pg.reload();pg.get_by_text('Trip recovered. Resume when ready.').wait_for();assert pg.evaluate("JSON.parse(localStorage.getItem('mv_active_route_v2')).meters")==state['meters'];pg.get_by_role('button',name='End & review').click()
   pg.get_by_label('Purpose').fill('Synthetic GPS drive');pg.get_by_role('button',name='Save trip').click();pg.wait_for_timeout(150);assert pg.evaluate("JSON.parse(localStorage.getItem('mv_trips')).length")==3
   nav(pg,'Home');pg.get_by_text('Start GPS trip',exact=True).click();pg.evaluate('denyGPS()');pg.get_by_text('Permission denied',exact=True).wait_for();assert pg.get_by_role('button',name='End & review').is_disabled()
   pg.on('dialog',lambda d:d.accept());pg.get_by_role('button',name='Cancel',exact=True).click()
   print('GPS gap, reload, review, save, denial and export passed',flush=True)
  assert not err,err;c.close()
 b.close()
