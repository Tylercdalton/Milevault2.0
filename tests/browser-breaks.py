import os,pathlib
from playwright.sync_api import sync_playwright
P=pathlib.Path('docs/qa');P.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
 c=b.new_context(viewport={'width':320,'height':640},is_mobile=True,has_touch=True,accept_downloads=True)
 pg=c.new_page();pg.set_default_timeout(6000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:d.accept())
 pg.goto('http://localhost:8787')
 pg.evaluate("""()=>{localStorage.setItem('mv_user',JSON.stringify({name:'Test Driver',email:'test@example.com',phone:'5550100',referralCode:'TEST'}));localStorage.setItem('mv_trips','[]');localStorage.setItem('mv_businesses',JSON.stringify({ACME:{full:'Acme very long business entity name for stress testing',color:'#007AFF',light:'#e5efff'}}));}""");pg.reload()
 pg.get_by_role('button',name='Add trip').click();pg.screenshot(path=str(P/'320-add-sheet.png'));print('ADD',pg.locator('body').inner_text()[-300:],flush=True)
 pg.get_by_text('Log Manually',exact=True).last.click()
 pg.get_by_placeholder('Start location').fill('Auburn with an exceptionally long location label for mobile testing')
 pg.get_by_placeholder('End location').fill('Dadeville long destination location to ensure wrapping')
 pg.get_by_placeholder('0.0').fill('21.5');pg.get_by_text('Continue',exact=True).click()
 pg.get_by_placeholder('e.g. Q2 inventory review with Dr. Patel').fill('Test payroll meeting')
 pg.screenshot(path=str(P/'320-manual-details.png'))
 pg.get_by_text('Review Trip',exact=True).click();pg.screenshot(path=str(P/'320-manual-review.png'));pg.get_by_text('Save Trip',exact=False).last.click();pg.wait_for_timeout(650)
 assert pg.evaluate("JSON.parse(localStorage.getItem('mv_trips')).length")==1
 pg.get_by_role('button',name='Trips',exact=True).click();pg.get_by_role('button',name='21.5 mi',exact=False).last.click();print('DETAIL',pg.locator('body').inner_text()[:500],flush=True);pg.get_by_text('Edit',exact=True).click()
 pg.get_by_label('Category',exact=True).select_option('Business');pg.get_by_label('Business entity').select_option('ACME')
 pg.get_by_placeholder('Add any notes about this trip…').fill('Updated on desktop or mobile')
 pg.screenshot(path=str(P/'320-edit-detail.png'));pg.get_by_text('Save Changes',exact=True).click();pg.wait_for_timeout(1000)
 assert pg.evaluate("JSON.parse(localStorage.getItem('mv_trips'))[0].entity")=='ACME'
 pg.get_by_text('Delete Trip',exact=True).click();pg.get_by_role('button',name='Delete',exact=True).last.click();pg.reload()
 pg.get_by_role('button',name='More',exact=True).click();pg.get_by_role('button',name='Archive',exact=False).click();pg.get_by_text('Restore',exact=True).click();assert pg.evaluate("JSON.parse(localStorage.getItem('mv_trips')).length")==1
 pg.reload();pg.get_by_role('button',name='Trips',exact=True).click();pg.get_by_text('Import',exact=True).click()
 # Source chips default to Stride — switch to CSV for classic headers/placeholder
 pg.get_by_role('button',name='CSV / Sheets',exact=True).click()
 pg.locator('textarea').fill('Date,Miles,Category,From,To,Purpose\n2026-02-30,-5,Business,A,B,Test')
 pg.get_by_text('Parse & Import Trips',exact=False).click()
 assert 'valid date' in pg.locator('body').inner_text().lower() or 'YYYY-MM-DD' in pg.locator('body').inner_text() or 'positive miles' in pg.locator('body').inner_text().lower()
 pg.locator('textarea').fill('Date,Miles,Category,From,To,Purpose\n2026-12-02,7.5,Business,A,B,Test')
 pg.get_by_text('Parse & Import Trips',exact=False).click();print('IMPORT REVIEW',pg.locator('body').inner_text()[-400:],flush=True)
 pg.screenshot(path=str(P/'320-import-review.png'))
 pg.get_by_text('Add to Vault',exact=False).click();pg.get_by_text('View in My Trips',exact=False).click();assert pg.evaluate("JSON.parse(localStorage.getItem('mv_trips')).length")==2
 pg.get_by_role('button',name='More',exact=True).click();pg.get_by_text('Backup & transfer',exact=True).click()
 with pg.expect_download() as dl: pg.get_by_role('button',name='Download full backup').click()
 assert dl.value.suggested_filename.endswith('.json');pg.get_by_role('button',name='Done',exact=True).click()
 pg.evaluate("""()=>{
   const el=[...document.querySelectorAll('div')].find(e=>{const t=(e.textContent||'').replace(/\\s+/g,' ').trim();return t.startsWith('MileVault Pro v3')&&t.includes('Mileage records')&&t.length<120;});
   if(el)el.scrollIntoView({block:'center'});
 }""")
 for i in range(7):
  pg.evaluate("""()=>{
    const el=[...document.querySelectorAll('div')].find(e=>{const t=(e.textContent||'').replace(/\\s+/g,' ').trim();return t.startsWith('MileVault Pro v3')&&t.includes('Mileage records')&&t.length<120;});
    if(el)el.click();
  }""")
 pg.get_by_text('Run synthetic replay',exact=True).click();pg.screenshot(path=str(P/'320-developer-tools.png'));pg.get_by_role('button',name='Done',exact=True).click()
 pg.get_by_text('Benefits & referrals',exact=True).click();assert 'Exclusive Benefits' in pg.locator('body').inner_text()
 print('IMPORT SAVED, BACKUP, DEVELOPER REPLAY, BENEFITS; ERRORS',errs,flush=True);assert not errs
 b.close()
