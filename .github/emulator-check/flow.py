"""Drives the installed app and checks the Firebase on-device log."""
import re, subprocess, sys, time, uuid
import xml.etree.ElementTree as ET

PKG = "com.momease.app"
OUT = "out"

def adb(*args, binary=False):
    r = subprocess.run(["adb", *args], capture_output=True, text=not binary)
    return r.stdout

def shot(name):
    with open(f"{OUT}/{name}.png", "wb") as f:
        f.write(adb("exec-out", "screencap", "-p", binary=True))

def dump():
    adb("shell", "uiautomator", "dump", "/sdcard/w.xml")
    try:
        return ET.fromstring(adb("exec-out", "cat", "/sdcard/w.xml"))
    except ET.ParseError:
        return None

def find(root, text, exact=False):
    """Matching node (the lowest one on screen), or None. exact=True matches the whole label."""
    if root is None:
        return None
    t = text.lower()
    hits = []
    for n in root.iter("node"):
        label = (n.get("text", "") or n.get("content-desc", "")).strip().lower()
        if (label == t) if exact else (t in label):
            hits.append(n)
    return max(hits, key=lambda n: center(n)[1]) if hits else None

def center(n):
    x1, y1, x2, y2 = map(int, re.findall(r"\d+", n.get("bounds")))
    return (x1 + x2) // 2, (y1 + y2) // 2

def wait_for(text, timeout=120, exact=False):
    end = time.time() + timeout
    while time.time() < end:
        n = find(dump(), text, exact)
        if n is not None:
            return n
        time.sleep(2)
    return None

def tap(text, timeout=120, exact=False):
    n = wait_for(text, timeout, exact)
    if n is None:
        return False
    x, y = center(n)
    adb("shell", "input", "tap", str(x), str(y))
    return True

def keyboard_visible():
    root = dump()
    return root is not None and any("inputmethod" in n.get("package", "") for n in root.iter("node"))

def hide_keyboard():
    # Back closes the keyboard only if one is on screen; otherwise it would leave the screen.
    if keyboard_visible():
        adb("shell", "input", "keyevent", "4")
        time.sleep(1)

def fill(hint, value):
    if not tap(hint, 30):
        return False
    time.sleep(1)
    adb("shell", "input", "text", value.replace(" ", "%s"))
    time.sleep(1)
    return True

def events():
    """Analytics events Firebase says it logged, from the on-device log."""
    log = open(f"{OUT}/logcat.txt", errors="ignore").read()
    return re.findall(r"Logging event[^\n]*?name=([a-z_]+)", log) or re.findall(r"Logging event \(FE\): ([a-z_]+)", log)

results, failed = [], False
def check(name, ok, detail=""):
    global failed
    results.append(f"{'PASS' if ok else 'FAIL'}  {name}  {detail}")
    failed = failed or not ok

import os
os.makedirs(OUT, exist_ok=True)
for p in ("log.tag.FA", "log.tag.FA-SVC"):
    adb("shell", "setprop", p, "VERBOSE")
adb("shell", "setprop", "debug.firebase.analytics.app", PKG)
adb("logcat", "-c")
logproc = subprocess.Popen(f"adb logcat -v time > {OUT}/logcat.txt", shell=True)

adb("shell", "monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1")
prompt = wait_for("Help us measure our ads", 240)
shot("01-first-launch")
check("consent prompt shown on first launch", prompt is not None)

time.sleep(15)  # give Firebase every chance to log something before consent
before = events()
check("nothing logged before consent", len(before) == 0, f"events before consent: {before}")

if prompt is not None:
    check("tapped Allow", tap("Allow", 10, exact=True))
    time.sleep(10)
    shot("02-after-allow")

if tap("Create Account", 120, exact=True):
    shot("03-sign-up-screen")
    email = f"emulator-check-{uuid.uuid4().hex[:8]}@example.com"
    ok = fill("Full name", "Emulator Check") and fill("Email address", email) and fill("Password (min", "Check1234pass")
    shot("04a-typed")
    hide_keyboard()
    shot("04-form-filled")
    check("filled sign-up form", ok, email)
    if ok:
        tap("Create Account", 20, exact=True)
        time.sleep(25)
        shot("05-after-sign-up")
else:
    shot("03-no-create-account")
    check("reached the sign-up screen", False)

time.sleep(10)
logproc.terminate()
seen = events()
check("first_open logged after Allow", "first_open" in seen, f"events seen: {sorted(set(seen))}")
check("sign_up logged after sign-up", "sign_up" in seen)

fa = [l for l in open(f"{OUT}/logcat.txt", errors="ignore") if re.search(r"\bFA(-SVC)?\b", l)]
open(f"{OUT}/firebase-log.txt", "w").write("".join(fa))
open(f"{OUT}/summary.txt", "w").write("\n".join(results) + "\n")
print("\n".join(results))
sys.exit(1 if failed else 0)
