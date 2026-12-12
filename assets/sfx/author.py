"""Make the original Lantern Reach sounds. Offline only, requires NumPy, SciPy and FFmpeg."""

import json
import subprocess
from pathlib import Path

import numpy as np
from scipy import signal

ROOT = Path(__file__).parent
HZ = 32000
rng = np.random.default_rng(11753)
uniform = rng.uniform
TAU = 2 * np.pi


def time(seconds):
    return np.arange(round(seconds * HZ)) / HZ


def wave(t, frequency):
    phase = frequency * t if np.isscalar(frequency) else np.cumsum(frequency) / HZ
    return np.sin(TAU * phase)


def envelope(t, attack, decay, start=0):
    q = np.maximum(t - start, 0)
    return -np.expm1(-q / attack) * np.exp(-q / decay)


def normalize(y):
    return y / (np.sqrt(np.mean(y * y)) + 1e-12)


def noise(t, low, high):
    filters = signal.butter(2, [low, high], fs=HZ, btype="bandpass", output="sos")
    return normalize(signal.sosfilt(filters, rng.standard_normal(len(t))))


def rough(t, speed):
    return np.clip(1 + .48 * noise(t, speed, speed * 5), 0, 3) ** 2


def modes(t, fundamental, decay, partials):
    y = np.zeros_like(t)
    for ratio, level in partials:
        tone = wave(t, fundamental * ratio * uniform(.976, 1.024))
        y += level * envelope(t, .0004, decay * uniform(.83, 1.19) / ratio ** .48) * tone
    return y


def grains(t, count, spread, frequency, tail=.004):
    """Many tiny, unevenly spaced contacts, from blades of grass to shards."""
    y = np.zeros_like(t)
    for _ in range(count):
        i = int(HZ * spread * rng.beta(1.15, 2.05))
        d = tail * uniform(.25, 1.7)
        q = time(5 * d)[:len(y) - i]
        f = frequency * uniform(.43, 1.6)
        tick = wave(q, f) + .42 * wave(q, f * uniform(1.1, 2.15)) + .67 * rng.standard_normal(len(q))
        y[i:i+len(q)] += tick * envelope(q, .00018, d) * uniform(.06, 1) ** 1.6
    return normalize(y)


def knock(t, frequency, tail=.039):
    y = .61 * modes(t, frequency, tail * .78, [(.56, .18), (1, .85), (1.6, .37), (2.4, .31), (3.48, .12)])
    y += envelope(t, .00021, tail*.48) * (.72*noise(t, frequency*.55, min(8500, frequency*3.8)) + .23*noise(t, 2600, 8100))
    return y + envelope(t, .0005, .015) * .52*noise(t, 300, 900)


def pebble(t, start, f, scale):
    """A stone tumbles in diminishing hops. Bake the whole trail into one voice."""
    y = np.zeros_like(t)
    step = uniform(.051, .154)
    for _ in range(3):
        i = round(HZ * start)
        if i >= len(t):
            break
        q = t[:min(len(t)-i, int(.16*HZ))]
        y[i:i+len(q)] += scale * knock(q, f, uniform(.009, .028))
        start += step
        step *= .58
        scale *= .54
    return y


def surface(t, mat, breaking=False):
    if mat == "wood":
        y = modes(t, uniform(147, 193), .062, [(.60, .33), (1, .84), (1.79, .43), (2.37, .42), (3.7, .3), (5.62, .23), (9.25, .11)])
        y += envelope(t, .00034, .019) * (.36*noise(t, 680, 2800) + .09*noise(t, 2300, 5200))
        if breaking:
            for start in [.022, .043, .107, .153, .23, .34]:
                y += envelope(t, .00016, .019, start) * (1.1-2*start) * (noise(t, 260, 1420) + .44*noise(t, 2200, 5900))
            y += .26 * grains(t, 136, .33, 1950) * envelope(t, .006, .15)
        return y
    if mat in ("stone", "rubble", "ember", "lamp"):
        y = envelope(t, .00074, .014) * (.46*noise(t, 430, 1900) + .18*noise(t, 2200, 6400))
        y += envelope(t, .003, .062) * .105*grains(t, 58, .204, 2410, .003)
        if mat == "rubble":
            y += grains(t, 70, .22, 1200, .009) * .19 * envelope(t, .006, .099)
        if mat == "ember":
            y += .13 * envelope(t, .01, .111) * (noise(t, 3700, 8400) + grains(t, 29, .29, 3000))
            y += .43 * modes(t, 220, .082, [(1, .91), (1.5, .45), (3.02, .27)])
        if mat == "lamp":
            y += .56 * modes(t, 768, .115, [(.5, .35), (1, .6), (1.5, .27), (2.75, .24), (4.12, .13)])
        return y
    if mat in ("dirt", "sand"):
        soft = mat == "sand"
        y = envelope(t, .005, .08 if soft else .043) * noise(t, 140, 860) * .52
        y += envelope(t, .008, .085) * noise(t, 950, 6400 if soft else 3100) * rough(t, 27) * (.12 if soft else .059)
        return y + .13 * grains(t, 220 if soft else 65, .227, 2300 if soft else 1020) * envelope(t, .004, .075)
    if mat == "moss":
        return envelope(t, .009, .055) * (.61*noise(t, 110, 540) + .077*noise(t, 560, 3600)*rough(t, 15))
    leaves = mat == "leaves"
    y = envelope(t, .010, .088) * (.109*noise(t, 730, 4100) + .044*noise(t, 4000, 9400)) * rough(t, 34)
    y += envelope(t, .004, .074) * .14*grains(t, 260, .235, 3100, .003)
    y += envelope(t, .015, .06, .112) * .10*noise(t, 540, 4600)*rough(t, 16)
    if leaves:
        y += .105 * envelope(t, .014, .082, .075)*noise(t, 1900, 9000)*rough(t, 23)
    return y


def foot(mat, land=False):
    t = time(.56 if land else .39)
    y = np.zeros_like(t)
    # Heel and ball arrive separately. A landing compresses the stride.
    for start, strength in [(0, 1), (uniform(.06, .098) if not land else uniform(.035, .062), uniform(.42, .81))]:
        q = np.maximum(t-start, 0)
        f = uniform(.91, 1.08) * (71 if land else 91)
        body = envelope(q, .002, .047 if land else .034) * (wave(q, f*(1+.85*np.exp(-q/.008))) + .62*noise(t, 60, 260))
        leather = envelope(q, .0013, .022) * (.54*noise(t, 180, 560) + .18*noise(t, 470, 1080))
        y += strength * (body + leather)
    if mat == "stone":
        y += envelope(t, .012, .032, .073)*.167*noise(t, 860, 4700)*rough(t, 25)
    if mat == "wood" and rng.random() < .28:
        y += envelope(t, .025, .054, .083) * rough(t, 9) * .08*wave(t, 461+75*np.sin(28*t)+6*wave(t, 58))
    if land:
        y += envelope(t, .0021, .086) * (1.53*wave(t, 51+98*np.exp(-t/.021)) + 1.02*noise(t, 49, 183))
        if mat in ("stone", "rubble"):
            y += pebble(t, .097, 1170, .20)
    step = y * WEIGHT[mat] + surface(t, mat) * (1.7 if land else 1)
    if mat in ("sand", "dirt", "grass", "moss", "leaves"):
        # Soft surfaces take the edge off the heel. Sand slips after the toe lifts.
        step *= .16 + .84*(-np.expm1(-t/(.021 if mat == "sand" else .008)))
        if mat == "sand":
            step += .32*envelope(t, .041, .113, .077)*noise(t, 640, 5050)
        cutoff = 4100 if mat in ("grass", "leaves") else 3000
        step = signal.sosfilt(signal.butter(2, cutoff, fs=HZ, output="sos"), step)
    return step


def impact(mat, action):
    place, big = action == "place", action == "break"
    hard = mat in ("stone", "rubble", "ember", "lamp")
    t = time((1.32 if hard else .76) if big else .42)
    y = surface(t, mat, big)
    if place:
        # Placement has a compact second knock as the cube seats.
        thump = envelope(t, .0017, .032) * (wave(t, 96+115*np.exp(-t/.014)) + .65*noise(t, 90, 470))
        return y + WEIGHT[mat] * (thump + .42*np.roll(thump, round(.045*HZ)))
    if hard:
        y += envelope(t, .00051, .037)*(.72*noise(t, 170, 700) + .43*noise(t, 620, 3300) + .094*noise(t, 2800, 8500))
        y += .62*knock(t, uniform(387, 592), .053)
        if big:
            for start in [.016, .049, .083, .14, .228]:
                y += envelope(t, .0003, uniform(.016, .038), start)*(1.05-2.5*start)*(noise(t, 118, 537) + .32*noise(t, 670, 3700))
            y += envelope(t, .025, .175)*(1.14*noise(t, 42, 153) + .53*wave(t, 42+52*np.exp(-t/.156)))
            y += envelope(t, .013, .196)*(.23*noise(t, 190, 700) + .09*noise(t, 730, 6000))*rough(t, 14)
            y += envelope(t, .01, .243)*.105*grains(t, 197, .69, 1326, .013)
            for start in [.13, .25, .38, .54, .82, .98]:
                y += pebble(t, start, uniform(270, 1590), uniform(.19, .48))
        else:
            y += pebble(t, .076, uniform(840, 1560), .108)
    elif big:
        y += .54*np.roll(surface(t, mat), round(.119*HZ)) + .34*np.roll(surface(t, mat), round(.236*HZ))
        y += .32*envelope(t, .014, .123)*noise(t, 92, 523)
    return y + WEIGHT[mat]*envelope(t, .0013, .053)*(.72*wave(t, (74 if big else 131)+190*np.exp(-t/.012)) + .44*noise(t, 68, 183))


WEIGHT = dict(grass=.73, wood=1, stone=1, dirt=.98, sand=.56, moss=.68, leaves=.31, rubble=.74, ember=.86, lamp=.78)
clips, cues = [], {}
cursor = 0


def store(name, y, db, loop=False):
    global cursor
    if loop:
        y = normalize(y) * 10**(db/20)
    else:
        y = signal.sosfilt(signal.butter(2, 36, fs=HZ, btype="highpass", output="sos"), y)
        y[-800:] *= np.linspace(1, 0, 800)
        y = np.tanh(y * (10**(db/20) / np.sqrt(np.sum(y*y)/(.20*HZ))))
    # Padding isolates neighbouring MP3 frames, even on decoders with encoder delay.
    pad = round(.044*HZ)
    lead = round(.004*HZ)
    clips.extend([np.zeros(pad), y, np.zeros(pad)])
    cues.setdefault(name, []).append([round((cursor+pad-lead)/HZ, 5), round((len(y)+2*lead)/HZ, 5)])
    cursor += len(y)+2*pad


for material in WEIGHT:
    trim = {"leaves": -3, "moss": -2, "sand": -1}.get(material, 0)
    for i in range(4):
        store(material+".step", foot(material), -26+trim)
    for i in range(2):
        store(material+".land", foot(material, True), -19+trim)
        for action, gain in [("place", -24), ("hit", -23), ("break", -17)]:
            store(material+"."+action, impact(material, action), gain+trim)

# The middle of each bed loops. Give lossy decoders the same neighbouring
# samples on both sides so a few milliseconds of padding cannot expose a seam.
def bed(name, y, db):
    n = round(.4*HZ)
    ramp = np.linspace(0, np.pi/2, n)
    y[:n] = y[:n]*np.sin(ramp) + y[-n:]*np.cos(ramp)
    y = y[:-n]
    margin = round(.096*HZ)
    store(name, np.r_[y[-margin:], y, y[:margin]], db, True)
    start, length = cues[name][-1]
    cues[name][-1] = [round(start+.1, 4), round(length-.2, 4)]


t = time(9.7)
wind = noise(t, 87, 301) + .52*noise(t, 300, 725) + .15*noise(t, 755, 1730)
bed("wind", wind*(1+.26*wave(t, .241)+.1*wave(t, .53)), -43)
t = time(7.6)
canopy = noise(t, 539, 2850) + .24*noise(t, 2050, 6910)
gust = (.27 + .73*(.5+.5*wave(t, .32))**2) * (1 + .16*wave(t, 1.1) + .105*noise(t, 4, 34))
bed("boughs", canopy * gust, -52)
for i in range(4):
    t = time(.97)
    song = np.zeros_like(t)
    f = uniform(1640, 2410)
    notes = [(0, .129, 1.3, .93), (.169, .104, 1, 1.34), (.297, .151, 1.22, .985), (.55, .084, 1.15, 1.29)]
    for start, length, low, high in notes[:[4, 2, 3, 4][i]]:
        q = time(length*uniform(.82, 1.16))
        x = q/q[-1]
        pitch = f*(low+(high-low)*x+.078*np.sin(np.pi*x)+.014*wave(q, 48))
        k = round(start*HZ*(1+.08*i))
        song[k:k+len(q)] += np.sin(np.pi*x)**1.58 * (wave(q, pitch)+.075*wave(q, pitch*2)+.028*noise(q, 2500, 6100))
    store("bird", song, -41)
    cricket = np.zeros_like(t)
    for start in [0, .23, .48, .71][:i+2]:
        q = time(.132)
        k = round(start*HZ)
        pulses = (.52+.48*wave(q, uniform(27, 38)))**2 * np.sin(np.pi*q/q[-1])
        cricket[k:k+len(q)] += pulses*(wave(q, 3050+i*203+23*wave(q, 33)) + .13*noise(q, 3000, 6900))
    store("cricket", cricket, -45)
    store("settle", pebble(t, 0, uniform(740, 1430), 1) + pebble(t, .11, uniform(510, 1210), .61), -34)
    store("slide", envelope(t, .027, .111)*noise(t, 147, 1910)*rough(t, 21), -30)

# The tools and drone share a tuned electronic colour, unlike the terrain.
for name, f, end, length, db in [
        ("carve", 750, 235, .16, -32), ("core", 243, 62, .44, -21),
        ("beam", 1521, 171, .27, -23), ("clear", 466, 147, .25, -30)]:
    t = time(length)
    pitch = end + (f-end)*np.exp(-t*6/length)
    sweep = wave(t, pitch)+.26*wave(t, pitch*2.015)+.22*wave(t, pitch*1.5)
    y = envelope(t, .0017, length/5)*(sweep+.33*noise(t, 418, 3210))
    if name == "core":
        y += envelope(t, .009, .068)*noise(t, 80, 256)
    if name == "beam":
        y += envelope(t, .001, .037)*noise(t, 1120, 6800)
    store(name, y, db)

for name, notes, gain in [
        ("click", [766], -36), ("select", [536, 804], -35),
        ("arrive", [329.63, 493.88, 739.99], -30),
        ("online", [493.88, 739.99, 987.76], -30), ("offline", [739.99, 493.88], -31),
        ("reply", [739.99, 987.76], -35)]:
    short = name in ("click", "select")
    t = time(.14 if short else .57)
    y = np.zeros_like(t)
    for j, f in enumerate(notes):
        q = np.maximum(t-j*(.018 if short else .071), 0)
        pitch = f*(1-.067*np.exp(-q/.009))
        y += envelope(q, .003, .013 if short else .067)*(wave(q, pitch)+.19*wave(q, pitch*2.01))
    store(name, y, gain)

pcm = np.concatenate(clips)
assert np.isfinite(pcm).all()
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(HZ), "-ac", "1",
                "-i", "-", "-c:a", "libmp3lame", "-q:a", "3", str(ROOT / "lantern.mp3")],
               input=pcm.astype("<f4").tobytes(), check=True)
(ROOT / "cues.json").write_text("{\n" + ",\n".join(f'  "{k}": {json.dumps(v)}' for k, v in cues.items()) + "\n}\n")
print(f"{sum(map(len, cues.values()))} variations, {len(pcm)/HZ:.2f} seconds")
