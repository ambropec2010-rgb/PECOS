# -*- coding: utf-8 -*-
"""Animatore 3D dello Studio video AI: personaggi 3D come li descrive l'utente in un vero mondo 3D.

Uso: python tts/studio_render.py config.json
config: {w,h,fps,out,work,title,theme,style,characters:[{name,gender,kind,extra,color,pants,hair,skin,voice}],scenes:[{bg,audio,duration,speaker,line,action}]}

Motore 3D scritto qui, senza dipendenze extra: telecamera con prospettiva, mondo con
pavimento a piastrelle, muri/edifici/alberi/rocce/auto in 3D, personaggi snodati
(spalle, gomiti, fianchi, ginocchia, bocca sincronizzata con la voce vera), materiali
PBR semplificati (rugosita, metallo, clear coat, subsurface scattering, emissivi),
texture procedurali con noise, ombre morbide + contatto, riflessi planari sul
pavimento, nebbia volumetrica con raggi di luce, HDRI sky, pioggia/neve/particelle,
motion blur, depth of field, bloom e color grade via ffmpeg.
"""
import array
import json
import math
import os
import re
import subprocess
import sys
import wave

from PIL import Image, ImageDraw, ImageFilter, ImageFont

EMOJI = re.compile('[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u200D]')
ACTIONS = {'wave', 'jump', 'dance', 'point', 'walk', 'run', 'none'}


def clean(t):
    return re.sub(r'\s+', ' ', EMOJI.sub('', str(t or ''))).strip()


def font(size, bold=True):
    names = (['seguibl.ttf', 'segoeuib.ttf', 'arialbd.ttf'] if bold else ['segoeui.ttf', 'arial.ttf'])
    for d in (r'C:\Windows\Fonts', '/usr/share/fonts/truetype/dejavu', '/Library/Fonts', '/System/Library/Fonts'):
        for n in names:
            p = os.path.join(d, n)
            if os.path.exists(p):
                try:
                    return ImageFont.truetype(p, size)
                except Exception:
                    pass
    return ImageFont.load_default()


def hexrgb(h, default=(90, 100, 130)):
    try:
        h = str(h or '').strip().lstrip('#')
        if len(h) == 3:
            h = ''.join(c * 2 for c in h)
        if len(h) == 6:
            return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    except Exception:
        pass
    return default


def shade(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)


def mix(a, b, k):
    k = max(0.0, min(1.0, k))
    return tuple(max(0, min(255, int(a[i] + (b[i] - a[i]) * k))) for i in range(3))


def wrap(draw, text, fnt, max_w):
    words = clean(text).split()
    lines, cur = [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=fnt) <= max_w or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines or ['']


def lcg(seed):
    x = (int(seed) * 1103515245 + 12345) & 0x7fffffff
    while True:
        x = (x * 1103515245 + 12345) & 0x7fffffff
        yield x / 0x7fffffff


# ---------- Noise procedurale (texture, normali, rugosita) ----------

def h2(ix, iy, seed=0):
    n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.0


def vnoise(x, y, seed=0):
    x0, y0 = math.floor(x), math.floor(y)
    fx, fy = x - x0, y - y0
    ux, uy = fx * fx * (3.0 - 2.0 * fx), fy * fy * (3.0 - 2.0 * fy)
    a, b = h2(x0, y0, seed), h2(x0 + 1, y0, seed)
    c, d = h2(x0, y0 + 1, seed), h2(x0 + 1, y0 + 1, seed)
    top = a + (b - a) * ux
    bot = c + (d - c) * ux
    return top + (bot - top) * uy


def fbm(x, y, seed=0, octaves=3):
    v, amp, tot = 0.0, 0.5, 0.0
    for o in range(octaves):
        v += vnoise(x, y, seed + o * 17) * amp
        tot += amp
        amp *= 0.5
        x *= 2.03
        y *= 2.03
    return v / tot


# ---------- Ambienti 3D: palette, cielo, pavimento, oggetti ----------

ENVS = {
    'park': {
        'sky': ((48, 132, 230), (176, 224, 252)), 'ground': (86, 164, 82), 'ground2': (70, 144, 74),
        'fog': (196, 224, 244), 'props': 'trees', 'sun': (255, 244, 196), 'shine': 0.20,
    },
    'city': {
        'sky': ((54, 96, 170), (226, 190, 150)), 'ground': (86, 90, 100), 'ground2': (72, 76, 86),
        'fog': (208, 198, 190), 'props': 'buildings', 'sun': (255, 226, 170), 'shine': 0.34,
    },
    'space': {
        'sky': ((4, 6, 22), (22, 22, 64)), 'ground': (150, 150, 164), 'ground2': (126, 126, 142),
        'fog': (40, 44, 86), 'props': 'rocks', 'sun': (220, 226, 255), 'shine': 0.26,
    },
    'snow': {
        'sky': ((110, 168, 226), (228, 242, 255)), 'ground': (238, 244, 252), 'ground2': (218, 230, 246),
        'fog': (228, 240, 252), 'props': 'pines', 'sun': (255, 250, 232), 'shine': 0.22,
    },
    'desert': {
        'sky': ((250, 158, 76), (255, 230, 176)), 'ground': (228, 184, 112), 'ground2': (208, 162, 92),
        'fog': (250, 222, 176), 'props': 'rocks', 'sun': (255, 240, 190), 'shine': 0.16,
    },
    'beach': {
        'sky': ((72, 160, 236), (206, 238, 252)), 'ground': (232, 208, 156), 'ground2': (214, 188, 134),
        'fog': (212, 232, 246), 'props': 'palms', 'sun': (255, 246, 206), 'shine': 0.24,
    },
    'night': {
        'sky': ((8, 10, 34), (56, 46, 110)), 'ground': (40, 78, 62), 'ground2': (30, 62, 50),
        'fog': (46, 48, 96), 'props': 'lights', 'sun': (236, 238, 250), 'shine': 0.40,
    },
    'studio': {
        'sky': ((16, 22, 36), (34, 46, 70)), 'ground': (78, 64, 54), 'ground2': (66, 54, 46),
        'fog': (48, 58, 86), 'props': 'studio', 'sun': (240, 246, 255), 'shine': 0.30,
    },
}


def env_kind(text):
    t = str(text or '').lower()
    if any(k in t for k in ('space', 'galaxy', 'planet', 'astronaut', 'astronauta', 'spazio', 'pianeta', 'galassia', 'razzo', 'rocket', 'star', 'stelle')):
        return 'space'
    if any(k in t for k in ('snow', 'ice', 'winter', 'neve', 'ghiaccio', 'inverno')):
        return 'snow'
    if any(k in t for k in ('desert', 'sand', 'cactus', 'pyramid', 'piramide', 'deserto', 'sabbia')):
        return 'desert'
    if any(k in t for k in ('beach', 'sea', 'ocean', 'island', 'spiaggia', 'mare', 'isola', 'oceano')):
        return 'beach'
    if any(k in t for k in ('night', 'moon', 'notte', 'luna', 'sera', 'dark', 'buio')):
        return 'night'
    if any(k in t for k in ('city', 'street', 'town', 'rally', 'car', 'road', 'corsa', 'strada', 'citta', 'palazzi', 'metropoli', 'auto', 'macchina')):
        return 'city'
    if any(k in t for k in ('studio', 'room', 'office', 'desk', 'ufficio', 'stanza', 'camera', 'lavoro', 'computer', 'scrivania')):
        return 'studio'
    return 'park'


# ---------- Vettori e telecamera ----------

def vsub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def vadd(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def vmul(a, k):
    return (a[0] * k, a[1] * k, a[2] * k)


def vdot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def vcross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def vlen(a):
    return math.sqrt(vdot(a, a)) or 1.0


def vunit(a):
    l = vlen(a)
    return (a[0] / l, a[1] / l, a[2] / l)


class Camera:
    def __init__(self, W, H, pos, target, fov=44.0):
        self.W, self.H = W, H
        self.pos = pos
        fwd = vunit(vsub(target, pos))
        right = vunit(vcross(fwd, (0.0, 1.0, 0.0)))
        up = vcross(right, fwd)
        self.fwd, self.right, self.up = fwd, right, up
        self.f = (H / 2.0) / math.tan(math.radians(fov) / 2.0)

    def project(self, p):
        d = vsub(p, self.pos)
        x = vdot(d, self.right)
        y = vdot(d, self.up)
        z = vdot(d, self.fwd)
        if z < 0.08:
            return None
        return (self.W / 2.0 + x * self.f / z, self.H / 2.0 - y * self.f / z, z)

    def depth(self, p):
        return vdot(vsub(p, self.pos), self.fwd)

    def horizon_y(self):
        hf = vunit((self.fwd[0], 0.0, self.fwd[2]))
        den = vdot(hf, self.fwd)
        if abs(den) < 1e-5:
            return self.H / 2.0
        return self.H / 2.0 - self.f * vdot(hf, self.up) / den


# ---------- Disegno poligoni 3D (materiali PBR semplificati) ----------

LIGHT_DIR = vunit((-0.42, 0.86, 0.52))
RIM_DIR = vunit((0.62, 0.36, -0.70))
DEFAULT_MAT = {'rough': 0.62, 'metal': 0.0, 'coat': 0.0, 'sss': 0.0}


def add_face(faces, cam, pts, color, emissive=0.0, fog_col=(200, 220, 240), outline=True, mat=None, mirror=False):
    if mirror:
        pts = [(p[0], -p[1], p[2]) for p in reversed(pts)]
    proj = []
    for p in pts:
        pr = cam.project(p)
        if pr is None:
            return
        proj.append((pr[0], pr[1]))
    a, b, c = pts[0], pts[1], pts[2]
    n = vunit(vcross(vsub(b, a), vsub(c, a)))
    fc = vmul(vadd(vadd(pts[0], pts[1]), vadd(pts[2], pts[3])), 0.25)
    view = vunit(vsub(cam.pos, fc))
    if vdot(n, view) <= 0.0:
        return
    d = cam.depth(fc)
    if d <= 0.1:
        return
    if mat is None:
        mat = DEFAULT_MAT
    rough = float(mat.get('rough', 0.62))
    metal = float(mat.get('metal', 0.0))
    coat = float(mat.get('coat', 0.0))
    sss = float(mat.get('sss', 0.0))
    if emissive > 0:
        col = shade(color, 1.05)
    else:
        # normal map procedurale: piccole variazioni della normale per faccia
        nmap = (fbm(fc[0] * 2.1 + fc[1] * 1.3, fc[2] * 2.1, 9, 2) - 0.5) * 0.26
        diff = max(0.0, min(1.0, vdot(n, LIGHT_DIR) + nmap * 0.5))
        rim = max(0.0, vdot(n, RIM_DIR))
        # ambient occlusion: piu scuro vicino al suolo e negli angoli bassi
        ao = 0.74 + 0.26 * min(1.0, max(0.0, fc[1] / 2.2))
        k = (0.36 + 0.62 * diff + 0.22 * rim) * ao
        if metal > 0:
            k *= 1.0 + 0.18 * metal
        col = shade(color, k)
        # clear coat + specular PBR (Blinn-Phong con rugosita)
        half = vunit(vadd(LIGHT_DIR, view))
        shin = 10.0 + (1.0 - rough) * 140.0 + coat * 220.0
        spec = (max(0.0, vdot(n, half)) ** shin) * (0.10 + 0.55 * (1.0 - rough) + coat * 0.75 + metal * 0.45)
        if spec > 0.01:
            col = mix(col, (255, 255, 255), min(1.0, spec))
        # rim riflesso dell'ambiente (finto HDRI)
        env_rim = (1.0 - abs(vdot(n, view))) ** 2 * (0.10 + 0.30 * coat + 0.20 * metal)
        if env_rim > 0.01:
            col = mix(col, (230, 240, 255), min(1.0, env_rim))
        # subsurface scattering: bordi caldi sulla pelle
        if sss > 0:
            edge = (1.0 - abs(vdot(n, view))) ** 2
            col = mix(col, shade(color, 1.35), edge * sss * 0.45)
    fk = min(0.80, max(0.0, (d - 8.0) / 34.0))
    col = mix(col, fog_col, fk)
    faces.append((d, proj, col, shade(col, 0.60) if outline else None))


def xf_box(faces, cam, xf, lo, hi, color, fog_col, emissive=0.0, mat=None, mirror=False):
    x0, y0, z0 = lo
    x1, y1, z1 = hi
    c = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
         (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    w = [xf(p) for p in c]
    for i0, i1, i2, i3 in ((0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (0, 3, 7, 4)):
        add_face(faces, cam, [w[i0], w[i1], w[i2], w[i3]], color, emissive, fog_col, True, mat, mirror)


def world_xf(lo_shift=(0.0, 0.0, 0.0), rot_y=0.0):
    cy, sy = math.cos(rot_y), math.sin(rot_y)
    sx, sy0, sz = lo_shift

    def f(p):
        x, y, z = p
        return (x * cy + z * sy + sx, y + sy0, -x * sy + z * cy + sz)
    return f


# ---------- Rotazioni per gli arti ----------

def rot_x(p, a):
    c, s = math.cos(a), math.sin(a)
    x, y, z = p
    return (x, y * c - z * s, y * s + z * c)


def rot_z(p, a):
    c, s = math.cos(a), math.sin(a)
    x, y, z = p
    return (x * c - y * s, x * s + y * c, z)


def rot_y(p, a):
    c, s = math.cos(a), math.sin(a)
    x, y, z = p
    return (x * c + z * s, y, -x * s + z * c)


def part_xf(root, yaw, pivot=(0.0, 0.0, 0.0), rx=0.0, rz=0.0):
    """Trasforma i punti locali di un pezzo (pivot in origine) nel mondo."""
    def f(p):
        q = rot_z(rot_x(p, rx), rz)
        q = (q[0] + pivot[0], q[1] + pivot[1], q[2] + pivot[2])
        q = rot_y(q, yaw)
        return (q[0] + root[0], q[1] + root[1], q[2] + root[2])
    return f


def chain_xf(root, yaw, p0, rx0, rz0, p1, rx1, rz1=0.0):
    """Osso a due segmenti: spalla/anca -> gomito/ginocchio -> mano/piede."""
    def f(p):
        q = rot_z(rot_x(p, rx1), rz1)
        q = (q[0] + p1[0], q[1] + p1[1], q[2] + p1[2])
        q = rot_z(rot_x(q, rx0), rz0)
        q = (q[0] + p0[0], q[1] + p0[1], q[2] + p0[2])
        q = rot_y(q, yaw)
        return (q[0] + root[0], q[1] + root[1], q[2] + root[2])
    return f


def point_xf(root, yaw, local):
    q = rot_y(local, yaw)
    return (q[0] + root[0], q[1] + root[1], q[2] + root[2])


# ---------- Personaggi 3D: forma libera (persona, cartoon, robot, animale, alieno, blocchi) ----------

KINDS = ('human', 'cartoon', 'robot', 'animal', 'alien', 'block')
KIND_WORDS = (
    ('robot', ('robot', 'androide', 'cyborg', 'mecha', 'macchina')),
    ('alien', ('alien', 'marziano', 'extraterrestre', 'mostro')),
    ('animal', ('gatt', 'cane', 'cani', 'cagnolin', 'cucciol', 'orso', 'orsi', 'conigli', 'volpe', 'volpi', 'leone', 'leoni', 'tigre', 'tigri', 'panda', 'drago', 'draghi', 'dinosaur', 'polpo', 'polpi', 'pinguin', 'uccell', 'animal', 'pesce', 'pesci', 'squalo', 'squali', 'gufo', 'gufi', 'rana', 'rane', 'topo', 'topi', 'scoiattol', 'renna', 'renne', 'cavallo', 'cavalli', 'pecora', 'pecore', 'mucca', 'mucche', 'maiale', 'maiali', 'scimmia', 'scimmie', 'cat', 'dog', 'bear', 'fox', 'lion', 'tiger', 'dragon', 'dino', 'penguin', 'bird', 'owl', 'frog', 'mouse', 'horse', 'cow', 'pig', 'rabbit', 'bunny', 'monkey')),
    ('block', ('lego', 'roblox', 'blocchi', 'minecraft', 'block', 'voxel')),
    ('human', ('umano', 'umani', 'uomo', 'donna', 'ragazzo', 'ragazza', 'persona', 'persone', 'bambino', 'bambina', 'supereroe', 'eroe', 'guerriero', 'astronauta', 'soldato', 'calciatore', 'cantante', 'maestro', 'dottore', 'chef', 'cuoco', 'studente', 'ninja', 'pirata', 'mago', 'strega', 're', 'regina', 'human', 'person', 'people', 'hero', 'superhero', 'boy', 'girl', 'man', 'woman', 'astronaut', 'soldier', 'doctor', 'teacher', 'wizard', 'witch', 'king', 'queen', 'ninja', 'pirate')),
)


def char_kind(ch):
    k = str(ch.get('kind') or '').strip().lower()
    if k in KINDS:
        return k
    t = (str(ch.get('extra') or '') + ' ' + str(ch.get('name') or '')).lower()
    for kind, words in KIND_WORDS:
        if any(w in t for w in words):
            return kind
    return 'cartoon'


def head_scale(kind):
    return {'cartoon': 1.08, 'alien': 1.22}.get(kind, 1.0)


MAT_SKIN = {'human': {'rough': 0.58, 'sss': 0.55}, 'cartoon': {'rough': 0.52, 'sss': 0.45},
            'robot': {'rough': 0.22, 'metal': 0.80, 'coat': 0.55}, 'animal': {'rough': 0.68, 'sss': 0.30},
            'alien': {'rough': 0.42, 'sss': 0.40, 'coat': 0.20}, 'block': {'rough': 0.30, 'coat': 0.55}}
MAT_CLOTH = {'rough': 0.86, 'sss': 0.05}
MAT_HAIR = {'rough': 0.48, 'coat': 0.25}
MAT_METAL = {'rough': 0.20, 'metal': 0.85, 'coat': 0.45}
MAT_GLASS = {'rough': 0.06, 'coat': 1.0, 'metal': 0.15}
MAT_SHOE = {'rough': 0.50, 'coat': 0.20}


def draw_char3d(faces, cam, ch, root, yaw, pose, mouth, speaking, look, fog_col, dim=0.0, mirror=False):
    kind = char_kind(ch)
    skin_def = {'robot': (185, 198, 212), 'alien': (143, 224, 138), 'animal': (230, 161, 92)}.get(kind, (242, 201, 76))
    skin = hexrgb(ch.get('skin'), skin_def)
    shirt = hexrgb(ch.get('color'), (64, 140, 220))
    pants = hexrgb(ch.get('pants'), (40, 70, 120))
    hair = hexrgb(ch.get('hair'), (60, 40, 30))
    shoe = (36, 36, 44)
    if dim > 0:
        k = 1.0 - 0.28 * dim
        skin, shirt, pants, hair, shoe = shade(skin, k), shade(shirt, k), shade(pants, k), shade(hair, k), shade(shoe, k)
    female = str(ch.get('gender') or '').lower() in ('female', 'f', 'donna', 'ragazza', 'femmina')
    extra = str(ch.get('extra') or '').lower()
    hs = head_scale(kind)
    mskin = MAT_SKIN.get(kind, MAT_SKIN['cartoon'])
    hop = pose.get('hop', 0.0)
    roll = pose.get('roll', 0.0)
    twist = pose.get('twist', 0.0)
    root = (root[0], root[1] + hop, root[2])
    upper_yaw = yaw + twist

    def B(fx, lo, hi, color, em=0.0, mat=None):
        xf_box(faces, cam, fx, lo, hi, color, fog_col, em, mat, mirror)

    # gambe snodate (anca + ginocchio + piede)
    for sd, ang, knee in ((-1.0, pose.get('leg_l', 0.0), pose.get('knee_l', 0.0)),
                          (1.0, pose.get('leg_r', 0.0), pose.get('knee_r', 0.0))):
        pv = (sd * 0.26, 0.98, 0.0)
        fx = part_xf(root, yaw, pv, rx=ang)
        B(fx, (-0.17, -0.48, -0.20), (0.17, 0.0, 0.20), pants, 0.0, MAT_CLOTH)
        sh = chain_xf(root, yaw, pv, ang, 0.0, (0.0, -0.46, 0.0), knee)
        B(sh, (-0.155, -0.46, -0.175), (0.155, 0.0, 0.175), pants, 0.0, MAT_CLOTH)
        B(sh, (-0.19, -0.60, -0.21), (0.19, -0.42, 0.27), shoe, 0.0, MAT_SHOE)
    # busto
    body = part_xf(root, upper_yaw, (0.0, 0.98, 0.0), rz=roll)
    B(body, (-0.47, 0.0, -0.25), (0.47, 1.32, 0.25), shirt, 0.0, MAT_CLOTH)
    B(body, (-0.47, 1.26, -0.25), (0.47, 1.34, 0.25), shade(shirt, 1.25), 0.0, MAT_CLOTH)
    if kind == 'animal':
        B(body, (-0.28, 0.02, 0.25), (0.28, 0.78, 0.27), mix(shirt, (255, 255, 255), 0.35), 0.0, MAT_CLOTH)
    if kind == 'robot':
        B(body, (-0.80, 1.14, -0.24), (-0.47, 1.42, 0.24), shade(skin, 0.8), 0.0, MAT_METAL)
        B(body, (0.47, 1.14, -0.24), (0.80, 1.42, 0.24), shade(skin, 0.8), 0.0, MAT_METAL)
        # pannelli e giunti (panel gaps)
        for gx in (-0.16, 0.16):
            B(body, (gx - 0.018, 0.10, 0.25), (gx + 0.018, 1.18, 0.262), shade(shirt, 0.45), 0.0, MAT_METAL)
        B(body, (-0.36, 0.56, 0.25), (0.36, 0.62, 0.266), shade(skin, 1.15), 0.55, MAT_METAL)
    # braccia snodate (spalla + gomito + mano)
    for sd, ang_x, ang_z, elbow in ((-1.0, pose.get('arm_lx', 0.0), pose.get('arm_lz', 0.0), pose.get('elbow_l', 0.0)),
                                    (1.0, pose.get('arm_rx', 0.0), pose.get('arm_rz', 0.0), pose.get('elbow_r', 0.0))):
        pv = (sd * 0.64, 2.12, 0.0)
        z_off = ang_z * sd
        fx = part_xf(root, upper_yaw, pv, rx=ang_x, rz=z_off)
        B(fx, (-0.165, -0.64, -0.20), (0.165, 0.0, 0.20), shirt, 0.0, MAT_CLOTH)
        fa = chain_xf(root, upper_yaw, pv, ang_x, z_off, (0.0, -0.62, 0.0), elbow)
        B(fa, (-0.15, -0.64, -0.18), (0.15, 0.0, 0.18), shade(skin, 0.85) if kind == 'robot' else shirt, 0.0, mskin if kind == 'robot' else MAT_CLOTH)
        B(fa, (-0.15, -0.84, -0.17), (0.15, -0.62, 0.17), skin, 0.0, mskin)
    # testa
    head = part_xf(root, upper_yaw, (0.0, 2.34, 0.0), rz=roll, rx=pose.get('head_x', 0.0))
    hx, hy, hz = 0.38 * hs, 0.78 * hs, 0.34 * hs
    B(head, (-hx, 0.0, -hz), (hx, hy, hz), skin, 0.0, mskin)
    if kind in ('robot', 'alien'):
        B(head, (-hx * 1.03, hy * 0.68, -hz * 1.03), (hx * 1.03, hy, hz * 1.03), shade(skin, 0.62), 0.0, MAT_METAL if kind == 'robot' else mskin)
        if kind == 'robot':
            B(head, (-hx * 0.72, hy * 0.10, hz), (hx * 0.72, hy * 0.62, hz + 0.03), (120, 240, 255), 0.85, MAT_GLASS)
    else:
        B(head, (-hx * 1.04, hy * 0.70, -hz * 1.04), (hx * 1.04, hy * 1.08, hz * 1.04), hair, 0.0, MAT_HAIR)
    if female and kind in ('human', 'cartoon', 'block'):
        sway = math.sin(pose.get('t', 0.0) * 2.6) * 0.04
        B(head, (-hx * 1.14 - sway, 0.12 * hs, -hz * 1.04), (-hx * 0.96 - sway, hy * 0.80, hz * 1.04), hair, 0.0, MAT_HAIR)
        B(head, (hx * 0.96 + sway, 0.12 * hs, -hz * 1.04), (hx * 1.14 + sway, hy * 0.80, hz * 1.04), hair, 0.0, MAT_HAIR)
    if kind == 'robot':
        B(head, (-0.035, hy, -0.035), (0.035, hy + 0.30, 0.035), shade(skin, 0.75), 0.0, MAT_METAL)
        B(head, (-0.09, hy + 0.28, -0.09), (0.09, hy + 0.46, 0.09), mix(shirt, (255, 255, 255), 0.35), 0.9, MAT_METAL)
        for sd in (-1.0, 1.0):
            x0, x1 = (hx + 0.02, hx + 0.14) if sd > 0 else (-(hx + 0.14), -(hx + 0.02))
            B(head, (x0, 0.26 * hs, -0.12 * hs), (x1, 0.56 * hs, 0.12 * hs), shade(skin, 0.7), 0.0, MAT_METAL)
    if kind == 'alien':
        for sd in (-1.0, 1.0):
            ax = sd * 0.20 * hs
            B(head, (ax - 0.03, hy, -0.03), (ax + 0.03, hy + 0.30, 0.03), shade(skin, 0.8), 0.0, mskin)
            B(head, (ax - 0.085, hy + 0.26, -0.085), (ax + 0.085, hy + 0.42, 0.085), mix(shirt, (255, 255, 255), 0.3), 0.9, mskin)
    if kind == 'animal':
        for sd in (-1.0, 1.0):
            x0, x1 = (0.11 * hs, 0.32 * hs) if sd > 0 else (-0.32 * hs, -0.11 * hs)
            B(head, (x0, hy * 0.94, -0.14 * hs), (x1, hy + 0.30 * hs, 0.12 * hs), shade(hair, 0.92), 0.0, MAT_HAIR)
        B(head, (-0.17 * hs, 0.02 * hs, hz), (0.17 * hs, 0.24 * hs, hz + 0.14 * hs), mix(skin, (255, 255, 255), 0.40), 0.0, mskin)
        B(head, (-0.055 * hs, 0.18 * hs, hz + 0.13 * hs), (0.055 * hs, 0.27 * hs, hz + 0.18 * hs), (42, 32, 30), 0.0, MAT_SHOE)
        tail = part_xf(root, upper_yaw, (0.0, 1.02, -0.26), rx=1.12 + 0.12 * math.sin(pose.get('t', 0.0) * 5.0))
        B(tail, (-0.085, -0.95, -0.085), (0.085, 0.0, 0.085), shade(hair, 0.95), 0.0, MAT_HAIR)
    # acceso al mantello: simulazione di tessuto leggero
    has_cape = any(w in extra for w in ('mantello', 'cape', 'supereroe', 'superhero', 'superheroes'))
    if has_cape:
        draw_cloth(B, root, upper_yaw, 2.14, 0.52, 1.30, shade(shirt, 0.72), pose.get('t', 0.0), 5)
    if any(w in extra for w in ('ali', 'wings', 'wing', 'fata', 'fairy', 'angelo', 'angel', 'farfalla', 'butterfly')):
        for sd in (-1.0, 1.0):
            wf = part_xf(root, upper_yaw, (sd * 0.40, 1.95, -0.24), rz=sd * (0.55 + 0.15 * math.sin(pose.get('t', 0.0) * 7.0)))
            x0, x1 = (0.0, 0.95) if sd > 0 else (-0.95, 0.0)
            B(wf, (x0, -0.78, -0.04), (x1, 0.05, 0.04), (232, 242, 255), 0.0, MAT_GLASS)
    if any(w in extra for w in ('corna', 'horns', 'horn', 'diavolo', 'demone', 'viking', 'vikingo')):
        for sd in (-1.0, 1.0):
            x0, x1 = (0.20 * hs, 0.34 * hs) if sd > 0 else (-0.34 * hs, -0.20 * hs)
            B(head, (x0, hy * 0.92, -0.09 * hs), (x1, hy + 0.28 * hs, 0.09 * hs), (232, 222, 200), 0.0, mskin)
    if any(w in extra for w in ('cappello', 'hat', 'cowboy', 'chef', 'cuoco', 'mago', 'strega', 'wizard', 'witch', 'pirata', 'pirate', 'cappella', 'elmo', 'helmet')):
        is_chef = any(w in extra for w in ('chef', 'cuoco', 'cucina'))
        hatc = shade(shirt, 0.55)
        if is_chef:
            B(head, (-0.30, hy, -0.30), (0.30, hy + 0.34, 0.30), (245, 245, 250), 0.0, MAT_CLOTH)
        else:
            B(head, (-0.52, hy * 0.94, -0.46), (0.52, hy * 1.06, 0.46), hatc, 0.0, MAT_CLOTH)
            B(head, (-0.32, hy * 1.04, -0.34), (0.32, hy + 0.38, 0.34), hatc, 0.0, MAT_CLOTH)
    if any(w in extra for w in ('corona', 'crown', 'regina', 're ', 'king', 'queen', 'principessa', 'princess')):
        B(head, (-0.34, hy * 0.96, -0.34), (0.34, hy + 0.20, 0.34), (242, 204, 68), 0.55, MAT_METAL)
    if any(w in extra for w in ('casco', 'helmet', 'astronauta', 'astronaut', 'spaziale', 'space')):
        B(head, (-hx * 1.18, hy * 0.92, -hz * 1.18), (hx * 1.18, hy + 0.26, hz * 1.18), (224, 234, 244), 0.0, MAT_GLASS)
        B(body, (-0.34, 0.55, -0.52), (0.34, 1.25, -0.25), (206, 216, 228), 0.0, MAT_METAL)
    # punto della faccia (occhi e bocca) in coordinate mondo
    f_front = point_xf(root, upper_yaw, (0.0, 2.34 + 0.44 * hs, 0.345 * hs + 0.006))
    f_eye_l = point_xf(root, upper_yaw, (-0.17 * hs, 2.34 + 0.46 * hs, 0.36 * hs))
    f_eye_r = point_xf(root, upper_yaw, (0.17 * hs, 2.34 + 0.46 * hs, 0.36 * hs))
    f_mouth = point_xf(root, upper_yaw, (0.0, 2.34 + 0.24 * hs, 0.36 * hs))
    return {'face': f_front, 'eye_l': f_eye_l, 'eye_r': f_eye_r, 'mouth': f_mouth, 'yaw': upper_yaw, 'kind': kind, 'hs': hs}


def draw_cloth(B, root, yaw, top_y, width, height, color, t, segments=5):
    """Tessuto (mantello) a strisce che ondeggiano: simulazione semplice di stoffa."""
    seg_h = height / segments
    for i in range(segments):
        k = i / float(max(1, segments - 1))
        wave = math.sin(t * (3.2 + k * 1.6) - i * 0.9) * 0.16 * (0.35 + k)
        y = top_y - i * seg_h
        pv = (0.0, y, -0.27 - k * 0.10 - wave * 0.25)
        fx = part_xf(root, yaw, pv, rx=0.16 + wave * 0.5, rz=wave * 0.35)
        w0 = width * (1.0 - k * 0.18)
        B(fx, (-w0, -seg_h * 0.62, -0.03), (w0, seg_h * 0.42, 0.03), shade(color, 1.0 - k * 0.12), 0.0, MAT_CLOTH)


def draw_face_features(draw, cam, pt, mouth, speaking, active, t):
    if 'face' not in pt:
        return
    pr = cam.project(pt['face'])
    if pr is None:
        return
    # la faccia si vede solo se la testa guarda verso la telecamera
    hx = cam.pos[0] - pt['face'][0]
    hz = cam.pos[2] - pt['face'][2]
    ang = math.atan2(hx, hz)
    dyaw = abs(((pt['yaw'] - ang + math.pi) % (2 * math.pi)) - math.pi)
    if dyaw > 1.25:
        return
    z = pr[2]
    ppu = cam.f / max(0.5, z)
    visible = max(0.0, 1.0 - dyaw / 1.25)
    if visible <= 0.05:
        return
    ink = (128, 246, 255, int(255 * visible)) if pt.get('kind') == 'robot' else (26, 22, 20, int(255 * visible))
    esc = 1.38 if pt.get('kind') in ('alien', 'cartoon') else 1.0
    blink = (t % 3.4) < 0.12
    for key in ('eye_l', 'eye_r'):
        ep = cam.project(pt[key])
        if ep is None:
            continue
        ew, eh = 0.075 * ppu * esc, 0.095 * ppu * esc
        if blink:
            draw.rounded_rectangle([ep[0] - ew, ep[1] - eh * 0.2, ep[0] + ew, ep[1] + eh * 0.2], radius=max(1, int(ew * 0.6)), fill=ink)
        else:
            draw.rounded_rectangle([ep[0] - ew, ep[1] - eh, ep[0] + ew, ep[1] + eh], radius=max(1, int(ew * 0.7)), fill=ink)
            draw.ellipse([ep[0] - ew * 0.45, ep[1] - eh * 0.72, ep[0] + ew * 0.05, ep[1] - eh * 0.22], fill=(255, 255, 255, int(235 * visible)))
    mp = cam.project(pt['mouth'])
    if mp is None:
        return
    mw = 0.17 * ppu
    if speaking:
        m = max(0.0, min(1.0, mouth))
        oh = (0.05 + 0.17 * m) * ppu
        if oh < 0.035 * ppu:
            draw.line([(mp[0] - mw * 0.8, mp[1]), (mp[0] + mw * 0.8, mp[1])], fill=ink, width=max(2, int(ppu * 0.03)))
        else:
            draw.ellipse([mp[0] - mw * 0.8, mp[1] - oh, mp[0] + mw * 0.8, mp[1] + oh], fill=(70, 28, 28, int(255 * visible)))
            if m > 0.45:
                draw.ellipse([mp[0] - mw * 0.45, mp[1], mp[0] + mw * 0.45, mp[1] + oh * 0.65], fill=(225, 95, 100, int(255 * visible)))
    elif active:
        draw.ellipse([mp[0] - mw * 0.85, mp[1] - mw * 0.4, mp[0] + mw * 0.85, mp[1] + mw * 0.55], fill=(70, 28, 28, int(255 * visible)))
    else:
        draw.arc([mp[0] - mw * 0.9, mp[1] - mw * 0.55, mp[0] + mw * 0.9, mp[1] + mw * 0.55], start=20, end=160, fill=ink, width=max(2, int(ppu * 0.03)))


# ---------- Pose (animazioni vere, scheletro snodato) ----------

def pose_for(ci, is_speaker, action, t, dur, speaking, mouth):
    p = {
        'arm_lx': -0.06 + math.sin(t * 2.2 + ci * 1.7) * 0.05,
        'arm_rx': -0.06 - math.sin(t * 2.2 + ci * 1.7) * 0.05,
        'arm_lz': 0.0, 'arm_rz': 0.0,
        'elbow_l': 0.22, 'elbow_r': 0.22,
        'leg_l': 0.0, 'leg_r': 0.0, 'knee_l': 0.0, 'knee_r': 0.0,
        'hop': 0.0, 'roll': math.sin(t * 1.8 + ci) * 0.02, 'twist': 0.0,
        'head_x': math.sin(t * 1.3 + ci) * 0.05, 't': t + ci * 0.7,
    }
    if is_speaker:
        if speaking:
            p['arm_rx'] = -0.55 - 0.55 * abs(math.sin(t * 2.9 + ci))
            p['arm_rz'] = 0.35 + 0.25 * abs(math.sin(t * 2.3))
            p['arm_lx'] = -0.30 - 0.25 * abs(math.sin(t * 2.1 + 0.7))
            p['elbow_r'] = 0.65 + 0.35 * abs(math.sin(t * 3.1))
            p['elbow_l'] = 0.50 + 0.30 * abs(math.sin(t * 2.7 + 0.4))
            p['roll'] += math.sin(t * 5.0) * 0.03
        if action == 'wave':
            p['arm_rz'] = 2.25 + 0.30 * math.sin(t * 11.0)
            p['arm_rx'] = -0.10
            p['elbow_r'] = 0.45 + 0.35 * math.sin(t * 11.0 + 1.0)
        elif action == 'point':
            p['arm_rx'] = -1.50
            p['arm_rz'] = 0.10
            p['elbow_r'] = 0.05
            p['arm_lx'] = -0.15
        elif action == 'jump':
            p['hop'] = abs(math.sin(t * math.pi * 2.0 / 1.15)) * 0.62
            p['arm_lz'] = 2.05
            p['arm_rz'] = 2.05
            p['leg_l'] = -0.30
            p['leg_r'] = 0.30
            p['knee_l'] = 0.45
            p['knee_r'] = 0.45
        elif action == 'dance':
            beat = t * 8.5
            p['hop'] = abs(math.sin(beat)) * 0.16
            p['twist'] = math.sin(beat) * 0.42
            p['roll'] = math.sin(beat) * 0.14
            p['arm_lz'] = 2.0 + 0.55 * math.sin(beat)
            p['arm_rz'] = 2.0 + 0.55 * math.sin(beat + math.pi)
            p['elbow_l'] = 0.9 + 0.4 * math.sin(beat + 1.0)
            p['elbow_r'] = 0.9 + 0.4 * math.sin(beat + math.pi + 1.0)
            p['leg_l'] = 0.28 * math.sin(beat)
            p['leg_r'] = -0.28 * math.sin(beat)
            p['knee_l'] = 0.22 + 0.15 * abs(math.sin(beat))
            p['knee_r'] = 0.22 + 0.15 * abs(math.sin(beat))
        elif action in ('walk', 'run'):
            sp = 10.5 if action == 'run' else 8.0
            sw = math.sin(t * sp)
            p['leg_l'] = sw * 0.72
            p['leg_r'] = -sw * 0.72
            p['knee_l'] = max(0.0, -sw) * (1.25 if action == 'run' else 0.75)
            p['knee_r'] = max(0.0, sw) * (1.25 if action == 'run' else 0.75)
            p['arm_lx'] = -sw * 0.60
            p['arm_rx'] = sw * 0.60
            p['elbow_l'] = 0.65
            p['elbow_r'] = 0.65
            p['hop'] = abs(math.sin(t * sp)) * 0.07
            p['roll'] = 0.03 * sw
    else:
        p['roll'] += math.sin(t * 1.4 + 2.0) * 0.03
        p['arm_lx'] = -0.15 - 0.05 * math.sin(t * 1.7)
        p['arm_rx'] = -0.15 + 0.05 * math.sin(t * 1.7)
    return p


# ---------- Sfondo (cielo HDRI-like + pavimento con texture procedurale) ----------

def make_sky(W, sky_h, env, bg_full):
    pal = ENVS[env]
    if bg_full is not None:
        try:
            iw, ih = bg_full.size
            scale = max(W / float(iw), sky_h / float(ih))
            nw, nh = max(1, int(iw * scale + 0.5)), max(1, int(ih * scale + 0.5))
            big = bg_full.resize((nw, nh), Image.LANCZOS)
            x0 = max(0, (nw - W) // 2)
            y0 = max(0, min(nh - sky_h, int(nh * 0.60) - sky_h // 2))
            return big.crop((x0, y0, x0 + W, y0 + sky_h)).convert('RGB')
        except Exception:
            pass
    top, bot = pal['sky']
    img = Image.new('RGB', (W, sky_h))
    d = ImageDraw.Draw(img)
    mid = mix(top, bot, 0.55)
    for y in range(sky_h):
        k = y / max(1, sky_h - 1)
        # cielo a 3 fasce (zenit, meta cielo, orizzonte): finto HDRI
        c = mix(top, mid, k / 0.55) if k < 0.55 else mix(mid, bot, (k - 0.55) / 0.45)
        d.line([(0, y), (W, y)], fill=c)
    # sole / luna / pianeta con alone (bloom del cielo)
    sx, sy, sr = int(W * 0.76), int(sky_h * 0.30), max(18, int(W * 0.07))
    sun = pal['sun']
    for r, a in ((sr * 3.2, 0.06), (sr * 2.4, 0.10), (sr * 1.5, 0.18), (sr, 0.95)):
        d.ellipse([sx - r, sy - r, sx + r, sy + r], fill=mix(bot, sun, a))
    if env in ('space', 'night'):
        rnd = lcg(11 if env == 'space' else 23)
        for _ in range(140):
            x, y = int(next(rnd) * W), int(next(rnd) * sky_h * 0.9)
            r = 1 + int(next(rnd) * 2)
            d.ellipse([x - r, y - r, x + r, y + r], fill=(240, 244, 255))
    if env == 'space':
        px, py, pr = int(W * 0.24), int(sky_h * 0.34), max(26, int(W * 0.10))
        d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=(198, 128, 84))
        d.ellipse([px - pr * 0.55, py - pr * 0.5, px + pr * 0.2, py + pr * 0.15], fill=(168, 102, 66))
        d.ellipse([px - pr * 1.9, py - pr * 0.3, px + pr * 1.9, py + pr * 0.3], outline=(230, 210, 180), width=max(2, pr // 10))
    elif env not in ('night', 'studio'):
        for i, (fx, fy, sc) in enumerate(((0.16, 0.22, 1.0), (0.5, 0.12, 0.75), (0.86, 0.38, 0.85))):
            bx, by, rr = int(W * fx), int(sky_h * fy), int(W * 0.07 * sc)
            for dx, dy, k in ((-rr, 0, 1.0), (0, -rr * 0.45, 1.25), (rr, 0, 1.0), (rr * 1.7, rr * 0.2, 0.7)):
                d.ellipse([bx + dx - rr * k, by + dy - rr * k * 0.55, bx + dx + rr * k, by + dy + rr * k * 0.55],
                          fill=mix(bot, (255, 255, 255), 0.72))
    return img.filter(ImageFilter.GaussianBlur(radius=0.6))


GROUND_TEX = {}


def ground_texture(W, H, hy, env):
    key = (W, H, env, hy // 8)
    if key in GROUND_TEX:
        return GROUND_TEX[key]
    gw, gh = max(8, W // 4), max(8, (H - hy) // 4 + 1)
    seed = sum(ord(c) for c in env) + 7
    tex = Image.new('L', (gw, gh))
    px = tex.load()
    for y in range(gh):
        for x in range(gw):
            n = fbm(x * 0.09, y * 0.16, seed, 3)
            px[x, y] = int(90 + n * 140)
    tex = tex.resize((W, gh * 4), Image.BILINEAR)
    GROUND_TEX[key] = tex
    return tex


def make_base(W, H, env, bg_full, cam_mid):
    pal = ENVS[env]
    hy = max(int(H * 0.18), min(int(H * 0.82), int(cam_mid.horizon_y())))
    base = Image.new('RGB', (W, H), pal['fog'])
    sky = make_sky(W, hy + 6, env, bg_full)
    base.paste(sky, (0, 0))
    d = ImageDraw.Draw(base)
    far = mix(pal['ground'], pal['fog'], 0.72)
    for y in range(hy, H):
        k = (y - hy) / max(1, H - hy - 1)
        d.line([(0, y), (W, y)], fill=mix(far, pal['ground'], min(1.0, k ** 0.55)))
    # texture procedurale (noise) sul terreno, in fusione morbida
    try:
        tex = ground_texture(W, H, hy, env)
        region = base.crop((0, hy, W, H)).convert('RGBA')
        tint = Image.merge('RGBA', (
            Image.new('L', region.size, 255), Image.new('L', region.size, 255),
            Image.new('L', region.size, 255), tex.crop((0, 0, W, H - hy)).point(lambda v: int(v * 0.16))))
        region = Image.alpha_composite(region, tint)
        base.paste(region.convert('RGB'), (0, hy))
    except Exception:
        pass
    return base, hy


def add_volumetrics(img, env, hy, seed):
    """Nebbia volumetrica e raggi di luce (god rays) finti in screen-space."""
    W, H = img.size
    pal = ENVS[env]
    rays = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays, 'RGBA')
    sun = pal['sun']
    sx, sy = W * 0.78, hy * 0.24
    rnd = lcg(seed + 5)
    strength = 10 if env in ('night', 'space', 'studio') else 20
    for i in range(6):
        ang = 1.90 + (i - 2.5) * 0.15 + (next(rnd) - 0.5) * 0.06
        spread = 0.045 + next(rnd) * 0.055
        length = H * (0.80 + next(rnd) * 0.45)
        p1 = (sx + math.cos(ang - spread) * length, sy + math.sin(ang - spread) * length)
        p2 = (sx + math.cos(ang + spread) * length, sy + math.sin(ang + spread) * length)
        rd.polygon([(sx, sy), p1, p2], fill=sun + (strength,))
    # foschia volumetrica bassa sopra il pavimento
    haze = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    hd = ImageDraw.Draw(haze, 'RGBA')
    hd.rectangle([0, hy - int(H * 0.03), W, hy + int(H * 0.10)], fill=pal['fog'] + (26,))
    rays = Image.alpha_composite(rays.filter(ImageFilter.GaussianBlur(18)),
                                 haze.filter(ImageFilter.GaussianBlur(14)))
    return Image.alpha_composite(img.convert('RGBA'), rays).convert('RGB')


# ---------- Oggetti di scena 3D (geometria procedurale) ----------

def car_parts(cx, cz, body_col, head=(255, 240, 190)):
    parts = []

    def p(lo, hi, col, em=0.0, mat=None, part='body'):
        parts.append((lo, hi, col, em, mat, part))
    bm = {'rough': 0.16, 'coat': 1.0, 'metal': 0.35}     # carrozzeria con clear coat
    gm = {'rough': 0.05, 'coat': 1.0, 'metal': 0.10}     # vetri
    tm = {'rough': 0.85, 'metal': 0.0}                   # gomme
    hm = {'rough': 0.20, 'metal': 0.90, 'coat': 0.50}    # cerchi
    dm = {'rough': 0.88, 'metal': 0.0}
    # corpo principale e cofano
    p((cx - 1.0, 0.42, cz - 2.15), (cx + 1.0, 0.95, cz + 2.15), body_col, 0.0, bm)
    p((cx - 0.94, 0.95, cz + 1.05), (cx + 0.94, 1.02, cz + 2.10), shade(body_col, 0.95), 0.0, bm)
    # abitacolo
    p((cx - 0.86, 0.95, cz - 1.15), (cx + 0.86, 1.55, cz + 0.55), shade(body_col, 0.92), 0.0, bm)
    # vetri (trasparenti/lucidi: parabrezza, lunotto, laterali)
    p((cx - 0.80, 1.02, cz + 0.55), (cx + 0.80, 1.46, cz + 0.60), (18, 26, 40), 0.0, gm)
    p((cx - 0.80, 1.02, cz - 1.20), (cx + 0.80, 1.46, cz - 1.15), (18, 26, 40), 0.0, gm)
    p((cx - 0.90, 1.04, cz - 0.95), (cx - 0.86, 1.44, cz + 0.35), (18, 26, 40), 0.0, gm)
    p((cx + 0.86, 1.04, cz - 0.95), (cx + 0.90, 1.44, cz + 0.35), (18, 26, 40), 0.0, gm)
    # dettagli abitacolo visibili oltre i vetri: sedili e volante
    p((cx - 0.55, 1.00, cz - 0.25), (cx - 0.15, 1.32, cz + 0.05), (40, 34, 38), 0.0, dm)
    p((cx + 0.15, 1.00, cz - 0.25), (cx + 0.55, 1.32, cz + 0.05), (40, 34, 38), 0.0, dm)
    p((cx - 0.18, 1.05, cz + 0.34), (cx + 0.18, 1.20, cz + 0.40), (24, 24, 28), 0.0, dm)
    # linee dei pannelli (panel gaps) sui fianchi e tra cofano e sportello
    for gz in (cz - 0.35, cz + 0.90):
        p((cx - 1.006, 0.44, gz - 0.018), (cx - 0.994, 0.94, gz + 0.018), (12, 12, 16), 0.0, dm)
        p((cx + 0.994, 0.44, gz - 0.018), (cx + 1.006, 0.94, gz + 0.018), (12, 12, 16), 0.0, dm)
    p((cx - 0.94, 1.022, cz + 1.04), (cx + 0.94, 1.030, cz + 1.075), (12, 12, 16), 0.0, dm)
    # fari emissivi e fanali
    for sx in (-0.62, 0.62):
        p((cx + sx - 0.20, 0.62, cz + 2.13), (cx + sx + 0.20, 0.82, cz + 2.18), head, 0.95)
        p((cx + sx - 0.22, 0.62, cz - 2.18), (cx + sx + 0.22, 0.82, cz - 2.13), (255, 60, 50), 0.90)
    # mascherina
    p((cx - 0.38, 0.50, cz + 2.13), (cx + 0.38, 0.72, cz + 2.17), (20, 22, 26), 0.0, {'rough': 0.35, 'metal': 0.6})
    # ruote con cerchi in lega
    for sx in (-0.98, 0.98):
        for sz in (-1.35, 1.35):
            p((cx + sx - 0.14, 0.0, cz + sz - 0.36), (cx + sx + 0.14, 0.72, cz + sz + 0.36), (22, 22, 26), 0.0, tm, 'wheel')
            p((cx + sx - 0.16, 0.20, cz + sz - 0.20), (cx + sx + 0.16, 0.52, cz + sz + 0.20), (170, 175, 185), 0.0, hm, 'wheel')
            p((cx + sx - 0.17, 0.33, cz + sz - 0.07), (cx + sx + 0.17, 0.39, cz + sz + 0.07), (60, 64, 72), 0.0, hm, 'wheel')
    return parts


def build_props(env, seed):
    """Lista di scatole 3D nel mondo: (lo, hi, colore, emissivo, materiale) + auto animate."""
    rnd = lcg(seed + 17)
    boxes = []
    cars = []

    def add(cx, cz, w, h, d, col, y0=0.0, em=0.0, mat=None):
        boxes.append(((cx - w / 2, y0, cz - d / 2), (cx + w / 2, y0 + h, cz + d / 2), col, em, mat))

    kind = ENVS[env]['props']
    if kind == 'studio':
        add(0, -7.2, 16.0, 5.6, 0.4, (44, 56, 84), mat={'rough': 0.7})
        add(-7.8, -1.0, 0.4, 5.6, 12.5, (38, 48, 72), mat={'rough': 0.7})
        add(7.8, -1.0, 0.4, 5.6, 12.5, (38, 48, 72), mat={'rough': 0.7})
        add(0, -1.0, 16.0, 0.25, 12.5, (24, 30, 48), y0=5.5)
        add(-3.2, -1.0, 2.6, 0.12, 2.2, (150, 230, 255), y0=5.32, em=0.9)
        add(3.2, -1.0, 2.6, 0.12, 2.2, (150, 230, 255), y0=5.32, em=0.9)
        for i in range(5):
            x = -5.6 + i * 2.8
            add(x, -6.6, 1.6, 0.9, 0.9, (70, 54, 42), mat={'rough': 0.5})
            add(x, -6.85, 1.25, 0.75, 0.10, (40, 120, 180), y0=1.05, em=0.8)
            add(x, -6.85, 1.0, 0.5, 0.06, (120, 210, 255), y0=1.15, em=1.0)
            # cornice del monitor (panel gap)
            add(x, -6.82, 1.36, 0.06, 0.12, (18, 22, 32), y0=1.78)
    elif kind == 'buildings' or kind == 'lights':
        night = kind == 'lights'
        for i in range(7):
            side = -1 if i % 2 == 0 else 1
            cx = side * (4.2 + next(rnd) * 4.0)
            cz = -5.5 - next(rnd) * 6.0
            bw = 1.8 + next(rnd) * 1.6
            bh = 3.2 + next(rnd) * 5.0
            base = (34, 40, 78) if night else (86, 96, 124 + int(next(rnd) * 26))
            mat = {'rough': 0.28 + next(rnd) * 0.2, 'coat': 0.5, 'metal': 0.2} if night else {'rough': 0.75}
            add(cx, cz, bw, bh, bw, base, mat=mat)
            # cornicione e cornici (geometria procedurale)
            add(cx, cz, bw + 0.24, 0.16, bw + 0.24, shade(base, 1.15), y0=bh, mat=mat)
            # finestre luminose a fasce con telaio scuro
            floors = max(1, int(bh / 1.1))
            for fl in range(floors):
                wy = 0.55 + fl * 1.1
                if wy + 0.55 > bh:
                    break
                col = (255, 220, 130) if (night or next(rnd) > 0.4) else (140, 190, 230)
                add(cx, cz + bw / 2 + 0.03, bw + 0.06, 0.54, 0.04, shade(base, 0.7), y0=wy - 0.06)
                add(cx, cz + bw / 2 + 0.05, bw * 0.72, 0.42, 0.05, col, y0=wy, em=0.85)
        for i in range(4):
            x = -5.5 + i * 3.7
            z = -2.6 - (i % 2) * 1.8
            add(x, z, 0.16, 3.4, 0.16, (40, 42, 56), mat={'rough': 0.3, 'metal': 0.7})
            add(x, z, 0.55, 0.22, 0.55, (255, 232, 160), y0=3.42, em=1.0)
        # auto parcheggiate (solo citta/notte): dettagli auto, clear coat, fari, sospensioni
        cars.append(((-3.5, 0.0, -3.4), car_parts(-3.5, -3.4, (196, 46, 42))))
        cars.append(((3.4, 0.0, -4.4), car_parts(3.4, -4.4, (40, 100, 196))))
    else:
        n = 9
        for i in range(n):
            side = -1 if i % 2 == 0 else 1
            cx = side * (3.0 + next(rnd) * 5.5)
            cz = -1.0 - next(rnd) * 7.5
            if kind == 'pines':
                h = 2.6 + next(rnd) * 1.6
                add(cx, cz, 0.38, 0.9, 0.38, (104, 74, 48), mat={'rough': 0.8})
                for k in range(3):
                    ww = 2.2 - k * 0.55
                    add(cx, cz, ww, 0.75, ww, (238, 246, 255) if k else (200, 224, 240), y0=0.7 + k * 0.65, mat={'rough': 0.85})
            elif kind == 'palms':
                h = 3.4 + next(rnd) * 1.4
                for k in range(4):
                    add(cx + k * 0.12, cz, 0.30, h / 4, 0.30, (132, 96, 58), y0=k * h / 4, mat={'rough': 0.8})
                top = h + 0.1
                for a in range(5):
                    ang = a * (2 * math.pi / 5)
                    add(cx + math.cos(ang) * 0.8 + 0.36, cz + math.sin(ang) * 0.8, 1.5, 0.14, 0.55, (52, 148, 72), y0=top, mat={'rough': 0.7})
            elif kind == 'rocks':
                w = 1.0 + next(rnd) * 2.0
                h = 0.7 + next(rnd) * 1.4
                col = (150, 150, 164) if env == 'space' else ((228, 184, 112) if env == 'desert' else (128, 130, 138))
                add(cx, cz, w, h, w * 0.8, col, y0=0.0 if env != 'space' else 0.6 + next(rnd) * 2.2, mat={'rough': 0.8})
            else:
                h = 2.4 + next(rnd) * 1.4
                add(cx, cz, 0.42, h * 0.6, 0.42, (100, 70, 44), mat={'rough': 0.8})
                add(cx, cz, 2.2, 1.5, 2.2, (52, 134, 66), y0=h * 0.5, mat={'rough': 0.85})
                add(cx, cz, 1.6, 1.2, 1.6, (72, 158, 82), y0=h * 0.5 + 1.0, mat={'rough': 0.85})
        for i in range(4):
            cx = (next(rnd) - 0.5) * 9.0
            cz = -3.0 - next(rnd) * 4.0
            w = 0.5 + next(rnd) * 0.7
            add(cx, cz, w, w * 0.6, w, (150, 150, 160) if env != 'beach' else (214, 196, 156), mat={'rough': 0.8})
    return boxes, cars


# ---------- Parlato e titolo ----------

def make_caption(W, H, line, name, color, tail_x, highlight_idx=None):
    w, h = W - 20, H
    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    probe = ImageDraw.Draw(layer)
    size = 33
    fnt = font(size)
    lines = wrap(probe, line, fnt, w - 60)
    while len(lines) > 3 and size > 22:
        size -= 3
        fnt = font(size)
        lines = wrap(probe, line, fnt, w - 60)
    fname = font(21)
    line_h = int(size * 1.32)
    pad_x, pad_y = 24, 16
    name_h = 36
    box_h = pad_y * 2 + name_h + line_h * len(lines) - 6
    bottom = H - 12
    top = bottom - box_h
    box = [0, top, w - 1, bottom]
    ImageDraw.Draw(layer, 'RGBA').rounded_rectangle(box, radius=24, fill=(10, 12, 20, 232), outline=(255, 255, 255, 42), width=2)
    d = ImageDraw.Draw(layer, 'RGBA')
    d.rounded_rectangle([pad_x, top + pad_y - 4, pad_x + int(d.textlength(name, font=fname)) + 26, top + pad_y + 26], radius=13, fill=color + (255,))
    d.text((pad_x + 13, top + pad_y + 1), name, font=fname, fill=(255, 255, 255, 255))
    yy = top + pad_y + name_h
    if highlight_idx is None:
        for ln in lines:
            tw = d.textlength(ln, font=fnt)
            d.text(((w - tw) / 2, yy), ln, font=fnt, fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=(8, 10, 18, 230))
            yy += line_h
    else:
        # Sottotitoli Karaoke parola-per-parola (#63): evidenzia la parola pronunciata ora.
        wi = 0
        sp_w = d.textlength(' ', font=fnt)
        for ln in lines:
            words_ln = ln.split(' ')
            tw = d.textlength(ln, font=fnt)
            xx = (w - tw) / 2
            for wd in words_ln:
                ww = d.textlength(wd, font=fnt)
                if wi == highlight_idx:
                    d.rounded_rectangle([xx - 7, yy - 3, xx + ww + 7, yy + size + 5], radius=10, fill=color + (235,))
                    d.text((xx, yy), wd, font=fnt, fill=(255, 248, 180, 255), stroke_width=2, stroke_fill=(8, 10, 18, 245))
                elif wi < highlight_idx:
                    d.text((xx, yy), wd, font=fnt, fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=(8, 10, 18, 230))
                else:
                    d.text((xx, yy), wd, font=fnt, fill=(195, 206, 220, 225), stroke_width=2, stroke_fill=(8, 10, 18, 210))
                xx += ww + sp_w
                wi += 1
            yy += line_h
    tx = max(pad_x + 44, min(w - pad_x - 44, tail_x - 10))
    d.polygon([(tx - 20, top + 2), (tx + 20, top + 2), (tx, top - 24)], fill=(10, 12, 20, 232))
    return layer


def make_title(W, title):
    title = clean(title)
    if not title:
        return None
    layer = Image.new('RGBA', (W, 96), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, 'RGBA')
    fnt = font(27)
    while d.textlength(title, font=fnt) > W - 90 and len(title) > 6:
        title = title[:-2]
    tw = d.textlength(title, font=fnt)
    x = (W - tw) / 2
    d.rounded_rectangle([x - 22, 18, x + tw + 22, 72], radius=22, fill=(10, 12, 20, 165))
    d.text((x + 2, 30), title, font=fnt, fill=(0, 0, 0, 160))
    d.text((x, 28), title, font=fnt, fill=(255, 255, 255, 255))
    return layer


# ---------- Audio e sincrono ----------

def audio_envelope(src, fps, dur):
    n = max(1, int(round(dur * fps)))
    if not src or not os.path.exists(src):
        return []
    try:
        res = subprocess.run(
            ['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'],
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=True,
            timeout=30, **({'creationflags': 0x08000000} if os.name == 'nt' else {}))
        pcm = array.array('h')
        pcm.frombytes(res.stdout[:len(res.stdout) - (len(res.stdout) % 2)])
    except Exception:
        return []
    if not pcm:
        return []
    spf = 16000 / float(fps)
    env = []
    for fi in range(n):
        a = int(fi * spf)
        b = min(len(pcm), int((fi + 1) * spf))
        if b <= a:
            env.append(0.0)
            continue
        s2 = 0.0
        for i in range(a, b):
            v = pcm[i] / 32768.0
            s2 += v * v
        env.append(math.sqrt(s2 / (b - a)))
    peak = max(env) or 1.0
    env = [min(1.0, (e / peak) ** 0.65) for e in env]
    out, prev = [], 0.0
    for e in env:
        prev = max(e, prev * 0.55)
        out.append(prev)
    return out


def build_audio(cfg, work):
    out_wav = os.path.join(work, 'full.wav')
    params = None
    with wave.open(out_wav, 'wb') as wf:
        for i, sc in enumerate(cfg['scenes']):
            dur = max(1.0, float(sc.get('duration') or 3))
            wav_i = os.path.join(work, f'pad-{i + 1}.wav')
            src = sc.get('audio')
            if src and os.path.exists(src):
                cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-af', 'apad', '-t', f'{dur:.3f}',
                       '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', wav_i]
            else:
                cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-t', f'{dur:.3f}',
                       '-i', 'anullsrc=r=44100:cl=stereo', '-c:a', 'pcm_s16le', wav_i]
            subprocess.run(cmd, check=True, **({'creationflags': 0x08000000} if os.name == 'nt' else {}))
            with wave.open(wav_i, 'rb') as r:
                if params is None:
                    params = r.getparams()
                    wf.setparams(params)
                wf.writeframes(r.readframes(r.getnframes()))
    return out_wav


def caption_chunks(line, env, dur, fps):
    words = clean(line).split()
    if not words:
        return [(0.0, dur, '')]
    speech_end = dur
    if env:
        last = 0
        for i, e in enumerate(env):
            if e > 0.06:
                last = i
        speech_end = min(dur, max(0.5, (last + 1) / float(fps))) if last else dur
    nch = 1 if len(words) <= 6 else (2 if len(words) <= 11 else 3)
    cuts = [i + 1 for i, w in enumerate(words) if re.search(r'[,.;:!?…]$', w) and i + 1 < len(words)]
    bounds = [0]
    for c in range(1, nch):
        want = round(len(words) * c / nch)
        cand = [b for b in cuts if b > bounds[-1] + 1 and b < len(words)]
        pick = min(cand, key=lambda b: abs(b - want)) if cand else want
        bounds.append(pick)
    bounds.append(len(words))
    chunks = []
    for c in range(len(bounds) - 1):
        start, end = bounds[c], bounds[c + 1]
        part = ' '.join(words[start:end])
        t0 = speech_end * (start / float(len(words)))
        t1 = speech_end * (end / float(len(words))) if c < len(bounds) - 2 else dur
        if part:
            chunks.append((t0, t1, part))
    return chunks or [(0.0, dur, ' '.join(words))]


# ---------- Inquadrature della telecamera ----------

SHOTS3D = [
    {'ang': 0.36, 'dist': 8.0, 'h': 2.4, 'ly': 1.55, 'pan': 0.50, 'push': 0.90},
    {'ang': -0.42, 'dist': 7.2, 'h': 1.45, 'ly': 1.50, 'pan': -0.45, 'push': 0.82},
    {'ang': 0.08, 'dist': 9.4, 'h': 3.0, 'ly': 1.65, 'pan': 0.35, 'push': 1.0},
    {'ang': 0.60, 'dist': 6.3, 'h': 2.0, 'ly': 1.60, 'pan': -0.40, 'push': 0.74},
]
CAM_FOV = 44.0


def aspect_scale(W, H):
    return max(1.0, (H / float(W)) / 1.25)


def scene_camera(W, H, shot, progress, env_shift, kind_s):
    sc = aspect_scale(W, H)
    ang = shot['ang'] + shot['pan'] * (progress - 0.5) * 0.9 + math.sin(kind_s) * 0.04
    dist = shot['dist'] * sc * (1.0 - 0.10 * shot['push'] * progress)
    h = shot['ly'] + (shot['h'] - shot['ly']) * (0.9 + 0.35 * sc) + env_shift
    ly = shot['ly']
    target = (0.0, ly, 0.0)
    pos = (target[0] + math.sin(ang) * dist, h, target[2] + math.cos(ang) * dist)
    return Camera(W, H, pos, target, CAM_FOV)


def mid_camera(W, H, shot):
    sc = aspect_scale(W, H)
    dist = shot['dist'] * sc
    h = shot['ly'] + (shot['h'] - shot['ly']) * (0.9 + 0.35 * sc)
    return Camera(W, H, (math.sin(shot['ang']) * dist, h, math.cos(shot['ang']) * dist), (0.0, shot['ly'], 0.0), CAM_FOV)


# ---------- Scena 3D ----------

def setup_scene_positions(n):
    if n == 1:
        return {0: (0.0, 0.75)}, {0: 0.0}
    if n == 2:
        return {0: (-1.25, 0.15), 1: (1.25, 0.15)}, {0: 0.20, 1: -0.20}
    return {0: (-2.35, -0.15), 1: (0.0, -0.35), 2: (2.35, -0.15)}, {0: 0.32, 1: 0.0, 2: -0.32}


def lerp(a, b, k):
    return a + (b - a) * k


def render_scene(W, H, fps, si, sc, chars, env, bg_full, title_layer, captions, transitions, kind, prev_rgb, gframe, out_proc, state):
    pal = ENVS[env]
    fog_col = pal['fog']
    shot = SHOTS3D[si % len(SHOTS3D)]
    cam_mid = mid_camera(W, H, shot)
    base_bg, hy = make_base(W, H, env, bg_full, cam_mid)
    base_bg = add_volumetrics(base_bg, env, hy, 100 + si * 31)
    # depth of field: lo sfondo e leggermente sfocato, i personaggi restano nitidi
    bg_soft = base_bg.filter(ImageFilter.GaussianBlur(radius=max(1.0, W / 480.0)))
    boxes, cars = build_props(env, 100 + si * 31)
    rndp = lcg(1337 + si * 13)
    particles = [(next(rndp), next(rndp), next(rndp)) for _ in range(80 if env in ('snow', 'space', 'night') else 0)]
    theme_all = ' '.join([str(sc.get('background') or ''), str(sc.get('line') or '')]).lower()
    rainy = any(k in theme_all for k in ('rain', 'pioggia', 'storm', 'temporale', 'rally'))
    snowy = env == 'snow' or any(k in theme_all for k in ('snow', 'neve'))
    dur = max(1.0, float(sc.get('duration') or 3))
    speaker = state['by_name'].get(str(sc.get('speaker', '')).lower(), 0)
    if speaker >= len(chars):
        speaker = 0
    action = str(sc.get('action') or 'none').lower()
    if action not in ACTIONS:
        action = 'none'
    envv = audio_envelope(sc.get('audio'), fps, dur)
    chunks = caption_chunks(sc.get('line') or '', envv, dur, fps)
    base_pos, base_yaw = setup_scene_positions(len(chars))
    act_char = chars[speaker] if chars else {'name': 'Voce', 'color': '#3b82d6'}
    karaoke = bool(state.get('karaoke'))
    char_col = hexrgb(act_char.get('color'), (59, 130, 214))
    char_nm = act_char.get('name', 'Voce')
    if karaoke:
        caps = []
        for _, _, part in chunks:
            n_words = max(1, len(clean(part).split()))
            caps.append([make_caption(W, H, part, char_nm, char_col, W * 0.5, highlight_idx=wi) for wi in range(n_words)])
    else:
        caps = [make_caption(W, H, part, char_nm, char_col, W * 0.5) for _, _, part in chunks]
    frames_n = max(1, int(round(dur * fps)))
    fade_from = prev_rgb.copy() if (si > 0 and transitions and prev_rgb is not None) else None
    gframe0 = gframe
    for fi in range(frames_n):
        lt = fi / fps
        gt = (gframe0 + fi) / fps
        progress = lt / dur
        cam = scene_camera(W, H, shot, progress, 0.0, si + gt * 0.35)
        frame = bg_soft.copy().convert('RGBA')
        ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov, 'RGBA')
        # particelle meteo (pioggia con schizzi, neve, stelle/polvere)
        if rainy:
            for k in range(54):
                rx0 = ((k * 173 + gt * 900) % (W + 80)) - 40
                ry0 = ((k * 97 + gt * 1500) % (H * 0.78))
                od.line([(rx0, ry0), (rx0 - 6, ry0 + 26)], fill=(220, 234, 255, 130), width=2)
                if k % 4 == 0:
                    od.ellipse([rx0 - 8, H * 0.80 + (k % 7) * 14, rx0 + 8, H * 0.80 + (k % 7) * 14 + 6], outline=(220, 234, 255, 110), width=2)
        if snowy:
            for (px, py, pz) in particles:
                sx = (px * W + math.sin(gt * 0.9 + py * 9) * 26) % W
                sy = (py * H + gt * (40 + pz * 70)) % max(1, int(H * 0.86))
                r = 2 + pz * 3
                od.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(255, 255, 255, 190))
        if env == 'space' and not snowy:
            for (px, py, pz) in particles:
                sx = (px * W + gt * 12 * (pz - 0.5)) % W
                sy = (py * H * 0.75 + gt * 8) % max(1, int(H * 0.72))
                r = 1 + pz * 2
                od.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(230, 238, 255, 170))
        if env in ('night', 'city', 'studio') and not rainy and not snowy:
            # polvere/mosche luminose in controluce
            rnd_d = lcg(555 + si)
            for k in range(26):
                px, py, pz = next(rnd_d), next(rnd_d), next(rnd_d)
                sx = (px * W + math.sin(gt * 0.5 + k) * 18) % W
                sy = (py * H * 0.75 + math.cos(gt * 0.4 + k * 1.7) * 14) % max(1, int(H * 0.8))
                r = 1.2 + pz * 2.0
                od.ellipse([sx - r, sy - r, sx + r, sy + r], fill=pal['sun'] + (70,))
        # pavimento a piastrelle in prospettiva con variazioni di texture procedurali
        tile = 1.5
        shine = pal.get('shine', 0.2)
        for tx in range(-8, 9):
            for tz in range(-11, 7):
                x0, x1 = tx * tile, (tx + 1) * tile
                z0, z1 = tz * tile, (tz + 1) * tile
                jitter = (h2(tx, tz, 3 + si) - 0.5) * 0.10
                c = mix(pal['ground'] if ((tx + tz) % 2 == 0) else pal['ground2'], (255, 255, 255) if jitter > 0 else (0, 0, 0), abs(jitter))
                pts = [(x0, 0.0, z0), (x1, 0.0, z0), (x1, 0.0, z1), (x0, 0.0, z1)]
                pr = [cam.project(p) for p in pts]
                if any(p is None for p in pr):
                    continue
                depth = cam.depth(((x0 + x1) / 2, 0.0, (z0 + z1) / 2))
                if depth > 30:
                    continue
                fk = min(0.82, max(0.0, (depth - 6.0) / 22.0))
                col = mix(c, fog_col, fk)
                od.polygon([(p[0], p[1]) for p in pr], fill=col + (255,))
        # riflessi planari sul pavimento (piastrelle lucide: bagliore del cielo)
        if shine > 0:
            refl_y = hy
            gloss = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            gd = ImageDraw.Draw(gloss, 'RGBA')
            for gx in range(0, W, max(4, W // 24)):
                a = int(255 * shine * 0.10)
                gd.rectangle([gx, refl_y, gx + max(4, W // 24), refl_y + int(H * 0.03)], fill=pal['sun'] + (a,))
            ov = Image.alpha_composite(ov, gloss.filter(ImageFilter.GaussianBlur(8)))
            od = ImageDraw.Draw(ov, 'RGBA')
        frame = Image.alpha_composite(frame, ov)
        # raccolta facce 3D: oggetti (con auto animate) + personaggi
        faces = []
        for lo, hi, col, em, mat in boxes:
            xf_box(faces, cam, lambda p: p, lo, hi, col, fog_col, em, mat)
        for ci_car, (root_car, parts) in enumerate(cars):
            cx, _cy, cz = root_car
            for lo, hi, col, em, mat, part in parts:
                if part == 'body':
                    dy = math.sin(gt * 7.5 + cx) * 0.035      # escursione sospensioni
                    dz = 0.0
                else:
                    dy = abs(math.sin(gt * 11.0 + cz)) * 0.02  # ruote che seguono il terreno
                    dz = 0.0
                l2 = (lo[0], lo[1] + dy, lo[2] + dz)
                h2v = (hi[0], hi[1] + dy, hi[2] + dz)
                xf_box(faces, cam, lambda p: p, l2, h2v, col, fog_col, em, mat)
        # ombre morbide + ombre di contatto su un livello sfocato
        shadows = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        sdw = ImageDraw.Draw(shadows, 'RGBA')
        # ombra proiettata dalle auto
        for ci_car, (root_car, parts) in enumerate(cars):
            cx, _cy, cz = root_car
            sh = [(cx - 1.25, 0.01, cz - 2.35), (cx + 1.25, 0.01, cz - 2.35), (cx + 1.25, 0.01, cz + 2.35), (cx - 1.25, 0.01, cz + 2.35)]
            pr = [cam.project(p) for p in sh]
            if all(p is not None for p in pr):
                sdw.polygon([(p[0], p[1]) for p in pr], fill=(0, 0, 0, 110))
        # ombre personaggi: ellisse morbida spostata dalla luce + contatto sotto i piedi
        for ci in range(len(chars)):
            bx, bz = base_pos.get(ci, (0.0, 0.0))
            if ci == speaker and action in ('walk', 'run') and lt < 1.1:
                bx = bx + (1 if bx >= 0 else -1) * 4.2 * (1 - min(1.0, lt / 1.1)) ** 2
            sh = [(bx - 0.72, 0.01, bz - 0.55), (bx + 0.72, 0.01, bz - 0.55), (bx + 0.72, 0.01, bz + 0.55), (bx - 0.72, 0.01, bz + 0.55)]
            pr = [cam.project(p) for p in sh]
            if all(p is not None for p in pr):
                bb = [min(p[0] for p in pr), min(p[1] for p in pr), max(p[0] for p in pr), max(p[1] for p in pr)]
                ox, oy = (bb[2] - bb[0]) * 0.18, (bb[3] - bb[1]) * 0.22
                sdw.ellipse([bb[0] + ox, bb[1] + oy, bb[2] + ox, bb[3] + oy], fill=(0, 0, 0, 105))
                sdw.ellipse([bb[0] + (bb[2] - bb[0]) * 0.22, bb[1] + (bb[3] - bb[1]) * 0.20,
                             bb[2] - (bb[2] - bb[0]) * 0.22, bb[3] - (bb[3] - bb[1]) * 0.16], fill=(0, 0, 0, 95))
        shadows = shadows.filter(ImageFilter.GaussianBlur(max(2.0, W / 150.0)))
        frame = Image.alpha_composite(frame, shadows)
        d = ImageDraw.Draw(frame, 'RGBA')
        roots, yaws, poses = {}, {}, {}
        for ci in range(len(chars)):
            ch = chars[ci]
            active = ci == speaker
            bx, bz = base_pos.get(ci, (0.0, 0.0))
            yaw = base_yaw.get(ci, 0.0)
            if active and action in ('walk', 'run') and lt < 1.1:
                k = lt / 1.1
                edge = -1 if bx <= 0 else 1
                bx = bx + edge * 4.6 * (1 - k) ** 2
                yaw = yaw + edge * 0.9 * (1 - k)
            if active:
                kf = min(1.0, lt / 0.45)
                bz = lerp(bz, 0.80, kf)
                yaw = lerp(yaw, 0.0, kf)
            else:
                sx, sz = base_pos.get(speaker, (0.0, 0.8))
                look = math.atan2(sx - bx, max(0.4, (sz + 0.8) - bz))
                yaw = base_yaw.get(ci, 0.0) + max(-0.55, min(0.55, look * 0.45))
            mouth = 0.0
            speaking = False
            if active:
                mouth = envv[fi] if (envv and fi < len(envv)) else (0.5 + 0.5 * abs(math.sin(lt * 17.0)))
                speaking = active and ((mouth > 0.05) if envv else lt < max(0.2, dur - 0.28))
            pose = pose_for(ci, active, action if active else 'none', lt, dur, speaking, mouth)
            roots[ci] = (bx, 0.0, bz)
            yaws[ci] = yaw
            poses[ci] = pose
            draw_char3d(faces, cam, ch, roots[ci], yaw, pose, mouth, speaking, 0.0, fog_col, 0.0 if active else 0.35)
        # riflessi planari dei personaggi sul pavimento (specchiati in y, sfocati e trasparenti)
        refl_faces = []
        for ci in range(len(chars)):
            draw_char3d(refl_faces, cam, chars[ci], roots[ci], yaws[ci], poses[ci], 0.0, False, 0.0, fog_col, 0.0, mirror=True)
        if refl_faces:
            refl_faces.sort(key=lambda f: -f[0])
            refl = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            rd = ImageDraw.Draw(refl, 'RGBA')
            for depth, proj, col, out in refl_faces:
                rd.polygon([(p[0], p[1]) for p in proj], fill=shade(col, 0.75) + (int(120 * min(1.0, (0.35 + shine))),))
            refl = refl.filter(ImageFilter.GaussianBlur(max(2.0, W / 200.0)))
            frame = Image.alpha_composite(frame, refl)
            d = ImageDraw.Draw(frame, 'RGBA')
        faces.sort(key=lambda f: -f[0])
        for depth, proj, col, out in faces:
            d.polygon([(p[0], p[1]) for p in proj], fill=col, outline=out)
        # tratti del viso (occhi, bocca) sopra i poligoni
        for ci in range(len(chars)):
            ch = chars[ci]
            active = ci == speaker
            kind_c = char_kind(ch)
            hs = head_scale(kind_c)
            head = part_xf(roots[ci], yaws[ci] + poses[ci].get('twist', 0.0), (0.0, 2.34, 0.0), rz=poses[ci].get('roll', 0.0))
            face = head((0.0, 0.44 * hs, 0.345 * hs + 0.006))
            el = head((-0.17 * hs, 0.46 * hs, 0.36 * hs))
            er = head((0.17 * hs, 0.46 * hs, 0.36 * hs))
            mo = head((0.0, 0.24 * hs, 0.36 * hs))
            mouth = (envv[fi] if (envv and fi < len(envv)) else (0.5 + 0.5 * abs(math.sin(lt * 17.0)))) if active else 0.0
            speaking = active and ((mouth > 0.05) if envv else lt < max(0.2, dur - 0.28))
            pt = {'face': face, 'eye_l': el, 'eye_r': er, 'mouth': mo, 'yaw': yaws[ci] + poses[ci].get('twist', 0.0), 'kind': kind_c, 'hs': hs}
            draw_face_features(d, cam, pt, mouth, speaking, active, gt)
        # titolo e parlato
        if title_layer is not None:
            frame.alpha_composite(title_layer, (0, 22))
        ci_chunk = 0
        for ci2, (t0, t1, _) in enumerate(chunks):
            if t0 <= lt < t1:
                ci_chunk = ci2
                break
            if lt >= t1:
                ci_chunk = ci2
        if captions:
            if karaoke:
                t0, t1, _ = chunks[ci_chunk]
                w_layers = caps[ci_chunk]
                frac = max(0.0, min(0.999, (lt - t0) / max(0.05, t1 - t0)))
                wi = min(len(w_layers) - 1, int(frac * len(w_layers)))
                frame.alpha_composite(w_layers[wi], (10, 0))
            else:
                frame.alpha_composite(caps[ci_chunk], (10, 0))
        cur_rgb = frame.convert('RGB')
        if fade_from is not None and lt < 0.35:
            cur_rgb = Image.blend(fade_from, cur_rgb, min(1.0, lt / 0.35))
        prev_rgb = cur_rgb
        out_proc.stdin.write(cur_rgb.tobytes())
        gframe += 1
    return prev_rgb, gframe


def gi_shake(si):
    return si


# Bloom + motion blur + color grade + vignettatura + grana (ffmpeg)
V_FILTER = (
    "[0:v]split=2[base][b];"
    "[b]gblur=sigma=16,curves=all='0/0 0.55/0 1/1'[glow];"
    "[base][glow]blend=all_mode=screen:all_opacity=0.42[bl];"
    "[bl]tmix=frames=2:weights='3 1',"
    "eq=contrast=1.06:saturation=1.14:brightness=0.012:gamma=1.02,"
    "colorbalance=rs=0.04:gs=0.01:bs=-0.03:rh=0.03:bh=0.04,"
    "vignette=angle=PI/5,noise=alls=4:allf=t[v]"
)


def main():
    cfg_path = sys.argv[1]
    with open(cfg_path, 'r', encoding='utf-8') as fh:
        cfg = json.load(fh)
    W, H, fps = int(cfg.get('w', 720)), int(cfg.get('h', 1280)), int(cfg.get('fps', 30))
    captions = cfg.get('captions', True)
    transitions = cfg.get('transitions', True)
    work = cfg.get('work') or os.path.dirname(cfg_path)
    out = cfg['out']
    chars = cfg.get('characters') or []
    scenes = cfg.get('scenes') or []
    if not scenes:
        raise SystemExit('Nessuna scena da animare')

    audio_wav = build_audio(cfg, work)
    title_layer = make_title(W, cfg.get('title') or '')
    all_text = ' '.join(str(sc.get('background') or '') for sc in scenes) + ' ' + str(cfg.get('theme') or '')
    env_default = env_kind(all_text)
    bg_full = None
    for sc in scenes:
        try:
            with Image.open(sc['bg']) as im:
                bg_full = im.convert('RGB')
                break
        except Exception:
            continue

    proc = subprocess.Popen([
        'ffmpeg', '-y', '-loglevel', 'error',
        '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-',
        '-i', audio_wav,
        '-filter_complex', V_FILTER, '-map', '[v]', '-map', '1:a',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out,
    ], stdin=subprocess.PIPE)
    if proc.stdin is None:
        raise SystemExit('ffmpeg non si e avviato')

    by_name = {str(c.get('name', '')).lower(): i for i, c in enumerate(chars)}
    state = {'by_name': by_name, 'karaoke': bool(cfg.get('karaoke', False))}
    gframe = 0
    prev_rgb = None
    try:
        for si, sc in enumerate(scenes):
            env = env_kind(str(sc.get('background') or '') + ' ' + str(cfg.get('theme') or '')) or env_default
            prev_rgb, gframe = render_scene(
                W, H, fps, si, sc, chars, env, bg_full, title_layer, captions, transitions,
                env, prev_rgb, gframe, proc, state)
    finally:
        try:
            proc.stdin.close()
        except Exception:
            pass
    rc = proc.wait()
    if rc != 0:
        raise SystemExit(f'ffmpeg animazione non riuscito (codice {rc})')
    print(f'ok {gframe} frames')


if __name__ == '__main__':
    main()
