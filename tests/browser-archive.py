from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
 c=b.new_context(viewport={'width':393,'height':852},is_mobile=True,has_touch=True)
 pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto('http://localhost:8787')
 pg.evaluate("""()=>{localStorage.setItem('mv_user',JSON.stringify({name:'Test Driver',email:'test@example.com',phone:'5550100',referralCode:'TEST'}));localStorage.setItem('mv_trips',JSON.stringify([{id:123,date:'2026-07-02',from:'Auburn',to:'Dadeville',miles:21.5,category:'Business',purpose:'Client meeting',entity:'',notes:''}]));}""")
 pg.reload();pg.get_by_role('button',name='Trips',exact=True).click();pg.get_by_role('button',name='21.5 mi Auburn',exact=False).click();pg.get_by_text('Delete Trip',exact=True).click();pg.get_by_role('button',name='Delete',exact=True).last.click();pg.wait_for_timeout(300)
 print('archived',pg.evaluate("localStorage.getItem('mv_archive')"))
 pg.reload();pg.get_by_role('button',name='More',exact=True).click();pg.get_by_role('button',name='Archive',exact=False).click();pg.get_by_text('Restore',exact=True).click();pg.wait_for_timeout(300)
 print('restored',pg.evaluate("localStorage.getItem('mv_trips')"),'errors',errs)
 assert pg.evaluate("JSON.parse(localStorage.getItem('mv_trips')).length") == 1
 b.close()
