# דמויות: בחירה לכל אחד, במשפחה ובשבוע, וזיכרון של שתי הבחירות
import subprocess,time,datetime
from playwright.sync_api import sync_playwright as P
srv=subprocess.Popen(['python3','-m','http.server','8770'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
errs=[]
try:
  with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':844},timezone_id='Asia/Jerusalem',locale='he',service_workers='block')
    c.route('**/js/config.js',lambda r:r.fulfill(content_type='text/javascript',body="export const VERSION='t';export const FIREBASE=null;export const GOOGLE_CLIENT=null;"))
    g=c.new_page();g.set_default_timeout(6000);g.on('pageerror',lambda e:errs.append(str(e)));g.clock.install(time=datetime.datetime.fromisoformat('2027-01-05T10:00:00+02:00'))
    tick=lambda:g.clock.run_for(60);D=lambda:g.evaluate("JSON.parse(localStorage['kofif.v1']).fam.av||{}");go=lambda v:(g.locator(f'.nav [data-v={v}]').click(),tick())
    def shot(n): g.clock.run_for(4000);g.wait_for_timeout(300);g.screenshot(path=f'/tmp/shots/f{n}.png',full_page=True)
    av=lambda v:(g.click(f'#dlg [data-v="{v}"]'),tick())
    g.goto('http://localhost:8770/');tick();g.fill('#fname','בדיקה');g.fill('#p0','רועי')
    for i,n in ((1,'מעיין'),(2,'נגה')): g.click('[data-a=addsetup]');tick();g.fill(f'#p{i}',n)
    g.click('[data-a=create]');tick()
    g.evaluate("""()=>{const d=JSON.parse(localStorage['kofif.v1']),f=d.fam,P=f.people.map(p=>p.id);f.start='2027-01-03';f.incomes[0].amount=30000;[700,1200,100].forEach((n,i)=>f.people[i].amount=n);f.shared[0].amount=1000;const T=(i,to,a)=>d.txs[i]={id:i,kind:'out',to,amount:a,date:'2027-01-04',text:'בדיקה',cat:'x',by:'local',src:'text',ts:1};d.txs={};T('a','person:'+P[0],260);T('b','person:'+P[1],1300);T('c','shared:super',350);localStorage['kofif.v1']=JSON.stringify(d)}""");g.reload();tick();g.clock.run_for(600)
    go('family');g.locator('.myape').nth(0).click();tick();av('t:0');av('f:3');av('g:5');g.click('#dlg [value=save]');tick();pid=list(D())[0];ape=D()[pid];assert ape['f']==3
    g.click('[data-a=look]');tick();g.click('#dlg [value=classic]');tick();g.clock.run_for(300);go('family');shot(1)
    g.locator('.myape').nth(0).click();tick();assert 'הדמות של רועי' in g.inner_text('#dlg');av('s:6');av('c:3');av('k:2');av('g:5');av('m:2');g.clock.run_for(300);g.screenshot(path='/tmp/shots/f2.png');g.click('#dlg [value=save]');tick();a=D()[pid];assert a['f']==3 and a['fig']['s']==6 and a['fig']['k']==2,a
    for i,(s,c_,k) in ((1,(5,5,1)),(2,(9,2,3))): g.locator('.myape').nth(i).click();tick();av(f's:{s}');av(f'c:{c_}');av(f'k:{k}');g.click('#dlg [value=save]');tick()
    shot(3);go('week');shot(4);go('pots');shot(5)
    # חזרה לקופים: הקוף שנבחר נשאר. ושוב לדמויות: גם הן
    go('family');g.click('[data-a=look]');tick();g.screenshot(path='/tmp/shots/f6.png');g.click('#dlg [value=apes]');tick();g.clock.run_for(300);go('family');g.locator('.myape').nth(0).click();tick();assert g.get_attribute('#dlg [data-v="f:3"]','aria-pressed')=='true' and g.get_attribute('#dlg [data-v="g:5"]','aria-pressed')=='true';g.click('#dlg [value=save]');tick();assert D()[pid]['fig']['s']==6
    go('pots');shot(7);go('family');g.click('[data-a=look]');tick();g.click('#dlg [value=classic]');tick();g.clock.run_for(300);go('family');g.locator('.myape').nth(0).click();tick();assert g.get_attribute('#dlg [data-v="s:6"]','aria-pressed')=='true';assert not errs,errs;print('OK')
    # כל הצורות, לבדיקת עין
    g.evaluate("""async()=>{const F=await import('./js/figs.js'),C=['#ff9b85','#5ccbae','#b9a2f5','#f5c451','#8fc1ff','#f4a6c6'];document.body.innerHTML='<div style="display:grid;grid-template-columns:repeat(6,160px);gap:6px;background:#fff">'+F.FSHAPES.map((n,i)=>F.fig({s:i,g:i%10,k:i%6},C[i%6],3.4,7,'ok')).join('')+F.FSHAPES.map((n,i)=>F.fig({s:i,g:(i+5)%10,k:i%6},C[(i+2)%6],i%3==0?-1:3.4,7,'fast')).join('')+'</div>'}""");g.set_viewport_size({'width':1010,'height':720});g.screenshot(path='/tmp/shots/f9.png')
finally: srv.kill()
