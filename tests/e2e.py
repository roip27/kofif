import sys,re
from playwright.sync_api import sync_playwright as P
import subprocess,time,datetime
ver=['test']
srv=subprocess.Popen(['python3','-m','http.server','8765'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
errs=[];shots='/tmp/shots/'
import os;os.makedirs(shots,exist_ok=True)
def over(g,n):
    o=g.evaluate("()=>{const w=innerWidth;return [document.documentElement.scrollWidth-w,[...document.querySelectorAll('#app *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>w+1||r.left<-1)&&!e.closest('svg')}).slice(0,3).map(e=>e.outerHTML.slice(0,90))]}")
    if o[0]>0 or o[1]: errs.append((n,o))
try:
  with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':844},timezone_id='Asia/Jerusalem',locale='he',service_workers='block');c.route('**/js/config.js',lambda r:r.fulfill(content_type='text/javascript',body=f"export const VERSION = '{ver[0]}';export const FIREBASE=null;export const GOOGLE_CLIENT=null;"));g=c.new_page()
    g.on('pageerror',lambda e:errs.append(('pageerror',str(e))));g.on('console',lambda m:errs.append(('console',m.text)) if m.type=='error' else None)
    g.clock.install(time=datetime.datetime.fromisoformat('2027-01-03T10:00:00+02:00'))
    snap=lambda n:(g.clock.run_for(4000),g.evaluate("()=>document.fonts.ready"),g.screenshot(path=shots+n+'.png',full_page=True),over(g,n))
    tick=lambda:g.clock.run_for(60)
    a=lambda act,v=None:(g.locator(f'[data-a="{act}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click(),tick())
    g.add_init_script("if(!localStorage['kofif.look'])localStorage['kofif.look']='\"classic\"'")
    g.goto('http://localhost:8765/?');tick();g.wait_for_selector('#fname')
    g.fill('#fname','כהן <b>');g.fill('#p0','אבא');a('addsetup');g.fill('#p1','אמא');a('addsetup');g.fill('#p2','הילדה');snap('01-start');a('create')
    assert 'משכורת אבא' in g.inner_text('main') and 'משכורת אמא' in g.inner_text('main') and 'משכורת הילדה' not in g.inner_text('main')
    a('incwhat','');snap('02a-incwhat');g.click('#dlg [value="is:קצבת ילדים"]');tick();assert g.locator('[data-c="incomes.2.name"]').input_value()=='קצבת ילדים'
    # שורה ישנה בלי שיוך
    g.evaluate("()=>{const k='kofif.v1',d=JSON.parse(localStorage[k]);d.fam.incomes=[{id:'old',name:'משכורת',amount:5}];localStorage[k]=JSON.stringify(d)}");g.reload();tick();a('go','budget');a('acc','inc');a('incwhat','old');g.locator('#dlg [value^="who:"]').nth(1).click();tick();assert 'משכורת אמא' in g.inner_text('main') and g.locator('[data-c="incomes.0.amount"]').input_value()=='5'
    a('incwhat','');g.locator('#dlg [value^="who:"]').first.click();tick();snap('02b-income');g.fill('[data-c="incomes.1.amount"]','0')
    a('incwhat','');g.locator('#dlg [value^="who:"]').first.click();tick();assert 'עבודה שנייה של אבא' in g.inner_text('main')
    a('incwhat','');g.click('#dlg [value=new]');tick();g.fill('#dlg [name=name]','סבתא');snap('02c-new');g.click('#dlg [value=parent]');tick();assert 'משכורת סבתא' in g.inner_text('main');snap('02d-income')
    a('incwhat','');snap('02e-who');g.click('#dlg [value=kids]');tick();snap('02f-kids');g.locator('#dlg [value^="who:"]').first.click();tick();assert 'משכורת הילדה' in g.inner_text('main');snap('02g-kid');a('editmode');g.click('[aria-label="מחיקת משכורת הילדה"]');tick();a('editmode');assert 'משכורת הילדה' not in g.inner_text('main')
    a('incwhat','');g.click('#dlg [value=alimony]');tick();snap('02p-alim');g.click('#dlg .opt >> nth=1');tick();assert 'מזונות של אמא' in g.inner_text('main')
    a('incwhat','');g.click('#dlg [value=alimony]');tick();g.click('#dlg .opt >> nth=0');tick();assert 'מזונות של אבא' in g.inner_text('main');a('incwhat','');snap('02o-inc');g.click('#dlg [value=no]');snap('02q-inc')
    a('editmode');g.click('[aria-label="מחיקת מזונות של אמא"]');tick();g.click('[aria-label="מחיקת מזונות של אבא"]');tick();a('editmode')
    a('acc','kids');a('addbill','kids');snap('02r-kids');g.click('#dlg [value^="i:1:מזונות"]');tick();g.click('#dlg .opt >> nth=0');tick();assert g.locator('input[value="מזונות, אבא"]').count()==1;snap('02s-kids')
    a('addbill','kids');assert g.locator('#dlg [value^="i:1:מזונות"]').count()==1;g.click('#dlg [value=no]');a('editmode');g.click('[aria-label="מחיקת מזונות, אבא"]');tick();a('editmode');a('acc','inc')
    a('go','family');assert g.locator('[aria-label="הסרת סבתא"]').count()==1;g.click('[aria-label="הסרת סבתא"]');g.click('#dlg [value=yes]');tick();a('go','budget');assert 'הכנסות' in g.inner_text('main') and g.locator('[data-c$=".amount"][data-c^=incomes]').count()==3 and 'סבתא' not in g.inner_text('main')
    g.fill('[data-c="incomes.0.amount"]','24000');a('acc','home');g.wait_for_selector('[data-c="bills.0.amount"]')
    for i,v in [(0,5200),(1,960),(2,320),(3,7440)]: g.fill(f'[data-c="bills.{i}.amount"]',str(v));g.keyboard.press('Enter');tick()
    g.select_option('[data-c="bills.1.due"]','2027-01-01');tick();assert g.locator('[data-c="bills.1.due"]').is_visible() and g.locator('[data-c="bills.1.due"]').input_value()=='2027-01-01';snap('02-budget')
    a('addbill','home');snap('02h-add');g.click('#dlg [value="i:1:ועד בית"]');tick();assert g.locator('input[value="ועד בית"]').count()==1;a('addbill','home');assert g.locator('#dlg [value="i:1:ועד בית"]').count()==0;g.fill('#dlg [name=name]','בריכה');g.keyboard.press('Enter');tick();assert g.locator('input[value="בריכה"]').count()==1
    a('go','pots');assert 'החודש' in g.inner_text('main');snap('02i-pots');a('go','budget')
    a('acc','car');assert g.locator('[data-a=carlist]').count()==0 and g.locator('input[value="ביטוח חובה"]').count()==1;snap('02j-car')
    g.fill('input[aria-label="ביטוח חובה"]','1500');g.keyboard.press('Enter');tick();snap('02k-onecar');g.fill('#f-car','מאזדה');g.keyboard.press('Enter');tick();assert g.locator('[data-a=car]').inner_text()=='מאזדה';a('addcar');g.fill('#dlg [name=name]','טויוטה');snap('02l-addcar');g.click('#dlg [value=ok]');tick()
    assert g.locator('input[aria-label="ביטוח חובה"]').count()==1 and g.input_value('input[aria-label="ביטוח חובה"]')=='';g.fill('input[aria-label="ביטוח חובה"]','1800');g.keyboard.press('Enter');tick();snap('02m-cars')
    i=g.locator('select[aria-label="החודש הבא של ביטוח חובה"]');i.select_option('2027-02-01');tick();assert '275 ₪' in g.inner_text('[data-v=car]');g.locator('[data-a=car]').first.click();tick();assert g.input_value('input[aria-label="ביטוח חובה"]')=='1,500' and i.input_value()==''
    a('go','pots');assert 'ביטוח חובה, טויוטה' in g.inner_text('main');a('go','budget');g.locator('[data-a=car]').nth(1).click();tick();a('editmode');snap('02n-caredit');a('rmcar');g.click('#dlg [value=yes]');tick();assert g.locator('[data-a=car]').count()==1 and g.input_value('input[aria-label="ביטוח חובה"]')=='1,500'
    g.evaluate("()=>{const k='kofif.v1',d=JSON.parse(localStorage[k]);d.carKeep=d.fam.bills;d.fam.bills=d.fam.bills.filter(b=>b.group!='car').concat({id:'oc',group:'ins',name:'ביטוח רכב',amount:3600,freq:12,due:'2027-05-10'});localStorage[k]=JSON.stringify(d)}");g.reload();tick();a('go','budget');a('acc','car');snap('02k-carold');a('carlist')
    cb=[x for x in g.evaluate("JSON.parse(localStorage['kofif.v1']).fam.bills") if x['group']=='car'];assert [(x['name'],x['amount'],x['due']) for x in cb]==[('ביטוח רכב',3600,'2027-05-10'),('טיפולים',0,''),('אגרת טסט',0,''),('ביטוח חובה',0,'')],cb
    g.evaluate("()=>{const k='kofif.v1',d=JSON.parse(localStorage[k]);d.fam.bills=d.fam.bills.filter(b=>b.group!='car');localStorage[k]=JSON.stringify(d)}");g.reload();tick();a('go','budget')
    a('acc','sav')
    for k,v in [('saving',3000),('potM.ev',600),('potM.fix',550)]: g.fill(f'[data-c="{k}"]',str(v));g.keyboard.press('Enter');tick()
    a('go','split')
    def setl(i,n): a('line',i);g.fill('#dlg [name=amount]',str(n));g.click('#dlg [value=save]');tick()
    setl('super',1150);setl('car',250)
    for k,v in [('people.0',500),('people.1',500),('people.2',100)]: g.fill(f'[data-c="{k}.amount"]',str(v));g.keyboard.press('Enter');tick()
    a('where');snap('03b-where');g.click('#dlg [value=no]');a('line','clean');g.fill('#dlg [name=rate]','60');g.fill('#dlg [name=hours]','3');snap('03d-clean');g.click('#dlg [value="0.75"]');tick();assert '135 ₪' in g.inner_text('.hlist');snap('03e-split')
    a('go','budget');a('acc','home');a('addbill','home');g.click('#dlg [value="i:12:פנסיה לעוזרת"]');tick();a('go','split');a('line','clean');g.click('#dlg [value=hours]');tick();g.clock.run_for(50);assert 'תעבור לכאן' not in g.inner_text('#dlg');g.click('#dlg [value="0.75"]');tick();a('go','budget');assert g.locator('input[value="פנסיה לעוזרת"]').count()==1;a('acc','home')
    a('go','quick');g.fill('#qtext','עוזרת 3 שעות');tick();assert '180 ₪' in g.inner_text('#result');snap('03f-quick');g.fill('#qtext','');a('go','budget');a('go','split');setl('clean',0)
    a('line','');g.fill('#dlg [name=name]','ספרים');g.fill('#dlg [name=amount]','20');g.click('#dlg [value=save]');tick();assert 'ספרים' in g.inner_text('.hlist');g.click('.hline:has-text("ספרים")');g.click('#dlg [value=rm]');tick();assert 'ספרים' not in g.inner_text('.hlist')
    snap('03-split');a('go','week');snap('04-week0')
    g.evaluate("()=>{window.SpeechRecognition=class{start(){window.R=this}stop(){this.onend()}abort(){}}}")
    a('go','quick');a('mic');snap('07a-wait');assert 'פותח את המיקרופון' in g.inner_text('#live');g.evaluate("R.onaudiostart()");assert 'מאזין' in g.inner_text('#live');snap('07b-on')
    res=lambda *t:g.evaluate("t=>R.onresult({results:t.map(x=>[{transcript:x}])})",list(t))
    g.evaluate("R.onspeechstart()");res('אמא','אמא קנתה');assert g.inner_text('.heard')=='אמא קנתה';res('אמא','אמא קנתה','אמא קנתה קפה ב-16 שקל');snap('07c-hear');n=g.evaluate("JSON.parse(localStorage['kofif.v1']).txs.length");g.evaluate("document.querySelector('[data-a=mic]').click()");tick();snap('07d-heard')
    N=lambda:g.evaluate("Object.values(JSON.parse(localStorage['kofif.v1']).txs).filter(t=>t.kind=='out').map(t=>t.to+' '+t.amount)");mo=g.evaluate("JSON.parse(localStorage['kofif.v1']).fam.people.map(p=>p.id)")
    Z=lambda:g.inner_text('#result')
    assert N()==[f'person:{mo[1]} 16'] and 'נשמר' in Z() and 'ירד מהתקציב של אמא' in Z() and 'אמא קנתה קפה ב-16 שקל' in g.inner_text('main'),(N(),Z())
    snap('07i-saved');a('fix');a('move','person:'+mo[0]);assert N()==[f'person:{mo[0]} 16'] and 'מהתקציב של אבא' in Z();a('fix');a('move','home');snap('07e-home');a('move','shared:health');assert N()==['shared:health 16'] and 'בריאות' in Z();a('undo');assert N()==[]
    def rec(x): a('mic');g.evaluate("t=>{R.onaudiostart();R.onresult({results:[[{transcript:t}]]});R.onend()}",x);tick()
    g.evaluate("()=>{const k='kofif.v1',d=JSON.parse(localStorage[k]);d.fam.learn={};localStorage[k]=JSON.stringify(d)}");g.reload();tick();g.evaluate("()=>{window.SpeechRecognition=class{start(){window.R=this}stop(){this.onend()}abort(){}}}")
    a('go','week');a('person',mo[1]);a('addfor');assert 'נרשם אצל אמא' in g.inner_text('main');rec('קפה 12');assert N()==[f'person:{mo[1]} 12'];snap('07g-for');a('undo')
    a('go','week');a('person','home');a('addfor');rec('קפה 12');assert N()==[] and g.locator('[data-a=save]').is_disabled();a('dest','shared:super');a('save');assert N()==['shared:super 12'];a('undo')
    a('go','quick');snap('07h-plus');a('forwho',mo[2]);snap('07j-kid');rec('גלידה 9');assert N()==[f'person:{mo[2]} 9'];a('undo');a('forwho',mo[2]);rec('קפה');assert N()==[] and 'כמה זה עלה' in Z();rec('שרוכים 14');assert N()==[f'person:{mo[0]} 14'];a('undo');g.evaluate("()=>{const k='kofif.v1',d=JSON.parse(localStorage[k]);d.fam.learn={};localStorage[k]=JSON.stringify(d)}");g.reload();tick();g.evaluate("()=>{window.SpeechRecognition=class{start(){window.R=this}stop(){this.onend()}abort(){}}}");a('go','quick')
    a('mic');g.evaluate("R.onerror({error:'no-speech'});R.onend()");tick();assert 'לא שמעתי כלום' in g.inner_text('main');snap('07f-miss');a('mic');a('go','week');a('go','quick');assert g.locator('#live').count()==0
    def say(t): a('go','quick');g.fill('#qtext',t);tick()
    B=lambda:g.evaluate("JSON.parse(localStorage['kofif.v1']).fam.bills.filter(b=>b.name=='חשמל').map(b=>[b.amount,(b.hist||[]).length,b.due])[0]");b0=B()
    say('חשמל 1100');a('save');tick();assert g.locator('#dlg[open]').count()==1;snap('09a-upd');assert 'הכסף הפנוי לשבוע ירד' in g.inner_text('#dlg');g.click('#dlg [value=ok]');tick();assert B()[:2]==[1100,1];a('undo');assert B()[1]==0
    say('חשמל 900');a('save');tick();g.click('#dlg [value=no]');assert B()[0]==1100;a('undo');g.evaluate("v=>{const k='kofif.v1',d=JSON.parse(localStorage[k]);d.fam.bills.find(b=>b.name=='חשמל').amount=v;localStorage[k]=JSON.stringify(d)}",b0[0]);g.reload();tick();assert B()[0]==b0[0] and B()[2]==b0[2]
    a('go','budget');a('acc','home');assert g.locator('[data-a=est]').count()==0;a('editmode');snap('09b-est');g.locator('[data-a=est]').nth(1).click();tick();assert g.locator('[data-a=est]').nth(1).inner_text()=='מדויק';g.locator('[data-a=est]').nth(1).click();tick();a('acc','home')
    g.evaluate("()=>{window.NN=[];window.Notification=class{constructor(t,o){NN.push(t+' | '+o.body)}static permission='default';static requestPermission(){Notification.permission='granted';return Promise.resolve('granted')}}}")
    a('go','week');assert 'התראות לטלפון הזה' in g.inner_text('main');snap('11a-ask');a('notify');g.wait_for_timeout(200);tick();NT=lambda:g.evaluate("NN");assert len(NT())==1,NT()
    def nx(x): say(x);a('save');g.wait_for_timeout(150)
    k1=g.evaluate("localStorage['kofif.v1']")
    nx('קפה 200');assert len(NT())==1;nx('קפה 60');assert '52%' in NT()[-1] and '240 ₪' in NT()[-1],NT();nx('קפה 10');assert len(NT())==2;nx('קפה 190');assert '92%' in NT()[-1] and len(NT())==3;nx('קפה 90');assert 'חרגת ב־50 ₪' in NT()[-1] and len(NT())==4,NT()
    ST=g.evaluate("caches.open('state').then(c=>c.match('kofif-week')).then(r=>r.json())");assert ST['me']==50 and ST['on'] and ST['end']=='2027-01-09',ST
    a('go','family');assert 'פועלות' in g.inner_text('main');a('notify');g.wait_for_timeout(50);assert 'כבויות' in g.inner_text('main')
    g.evaluate("v=>{localStorage['kofif.v1']=v;localStorage.removeItem('kofif.level')}",k1);g.reload();tick()
    say('קניתי קפה ב־16 שקל');snap('05-quick');a('save');snap('06-saved');assert 'נשארו 484 ₪ בתקציב של אבא' in g.inner_text('#result'),g.inner_text('#result')
    a('undo');a('go','week');assert '500 ₪' in g.inner_text('.grid2');say('קפה 545');g.keyboard.press('Enter');tick()
    say('סופר 412');snap('29a-hint');a('save');assert 'להעביר ל' in g.inner_text('#result') and N()[-1].startswith('person:') ;snap('29b-saved');g.click('#result [data-v="shared:super"]');tick();assert 'shared:super 412' in N();a('undo');say('סופר 412');a('save');assert 'shared:super 412' in N();say('תיקון מזגן 350');a('save');g.click('#result [data-v="fix"]');tick();assert '200 ₪ בקופה' in g.inner_text('#result')
    say('גרביים 30');assert 'לא בטוח של מי' in g.inner_text('#result');pid=g.evaluate("JSON.parse(localStorage['kofif.v1']).fam.people[2].id");a('dest','person:'+pid);a('save');say('גרביים 20');assert 'יורד מהתקציב של הילדה' in g.inner_text('#result')
    a('go','inbox');g.fill('#sms','בכרטיסך 1234 אושרה עסקה בסך 412.00 ש"ח בבית העסק שופרסל דיל בתאריך 03/01/2027\n\nחיוב 960 ש"ח לטובת חברת החשמל\n\nעסקה בסך 120 ש"ח בבית העסק גלגל"ץ סטור\n\nקוד אימות 5544 ש"ח');a('readsms');snap('07-inbox');assert g.locator('[data-a=iok]').count()==2 and g.locator('[data-a=same]').count()==1
    a('same','0');a('iok','0');a('iskip','0');a('go','pots');snap('08-pots');t=g.inner_text('main');assert '−' not in t
    d=g.evaluate("JSON.parse(localStorage['kofif.v1'])");assert d['fam']['bills'][1]['due']=='2027-03-01',d['fam']['bills'][1]
    BB=lambda:g.evaluate("JSON.parse(localStorage['kofif.v1']).fam.bills.map(b=>[b.name,b.amount,b.due,b.freq])");keep=g.evaluate("localStorage['kofif.v1']")
    a('nodue');snap('10a-nodue');g.locator('#dlg select').first.select_option(index=1);n0=sum(1 for b in BB() if b[2]);g.click('#dlg [value=save]');tick();assert sum(1 for b in BB() if b[2])==n0+1
    g.evaluate("()=>{const k='kofif.v1',d=JSON.parse(localStorage[k]);const x=d.fam.bills.find(b=>b.name=='ארנונה');x.amount=12000;x.freq=12;x.due='2027-01-01';localStorage[k]=JSON.stringify(d)}");g.reload();tick();a('go','pots');snap('10b-short');a('short');snap('10c-short');g.locator('#dlg [value^="two:"]').first.click();tick();g.clock.run_for(50);assert [b for b in BB() if b[0]=='ארנונה'][0][1:]==[2000,'2027-01-01',2],BB()
    if g.locator('#dlg[open]').count(): g.click('#dlg [value=add]');tick()
    assert 'יחסר כסף' not in g.inner_text('main');g.evaluate("v=>{localStorage['kofif.v1']=v}",keep);g.reload();tick();a('go','pots')
    a('goal','');g.wait_for_timeout(300);g.fill('#dlg [name=name]','טלסקופ');assert '🔭' in g.inner_html('#gpic');g.click('#dlg summary');g.fill('#psearch','פיל');snap('10d-pic');g.click('#dlg [data-pic="e:🐘"]');assert '🐘' in g.inner_html('#gpic');g.click('#dlg [value=no]')
    a('goal','');g.fill('#dlg [name=name]','חופשת קיץ');g.fill('#dlg [name=target]','1000');g.click('#dlg [value=save]');tick()
    k0=g.evaluate("localStorage['kofif.v1']");g.evaluate("()=>{const k='kofif.v1',d=JSON.parse(localStorage[k]);d.fam.start='2027-01-01';localStorage[k]=JSON.stringify(d)}");g.clock.set_system_time(datetime.datetime.fromisoformat('2027-01-01T18:00:00+02:00'));g.reload();tick();a('go','week');snap('09z-part');assert 'השבוע הראשון חלקי' in g.inner_text('main') and '3.1' in g.inner_text('.card.sky') and '143 ₪' in g.inner_text('.grid2'),g.inner_text('main')
    g.clock.set_system_time(datetime.datetime.fromisoformat('2027-01-03T12:00:00+02:00'));g.evaluate("v=>{localStorage['kofif.v1']=v}",k0);g.reload();tick()
    T0=g.evaluate("localStorage['kofif.v1']");a('go','family')
    assert g.locator('.acard').count() in (0,4)
    LK=g.evaluate("localStorage['kofif.look']");g.set_viewport_size({'width':390,'height':844});g.clock.set_system_time(datetime.datetime.fromisoformat('2027-01-03T12:00:00+02:00'));g.evaluate("v=>{const d=JSON.parse(v);for(const t of Object.values(d.txs))if(t.kind=='out')t.amount*=6;localStorage['kofif.v1']=JSON.stringify(d);localStorage['kofif.look']=JSON.stringify(`apes`)}",T0);g.reload();tick();assert 'חרגנו יחד' in g.inner_text('main') and g.locator('.tank svg.apehead').count()==1;snap('21e-over');g.evaluate("v=>{localStorage['kofif.look']=v}",LK)
    for nm,sh,word in (('free',300,'כסף פנוי'),('full',None,'הכול מוקצה'),('over',6000,'חריגה בתכנון')):
        g.evaluate("([v,sh])=>{const d=JSON.parse(v),f=d.fam;f.shared.forEach((x,i)=>x.amount=i?0:sh||0);f.people.forEach(x=>x.amount=200);if(sh===null){const inc=f.incomes.reduce((t,x)=>t+x.amount,0),bl=f.bills.reduce((t,b)=>t+b.amount/b.freq,0);f.shared[0].amount=Math.floor((inc-bl-f.saving-f.potM.ev-f.potM.fix)*12/52)-200*f.people.length}localStorage['kofif.v1']=JSON.stringify(d)}",[T0,sh]);g.reload();tick();assert ('הקציתם יותר' in g.inner_text('main'))==(nm=='over');snap(f'22-{nm}-week');a('go','budget');assert word in g.inner_text('#sumcard'),g.inner_text('#sumcard');snap(f'22-{nm}');a('go','split');snap(f'22-{nm}-split')
    g.evaluate("v=>{const d=JSON.parse(v);d.fam.events=[];delete d.fam.fixCap;d.fam.potM={ev:300,fix:400};localStorage['kofif.v1']=JSON.stringify(d)}",T0);g.reload();tick();a('go','pots');snap('23a-pots');a('go','ev');M=lambda:g.inner_text('main');FM=lambda:g.evaluate("JSON.parse(localStorage['kofif.v1']).fam");BL=lambda:g.evaluate("JSON.parse(localStorage['kofif.v1'])");assert 'עוד לא רשמתם' in M()
    def ev(n,m,s,y=False):
        a('event','');g.fill('#dlg [name=name]',n);g.select_option('#dlg [name=due]',m);g.fill('#dlg [name=amount]',str(s))
        if y:g.check('#dlg [name=yearly]')
        if n=='חתונה של דנה':snap('23b-new')
        g.click('#dlg [value=save]');tick()
    ev('חתונה של דנה','2027-03-01',2400);ev('יום הולדת לסבא','2027-01-01',200,True);assert 'חסרים' in M();snap('23c-ev');g.locator('[data-a=jarset]').click();tick();assert 'יש מספיק' in M(),M();snap('23d-ok')
    E=FM()['events'];a('evpay',E[1]['id']);g.fill('#dlg [name=amount]','250');g.click('#dlg [value=ok]');tick();assert FM()['events'][1]['due']=='2028-01-01';tx=[t for t in BL()['txs'].values() if t.get('evId')] if isinstance(BL()['txs'],dict) else [t for t in BL()['txs'] if t.get('evId')];assert len(tx)==1 and tx[0]['amount']==250
    a('go','week');a('go','history');a('edit',tx[0]['id']);g.click('#dlg [value=del]');tick();assert FM()['events'][1]['due']=='2027-01-01'
    a('go','quick');g.fill('#qtext','מתנה ליום הולדת 300');tick();g.locator('[data-a=save]').click();tick();g.click('#result [data-v=ev]');g.clock.run_for(400);tick();assert 'על איזה אירוע' in g.inner_text('#dlg');snap('23e-which');g.click('#dlg [value^="e:"]');tick();g.clock.run_for(400);assert FM()['events'][1]['due']=='2028-01-01'
    if g.locator('#dlg[open]').count():g.click('#dlg [value=no]')
    a('go','pots');a('go','fix');snap('23f-fix');a('fixcap','5000');snap('23g-cap');a('go','quick');g.fill('#qtext','תיקון מקרר 900');tick();g.locator('[data-a=save]').click();tick();g.click('#result [data-v=fix]');g.clock.run_for(400);tick();assert 'מאיפה מביאים' in g.inner_text('#dlg');snap('23h-cover');g.click('#dlg [value=wait]');tick();a('go','pots');a('go','fix');assert 'מאיפה מכסים' in M();snap('23i-neg')
    g.fill('[data-c="fixCap"]','300');g.keyboard.press('Tab');tick();g.evaluate("()=>{const d=JSON.parse(localStorage['kofif.v1']);d.txs=Array.isArray(d.txs)?d.txs.filter(t=>t.to!='fix'):Object.fromEntries(Object.entries(d.txs).filter(([,t])=>t.to!='fix'));localStorage['kofif.v1']=JSON.stringify(d)}");g.reload();tick();a('go','pots');assert 'הקופה מלאה' in M();a('go','fix');snap('23j-full')
    g.evaluate("async()=>{const S=await import('./js/store.js');S.D.arrived=[{id:'aa-1',key:'k',pid:S.D.me,amount:81.5,shop:'שופרסל דיל',date:'2027-01-03',sig:'aa'},{id:'bb-1',key:'k',pid:S.D.me,amount:64,shop:'זברה מסתורית',date:'2027-01-03',sig:'bb'},{id:'cc-1',key:'k',pid:S.D.me,amount:412,shop:'רמי לוי',date:'2027-01-03',sig:'cc'}];S.setMe(S.D.me)}");tick();g.wait_for_timeout(300);tick()
    TX=lambda:{t['id']:t for t in (BL()['txs'].values() if isinstance(BL()['txs'],dict) else BL()['txs'])};t=TX();assert t['sms-aa-1']['to'].startswith('person:') and t['sms-aa-1']['chk'] and t['sms-aa-1']['hint']=='shared:super' and t['sms-bb-1']['chk'] and 'sms-cc-1' not in t
    if g.locator('#dlg[open]').count():g.click('#dlg [value=no]')
    a('go','week');assert '3 חיובים מחכים' in M(),M();snap('25a-week');a('go','auto');assert 'זה לא נרשם כבר' in M();snap('25b-auto');g.click('[data-a=twinsame]');g.wait_for_timeout(200);tick();assert 'sms-cc-1' not in TX() and len([x for x in TX().values() if x.get('amount')==412])==1 and 'זה לא נרשם כבר' not in M()
    g.click('[data-v="sms-aa-1|shared:super"]');tick();assert TX()['sms-aa-1']['to']=='shared:super' and 'chk' not in TX()['sms-aa-1']
    g.click('[data-a=autodest][data-v="sms-bb-1|home"]');tick();snap('25c-home');g.click('[data-a=autodest][data-v="sms-bb-1|shared:super"]');tick();z=TX()['sms-bb-1'];assert z['to']=='shared:super' and 'chk' not in z and 'הכול מסודר' in M()
    g.evaluate("async()=>{const S=await import('./js/store.js');S.D.arrived=[{id:'bb-2',key:'k',pid:S.D.me,amount:33.3,shop:'זברה מסתורית',date:'2027-01-03',sig:'b2'}];S.setMe(S.D.me)}");tick();g.wait_for_timeout(300);tick();z=TX()['sms-bb-2'];assert z['to']=='shared:super' and 'chk' not in z;g.evaluate("location.hash='smsauto'");tick();assert 'נוסח ההודעות לא יוצא' in M();snap('25d-connect')
    a('go','family');g.evaluate("document.querySelector('details.more').open=true")
    with g.expect_download() as dl: a('backup');snap('27-backup');g.click('#dlg [value=save]')
    import json as J;dl.value.save_as('/tmp/bak.json');bk=J.load(open('/tmp/bak.json'));assert bk['app']=='kofif' and len(bk['txs'])==len(TX()) and 'owner' not in bk['fam'];n0=len(bk['txs']);tick()
    g.evaluate("()=>{const d=JSON.parse(localStorage['kofif.v1']),k=Object.keys(d.txs)[0];delete d.txs[k];d.txs.zz={id:'zz',kind:'out',to:'shared:super',amount:7,date:'2027-01-03',text:'z',cat:'z',by:'local'};d.fam.saving=77777;localStorage['kofif.v1']=JSON.stringify(d)}");g.reload();tick();a('go','family');g.evaluate("document.querySelector('details.more').open=true");a('backup');g.set_input_files('#bakfile','/tmp/bak.json');g.wait_for_timeout(200);g.clock.run_for(100);tick();assert 'לחזור לגיבוי' in g.inner_text('#dlg');snap('27b-restore')
    with g.expect_download(): g.click('#dlg [value=yes]')
    tick();assert set(TX())=={t['id'] for t in bk['txs']} and FM()['saving']==bk['fam']['saving'];open('/tmp/bad.json','w').write('{}');a('go','family');g.evaluate("document.querySelector('details.more').open=true");a('backup');g.set_input_files('#bakfile','/tmp/bad.json');g.wait_for_timeout(200);g.clock.run_for(100);tick();assert set(TX())=={t['id'] for t in bk['txs']} and g.locator('#dlg[open]').count()==0
    B4=g.evaluate("localStorage['kofif.v1']")
    a('go','quick');g.fill('#qtext','שטיח 3000 ב-10 תשלומים');tick();assert '10 תשלומים של 300' in g.inner_text('#result'),g.inner_text('#result');snap('28a-inst');g.locator('[data-a=save]').click();tick();I=[t for t in TX().values() if t.get('inst')];assert len(I)==10 and sum(t['amount'] for t in I)==3000,len(I);snap('28b-saved');a('undo');assert not [t for t in TX().values() if t.get('inst')]
    g.fill('#qtext','ספה 1200');tick();g.locator('[data-a=save]').click();tick();a('edit');g.select_option('#dlg [name=n]','4');g.click('#dlg [value=save]');tick();I=[t for t in TX().values() if t.get('inst')];assert len(I)==4 and {t['amount'] for t in I}=={300};a('go','week');a('person',I[0]['to'].split(':')[1] if I[0]['to'].startswith('person') else 'home');assert 'תשלומים שעוד יורדים' in M() and 'נשארו 3 תשלומים' in M();snap('28c-person')
    a('go','budget')
    if not g.locator('[data-c="incomes.0.day"]').count():a('acc','inc')
    g.select_option('[data-c="incomes.0.day"]','3');tick();snap('28d-day');a('go','week');assert 'נכנסה?' in M();snap('28e-ask');a('paid');base=FM()['incomes'][0]['amount'];g.fill('#dlg [name=amount]',str(base+700));g.click('#dlg [value=save]');tick();g.clock.run_for(50);assert '700 ₪ יותר' in g.inner_text('#dlg');snap('28f-more');f0=len(TX());g.click('#dlg [value=fund]');tick();assert len(TX())==f0+1 and 'נכנסה?' not in M() and FM()['paid']
    g.evaluate("()=>{const d=JSON.parse(localStorage['kofif.v1']);d.fam.paid={};localStorage['kofif.v1']=JSON.stringify(d)}");g.reload();tick();a('go','week');a('payno');assert 'נכנסה?' not in M();g.evaluate("localStorage.removeItem('kofif.payno')");g.reload();tick();a('go','week');a('paid');g.fill('#dlg [name=amount]',str(base-500));g.click('#dlg [value=save]');tick();g.clock.run_for(50);snap('28g-less');g.click('#dlg [value=base]');tick();assert FM()['incomes'][0]['amount']==base-500
    g.evaluate("v=>{const d=JSON.parse(v);for(const t of Object.values(d.txs))if(t.kind=='out')t.amount=5;localStorage['kofif.v1']=JSON.stringify(d)}",T0);g.clock.set_system_time(datetime.datetime.fromisoformat('2027-01-10T12:00:00+02:00'));g.reload();tick()
    for _ in range(3):
        if not g.locator('[data-a=doclose]').count():
            if g.locator('[data-a=close]').count():a('close')
        if g.locator('[data-a=doclose]').count():snap('28h-close');a('doclose');g.clock.run_for(300);tick()
        if g.locator('#dlg .party').count():break
    assert g.locator('#dlg .party').count();g.clock.run_for(600);snap('28i-party');g.click('#dlg [value=no]')
    g.clock.set_system_time(datetime.datetime.fromisoformat('2027-01-03T12:00:00+02:00'));g.evaluate("v=>{localStorage['kofif.v1']=v}",B4);g.reload();tick()
    g.set_viewport_size({'width':390,'height':844});g.clock.set_system_time(datetime.datetime.fromisoformat('2027-01-03T12:00:00+02:00'));g.evaluate("v=>{localStorage['kofif.v1']=v}",T0);g.reload();tick();a('go','family');a('look');assert g.locator('#dlg .lookopt').count()==2 and g.locator('#dlg [data-a]').count()==0;snap('26-apes');g.click('#dlg [value=apes]');tick();assert g.locator('.acard').count()==4 and g.locator('.rider').count()==0 and '988 ₪' in g.inner_text('.grid2') and 'חריגה 45 ₪' in g.inner_text('.grid2');snap('21-apes');g.locator('[data-a=person]').nth(2).click();tick();snap('21b-person');a('ape');snap('21c-pick');[g.click(f'#dlg [data-v="{x}"]') for x in ('t:3','f:7','c:5','g:8','m:1')];snap('30a-build');assert g.locator('#dlg .apeshow .m1').count()==1;g.click('#dlg [value=save]');tick();AV=[v for v in g.evaluate("Object.values(JSON.parse(localStorage['kofif.v1']).fam.av)")];assert AV==[{'t':3,'f':7,'g':8,'m':1,'c':5}],AV;snap('30b-person');a('go','family');snap('30c-family')
    K1=g.evaluate("localStorage['kofif.v1']");g.evaluate("async()=>{const S=await import('./js/store.js'),p=S.D.fam.people;S.D.me=p[0].id;S.D.fam.links={u1:p[0].id,u2:p[1].id};S.D.fam.roles={u1:'parent',u2:'parent'};S.D.fam.owner='u1';S.D.fam.members=['u1','u2'];S.D.user={uid:'u1'};S.D.mode='cloud';S.D.fam.goals=[{id:'g1',name:'טיול',target:900,who:null},{id:'g2',name:'שעון',target:500,who:p[0].id},{id:'g3',name:'תיק',target:400,who:p[1].id},{id:'g4',name:'אופניים',target:300,who:p[2].id}]}");a('go','pots');PP=g.evaluate("async()=>(await import('./js/store.js')).D.fam.people.map(p=>p.id)")
    for t,can in (('fund',1),(PP[0],1),(PP[1],0),(PP[2],1)):
        g.click(f'[data-a=gtab][data-v="{t}"]');tick();assert (g.locator('#app [data-a=goal]').count()>0)==bool(can) and (g.locator('#app [data-a=bought]').count()>0)==bool(can),t
        if not can: assert 'משנה את היעדים האלה' in M();snap('30d-others')
    g.click('[data-a=gtab][data-v="fund"]');a('goal','');assert [o for o in g.locator('#dlg [name=who] option').evaluate_all('l=>l.map(x=>x.value)')]==['',PP[0],PP[2]];g.click('#dlg [value=no]');a('go','family');assert g.locator('[data-a=ape]').count()==2;g.evaluate("v=>{localStorage['kofif.v1']=v}",K1);g.reload();tick()
    a('go','family')
    for W in (320,1280): g.set_viewport_size({'width':W,'height':800});a('go','week');snap(f'21d-{W}')
    a('go','family');a('look');assert g.locator('#dlg .lookopt').count()==2 and g.locator('#dlg [data-a]').count()==0;snap('26-classic');g.click('#dlg [value=classic]');tick();g.wait_for_function("!document.querySelector('#dlg .looks')");assert g.locator('#app .mini').count()==4;g.set_viewport_size({'width':1280,'height':800});a('go','family');a('look');snap('26-wide');g.click('#dlg [value=no]');g.set_viewport_size({'width':320,'height':640});a('go','family');a('look');snap('26-x320');g.click('#dlg [value=no]');g.set_viewport_size({'width':390,'height':844});a('go','week')
    a('go','week');snap('09-week');assert 'חלקי' not in g.inner_text('main');assert 'חריגה של' in g.inner_text('main') and '45 ₪' in g.inner_text('.grid2')
    a('person','home');snap('10-person');a('go','week');a('go','history');snap('11-history');g.locator('[data-a=edit]').first.click();snap('12-edit');g.click('#dlg [value=no]')
    g.clock.set_system_time(datetime.datetime.fromisoformat('2027-01-10T09:00:00+02:00'));g.clock.run_for(61000);a('go','week');snap('13-late')
    KK=g.evaluate("localStorage['kofif.v1']");PP=g.evaluate("JSON.parse(localStorage['kofif.v1']).fam.people.map(p=>p.id)")
    g.evaluate("id=>{const k='kofif.v1',d=JSON.parse(localStorage[k]);d.fam.goals.push({id:'gg',name:'גיטרה',target:900,who:id},{id:'hh',name:'נעליים',target:300,who:id});d.txs.z1={id:'z1',kind:'in',to:'fund:'+id,amount:50,date:'2027-01-05',al:{gg:30,hh:20},by:'local'};if(Array.isArray(d.txs))throw 1;localStorage[k]=JSON.stringify(d)}",PP[0]);g.reload();tick();assert 'איך היה השבוע' in g.inner_text('main');assert g.locator('[data-a=doclose]').is_disabled();snap('14a-ask')
    a('cover',PP[0]+'|gg');assert 'את השאר, 15 ₪, נוריד מהשבוע הבא' in g.inner_text('main') and g.locator('[data-a=doclose]').is_enabled();snap('14b-pick');a('doclose');WW=g.evaluate("JSON.parse(localStorage['kofif.v1']).weeks['2027-01-03']");assert WW['carry']=={PP[0]:15} and WW['own'][PP[0]]==-30 and WW['al']['gg']==-30,WW
    a('go','pots');a('gtab',PP[0]);assert '0 ₪ מתוך 900 ₪' in g.inner_text('main') and '20 ₪ מתוך 300 ₪' in g.inner_text('main');g.evaluate("v=>{localStorage['kofif.v1']=v}",KK);g.reload();tick()
    assert 'יורד מהשבוע הבא' in g.inner_text('main') and g.locator('[data-a=doclose]').is_enabled();snap('14-close');net=g.inner_text('.card.sun').replace('\n',' ');a('doclose');assert '455 ₪' in g.inner_text('.grid2'),g.inner_text('.grid2');print('net',net)
    a('go','pots');snap('15-pots2');P2=g.evaluate("JSON.parse(localStorage['kofif.v1']).fam.people.map(p=>p.id)");a('gtab',P2[1]);assert 'היעדים של אמא' in g.inner_text('main');a('goal','');assert g.input_value('#dlg [name=who]')==P2[1];g.fill('#dlg [name=name]','אוזניות');g.fill('#dlg [name=target]','600');g.click('#dlg [value=save]');tick();assert 'אוזניות' in g.inner_text('main') and 'חופשת קיץ' not in g.inner_text('main')
    G=lambda:{x['name']:x.get('pct') for x in g.evaluate("JSON.parse(localStorage['kofif.v1']).fam.goals")}
    g.evaluate("document.querySelectorAll('details[data-adv]').forEach(d=>d.open=true)");g.evaluate("()=>{const e=document.querySelector('[data-share]');e.value=25;for(const k of ['input','change'])e.dispatchEvent(new Event(k,{bubbles:true}))}");tick();assert '75 לאמא, 25 למשפחה' in g.inner_text('main')
    a('allot');assert '500 ₪ מתוך 600 ₪' in g.inner_text('main');a('goal','');g.fill('#dlg [name=name]','ספרים');g.fill('#dlg [name=target]','300');g.select_option('#dlg [name=due]','2027-03-01');g.click('#dlg [value=save]');tick();g.clock.run_for(50);assert 'כמה הולך לכל יעד' in g.inner_text('#dlg');snap('15d-split')
    g.evaluate("()=>{const e=document.querySelector('#dlg [data-i=\"1\"]');e.value=80;e.dispatchEvent(new Event('input',{bubbles:true}))}");assert g.inner_text('#dlg [data-n="0"]')=='20%';snap('15e-man');g.click('#dlg [value=save]');tick();assert G()['ספרים']==80 and G()['אוזניות']==20 and '500 ₪ מתוך 600 ₪' in g.inner_text('main')
    a('pot','fund:'+P2[1]);g.fill('#dlg [name=amount]','100');g.click('#dlg [value=add]');tick();assert '520 ₪ מתוך 600 ₪' in g.inner_text('main') and '80 ₪ מתוך 300 ₪' in g.inner_text('main')
    a('goal','');g.fill('#dlg [name=name]','אופניים');g.fill('#dlg [name=target]','900');g.click('#dlg [value=save]');tick();g.clock.run_for(50);g.click('#dlg [value=no]');assert G()=={'חופשת קיץ':None,'אוזניות':20,'ספרים':80,'אופניים':0},G();g.locator('[data-a=goal]').nth(2).click();g.click('#dlg [value=del]');tick()
    g.evaluate("document.querySelectorAll('details[data-adv]').forEach(d=>d.open=true)");a('gsplit');g.check('#dlg [name=all]');g.click('#dlg [data-p=near]');g.click('#dlg [value=save]');tick();assert '300 ₪ מתוך 300 ₪' in g.inner_text('main') and '300 ₪ מתוך 600 ₪' in g.inner_text('main'),g.inner_text('main')
    snap('15b-own');a('give',P2[1]);g.fill('#dlg [name=amount]','50');g.click('#dlg [value=ok]');tick();a('bought');g.fill('#dlg [name=amount]','100');g.click('#dlg [value=all]');tick();assert 'אוזניות' not in g.inner_text('main')
    g.clock.run_for(900);g.wait_for_timeout(150)
    if g.locator('#dlg[open] .party').count(): g.locator('#dlg button').last.click();tick()
    a('goal','');g.fill('#dlg [name=name]','כיסוי מינוס');assert 'כיסוי מינוס או חוב' in g.inner_text('#dlg [name=kind] option >> nth=0');g.fill('#dlg [name=target]','2000');g.click('#dlg [value=save]');tick();g.clock.run_for(50)
    if g.locator('#dlg[open]').count(): g.click('#dlg [value=save]');tick()
    GG=lambda n:[(x['target'],x.get('paid'),x.get('done')) for x in g.evaluate("JSON.parse(localStorage['kofif.v1']).fam.goals") if x['name']==n][0]
    L=g.locator('.goal:has-text("כיסוי מינוס")');assert L.locator('[data-a=bought]').inner_text()=='כיסינו';L.locator('[data-a=bought]').click();snap('15f-debt');g.fill('#dlg [name=amount]','150');g.click('#dlg [value=part]');tick();assert GG('כיסוי מינוס')==(1850,150,None) and 'כבר כוסו 150 ₪' in g.inner_text('main');L.scroll_into_view_if_needed();snap('15g-debt')
    a('go','history') if g.locator('[data-v=history]').count() else (a('go','week'),a('go','history'));g.locator('[data-a=edit]:has-text("כיסוי מינוס")').first.click();g.click('#dlg [value=del]');tick();assert GG('כיסוי מינוס')[:2]==(2000,0);a('go','pots');a('gtab',P2[1]);a('gtab','fund');assert 'חופשת קיץ' in g.inner_text('main') and 'אמא (25%)' in g.inner_text('main');snap('15c-fam');a('go','family');snap('16-family');assert 'כהן <b>' in g.inner_text('h1')
    # עריכה בשבוע סגור נחסמת
    a('go','history') if g.locator('[data-v=history]').count() else (a('go','week'),a('go','history'));g.locator('[data-a=edit]').last.click();assert 'נסגר' in g.inner_text('#dlg');g.click('#dlg [value=no]')
    g.reload();tick();g.wait_for_selector('.gauge')
    a('go','week');g.locator('[data-a=person]').nth(1).click();tick();snap('08a-person');a('pbudget');g.fill('#dlg [name=amount]','510');snap('08b-pb');g.click('#dlg [value=save]');tick();assert '510 ₪ בכל שבוע' in g.inner_text('main');a('pbudget');g.fill('#dlg [name=amount]','500');g.click('#dlg [value=save]');tick();a('go','budget');snap('08c-budget')
    a('go','week');a('person','home');snap('05a-home');assert g.inner_text('.hlist').count('תחבורה ציבורית')==1 and 'תחב״צ' not in g.inner_text('main');a('line','transit');snap('05c-line');g.fill('#dlg [name=amount]','60');g.check('#dlg [name=roll]');g.click('#dlg [value=save]');tick();snap('05d-home')
    a('line','transit');assert g.input_value('#dlg [name=amount]')=='60' and g.is_checked('#dlg [name=roll]');g.fill('#dlg [name=amount]','');g.click('#dlg [value=save]');tick()
    a('go','quick');g.fill('#qtext','קפה');ver[0]='next';g.clock.run_for(130000);assert g.input_value('#qtext')=='קפה' # לא באמצע הקלדה
    g.fill('#qtext','');a('go','budget');g.clock.run_for(6000);g.wait_for_timeout(800);tick();g.wait_for_selector('main');assert 'לאן הולך' in g.inner_text('h1');a('go','family');assert 'קופיף next' in g.inner_text('main'),g.inner_text('main')[-80:]
    g.reload();tick();g.wait_for_selector('main');H=lambda:g.inner_text('h1');back=lambda:(g.evaluate("history.back()"),g.wait_for_timeout(120),tick())
    a('go','week');g.wait_for_timeout(150);tick()
    h0=H();a('go','pots');a('go','budget');a('go','split');assert 'התקציב השבועי' in H();back();assert 'לאן הולך' in H();back();assert 'הקופות' in H();a('goal','');assert g.locator('#dlg[open]').count();back();assert g.locator('#dlg[open]').count()==0 and 'הקופות' in H();a('gtab',PP[1]);a('go','family');back();assert g.locator(f'[data-a=gtab][data-v="{PP[1]}"]').get_attribute('aria-pressed')=='true'
    a('go','week');g.wait_for_timeout(150);back()
    assert 'לצאת מקופיף' in g.inner_text('#dlg'),H();snap('12-exit');g.click('#dlg [value=no]');g.wait_for_timeout(120);tick();assert g.locator('#dlg[open]').count()==0;h1=H();a('go','pots');back();assert H()==h1;back();assert 'לצאת מקופיף' in g.inner_text('#dlg');g.click('#dlg [value=no]');g.wait_for_timeout(120);tick();a('go','week')
    for w,h in [(320,640),(1280,800)]:
        g.set_viewport_size({'width':w,'height':h})
        for s in ['week','pots','quick','budget','family']: a('go',s);snap(f'z{w}-{s}')
        a('go','budget');a('acc','home');snap(f'z{w}-bud2');a('go','split');snap(f'z{w}-split')
    b.close()
finally: srv.kill()
print('ERRORS',*errs,sep='\n') if errs else print('OK')
