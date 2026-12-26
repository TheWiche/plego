# Vídeos de muestra propios: una cometa de papel y una hoja que habla. Uso: python3 scripts/ejemplos_video.py
import math, subprocess, pathlib
from PIL import Image, ImageDraw, ImageFilter
O = pathlib.Path(__file__).resolve().parent.parent / 'public/ejemplos'; AZUL, CORAL, AMBAR, CIELO, MENTA = '#0c2064', '#fd6d42', '#ffc53d', '#9fd6fb', '#3fc9a3'
def ruido(w, h, a=9): return Image.effect_noise((w, h), 26).convert('L').point(lambda v: 128 + (v - 128) * a // 26)
def graba(nombre, w, h, fps, seg, pinta, audio, vf, extra):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(fps), '-i', '-', *audio, '-t', str(seg), '-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-g', str(fps * 2), *extra, '-c:a', 'aac', '-b:a', '112k', *vf, '-movflags', '+faststart', str(O / nombre)], stdin=subprocess.PIPE)
    for i in range(int(fps * seg)): p.stdin.write(pinta(i / fps).tobytes())
    p.stdin.close(); assert p.wait() == 0; print(nombre, (O / nombre).stat().st_size // 1024, 'KB')
W, H = 1280, 720; grano = ruido(W, H)
cielo = Image.new('RGB', (1, H)); [cielo.putpixel((0, y), tuple(int(a + (b - a) * y / H) for a, b in zip((92, 176, 240), (255, 226, 188)))) for y in range(H)]; cielo = cielo.resize((W, H))
def nube(d, x, y, k):
    for dx, dy, r in ((0, 0, 46), (52, -22, 58), (112, 2, 44)): d.ellipse([x + (dx - r) * k, y + (dy - r) * k, x + (dx + r) * k, y + (dy + r) * k], fill='#ffffff')
    d.rectangle([x - 4 * k, y + 4 * k, x + 116 * k, y + 46 * k], fill='#ffffff')
def cometa(t):
    im = cielo.copy(); d = ImageDraw.Draw(im); d.ellipse([980, 90, 1120, 230], fill=AMBAR)
    for x, y, k, v in ((120, 150, 1, 22), (620, 110, .8, 15), (1060, 300, 1.15, 30), (380, 330, .6, 11)): nube(d, (x + t * v) % (W + 300) - 160, y, k)
    for base, amp, col, vel in ((520, 60, '#86d9bd', 14), (590, 46, MENTA, 30), (660, 30, '#1f8f74', 60)): d.polygon([(0, H)] + [(x, base + amp * math.sin((x + t * vel) / 190) + amp * .4 * math.sin((x + t * vel) / 71)) for x in range(0, W + 16, 16)] + [(W, H)], fill=col)
    cx, cy, a = 640 + 230 * math.sin(t * .62), 285 + 95 * math.sin(t * 1.15), .32 * math.sin(t * 1.3); R = lambda x, y: (cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a))
    hilo = [R(0, 130)] + [(cx + (420 - cx) * k + 40 * math.sin(k * 3 + t), cy + 130 + (640 - cy - 130) * k) for k in (.25, .5, .75, 1)]; d.line(hilo, fill='#ffffff', width=3, joint='curve')
    col = [R(0, 130)]
    for i in range(1, 9): col.append((cx + 26 * math.sin(t * 5 - i * .8) * i / 4 - i * 6, cy + 130 + i * 24))
    d.line(col, fill=AZUL, width=5, joint='curve')
    for i in (2, 4, 6, 8): x, y = col[i]; d.polygon([(x, y), (x - 20, y - 11), (x - 20, y + 11)], fill=AMBAR if i % 4 else CORAL); d.polygon([(x, y), (x + 20, y - 11), (x + 20, y + 11)], fill=AMBAR if i % 4 else CORAL)
    A, B, C, D, M = R(0, -130), R(92, -20), R(0, 130), R(-92, -20), R(0, -20); d.polygon([A, B, M], fill=CORAL); d.polygon([B, C, M], fill='#d94f27'); d.polygon([C, D, M], fill='#ffffff'); d.polygon([D, A, M], fill=AMBAR); d.line([A, C], fill=AZUL, width=4); d.line([B, D], fill=AZUL, width=4)
    return Image.composite(im, Image.eval(im, lambda v: max(0, v - 14)), grano.point(lambda v: min(255, max(0, (v - 100) * 5))))
def niveles(f, fps, n):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True).stdout; import array; a = array.array('h', r); k = 8000 // fps; v = [max((abs(x) for x in a[i * k:(i + 1) * k]), default=0) / 32768 for i in range(n)]; return [sum(v[max(0, i - 1):i + 2]) / 3 for i in range(n)]
w2, h2 = 720, 1280; FPS = 24; seg = 17.5; niv = niveles(O / 'charla.mp3', FPS, int(seg * FPS) + 2)
def carta(t):
    im = Image.new('RGB', (w2, h2), '#ffb8a3'); d = ImageDraw.Draw(im); o = (t * 12) % 60
    for x in range(-60, w2 + 60, 60): d.line([(x + o, 0), (x + o, h2)], fill='#ffa68c', width=2)
    for y in range(-60, h2 + 60, 60): d.line([(0, y + o), (w2, y + o)], fill='#ffa68c', width=2)
    n = niv[int(t * FPS)]; b = 10 * math.sin(t * 2.1); x, y, x1, y1 = 130, 290 + b, 590, 880 + b; hoja = Image.new('RGBA', (w2, h2)); q = ImageDraw.Draw(hoja)
    q.rounded_rectangle([x, y, x1, y1], 34, fill='#ffffff'); q.polygon([(x - 2, y - 2), (x + 112, y - 2), (x - 2, y + 112)], fill=(0, 0, 0, 0)); q.polygon([(x + 110, y), (x + 110, y + 110), (x, y + 110)], fill=CORAL)
    ojo = 3 if (t % 3.1) < .12 else 26
    for ex in (275, 445): q.ellipse([ex - 20, 500 + b - ojo, ex + 20, 500 + b + ojo], fill=AZUL)
    m = 8 + min(1, n * 1.9) * 78; q.rounded_rectangle([300, 640 + b - m / 2, 420, 640 + b + m / 2], min(50, m / 2), fill=AZUL)
    if m > 34: q.ellipse([330, 640 + b + m / 2 - 30, 390, 640 + b + m / 2 - 6], fill=CORAL)
    for i, l in enumerate((330, 260, 300)): q.rounded_rectangle([195, 745 + i * 38 + b, 195 + l, 757 + i * 38 + b], 6, fill='#c3cae2')
    hoja = hoja.rotate(2.2 * math.sin(t * 1.4), center=(360, 585), resample=Image.BICUBIC); s = Image.new('RGBA', (w2, h2), (0, 0, 0, 0)); s.putalpha(hoja.getchannel('A').filter(ImageFilter.GaussianBlur(16)).point(lambda v: v // 3)); im.paste(s, (0, 22), s); im.paste(hoja, (0, 0), hoja)
    return im
import sys
if 'carta' not in sys.argv: graba('cometa.mp4', W, H, 30, 12, cometa, ['-ss', '1', '-i', str(O / 'melodia.mp3')], ['-af', 'afade=t=out:st=11:d=1'], ['-b:v', '2300k', '-maxrate', '3500k', '-bufsize', '6000k'])
graba('carta.mp4', w2, h2, FPS, seg, carta, ['-i', str(O / 'charla.mp3')], [], ['-b:v', '900k', '-maxrate', '1600k', '-bufsize', '3000k'])
