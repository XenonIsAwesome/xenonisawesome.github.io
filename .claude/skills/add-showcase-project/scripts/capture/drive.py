"""Drive a GUI app inside an Xvfb display with X input events and screenshot it after chosen steps.

Run it from run.sh (which starts Xvfb and the app). Steps are command-line arguments:
  shot:NAME          screenshot the whole screen to $OUTDIR/NAME.png
  key:n              press a key           key:ctrl+p / key:shift+Tab also work (keysym names: Return, Escape, slash, ...)
  type:text          type characters (a few punctuation characters are mapped, see typ())
  click:X,Y          move the mouse and click        dclick:X,Y  double click        move:X,Y  just move
  wait:SECONDS       sleep
Needs python-xlib:  python3 -m venv .venv && .venv/bin/pip install python-xlib
"""
import os, subprocess, sys, time
from pathlib import Path
from Xlib import X, XK, display
from Xlib.ext import xtest

HERE = Path(__file__).resolve().parent
d = display.Display()

def key(name, shift=False, ctrl=False):
    code = d.keysym_to_keycode(XK.string_to_keysym(name))
    if ctrl: xtest.fake_input(d, X.KeyPress, d.keysym_to_keycode(XK.XK_Control_L))
    if shift: xtest.fake_input(d, X.KeyPress, d.keysym_to_keycode(XK.XK_Shift_L))
    xtest.fake_input(d, X.KeyPress, code); xtest.fake_input(d, X.KeyRelease, code)
    if shift: xtest.fake_input(d, X.KeyRelease, d.keysym_to_keycode(XK.XK_Shift_L))
    if ctrl: xtest.fake_input(d, X.KeyRelease, d.keysym_to_keycode(XK.XK_Control_L))
    d.sync(); time.sleep(0.25)

NAMES = {' ': 'space', '>': 'greater', '<': 'less', '&': 'ampersand', '!': 'exclam', '=': 'equal', '"': 'quotedbl',
         '/': 'slash', '.': 'period', ',': 'comma', '-': 'minus', '_': 'underscore', ':': 'colon', '(': 'parenleft', ')': 'parenright'}
def typ(s):
    for ch in s:
        key(NAMES.get(ch, ch), shift=ch.isupper() or ch in '<>&!"_:()')

def move(x, y):
    xtest.fake_input(d, X.MotionNotify, x=x, y=y); d.sync(); time.sleep(0.4)

def click(x, y, double=False):
    xtest.fake_input(d, X.MotionNotify, x=x, y=y); d.sync(); time.sleep(0.15)
    for _ in range(2 if double else 1):
        xtest.fake_input(d, X.ButtonPress, 1); xtest.fake_input(d, X.ButtonRelease, 1); d.sync(); time.sleep(0.08)
    time.sleep(0.4)

def shot(name):
    out = Path(os.environ['OUTDIR'])
    time.sleep(0.8)                                   # let the app finish drawing
    xwd = out / f'{name}.xwd'
    subprocess.run(['xwd', '-root', '-silent', '-out', str(xwd)], check=True)
    subprocess.run([sys.executable, '-I', str(HERE / 'xwd2png.py'), str(xwd), str(xwd.with_suffix('.png'))], check=True, capture_output=True)
    xwd.unlink()

for step in sys.argv[1:]:
    k, _, v = step.partition(':')
    if k == 'shot': shot(v)
    elif k == 'key':
        parts = v.split('+'); key(parts[-1], shift='shift' in parts[:-1], ctrl='ctrl' in parts[:-1])
    elif k == 'type': typ(v)
    elif k == 'click': click(*map(int, v.split(',')))
    elif k == 'dclick': click(*map(int, v.split(',')), double=True)
    elif k == 'move': move(*map(int, v.split(',')))
    elif k == 'wait': time.sleep(float(v))
    else: sys.exit(f'unknown step: {step}')
