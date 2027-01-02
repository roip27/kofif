"""הכללים של התיבה, ואחר כך טלפון מדומה: חיבור מהקישור, הרשאה, ו-SMS אמיתי שמגיע למסד הנתונים."""
import base64, glob, json, os, re, subprocess, sys, time, urllib.error, urllib.request
B = 'http://127.0.0.1:8080/v1/projects/kofif-76a1d/databases/(default)/documents/'
K, FAM = 'ab' * 20, 'famtest12345'
def req(m, p, body=None, auth=None):
    h = {'Content-Type': 'application/json'}
    if auth: h['Authorization'] = 'Bearer ' + auth
    try:
        with urllib.request.urlopen(urllib.request.Request(B + p, method=m, headers=h, data=json.dumps(body).encode() if body is not None else None)) as r: return r.status, json.loads(r.read() or '{}')
    except urllib.error.HTTPError as e: return e.code, e.read().decode()
b = lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
tok = lambda u: b({'alg': 'none', 'typ': 'JWT'}) + '.' + b({'sub': u, 'user_id': u, 'aud': 'kofif-76a1d', 'iss': 'https://securetoken.google.com/kofif-76a1d', 'iat': int(time.time()), 'exp': int(time.time()) + 3600}) + '.'
S = lambda s: {'stringValue': s}
fam = {'fields': {'owner': S('mom'), 'members': {'arrayValue': {'values': [S('mom'), S('kid')]}}, 'roles': {'mapValue': {'fields': {'mom': S('parent'), 'kid': S('child')}}}}}
assert req('PATCH', f'families/{FAM}', fam, 'owner')[0] == 200
box = lambda u: {'fields': {'uid': S(u), 'pid': S('p'), 'at': {'integerValue': '1'}}}
D = f'families/{FAM}/drops'
def want(code, r, name):
    print('ok ' if r[0] == code else 'BAD', name, r[0]); assert r[0] == code, (name, r)
# ילד: רק היעדים שלו ושל הבית, ורק הקוף שלו
arr = lambda l: {'arrayValue': {'values': l}}; mp = lambda d: {'mapValue': {'fields': d}}
goal = lambda i, who, t=100: mp({'id': S(i), 'who': S(who) if who else {'nullValue': None}, 'target': {'integerValue': str(t)}})
KF = 'famkids12345'; base = {**fam['fields'], 'links': mp({'mom': S('p1'), 'kid': S('p2')}), 'people': arr([mp({'id': S('p1')}), mp({'id': S('p2')})]), 'goals': arr([goal('h', None), goal('m', 'p1'), goal('k', 'p2')]), 'bills': arr([])}
def kid(name, code, keys=('goals',), who='kid', **ch):
    assert req('PATCH', f'families/{KF}', {'fields': base}, 'owner')[0] == 200
    want(code, req('PATCH', f'families/{KF}?' + '&'.join('updateMask.fieldPaths=' + k for k in keys), {'fields': ch}, tok(who)), name)
kid('a child edits their goal', 200, goals=arr([goal('h', None), goal('m', 'p1'), goal('k', 'p2', 250)]))
kid('a child edits the home goal', 200, goals=arr([goal('h', None, 9), goal('m', 'p1'), goal('k', 'p2')]))
kid('a child adds and deletes their own', 200, goals=arr([goal('h', None), goal('m', 'p1'), goal('n', 'p2')]))
kid('not a parent goal', 403, goals=arr([goal('h', None), goal('m', 'p1', 5), goal('k', 'p2')]))
kid('not deleting a parent goal', 403, goals=arr([goal('h', None), goal('k', 'p2')]))
kid('not giving a goal to a parent', 403, goals=arr([goal('h', None), goal('m', 'p1'), goal('k', 'p1')]))
kid('not the bills', 403, ('bills',), bills=arr([goal('x', None)]))
kid('their monkey', 200, ('av',), av=mp({'p2': mp({'t': {'integerValue': '3'}})}))
kid('not another monkey', 403, ('av',), av=mp({'p1': mp({'t': {'integerValue': '3'}})}))
kid('a stranger cannot', 403, who='zed', goals=arr([goal('h', None)]))
kid('a parent still can', 200, who='mom', goals=arr([goal('h', None), goal('m', 'p1', 7)]))
x = lambda **k: {'fields': {'amount': {'doubleValue': 54.9}, 'shop': S('ארומה'), 'date': S('2027-01-05'), 'sig': S('abc'), **k}}
want(403, req('POST', f'{D}/{K}/in?documentId=a-1', x()), 'no box yet')
want(403, req('POST', f'{D}?documentId={K}', box('kid'), tok('kid')), 'a child cannot open a box')
want(403, req('POST', f'{D}?documentId={K}', box('mom')), 'nobody opens a box without signing in')
want(403, req('POST', f'{D}?documentId=short', box('mom'), tok('mom')), 'short key')
want(200, req('POST', f'{D}?documentId={K}', box('mom'), tok('mom')), 'a parent opens a box')
want(200, req('POST', f'{D}/{K}/in?documentId=a-1', x()), 'the phone drops a charge')
want(409, req('POST', f'{D}/{K}/in?documentId=a-1', x()), 'twice')
want(403, req('PATCH', f'{D}/{K}/in/a-1', x(shop=S('x'))), 'no changing')
want(403, req('GET', f'{D}/{K}/in'), 'no reading without signing in')
want(403, req('GET', f'{D}/{K}'), 'no reading the box'); want(403, req('GET', D), 'no listing boxes')
want(403, req('GET', f'{D}/{K}/in', None, tok('kid')), 'a child cannot read'); want(403, req('GET', f'{D}/{K}/in', None, tok('stranger')), 'a stranger cannot read')
want(403, req('POST', f'{D}/{"cd" * 20}/in?documentId=a-2', x()), 'wrong key')
want(403, req('POST', f'{D}/{K}/in?documentId=a-3', x(text=S('the whole message'))), 'extra field'); want(403, req('POST', f'{D}/{K}/in?documentId=a-4', x(amount=S('9'))), 'text amount'); want(403, req('POST', f'{D}/{K}/in?documentId=a-5', x(amount={'doubleValue': -4}))  , 'negative')
want(200, req('GET', f'{D}/{K}/in', None, tok('mom')), 'a parent reads'); want(200, req('DELETE', f'{D}/{K}/in/a-1', None, tok('mom')), 'a parent deletes')

os.environ['ANDROID_AVD_HOME'] = os.path.expanduser('~/avd'); os.makedirs(os.environ['ANDROID_AVD_HOME'], exist_ok=True)
H = os.environ['ANDROID_HOME']; T0 = time.time(); log = lambda *a: print(f'[{int(time.time() - T0)}s]', *a, flush=True)
def sh(c, timeout=90):
    log(c[-110:]); return subprocess.run(c, shell=True, check=True, text=True, capture_output=True, timeout=timeout, stdin=subprocess.DEVNULL).stdout
adb = lambda c: sh(f'{H}/platform-tools/adb {c}')
IMG = 'system-images;android-34;google_apis;x86_64'
sdk = sorted(glob.glob(H + '/cmdline-tools/*/bin/sdkmanager'))[-1]
log('sdk'); subprocess.run(f'yes | {sdk} "{IMG}" emulator platform-tools > /dev/null', shell=True, check=True)
subprocess.run(f'echo no | {os.path.dirname(sdk)}/avdmanager create avd -f -n p -k "{IMG}" -d pixel_5', shell=True, check=True, stdout=subprocess.DEVNULL)
emu = subprocess.Popen([H + '/emulator/emulator', '-avd', 'p', '-no-window', '-no-audio', '-no-boot-anim', '-no-snapshot', '-gpu', 'swiftshader_indirect'], stdin=subprocess.DEVNULL, stdout=open('out/emulator.txt', 'w'), stderr=subprocess.STDOUT)
sh(f'{H}/platform-tools/adb wait-for-device', 180)
for _ in range(150):
    if subprocess.run(f'{H}/platform-tools/adb shell getprop sys.boot_completed', shell=True, text=True, capture_output=True, timeout=30).stdout.strip() == '1': break
    time.sleep(2)
time.sleep(15)
def shot(n): sh(f'{H}/platform-tools/adb exec-out screencap -p > out/{n}.png')
def tree():
    for _ in range(8):
        try: adb('shell uiautomator dump /sdcard/u.xml'); return adb('shell cat /sdcard/u.xml')
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired): time.sleep(2)
    return ''
def tap(pat):
    for _ in range(12):
        m = re.search(r'<node[^>]*(?:' + pat + r')[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', tree())
        if m: a = list(map(int, m.groups())); adb(f'shell input tap {(a[0] + a[2]) // 2} {(a[1] + a[3]) // 2}'); time.sleep(2); return
        time.sleep(2)
    shot('fail'); raise SystemExit('not on screen: ' + pat)
def docs(): return {d['name'].split('/')[-1]: {k: list(v.values())[0] for k, v in d['fields'].items()} for d in req('GET', f'{D}/{K}/in', None, 'owner')[1].get('documents', [])}
def wait(n, secs=60):
    for _ in range(secs):
        if len(docs()) >= n: break
        time.sleep(1)
    return docs()
try:
    adb('install -r out/test.apk'); adb('shell am start -W -n il.kofif.sms/.MainActivity'); time.sleep(3); shot('1-start')
    adb(f'shell "am start -W -a android.intent.action.VIEW -d \'kofif://connect?k={FAM}.{K}\'"'); time.sleep(3); shot('2-link'); assert K[-4:] in tree()
    tap('resource-id="android:id/button1"'); shot('3-permission'); tap('resource-id="com.android.permissioncontroller:id/permission_allow_button"'); shot('4-ready'); assert 'הכול מחובר' in tree()
    adb('shell input keyevent HOME')
    sms = lambda t: adb("emu sms send 5551234 '" + t + "'")
    sms('Purchase of 54.90 ILS at SHUFERSAL on 03/01/26'); r = wait(1); print(r); assert len(r) == 1 and list(r.values())[0]['amount'] == 54.9 and list(r.values())[0]['shop'] == 'SHUFERSAL' and set(list(r.values())[0]) == {'amount', 'shop', 'date', 'sig'}
    sms('Your verification code is 4455 for 90 ILS purchase'); sms('Hi mom, call me'); sms('Purchase of 30 ILS at FOX declined'); time.sleep(12); assert len(docs()) == 1, docs()
    adb('shell svc wifi disable'); adb('shell svc data disable'); time.sleep(4); sms('Purchase of 12 ILS at AROMA'); time.sleep(6); assert len(docs()) == 1; adb('shell svc wifi enable'); adb('shell svc data enable'); r = wait(2, 150); print('after offline', len(r)); assert len(r) == 2
    sms('בוצעה עסקה עס 16 שקל בבית העסק ארומה'); r = wait(3); print(r); assert any(v['shop'] == 'ארומה' for v in r.values())
    adb('shell am start -W -n il.kofif.sms/.MainActivity'); time.sleep(3); shot('5-after'); print('ALL OK')
except BaseException:
    shot('fail'); print(sh(f'{H}/platform-tools/adb logcat -d -t 200 | grep -iE "kofif|AndroidRuntime|Sms" || true')); raise
finally: emu.kill(); subprocess.run('pkill -9 -f qemu-system', shell=True)
