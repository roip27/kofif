# סיור: צילום כל המסכים עם נתונים של משפחה אמיתית, לבדיקת עומס
import subprocess,time,datetime,sys
from playwright.sync_api import sync_playwright as P
srv=subprocess.Popen(['python3','-m','http.server','8768'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
errs=[]
try:
  with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':844},timezone_id='Asia/Jerusalem',locale='he',service_workers='block')
    c.route('**/js/config.js',lambda r:r.fulfill(content_type='text/javascript',body="export const VERSION='t';export const FIREBASE=null;export const GOOGLE_CLIENT=null;"))
    g=c.new_page();g.set_default_timeout(6000);g.on('pageerror',lambda e:errs.append(str(e)));g.clock.install(time=datetime.datetime.fromisoformat('2027-01-05T10:00:00+02:00'))
    tick=lambda:g.clock.run_for(60);go=lambda v:(g.evaluate("v=>{const b=document.createElement('button');b.dataset.a='go';b.dataset.v=v;document.querySelector('main').append(b);b.click()}",v),tick())
    H={}
    def shot(n):
        g.clock.run_for(4000);g.wait_for_timeout(350);g.add_style_tag(content='.nav{position:static!important}') ;g.screenshot(path=f'/tmp/shots/t-{n}.png',full_page=True);H[n]=(g.evaluate("document.querySelector('main').scrollHeight"),len(g.inner_text('main').split()),g.evaluate("document.querySelectorAll('main button,main select,main input').length"))
    g.goto('http://localhost:8768/');tick();g.fill('#fname','בדיקה');g.fill('#p0','רועי')
    for n in ('מעיין','נגה'): g.locator('[data-a=addsetup]').click();tick();g.fill('#p'+('1' if n=='מעיין' else '2'),n)
    g.locator('[data-a=kind]').nth(2).click();tick()
    g.locator('[data-a=create]').click();tick()
    g.evaluate("""()=>{const d=JSON.parse(localStorage['kofif.v1']),f=d.fam;f.start='2027-01-01';f.incomes[0].amount=18000;f.incomes[1]&&(f.incomes[1].amount=12000);f.saving=10000;f.people[0].amount=700;f.people[1].amount=1200;f.shared.find(s=>s.id=='super').amount=600;f.shared.find(s=>s.id=='car').amount=350;f.shared.find(s=>s.id=='transit').amount=70;f.shared.push({id:'clean',name:'עוזרת בית',amount:120,roll:true});
      const B=(n,x)=>Object.assign(f.bills.find(b=>b.name==n),x);B('חשמל',{amount:2000,due:'2027-02-01'});B('מים',{amount:400,due:'2027-01-01'});B('ארנונה',{amount:12000,due:'2027-01-01'});B('גז',{amount:200,freq:3,due:'2027-03-01'});B('טיפולים',{amount:2000,due:'2027-06-01'});B('אגרת טסט',{amount:1809,due:'2028-02-01'});B('ביטוח חובה',{amount:1845,due:'2027-06-01'});B('מקיף או צד ג',{amount:3370,due:'2027-06-01'});B('חוגים',{amount:550});B('צהרון',{amount:750});B('גן ובית ספר',{amount:350,freq:12,due:'2027-09-01'});B('אינטרנט',{amount:100});B('טלוויזיה',{amount:270});B('נטפליקס',{amount:50});B('סלולר',{amount:30});B('ביטוח בריאות',{amount:650});
      f.bills.push({id:'apt',group:'ins',name:'ביטוח דירה',amount:1228,freq:12,due:'2028-01-01',hist:[{id:'ap',a:1200,d:'2027-01-02'}]});
      const T=(id,to,a,date,text,x={})=>d.txs[id]={id,kind:'out',to,amount:a,date,text,cat:text,by:'local',src:'text',ts:Date.parse(date),...x};d.txs={};T('ap','bills',1200,'2027-01-02','ביטוח דירה',{billId:'apt',eff:0,from:'bank',plan:1228});T('a','person:'+f.people[0].id,350,'2027-01-01','אוכל מוכן');T('b','shared:super',412,'2027-01-04','שופרסל');T('c','person:'+f.people[1].id,180,'2027-01-04','iHerb');T('e','person:'+f.people[0].id,18,'2027-01-05','ארומה');T('h','shared:car',250,'2027-01-04','פז');
      d.weeks={'2026-12-27':{start:'2026-12-27',net:300,own:{[f.people[0].id]:0,[f.people[1].id]:200},budgets:{home:326,[f.people[0].id]:200,[f.people[1].id]:343},carry:{}}};f.goals=[{id:'g1',name:'חופשת קיץ',target:12000,who:null,due:'2027-07-01'},{id:'g2',name:'אוזניות',target:600,who:f.people[0].id}];
      localStorage['kofif.v1']=JSON.stringify(d)}""");g.reload();tick();g.clock.run_for(700)
    if g.locator('#dlg[open]').count(): g.keyboard.press('Escape');tick()
    for s in ['week','quick','pots','bills','tidy','budget','split','family','history','ev','fix','inbox']: go(s);shot(s)
    go('week');g.locator('[data-a=person]').nth(1).click();tick();shot('person');go('week');g.locator('[data-a=person]').first.click();tick();shot('home');go('bills');g.click('.bmain:has-text("ביטוח דירה")');tick();shot('paybill')
    print(errs);[print(k,*v) for k,v in H.items()]
finally: srv.kill()
