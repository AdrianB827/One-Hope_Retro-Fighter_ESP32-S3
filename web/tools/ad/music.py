"""Original 15s chiptune for the ad: 128 BPM, A minor, 32 beats. Drop on beat 5."""
import numpy as np, wave
SR = 44100; BPM = 128; BEAT = 60 / BPM; N = int(SR * 15.0)
out = np.zeros(N)
t_all = np.arange(N) / SR


def note_hz(n): return 440 * 2 ** ((n - 69) / 12)


def add(sig, start, gain=1.0):
    i = int(start * SR); j = min(N, i + len(sig))
    if i < N: out[i:j] += sig[:j - i] * gain


def env(n, a=.004, d=.08, s=.6, r=.05, hold=None):
    L = n; e = np.ones(L) * s; A = int(a * SR); D = int(d * SR); R = int(r * SR)
    e[:A] = np.linspace(0, 1, A); e[A:A + D] = np.linspace(1, s, len(e[A:A + D])); e[-R:] *= np.linspace(1, 0, R); return e


def square(f, dur, duty=.25, vib=0):
    t = np.arange(int(dur * SR)) / SR; ph = (f * t + (vib * np.sin(2 * np.pi * 6 * t) / 6 if vib else 0)) % 1
    return np.where(ph < duty, 1.0, -1.0)


def tri(f, dur):
    t = np.arange(int(dur * SR)) / SR; return 2 * np.abs(2 * ((f * t) % 1) - 1) - 1


def kick(dur=.22):
    t = np.arange(int(dur * SR)) / SR; f = 150 * np.exp(-t * 28) + 42; ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 14)


def noise(dur, decay, hp=False):
    n = np.random.default_rng(3).uniform(-1, 1, int(dur * SR))
    if hp: n = np.diff(np.concatenate([[0], n]))
    return n * np.exp(-np.arange(len(n)) / SR * decay)


A, F, C, G = [57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]
prog = [A, F, C, G, A, F, C, G]          # one chord per bar (4 beats)

# --- intro (beats 0-5): power-on blip, rising arp, noise riser ---
add(square(note_hz(81), .06, .5) * env(int(.06 * SR), d=.03, s=.4, r=.02), .08, .18)
add(square(note_hz(88), .09, .5) * env(int(.09 * SR), d=.05, s=.4, r=.03), .16, .18)
for i in range(16):                       # 16ths, rising two octaves
    ch = prog[0] if i < 8 else prog[1]; n = ch[i % 3] + 12 + 12 * (i // 8)
    d = BEAT / 2 * .9; add(square(note_hz(n), d, .125) * env(int(d * SR), d=.05, s=.5, r=.03), 1.0 * BEAT + i * BEAT / 4 * (4 / 4), .10 + i * .004)
pad = sum(tri(note_hz(n), 5 * BEAT) for n in A) / 3
add(pad * np.linspace(0, 1, len(pad)) ** 2, 0, .22)
r = noise(2 * BEAT, 0, hp=True) * np.linspace(0, 1, int(2 * BEAT * SR)) ** 3
add(r, 3 * BEAT, .22)

# --- main (beats 5-28) ---
for b in range(5, 28):
    t = b * BEAT; ch = prog[b // 4]
    add(kick(), t, .9)
    if b % 2 == 1: add(noise(.18, 22), t, .32)                        # snare on 2 & 4
    for h in (0, .5): add(noise(.04, 90, hp=True), t + h * BEAT, .12)  # hats
    for h in (0, .5):                                                  # bass 8ths
        d = BEAT / 2 * .85; add(tri(note_hz(ch[0] - 12), d) * env(int(d * SR), d=.05, s=.8, r=.02), t + h * BEAT, .38)
    for s in range(4):                                                 # lead arp 16ths
        n = ch[[0, 1, 2, 1][s]] + 24 if b % 8 < 6 else ch[[2, 1, 0, 1][s]] + 24
        d = BEAT / 4 * .8; add(square(note_hz(n), d, .25) * env(int(d * SR), d=.04, s=.55, r=.015), t + s * BEAT / 4, .085)
    if b % 4 == 0:                                                     # melody stab each bar
        d = BEAT * 1.6; add(square(note_hz(ch[2] + 12), d, .5, vib=.004) * env(int(d * SR), d=.2, s=.45, r=.2), t, .07)
for cut in (9, 14, 17, 20):                                            # crash on each cut
    add(noise(.6, 6, hp=True), cut * BEAT, .18)

# --- end card (beats 27-32): big chord hit + sparkle ---
t = 27 * BEAT; add(kick(.4), t, 1.0); add(noise(1.4, 3, hp=True), t, .25)
for n in A + [69, 76]:
    d = 5 * BEAT; add(square(note_hz(n + 12), d, .25) * env(int(d * SR), d=.4, s=.35, r=1.2), t, .05)
    add(tri(note_hz(n - 12), d) * env(int(d * SR), d=.6, s=.5, r=1.2), t, .07)
for i, n in enumerate([88, 93, 96, 100]):
    d = .12; add(square(note_hz(n), d, .5) * env(int(d * SR), d=.06, s=.3, r=.04), t + .55 + i * .07, .06)

out /= np.max(np.abs(out)) / 0.89
fade = int(.35 * SR); out[-fade:] *= np.linspace(1, 0, fade)
with wave.open("/home/claude/ad/out/music.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
print("music ok", len(out) / SR)
