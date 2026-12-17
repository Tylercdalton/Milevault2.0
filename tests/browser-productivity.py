import os,json,pathlib
from playwright.sync_api import sync_playwright
P=pathlib.Path('docs/qa'); P.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-gpu'])
 for width,height in [(320,640),(393,852),(1440,900)]:
  c=b.new_context(viewport={'width':width,'height':height},is_mobile=width<701,has_touch=width<701);pg=c.new_page();pg.set_default_timeout(6000)
  errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('dialog',lambda d:d.accept());pg.goto('http://localhost:8787')
  pg.evaluate("""()=>{localStorage.setItem('mv_user',JSON.stringify({name:'Beta Driver',email:'test@example.com',phone:'5550100',referralCode:'TEST'}));localStorage.setItem('mv_businesses',JSON.stringify({ACME:{full:'Acme',color:'#007AFF'}}));localStorage.setItem('mv_state',JSON.stringify({plan:'trial',trialEndsAt:Date.now()+100000000}));}""");pg.reload()
  pg.get_by_role('button',name='Routines & reminders',exact=False).click()
  pg.get_by_role('button',name='+ New routine').click()
  pg.get_by_label('Routine name').fill('Luverne round trip');pg.get_by_label('From',exact=True).fill('Auburn');pg.get_by_label('To',exact=True).fill('Luverne');pg.get_by_label('Miles',exact=True).fill('90.1')
  pg.get_by_label('Business entity').select_option('ACME');pg.get_by_label('Purpose').fill('Store visit');pg.get_by_role('button',name='Add return leg').click()
  pg.get_by_label('Repeats').select_option('monthly');pg.get_by_label('Start date').fill('2026-11-01');pg.get_by_label('Day of week').select_option('3');pg.get_by_label('Week of month').select_option('1')
  if width==393: pg.screenshot(path=str(P/'393-routine-edit.png'))
  pg.get_by_role('button',name='Save routine').click();pg.get_by_text('First Wednesday monthly',exact=False).wait_for()
  pg.get_by_role('button',name='Log routine',exact=True).click();
  if width==393: pg.screenshot(path=str(P/'393-routine-review.png'))
  pg.get_by_role('button',name='Edit trip details').click();pg.get_by_label('Miles',exact=True).last.fill('91.2')
  if width==393: pg.screenshot(path=str(P/'393-routine-details.png'))
  pg.get_by_role('button',name='Confirm & save 2 trips').click();pg.get_by_text('Trip saved.',exact=True).wait_for()
  assert pg.evaluate("JSON.parse(localStorage.getItem('mv_trips')).map(t=>t.miles)")==[90.1,91.2]
  pg.get_by_role('button',name='Calendar',exact=True).click()
  pg.locator('input[type=file]').set_input_files({'name':'test.ics','mimeType':'text/calendar','buffer':b'BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:test\nDTSTART:20261201T150000Z\nDTEND:20261201T160000Z\nSUMMARY:Store meeting\nLOCATION:Dadeville\nEND:VEVENT\nBEGIN:VEVENT\nUID:remote\nDTSTART:20261201T150000Z\nDTEND:20261201T160000Z\nSUMMARY:Zoom meeting\nLOCATION:Zoom\nEND:VEVENT\nEND:VCALENDAR'})
  pg.get_by_text('2 events read.',exact=False).wait_for();pg.get_by_role('button',name='Review suggestions',exact=False).click()
  assert 'Zoom meeting' not in pg.locator('body').inner_text()
  if width==393: pg.screenshot(path=str(P/'393-missed-trips.png'))
  pg.get_by_role('button',name='Payroll',exact=True).click();pg.get_by_label('Employer rate ($/mile)').fill('0.5');pg.locator('.prod-check input').first.check();pg.get_by_role('button',name='Record claim',exact=False).click();pg.get_by_text('prepared',exact=False).last.wait_for()
  assert pg.evaluate("JSON.parse(localStorage.getItem('mv_productivity_v1')).claims.length")==1
  pg.get_by_role('button',name='Done',exact=True).click();pg.reload();pg.get_by_role('button',name='Luverne round trip',exact=False).wait_for()
  pg.get_by_role('button',name='Luverne round trip',exact=False).click();pg.get_by_role('button',name='Cancel',exact=True).click()
  overflow=pg.evaluate('''()=>[...document.querySelectorAll('.prod-workflow button,.prod-workflow input,.prod-workflow select')].filter(e=>{let r=e.getBoundingClientRect();return r.width&&r.height&&(r.right>innerWidth+2||r.left< -2)}).map(e=>e.innerText)''');assert not overflow,overflow
  if width==1440: pg.screenshot(path=str(P/'1440-routines.png'))
  assert not errors,errors;print('PASS',width,flush=True);c.close()
 b.close()
