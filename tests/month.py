# חודש חנוק: ארנונה 12,000 בינואר. כיסוי, תשלומים, תיקון ומחיקה
import subprocess,time,datetime
from playwright.sync_api import sync_playwright as P
srv=subprocess.Popen(['python3','-m','http.server','8767'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
errs=[]
try:
  with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':360,'height':760},timezone_id='Asia/Jerusalem',locale='he',service_workers='block')
    c.route('**/js/config.js',lambda r:r.fulfill(content_type='text/javascript',body="export const VERSION='t';export const FIREBASE=null;export const GOOGLE_CLIENT=null;"))
    g=c.new_page();g.set_default_timeout(6000);g.on('pageerror',lambda e:errs.append(str(e)));g.clock.install(time=datetime.datetime.fromisoformat('2027-01-02T10:00:00+02:00'))
    tick=lambda:g.clock.run_for(60);D=lambda:g.evaluate("JSON.parse(localStorage['kofif.v1'])");a=lambda x:(g.locator(f'[data-a="{x}"]').first.click(),tick());go=lambda v:(g.evaluate("v=>{const b=document.createElement('button');b.dataset.a='go';b.dataset.v=v;document.querySelector('main').append(b);b.click()}",v),tick());T=lambda:g.inner_text('main')
    def shot(n): g.clock.run_for(4000);g.wait_for_timeout(500);g.screenshot(path=f'/tmp/shots/m{n}.png',full_page=True);w=g.evaluate("document.documentElement.scrollWidth");assert w<=360,(n,w)
    g.goto('http://localhost:8767/');tick();g.fill('#fname','בדיקה');g.fill('#p0','אבא');a('addsetup');g.fill('#p1','אמא');a('create')
    g.evaluate("""()=>{const d=JSON.parse(localStorage['kofif.v1']),f=d.fam;f.start='2027-01-01';f.incomes[0].amount=30000;f.saving=10000;f.people[0].amount=700;f.people[1].amount=1200;f.shared[0].amount=1140;const B=(n,x)=>Object.assign(f.bills.find(b=>b.name==n),x);B('חשמל',{amount:2000,due:'2027-02-01'});B('מים',{amount:400,due:'2027-01-01'});B('ארנונה',{amount:12000,due:'2027-01-01'});B('טיפולים',{amount:2000,due:'2027-06-01'});B('מקיף או צד ג',{amount:5000,due:'2027-06-01'});B('חוגים',{amount:1300});d.txs={};localStorage['kofif.v1']=JSON.stringify(d)}""");g.reload();tick();g.clock.run_for(500);g.reload();tick()
    if g.locator('#dlg[open]').count(): g.click('#dlg [value=no]')
    go('week');assert 'בינואר חסרים' in T(),T();shot(1);go('bills');shot(2);gap0=T();assert 'חסרים' in gap0
    # לא עכשיו: שום דבר לא נרשם, והתזכורת נעלמת לשבוע
    k0=D();go('tidy');a('sqlater');k1=D();assert k0==k1;assert 'השבוע שלנו' in T() and g.locator('.gapline').count()==1 and g.locator('.gapcard').count()==0,T();g.screenshot(path='/tmp/shots/m20.png',full_page=True);assert g.locator('.dotn').count()==1;assert not g.locator('[data-a=back]').count()
    g.set_viewport_size({'width':1280,'height':800})
    for v in ['budget','pots','family']: go(v);assert g.locator('[data-a=back]').is_visible(),v
    go('pots');go('bills');g.screenshot(path='/tmp/shots/m19.png');g.click('[data-a=back]');g.wait_for_timeout(200);tick();assert 'חשבונות ויעדים' in T();go('bills');g.click('.bmain >> nth=0');tick();g.click('[data-a=back]');g.wait_for_timeout(200);tick();assert 'נשמר לבאים' in T();g.click('[data-a=back]');g.wait_for_timeout(200);tick();assert 'חשבונות ויעדים' in T()
    g.evaluate("localStorage.removeItem('kofif.later')");g.set_viewport_size({'width':360,'height':760});assert not g.locator('[data-a=back]').is_visible();go('bills')
    go('tidy');assert '6,874' in T() and 'מומלץ' in T(),T();shot(3);g.click('.sqopt:has-text("בבנק")');tick();assert 'הבנק 9,617' in T();shot(4)
    g.click('.more summary');g.evaluate("()=>{const s=(k,v)=>{const e=document.querySelector(`[data-sq=${k}]`);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))};s('free',2743);s('people',1900);s('saving',9999)}");assert '20% פחות' not in T();g.evaluate("()=>{const e=document.querySelector('[data-sq=people]');e.value=1900;e.dispatchEvent(new Event('input',{bubbles:true}))}");g.screenshot(path='/tmp/shots/m18.png',full_page=True);assert '20% פחות' in T(),T();a('sqok')
    assert 'הכול מכוסה' in T() and 'מאיפה הכסף' in T(),T();shot(5);q=D()['fam']['squeeze']['2027-01'];assert q['people']==1900 and q['pct']==20 and q['from']=='2027-01-03',q
    # ביטול מחזיר
    a('unsq');assert 'חסרים' in T();assert not [t for t in D()['txs'].values() if t['id'].startswith('sq-')]
    # ארנונה ב־4 תשלומים, וסכום שונה מהמשוער
    go('bills');g.click('[aria-label="שילמתי ארנונה"]');tick();g.fill('#dlg [name=amount]','11600');g.select_option('#dlg [name=n]','4');assert '2,900' in g.inner_text('#per');assert g.is_checked('#dlg [value=bank]');g.screenshot(path='/tmp/shots/m6.png');g.click('#dlg .from label:has([value=pot])');g.click('#dlg [value=ok]');tick()
    L=lambda:sorted((t['date'],t['amount'],t['eff']) for t in D()['txs'].values() if t.get('inst'));due=lambda n:next(x['due'] for x in D()['fam']['bills'] if x['name']==n)
    assert [x[0] for x in L()]==['2027-01-02','2027-02-02','2027-03-02','2027-04-02'] and {x[1] for x in L()}=={2900} and due('ארנונה')=='2028-01-01';assert 'ירדו 1 מתוך 4' in T() and '400 ₪ פחות מהמתוכנן' in T(),T();shot(7)
    go('pots');go('bills');assert '4 תשלומים' in T();g.locator('.mbars button').nth(1).click();tick();assert 'תשלום 2 מתוך 4' in T() and 'בערך' in T();shot(8)
    # תיקון: סכום אחר ותשלום אחד
    go('pots');go('bills');(g.locator('.more summary').first.click() if not g.locator('.bmain:has-text("ארנונה")').first.is_visible() else 0);g.click('.bmain:has-text("ארנונה")');tick();a('edit');g.fill('#dlg [name=amount]','11000');g.select_option('#dlg [name=n]','1');g.screenshot(path='/tmp/shots/m9.png');g.click('#dlg [value=save]');tick()
    assert not L() and [t['amount'] for t in D()['txs'].values() if t.get('billId')]==[11000] and '11,000' in T(),T();a('edit');g.select_option('#dlg [name=n]','3');g.click('#dlg [value=save]');tick();assert len(L())==3
    # מחיקה: הכול חוזר
    a('edit');g.click('#dlg [value=del]');tick();assert 'הכסף חוזר לקופה' in g.inner_text('#dlg');g.click('#dlg [value=yes]');tick();assert not L() and not [t for t in D()['txs'].values() if t.get('billId')] and due('ארנונה')=='2027-01-01' and 'מחכה לתשלום' in T(),T();shot(10)
    # שולם מהבנק: הקופה לא זזה, ו"יצא בפועל" מראה את כל הסכום
    pot=lambda:sum(-(x.get('eff',x['amount'])) if x['kind']=='out' else x.get('bills',0) for x in D()['txs'].values() if x['kind']=='dep' or x.get('to')=='bills')
    p0=pot();go('pots');go('bills');g.click('[aria-label="שילמתי ארנונה"]');tick();g.click('#dlg .from label:has([value=bank])');g.click('#dlg [value=ok]');tick();assert pot()==p0 and 'מכסף שהיה בבנק' in T(),(p0,pot(),T());shot(14)
    wk=D()['fam']['bills'];g.click('.fold summary');g.click('.way >> nth=1');tick();assert next(x for x in D()['fam']['bills'] if x['name']=='ארנונה')['mode']=='due';shot(15);g.click('.way >> nth=0');tick()
    go('pots');go('bills');assert 'יצא בפועל' in T() and '12,000 ₪' in T() and 'עוד צפוי' in T() and 'הכול מכוסה' in T(),T();shot(16);g.locator('.mbars button').nth(2).click();tick();shot(17)
    go('pots');go('bills');(g.locator('.more summary').first.click() if not g.locator('.bmain:has-text("ארנונה")').first.is_visible() else 0);g.click('.bmain:has-text("ארנונה")');tick();a('edit');g.click('#dlg [value=del]');tick();g.click('#dlg [value=yes]');tick()
    # צמצום בשבוע הבא
    go('pots');go('bills');go('tidy');a('sqok');g.clock.set_system_time(datetime.datetime.fromisoformat('2027-01-03T10:00:00+02:00'));g.reload();tick();g.clock.run_for(600)
    if g.locator('#dlg[open]').count(): g.keyboard.press('Escape');tick()
    g.evaluate("""()=>{const d=JSON.parse(localStorage["kofif.v1"]),me=d.fam.people[0].id;[["שופרסל נהריה",312],["KSP",249],["iHerb",180],["AMAZON MKTP",95],["AliExpress",41],["ארומה",18],["מסעדה",210],["חנות צעצועים",75],["מחסני חשמל",390],["מכולת",33]].forEach(([n,a],i)=>{d.txs["k"+i]={id:"k"+i,kind:"out",to:"person:"+me,amount:a,date:"2027-01-03",text:n,cat:n,by:"local",ts:1e12+i,src:"text"}});localStorage["kofif.v1"]=JSON.stringify(d)}""");g.reload();tick();g.clock.run_for(600)
    if g.locator('#dlg[open]').count(): g.keyboard.press('Escape');tick()
    go('week');shot(11);go('history');shot(12);go('budget');g.locator('[data-v=quick]').first.click();tick();g.fill('#qtext','קפה בארומה 18');tick();shot(13);assert not errs,errs;print('OK')
finally: srv.kill()
