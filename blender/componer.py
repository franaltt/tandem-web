"""Compone los renders en webp para la web + teclaFotos.js + LQIP.
Para cada cuadro de presión: pega el recorte del render sobre la foto base,
calcula dónde cambia de verdad, lo funde con borde suave y guarda solo ese
rectángulo (que en sus bordes es idéntico a la base: sin costuras)."""
import base64, io, json
import cv2, numpy as np
from PIL import Image, ImageFilter

F = './final/'
OUT = '../public/intro/'
V = 'v2'
CROPS = {'d': (0.25, 0.80, 0.16, 0.94), 'm': (0.10, 0.92, 0.30, 0.80)}
BOTON = {'d': (0.30, 0.71, 0.25, 0.80), 'm': (0.27, 0.74, 0.40, 0.67)}
ANCHOS = {'d': [2400, 1600], 'm': [1080, 720]}
SIZES = {'d': 'max(100vw, 160vh)', 'm': 'max(100vw, 56.25vh)'}
Q = 80

import os
os.makedirs(OUT, exist_ok=True)

def guardar(arr, nombre, ancho_total, ancho_base):
    """guarda arr escalado en la misma proporción que la base de ancho ancho_total"""
    im = Image.fromarray(arr)
    k = ancho_total / ancho_base
    if k != 1:
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    im.save(OUT + nombre, 'WEBP', quality=Q, method=6)
    return im.width, os.path.getsize(OUT + nombre)

def lqip(arr):
    im = Image.fromarray(arr)
    w = 64 if im.width > im.height else 40
    im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.7))
    b = io.BytesIO(); im.save(b, 'WEBP', quality=55)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

datos, lq = {}, {}
import sys
FMTS = sys.argv[1:] or ['d', 'm']
for fmt in FMTS:
    base = np.array(Image.open(F + f'{fmt}0.png').convert('RGB'))
    H, W = base.shape[:2]
    srcs = []
    for a in ANCHOS[fmt]:
        n = f'tecla-{V}-{fmt}-{a}.webp'
        _, peso = guardar(base, n, a, W)
        srcs.append((n, a)); print(n, peso // 1024, 'KB')
    lq[fmt] = lqip(base)
    x0, x1, y0, y1 = CROPS[fmt]
    cuadros = []
    for k in (1, 2, 3):
        rec = np.array(Image.open(F + f'{fmt}{k}.png').convert('RGB'))
        px0, py0 = int(round(x0 * W)), int(round(y0 * H))
        h, w = rec.shape[:2]
        # Blender recorta el borde con su propio redondeo: encontrar el desfase exacto comparando con la base
        mejor = None
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                ya, xa = py0 + dy, px0 + dx
                zona = base[ya:ya + h, xa:xa + w]
                if zona.shape != rec.shape: continue
                borde = np.abs(zona[:8].astype(int) - rec[:8]).mean() + np.abs(zona[:, :8].astype(int) - rec[:, :8]).mean()
                if mejor is None or borde < mejor[0]: mejor = (borde, xa, ya)
        _, xa, ya = mejor
        full = base.copy(); full[ya:ya + h, xa:xa + w] = rec
        dif = np.abs(full.astype(np.int16) - base).max(axis=2).astype(np.uint8)
        m = (dif > 10).astype(np.uint8) * 255
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        m = cv2.dilate(m, np.ones((25, 25), np.uint8))
        # máscara maciza: envolvente convexa de todo lo que cambia (sin huecos dentro de la tecla)
        pts = cv2.findNonZero(m)
        m = np.zeros_like(m); cv2.fillConvexPoly(m, cv2.convexHull(pts), 255)
        m = cv2.dilate(m, np.ones((31, 31), np.uint8))
        m = cv2.GaussianBlur(m, (0, 0), 10).astype(np.float32) / 255
        m[:ya, :] = 0; m[ya + h:, :] = 0; m[:, :xa] = 0; m[:, xa + w:] = 0
        m = cv2.GaussianBlur(m, (0, 0), 4)
        comp = (base * (1 - m[..., None]) + full * m[..., None]).round().astype(np.uint8)
        ys, xs = np.where(m > 0.004)
        bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        # alinear a múltiplos de 6 para que escale sin medio píxel
        bx0 -= bx0 % 6; by0 -= by0 % 6
        bx1 += (-bx1) % 6; by1 += (-by1) % 6
        bx1, by1 = min(bx1, W), min(by1, H)
        trozo = comp[by0:by1, bx0:bx1]
        c = {'x': bx0 / W, 'y': by0 / H, 'w': (bx1 - bx0) / W, 'h': (by1 - by0) / H}
        cs = []
        for a in ANCHOS[fmt]:
            n = f'tecla-{V}-{fmt}{k}-{a}.webp'
            ancho, peso = guardar(trozo, n, a, W)
            cs.append((n, ancho)); print(n, peso // 1024, 'KB')
        c['srcset'] = ', '.join(f'/intro/{n} {aw}w' for n, aw in cs)
        c['sizes'] = f'calc({c["w"]:.4f} * {SIZES[fmt]})'
        c['src'] = f'/intro/{cs[-1][0]}'
        cuadros.append(c)
        Image.fromarray(comp).save(F + f'comp-{fmt}{k}.png')
    bx = BOTON[fmt]
    datos[fmt] = {
        'id': fmt,
        'srcset': ', '.join(f'/intro/{n} {a}w' for n, a in sorted(srcs, key=lambda s: s[1])),
        'sizes': SIZES[fmt],
        'src': f'/intro/{srcs[-1][0]}',
        'boton': {'x': bx[0], 'y': bx[2], 'w': bx[1] - bx[0], 'h': bx[3] - bx[2]},
        'cuadros': cuadros,
    }

if 'm' not in datos: datos['m'] = {**datos['d'], 'id': 'm'}; lq['m'] = lq['d']
js = ('/* Generado por blender/componer.py a partir de los renders de Cycles */\n'
      "export const MEDIA_MOVIL = '(max-aspect-ratio: 4/5)'\n"
      f'export const FOTOS = {json.dumps(datos, indent=2)}\n')
open('../src/components/intro/teclaFotos.js', 'w').write(js)
css = ('/* Generado por blender/componer.py: versión borrosa de la foto, visible desde el primer pintado */\n'
       f":root {{\n  --lqip-d: url({lq['d']});\n  --lqip-m: url({lq['m']});\n}}\n")
open(OUT + '../../src/components/intro/tecla-lqip.css', 'w').write(css)
print('preload d:', datos['d']['srcset']); print('preload m:', datos['m']['srcset'])
print({k: len(v) for k, v in lq.items()})
