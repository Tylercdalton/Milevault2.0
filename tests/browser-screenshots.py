#!/usr/bin/env python3
"""Mobile screenshots of Beta 3 screens after Stride import integration."""
from playwright.sync_api import sync_playwright
import os, re

OUT = os.environ.get('SHOT_DIR', '/opt/cursor/artifacts/beta3-screens')
os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get('CHROMIUM_PATH') or '/usr/bin/google-chrome'

SAMPLE = [
  {"id":"t1","date":"2026-12-10","from":"Dalton Pharmacy","to":"UAB Medicine","miles":18.4,"category":"Business","purpose":"Delivery","entity":"Dalton Pharmacy","notes":"AM run","createdAt":"2026-12-10T14:00:00.000Z"},
  {"id":"t2","date":"2026-12-12","from":"Home","to":"CVS","miles":4.2,"category":"Personal","purpose":"Errand","entity":"","notes":"","createdAt":"2026-12-12T16:00:00.000Z"},
  {"id":"t3","date":"2026-12-14","from":"Clinic","to":"Labcorp","miles":6.1,"category":"Medical","purpose":"Labs","entity":"","notes":"","createdAt":"2026-12-14T11:00:00.000Z"},
]

STRIDE_CSV = """Date,Distance,Job Category,Tax Deduction Value,Record Type,Notes
01/15/2026,12.3 mi,Delivery,$8.24,Automatic,Pharmacy run
01/16/2026,8.1 mi,Personal,$0.00,Manual,Weekend
"""

def shot(page, name):
  path = f'{OUT}/{name}.png'
  page.screenshot(path=path, full_page=False)
  print('saved', path)

with sync_playwright() as p:
  browser = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
  context = browser.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True, device_scale_factor=2)
  page = context.new_page()
  errors = []
  page.on('pageerror', lambda e: errors.append(str(e)))

  page.goto('http://127.0.0.1:8787/', wait_until='networkidle')
  page.wait_for_timeout(500)
  shot(page, '01-registration')

  page.evaluate("""(trips)=>{
    localStorage.setItem('mv_user', JSON.stringify({name:'Tyler Demo',email:'tyler@example.com',phone:'5550100',referralCode:'DEMO'}));
    localStorage.setItem('mv_owner','tyler@example.com');
    localStorage.setItem('mv_trips', JSON.stringify(trips));
    localStorage.setItem('mv_prefs', JSON.stringify({dark:false,hiddenCategories:[],defaultEntity:''}));
    localStorage.setItem('mv_state', JSON.stringify({screen:'home',plan:'pro',trialEndsAt:null,bonusMonths:0,proUntil:Date.now()+86400000*90}));
    localStorage.setItem('mv_usage', JSON.stringify({}));
    localStorage.setItem('mv_archive', JSON.stringify([]));
  }""", SAMPLE)
  page.reload(wait_until='networkidle')
  page.wait_for_timeout(700)
  shot(page, '02-home')

  page.get_by_role('button', name='Trips', exact=True).click()
  page.wait_for_timeout(400)
  shot(page, '03-trips')

  page.get_by_text('Import', exact=False).first.click()
  page.wait_for_timeout(500)
  shot(page, '04-import-stride')

  page.locator('textarea').fill(STRIDE_CSV)
  page.wait_for_timeout(200)
  page.get_by_role('button', name=re.compile(r'Import Stride|Parse')).click()
  page.wait_for_timeout(600)
  shot(page, '05-import-review')

  page.get_by_role('button', name=re.compile(r'Approve all')).click()
  page.wait_for_timeout(500)
  shot(page, '06-import-done')

  page.get_by_role('button', name=re.compile(r'View in My Trips')).click()
  page.wait_for_timeout(500)
  shot(page, '07-trips-after-import')

  # Open a trip detail
  page.locator('text=UAB').first.click()
  page.wait_for_timeout(500)
  shot(page, '08-trip-detail')
  page.go_back()
  page.wait_for_timeout(400)

  page.get_by_role('button', name='Reports', exact=True).click()
  page.wait_for_timeout(500)
  shot(page, '09-reports')

  page.get_by_role('button', name='More', exact=True).click()
  page.wait_for_timeout(400)
  shot(page, '10-settings')

  sw = page.get_by_role('switch', name='Dark Mode')
  if sw.count():
    sw.click()
    page.wait_for_timeout(300)
    shot(page, '11-settings-dark')

  page.get_by_role('button', name='Home', exact=True).click()
  page.wait_for_timeout(400)
  if page.get_by_text('Routines', exact=False).count() or page.get_by_text('Trip shortcuts', exact=False).count() or page.get_by_text('Productivity', exact=False).count():
    try:
      page.get_by_text(re.compile(r'Routines|Trip shortcuts|Productivity')).first.click(timeout=2000)
      page.wait_for_timeout(500)
      shot(page, '12-productivity')
      page.get_by_role('button', name='Done').click()
      page.wait_for_timeout(400)
    except Exception as e:
      print('productivity nav skip', e)

  # Center + add FAB in tab bar (empty label)
  page.evaluate("""()=>{
    const nav=document.querySelector('.mobile-nav');
    if(!nav)return;
    const btns=[...nav.querySelectorAll('button')];
    const add=btns.find(b=>!((b.textContent||'').trim()) || b.querySelector('svg'));
    // prefer middle button
    (btns[2]||add||btns.find(b=>/\\+/.test(b.innerHTML)))?.click();
  }""")
  page.wait_for_timeout(500)
  shot(page, '13-add-choice')

  if page.get_by_text('Log Manually', exact=False).count():
    page.get_by_text('Log Manually', exact=False).first.click()
    page.wait_for_timeout(500)
    shot(page, '14-manual-log')
    # cancel / back
    if page.get_by_role('button', name=re.compile(r'Cancel|Close|Back')).count():
      page.get_by_role('button', name=re.compile(r'Cancel|Close|Back')).first.click()
      page.wait_for_timeout(300)

  # Add choice again → GPS
  page.evaluate("""()=>{
    const nav=document.querySelector('.mobile-nav');
    if(!nav)return;
    const btns=[...nav.querySelectorAll('button')];
    (btns[2])?.click();
  }""")
  page.wait_for_timeout(400)
  if page.get_by_text('GPS Track', exact=False).count():
    page.get_by_text('GPS Track', exact=False).first.click()
    page.wait_for_timeout(800)
    shot(page, '15-gps-tracking')
    if page.get_by_role('button', name='Cancel').count():
      page.get_by_role('button', name='Cancel').click()
      page.wait_for_timeout(300)

  # Developer tools / GPS gap replay if reachable from settings
  page.get_by_role('button', name='More', exact=True).click()
  page.wait_for_timeout(300)
  # seven taps on version for admin is heavy; open developer if linked
  for label in ['Developer', 'Developer tools', 'Diagnostics']:
    if page.get_by_text(label, exact=False).count():
      page.get_by_text(label, exact=False).first.click()
      page.wait_for_timeout(500)
      shot(page, '16-developer-gps')
      break

  print('page_errors', errors)
  browser.close()
print('done', OUT)
