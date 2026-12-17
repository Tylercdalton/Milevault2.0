"""Regression coverage for individual imports and legacy/damaged GPS data."""
import os,pathlib
from playwright.sync_api import sync_playwright
out=pathlib.Path('docs/qa');out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
 c=b.new_context(viewport={'width':320,'height':640},is_mobile=True,has_touch=True)
 pg=c.new_page();pg.set_default_timeout(6000);errors=[];dialogs=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 def reject(d):
  dialogs.append(d.message);d.dismiss()
 pg.on('dialog',reject)
 pg.goto('http://localhost:8787')
 pg.evaluate("""()=>{localStorage.setItem('mv_user',JSON.stringify({name:'QA Driver',email:'qa@example.com',phone:'5550100',referralCode:'TEST'}));localStorage.setItem('mv_trips',JSON.stringify([{id:'legacy',date:'2026-12-02',from:'A',to:'B',miles:7.5,category:'Business',purpose:'Test',entity:'',notes:'',tracked:true,coords:[[32,-85],[33,-84]]},{id:'broken',date:'2026-12-01',from:'C',to:'D',miles:8.5,category:'Business',purpose:'Test',entity:'',notes:'',tracked:true,routeSegments:[[[32,-85],[32.1,-85],null,[33,-84],[33.1,-84]]]}]));localStorage.setItem('mv_prefs',JSON.stringify({dark:true}));localStorage.setItem('mv_state',JSON.stringify({plan:'pro',proUntil:Date.now()+86400000}));}""")
 pg.reload();pg.get_by_role('button',name='Trips',exact=True).click()
 assert pg.get_by_text('Medical',exact=True).evaluate("el=>getComputedStyle(el).color")=='rgb(232, 232, 237)'
 pg.wait_for_timeout(400);pg.screenshot(path=str(out/'320-trips-dark.png'))
 pg.get_by_role('button',name='7.5 mi',exact=False).last.click()
 pg.get_by_text('Legacy GPS points are saved',exact=False).wait_for()
 assert pg.locator('.route-trace polyline').count()==0
 pg.wait_for_timeout(400);pg.screenshot(path=str(out/'320-legacy-gps-dark.png'))
 pg.get_by_text('Edit',exact=True).click()
 assert pg.locator('input').first.evaluate("(el)=>getComputedStyle(el).backgroundColor")!='rgb(249, 249, 251)'
 pg.wait_for_timeout(400);pg.screenshot(path=str(out/'320-edit-dark.png'))
 pg.reload();pg.get_by_role('button',name='Trips',exact=True).click()
 pg.get_by_role('button',name='8.5 mi',exact=False).last.click()
 assert pg.locator('.route-trace polyline').count()==2
 for line in pg.locator('.route-trace polyline').all():
  assert 'NaN' not in line.get_attribute('points')
 pg.wait_for_timeout(400);pg.screenshot(path=str(out/'320-damaged-gps-dark.png'))
 pg.reload();pg.get_by_role('button',name='Trips',exact=True).click();pg.get_by_text('Import',exact=True).click()
 pg.get_by_role('button',name='CSV / Sheets',exact=True).click()
 pg.locator('textarea').fill('Date,Miles,Category,From,To,Purpose\n2026-12-02,$7.5,Business,A,B,Test')
 pg.get_by_text('Parse & Import Trips',exact=False).click()
 pg.get_by_text('positive miles',exact=False).wait_for()
 pg.locator('textarea').fill('Date,Miles,Category,From,To,Purpose\n2026-12-02,7.5,Business,A,B,Test')
 pg.get_by_text('Parse & Import Trips',exact=False).click()
 assert pg.get_by_text('7.5 mi',exact=True).evaluate("el=>getComputedStyle(el).color")=='rgb(245, 245, 247)'
 pg.get_by_text('Add to Vault',exact=False).click()
 assert any('possible duplicate' in x for x in dialogs),dialogs
 assert pg.evaluate("JSON.parse(localStorage.getItem('mv_trips')).length")==2
 pg.wait_for_timeout(400);pg.screenshot(path=str(out/'320-duplicate-review-dark.png'))
 assert not errors,errors
 print('PASS: legacy GPS, invalid point gap, dark edit, invalid miles, single duplicate rejection')
 b.close()
