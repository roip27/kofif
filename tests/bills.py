# תשלום חשבון דו־חודשי בפברואר: הבא באפריל, גם אם לוחצים פעמיים, וביטול מחזיר
import subprocess,time,datetime,json
from playwright.sync_api import sync_playwright as P
srv=subprocess.Popen(['python3','-m','http.server','8766'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
errs=[]
try:
  with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':360,'height':760},timezone_id='Asia/Jerusalem',locale='he',service_workers='block')
    c.route('**/js/config.js',lambda r:r.fulfill(content_type='text/javascript',body="export const VERSION='t';export const FIREBASE=null;export const GOOGLE_CLIENT=null;"))
    g=c.new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.clock.install(time=datetime.datetime.fromisoformat('2027-02-10T10:00:00+02:00'))
    tick=lambda:g.clock.run_for(60);fam=lambda:g.evaluate("JSON.parse(localStorage['kofif.v1']).fam.bills");a=lambda x:(g.locator(f'[data-a="{x}"]').first.click(),tick())
    g.goto('http://localhost:8766/');tick();g.fill('#fname','בדיקה');g.fill('#p0','אבא');a('create')
    g.evaluate("""()=>{const d=JSON.parse(localStorage['kofif.v1']);for(const x of d.fam.bills){if(x.name=='חשמל'){x.amount=2000;x.due='2027-08-01'}if(x.name=='מים'){x.amount=400;x.due='2027-02-01'}if(x.name=='ארנונה'){x.amount=12000;x.due='2029-02-01'}}localStorage['kofif.v1']=JSON.stringify(d)}""");g.reload();tick()
    assert 'חשבונות' in g.inner_text('main') and g.locator('[aria-label="שילמתי מים"]').count()==1;g.screenshot(path='/tmp/shots/b0.png',full_page=True)
    g.locator('[data-a=go][data-v=pots]').first.click();tick();g.locator('[data-a=go][data-v=bills]').first.click();tick();assert '2 מועדים נראים רחוק מדי' in g.inner_text('main');g.screenshot(path='/tmp/shots/b1.png',full_page=True)
    due=lambda n:next(x['due'] for x in fam() if x['name']==n)
    a('payany');g.screenshot(path='/tmp/shots/b2.png');g.click('#dlg .opt:has-text("חשמל")');tick();g.fill('#dlg [name=amount]','1850');g.screenshot(path='/tmp/shots/b3.png');g.click('#dlg [value=ok]');tick()
    assert due('חשמל')=='2027-04-01',due('חשמל')
    assert not g.locator('#dlg[open]').count() and 'שולם ב־10 בפברואר' in g.inner_text('main') and '1,850' in g.inner_text('.paidtop');g.clock.run_for(4000);g.wait_for_timeout(600);g.screenshot(path='/tmp/shots/b13.png',full_page=True)
    g.locator('[data-a=go][data-v=pots]').first.click();tick();g.locator('[data-a=go][data-v=bills]').first.click();tick();assert 'שולם ב־10 בפברואר' in g.inner_text('main')
    a('payany');g.click('#dlg .opt:has-text("חשמל")');tick();assert 'כבר נרשם' in g.inner_text('#dlg');g.screenshot(path='/tmp/shots/b4.png');g.click('#dlg [value=no]');tick()
    a('nodue');g.screenshot(path='/tmp/shots/b5.png');g.locator('#dlg select').first.select_option('2027-02-01');g.click('#dlg [value=save]');tick();assert due('ארנונה')=='2027-02-01' and 'רחוק מדי' not in g.inner_text('main')
    g.locator('[data-a=go][data-v=week]').first.click();tick();a('qadd') if g.locator('[data-a=qadd]').count() else g.locator('[data-v=quick]').first.click();tick();g.fill('#qtext','שילמתי מים 380');tick();g.screenshot(path='/tmp/shots/b6.png')
    g.locator('[data-a=save]').first.click();tick();assert due('מים')=='2027-04-01',due('מים')
    if g.locator('#dlg[open]').count(): g.click('#dlg [value=no]');tick()
    g.locator('[data-a=go][data-v=quick]').first.click();tick();g.fill('#qtext','');tick();g.screenshot(path='/tmp/shots/b7.png')
    g.locator('[data-a=go][data-v=budget]').first.click();tick();g.locator('[data-a=acc][data-v=home]').click();tick();g.screenshot(path='/tmp/shots/b8.png',full_page=True);assert 'שולם 1,850' in g.inner_text('main') and g.locator('[aria-label="שילמתי ארנונה"]').count()==1;g.locator('.pill.ok').first.click();tick();assert 'השוואה' in g.inner_text('main')
    g.locator('[data-a=go][data-v=pots]').first.click();tick();g.locator('[data-a=go][data-v=bills]').first.click();tick();g.screenshot(path='/tmp/shots/b1.png',full_page=True);a('payany');g.click('#dlg [value=no]');tick();g.screenshot(path='/tmp/shots/b9.png')
    g.click('.bmain:has-text("חשמל")');tick();pot=g.evaluate("Object.keys(JSON.parse(localStorage['kofif.v1']).txs).length");a('oldpay')
    for m,n in [('2026-02-01',2100),(None,1600),(None,1250),(None,1980),(None,2240),(None,1500)]:
        if m: g.select_option('#dlg [name=m]',m)
        g.fill('#dlg [name=amount]',str(n))
        if n==2100: g.screenshot(path='/tmp/shots/b10.png');g.click('#dlg [value=ok]');tick();a('oldpay')
        elif n==1500: g.click('#dlg [value=ok]');tick()
        else: g.click('#dlg [value=more]');tick()
    assert pot==g.evaluate("Object.keys(JSON.parse(localStorage['kofif.v1']).txs).length") and '250 ₪ פחות מהשנה שעברה' in g.inner_text('main'),g.inner_text('main')
    g.screenshot(path='/tmp/shots/b11.png',full_page=True);assert g.evaluate("document.documentElement.scrollWidth")<=360
    g.go_back();g.wait_for_timeout(200);tick();assert 'נשמר לבאים' in g.inner_text('main');g.screenshot(path='/tmp/shots/b12.png')
    g.locator('[data-a=go][data-v=week]').first.click();tick();g.screenshot(path='/tmp/shots/b14.png',full_page=True)
    w=g.evaluate("document.documentElement.scrollWidth");assert w<=360,w;assert not errs,errs;print('OK')
finally: srv.kill()
