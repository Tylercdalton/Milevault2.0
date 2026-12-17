#!/usr/bin/env python3
"""Full UI audit screenshots for ChatGPT comparison export."""
from playwright.sync_api import sync_playwright
import os, re, json, time

OUT = os.environ.get('SHOT_DIR', '/opt/cursor/artifacts/chatgpt-audit')
DOCS = os.environ.get('DOCS_DIR', '/workspace/docs/qa/chatgpt-audit')
os.makedirs(OUT, exist_ok=True)
os.makedirs(DOCS, exist_ok=True)
CHROME = os.environ.get('CHROMIUM_PATH') or '/usr/bin/google-chrome'
BASE = os.environ.get('MV_URL', 'http://127.0.0.1:8787')
manifest = []

def shot(page, name, note=''):
  for d in (OUT, DOCS):
    path = f'{d}/{name}.png'
    page.screenshot(path=path, full_page=False)
  manifest.append({'file': f'{name}.png', 'note': note, 'title': page.title(), 'url': page.url})
  print('OK', name, note[:60] if note else '')

def seed_guest(page, with_trips=True):
  trips = []
  if with_trips:
    trips = [
      {"id":"a1","date":"2026-12-10","from":"Dalton Pharmacy","to":"UAB Medicine","miles":18.4,"category":"Business","purpose":"Delivery","entity":"Dalton Pharmacy","notes":"AM","createdAt":"2026-12-10T14:00:00.000Z"},
      {"id":"a2","date":"2026-12-12","from":"Home","to":"CVS","miles":4.2,"category":"Personal","purpose":"Errand","entity":"","notes":"","createdAt":"2026-12-12T16:00:00.000Z"},
      {"id":"a3","date":"2026-12-14","from":"Clinic","to":"Labcorp","miles":6.1,"category":"Medical","purpose":"Labs","entity":"","notes":"","createdAt":"2026-12-14T11:00:00.000Z"},
    ]
  page.evaluate("""(trips)=>{
    const keepUser=true;
    localStorage.removeItem('mv_active_route_v2');
    localStorage.removeItem('mv_active_route');
    localStorage.setItem('mv_user', JSON.stringify({name:'Audit Guest',email:'preview@local',phone:'0000000000',referralCode:'PREVIEW',preview:true}));
    localStorage.setItem('mv_owner','preview@local');
    localStorage.setItem('mv_trips', JSON.stringify(trips));
    localStorage.setItem('mv_prefs', JSON.stringify({dark:false,hiddenCategories:[],defaultBusiness:'',notifications:false,gpsAutoTrack:false,irsAutoCheck:true,aiSuggestions:true}));
    localStorage.setItem('mv_state', JSON.stringify({screen:'home',plan:'pro',trialEndsAt:null,bonusMonths:0,proUntil:Date.now()+86400000*90}));
    localStorage.setItem('mv_archive', JSON.stringify([{deletedAt:Date.now()-86400000,trip:{id:'old',date:'2026-11-01',from:'Home',to:'Store',miles:5.2,category:'Personal',purpose:'errand',entity:'',notes:''}}]));
    localStorage.setItem('mv_businesses', JSON.stringify({ACME:{full:'Acme Pharmacy LLC',color:'#007AFF',light:'#EBF4FF'}}));
    localStorage.setItem('mv_usage', JSON.stringify({}));
  }""", trips)

with sync_playwright() as p:
  browser = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
  context = browser.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True, device_scale_factor=2)
  context.grant_permissions(['geolocation'])
  context.set_geolocation({'latitude':32.6099,'longitude':-85.4808,'accuracy':5})
  page = context.new_page()
  errors = []
  page.on('pageerror', lambda e: errors.append(str(e)))
  page.on('dialog', lambda d: d.accept())
  page.set_default_timeout(12000)

  # --- Auth surfaces ---
  page.goto(BASE, wait_until='networkidle')
  page.evaluate('()=>localStorage.clear()')
  page.reload(wait_until='networkidle'); page.wait_for_timeout(500)
  shot(page, '01-welcome', 'Welcome / marketing gate')

  page.get_by_role('button', name=re.compile(r'Join Beta')).click(); page.wait_for_timeout(400)
  shot(page, '02-signup', 'Create Account + beta code')

  page.get_by_text('Back', exact=False).first.click(force=True); page.wait_for_timeout(300)
  page.get_by_role('button', name='Sign In').click(); page.wait_for_timeout(400)
  shot(page, '03-login', 'Sign in')

  # Fresh welcome for Preview guest (avoid Back-stack quirks)
  page.evaluate('()=>localStorage.clear()')
  page.goto(BASE, wait_until='networkidle'); page.wait_for_timeout(500)
  page.get_by_role('button', name=re.compile(r'Preview without account')).click(); page.wait_for_timeout(700)
  shot(page, '04-home-preview-guest', 'Home after Preview without account')

  # Re-seed richer data for rest of audit
  seed_guest(page, True)
  page.reload(wait_until='networkidle'); page.wait_for_timeout(600)
  shot(page, '05-home-with-trips', 'Home overview with sample trips')

  # Add sheet
  page.evaluate("""()=>{const btns=[...document.querySelectorAll('.mobile-nav button')];btns[2]?.click()}""")
  page.wait_for_timeout(400)
  shot(page, '06-add-choice', 'Log a Trip sheet (GPS / Manual)')
  page.get_by_text('Cancel', exact=True).click(force=True); page.wait_for_timeout(300)

  # Manual via home button (reliable)
  page.get_by_role('button', name='Home', exact=True).click(); page.wait_for_timeout(300)
  page.locator('button', has_text='Log Manually').first.click(force=True); page.wait_for_timeout(700)
  shot(page, '07-manual-route', 'Manual trip — Route step')
  page.locator('input[placeholder="Start location"]').fill('Auburn AL', force=True)
  page.locator('input[placeholder="End location"]').fill('Luverne AL', force=True)
  page.locator('input[placeholder="0.0"]').fill('90.1', force=True)
  page.get_by_role('button', name='Continue').click(force=True); page.wait_for_timeout(500)
  shot(page, '08-manual-details', 'Manual trip — Details step')
  try:
    page.locator('input[placeholder="e.g. Q2 inventory review with Dr. Patel"]').fill('Store visit', force=True)
    page.get_by_role('button', name=re.compile(r'Review')).click(force=True, timeout=3000); page.wait_for_timeout(400)
    shot(page, '09-manual-review', 'Manual trip — Review step')
  except Exception as e:
    print('review skip', e)
  page.evaluate("""()=>{localStorage.setItem('mv_state',JSON.stringify({screen:'home',plan:'pro',proUntil:Date.now()+9e12}));}""")
  seed_guest(page, True)
  page.reload(wait_until='networkidle'); page.wait_for_timeout(500)

  # GPS
  page.get_by_text('Start GPS trip', exact=False).first.click(force=True); page.wait_for_timeout(1200)
  shot(page, '10-gps-tracking', 'GPS tracking with accuracy/gaps')
  if page.get_by_role('button', name='Cancel').count():
    page.get_by_role('button', name='Cancel').click(force=True); page.wait_for_timeout(400)
  # Confirm discard if prompted
  page.evaluate("""()=>{const b=[...document.querySelectorAll('button')].find(x=>/Discard|Leave|OK|Yes/.test(x.textContent||''));b&&b.click()}""")
  page.wait_for_timeout(300)
  seed_guest(page, True)
  page.reload(wait_until='networkidle'); page.wait_for_timeout(500)

  # Trips
  page.get_by_role('button', name='Trips', exact=True).click(force=True); page.wait_for_timeout(400)
  shot(page, '11-trips-list', 'Trips list + category filters')

  page.get_by_text('Import', exact=False).first.click(); page.wait_for_timeout(500)
  shot(page, '12-import-stride', 'Import — Stride source selected')

  page.get_by_role('button', name='CSV / Sheets', exact=True).click(); page.wait_for_timeout(200)
  shot(page, '13-import-csv', 'Import — CSV / Sheets')

  page.get_by_role('button', name='Claude paste', exact=True).click(); page.wait_for_timeout(200)
  shot(page, '14-import-claude', 'Import — Claude paste')

  page.get_by_role('button', name='Stride', exact=True).click(); page.wait_for_timeout(200)
  page.locator('textarea').fill("""Date,Distance,Job Category,Record Type,Notes
01/15/2026,12.3 mi,Delivery,Automatic,Pharmacy run
01/16/2026,8.1 mi,Personal,Manual,Weekend
""")
  page.get_by_role('button', name=re.compile(r'Import Stride|Parse')).click(); page.wait_for_timeout(600)
  shot(page, '15-import-review', 'Import review / approve')

  if page.get_by_role('button', name=re.compile(r'Approve all')).count():
    page.get_by_role('button', name=re.compile(r'Approve all')).click(); page.wait_for_timeout(500)
    shot(page, '16-import-done', 'Import complete — saved')
    page.get_by_role('button', name=re.compile(r'View in My Trips')).click(); page.wait_for_timeout(500)
  shot(page, '17-trips-after-import', 'Trips after Stride import')

  # Trip detail
  page.locator('text=UAB').first.click(); page.wait_for_timeout(500)
  shot(page, '18-trip-detail', 'Trip detail')
  if page.get_by_text('Edit', exact=True).count():
    page.get_by_text('Edit', exact=True).first.click(); page.wait_for_timeout(400)
    shot(page, '19-trip-edit', 'Trip edit')
    page.evaluate("""()=>{const b=[...document.querySelectorAll('button')].find(x=>/Cancel|Close|Back/.test(x.textContent||''));b&&b.click()}""")
    page.wait_for_timeout(300)
  page.go_back(); page.wait_for_timeout(300)

  # Reports
  page.get_by_role('button', name='Reports', exact=True).click(); page.wait_for_timeout(500)
  shot(page, '20-reports', 'Reports / summaries')
  # scroll export area if present
  page.evaluate('()=>window.scrollTo(0, document.body.scrollHeight)')
  page.wait_for_timeout(300)
  shot(page, '21-reports-export', 'Reports lower / export area')

  # Settings
  page.get_by_role('button', name='More', exact=True).click(); page.wait_for_timeout(400)
  shot(page, '22-settings', 'Settings / More')

  sw = page.get_by_role('switch', name='Dark Mode')
  if sw.count():
    sw.click(); page.wait_for_timeout(300)
    shot(page, '23-settings-dark', 'Dark mode settings')

  # Archive
  page.evaluate("""()=>{const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').includes('deleted trips'));b&&b.click()}""")
  page.wait_for_timeout(500)
  shot(page, '24-archive', 'Archive restore/purge')
  page.evaluate("""()=>{const b=[...document.querySelectorAll('button')].find(x=>x.querySelector('svg')&&/x|close/i.test(x.getAttribute('aria-label')||'')||(x.textContent||'').trim()==='');}""")
  # close archive via X
  page.evaluate("""()=>{
    const z=[...document.querySelectorAll('div')].find(d=>d.style&&d.style.zIndex==='250');
    if(!z)return;
    const x=[...z.querySelectorAll('button')].find(b=>b.innerHTML.includes('svg')||(b.textContent||'').includes('×'));
    (x||[...z.querySelectorAll('button')][0])?.click();
  }""")
  page.wait_for_timeout(300)

  # Benefits
  if page.get_by_text('Benefits', exact=False).count():
    page.get_by_text('Benefits & referrals', exact=False).first.click(force=True); page.wait_for_timeout(500)
    shot(page, '25-benefits', 'Benefits & referrals')
    page.get_by_role('button', name='More', exact=True).click(); page.wait_for_timeout(300)

  # Backup
  if page.get_by_text('Backup', exact=False).count():
    page.get_by_text('Backup & transfer', exact=True).click(force=True); page.wait_for_timeout(500)
    shot(page, '26-backup', 'Backup & transfer')
    page.get_by_role('button', name='Done', exact=True).click(); page.wait_for_timeout(300)

  # Entities
  if page.get_by_text('Business Entities', exact=False).count():
    page.get_by_text('Business Entities', exact=False).first.click(force=True); page.wait_for_timeout(500)
    shot(page, '27-entities', 'Business entities')
    page.evaluate("""()=>{const b=[...document.querySelectorAll('button')].find(x=>/Done|Close|Back/.test(x.textContent||''));b&&b.click()}""")
    page.wait_for_timeout(300)

  # Productivity
  seed_guest(page, True)
  page.reload(wait_until='networkidle'); page.wait_for_timeout(600)
  page.get_by_text('Routines & reminders', exact=False).first.click(force=True); page.wait_for_timeout(600)
  shot(page, '28-productivity-routines', 'Productivity — Routines')

  for tab, name in [('Review','29-productivity-review'),('Calendar','30-productivity-calendar'),('Batch','31-productivity-batch'),('Payroll','32-productivity-payroll')]:
    if page.get_by_role('button', name=tab, exact=True).count():
      page.get_by_role('button', name=tab, exact=True).click(force=True); page.wait_for_timeout(400)
      shot(page, name, f'Productivity — {tab}')

  page.get_by_role('button', name='Routines', exact=True).click(force=True); page.wait_for_timeout(300)
  if page.get_by_role('button', name=re.compile(r'New routine')).count():
    page.get_by_role('button', name=re.compile(r'New routine')).click(force=True); page.wait_for_timeout(500)
    shot(page, '33-routine-edit', 'New routine editor')
    page.get_by_role('button', name=re.compile(r'Cancel')).click(force=True); page.wait_for_timeout(300)

  page.get_by_role('button', name='Done', exact=True).click(force=True); page.wait_for_timeout(300)

  # Developer tools
  seed_guest(page, True)
  page.reload(wait_until='networkidle'); page.wait_for_timeout(500)
  page.get_by_role('button', name='More', exact=True).click(force=True); page.wait_for_timeout(300)
  for i in range(7):
    page.evaluate("""()=>{
      const el=[...document.querySelectorAll('div')].find(e=>{const t=(e.textContent||'').replace(/\\s+/g,' ').trim();return t.startsWith('MileVault Pro v3')&&t.includes('Mileage records')&&t.length<120;});
      if(el){el.scrollIntoView({block:'center'});el.click();}
    }""")
    page.wait_for_timeout(120)
  page.wait_for_timeout(500)
  shot(page, '34-developer', 'Developer tools')
  if page.get_by_role('button', name='Run synthetic replay').count():
    page.get_by_role('button', name='Run synthetic replay').click(force=True); page.wait_for_timeout(500)
    shot(page, '35-gps-gap-replay', 'Synthetic GPS gap (no beeline)')

  # Desktop layout
  page.set_viewport_size({'width':1440,'height':900})
  seed_guest(page, True)
  page.reload(wait_until='networkidle'); page.wait_for_timeout(700)
  shot(page, '36-desktop-home', 'Desktop 1440 home')
  page.get_by_text('Trips', exact=False).first.click(force=True); page.wait_for_timeout(400)
  shot(page, '37-desktop-trips', 'Desktop trips')
  page.get_by_text('Reports', exact=False).first.click(force=True); page.wait_for_timeout(400)
  shot(page, '38-desktop-reports', 'Desktop reports')

  with open(f'{OUT}/manifest.json','w') as f: json.dump({'errors':errors,'shots':manifest,'capturedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}, f, indent=2)
  with open(f'{DOCS}/manifest.json','w') as f: json.dump({'errors':errors,'shots':manifest,'capturedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}, f, indent=2)
  print('TOTAL', len(manifest), 'errors', errors)
  browser.close()
