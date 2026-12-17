from playwright.sync_api import sync_playwright
import json,os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
 c=b.new_context(viewport={'width':393,'height':852},is_mobile=True,has_touch=True)
 page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://localhost:8787');page.wait_for_timeout(700);print('registration',page.locator('body').inner_text()[:250],errors)
 page.evaluate("""()=>{localStorage.setItem('mv_user',JSON.stringify({name:'Test Driver',email:'test@example.com',phone:'5550100',referralCode:'TEST'}));localStorage.setItem('mv_trips',JSON.stringify([{id:123,date:'2026-07-02',from:'Auburn',to:'Dadeville',miles:21.5,category:'Business',purpose:'Client meeting',entity:'',notes:''}]));}""")
 page.reload();page.wait_for_timeout(650);print('home',page.locator('body').inner_text()[:450],errors)
 page.screenshot(path='/tmp/mv-home.png')
 for label in ['Trips','Reports','More']:
  page.get_by_role('button',name=label,exact=True).click();page.wait_for_timeout(300);print(label,page.locator('body').inner_text()[:180],errors)
 print(page.locator('body').inner_text()[-500:])
 page.get_by_role('switch',name='Dark Mode').click();page.wait_for_timeout(250);print('prefs',page.evaluate("localStorage.getItem('mv_prefs')"))
 page.reload();page.wait_for_timeout(300);print('theme',page.locator('html').get_attribute('data-theme'))
 page.screenshot(path='/tmp/mv-settings.png')
 # PWA
 print('SW',page.evaluate("navigator.serviceWorker.ready.then(r=>r.active.scriptURL)"))
 c.set_offline(True);page.reload();page.wait_for_timeout(200);print('offline',page.locator('body').inner_text()[:100],errors)
 b.close()
