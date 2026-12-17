import os,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
 c=b.new_context(viewport={'width':393,'height':852},is_mobile=True,has_touch=True)
 pg=c.new_page();pg.set_default_timeout(6000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto('http://localhost:8787')
 pg.evaluate("""()=>{localStorage.setItem('mv_user',JSON.stringify({name:'Stress Test',email:'test@example.com',phone:'5550100'}));localStorage.setItem('mv_trips',JSON.stringify(Array.from({length:5000},(_,i)=>({id:'trip-'+i,date:'2026-07-01',from:'Start',to:'End '+i,miles:2.5,category:'Business',purpose:'Work',notes:'',entity:''}))));}""")
 pg.reload();t=time.perf_counter();pg.get_by_role('button',name='Trips',exact=True).click();pg.get_by_role('button',name='Show more trips').wait_for();print('5000 records, initial page:',round((time.perf_counter()-t)*1000),'ms',flush=True)
 assert pg.locator('body').inner_text().count('2.5 mi')<100
 pg.get_by_placeholder('Search trips...').fill('End 4999');assert 'End 4999' in pg.locator('body').inner_text()
 pg.get_by_role('button',name='Reports',exact=True).click();assert '12,500' in pg.locator('body').inner_text() or '12500.0' in pg.locator('body').inner_text()
 pg.evaluate('navigator.serviceWorker.ready.then(r=>r.active.scriptURL)');c.set_offline(True);pg.reload();pg.get_by_text('Mileage Report',exact=True).wait_for();assert not errs,errs
 print('Search, report total, offline service-worker reload passed.',flush=True)
 b.close()
