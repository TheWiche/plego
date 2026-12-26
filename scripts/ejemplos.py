"""Crea los archivos de muestra de public/ejemplos (solo hace falta si se cambian). Uso: python3 scripts/ejemplos.py [en]
Con un idioma, cambia los textos por los de idiomas/<idioma>/muestras/textos.json y los deja en idiomas/<idioma>/publico/ejemplos."""
import ast, io, json, math, os, random, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY, TA_RIGHT
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.pdfencrypt import StandardEncryption
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Image as Foto, ListFlowable, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

R = Path(__file__).resolve().parent.parent; F = R / 'public/vendor/fuentes'; LEN = globals().get('LEN'); O = R / f'idiomas/{LEN}/publico/ejemplos' if LEN else R / 'public/ejemplos'; O.mkdir(parents=True, exist_ok=True)
if not LEN and len(sys.argv) > 1:
    dic = json.loads((R / f'idiomas/{sys.argv[1]}/muestras/textos.json').read_text()); arbol = ast.parse(Path(__file__).read_text())
    for x in ast.walk(arbol):
        if isinstance(x, ast.Constant) and isinstance(x.value, str): x.value = dic.get(x.value, x.value)
    exec(compile(arbol, __file__, 'exec'), {'__name__': '__main__', '__file__': __file__, 'LEN': sys.argv[1]})
    for f in ['foto-1.jpg', 'foto-2.jpg']: (O.parent.parent / f'idiomas/{sys.argv[1]}/publico/ejemplos' / f).unlink()
    sys.exit()
for n, a in [('C', 'carlito'), ('T', 'tinos')]:
    for s, x in [('', 'R'), ('B', 'B'), ('I', 'I'), ('BI', 'BI')]: pdfmetrics.registerFont(TTFont(n + s, str(F / f'{a}-{x}.ttf')))
    pdfmetrics.registerFontFamily(n, normal=n, bold=n + 'B', italic=n + 'I', boldItalic=n + 'BI')
AZUL, CORAL, GRIS = colors.HexColor('#0c2064'), colors.HexColor('#fd6d42'), colors.HexColor('#5b678f')
B = ParagraphStyle('b', fontName='C', fontSize=11.5, leading=16, alignment=TA_JUSTIFY, spaceAfter=8); T = ParagraphStyle('t', fontName='CB', fontSize=25, leading=29, textColor=AZUL, spaceAfter=6); S = ParagraphStyle('s', fontName='C', fontSize=13, leading=17, textColor=GRIS, spaceAfter=16); H = ParagraphStyle('h', fontName='CB', fontSize=15.5, leading=20, textColor=AZUL, spaceBefore=10, spaceAfter=5, keepWithNext=1); P = lambda t, s=B: Paragraph(t, s)

def foto(semilla, w=1800, h=1200):
    """Paisaje inventado: cielo, montañas y agua, con grano de cámara."""
    r = np.random.default_rng(semilla); y, x = np.mgrid[0:h, 0:w].astype(float); hz = h * .56; pal = [((28, 52, 110), (255, 176, 120), (24, 44, 84)), ((60, 140, 200), (250, 236, 200), (20, 84, 92)), ((84, 50, 120), (255, 150, 140), (40, 28, 78))][semilla % 3]
    k = np.clip(y / hz, 0, 1)[..., None] ** 1.3; im = np.array(pal[0]) * (1 - k) + np.array(pal[1]) * k; sx, sy = w * (.3 + .4 * r.random()), hz * .72; d = np.hypot(x - sx, y - sy); im += np.exp(-(d / (h * .22)) ** 2)[..., None] * 60; im[d < h * .055] = (255, 244, 214)
    for c in range(4):
        ph = r.random(6) * 6.28; top = hz * (.66 + .1 * c) - sum(hz * .1 / (j + 1) * np.sin(x[0] / w * (3 + 4 * j) * (1 + c * .3) + ph[j]) for j in range(6)); m = (y > top) & (y < hz); q = (c + 1) / 4; im[m] = np.array(pal[1]) * (1 - q) * .8 + np.array(pal[2]) * q
    ag = y >= hz; ref = np.clip(2 * hz - y + 6 * np.sin(y / 3 + x / 90), 0, h - 1).astype(int); im[ag] = im[ref[ag], x[ag].astype(int)] * .72 + np.array(pal[2]) * .2; im += r.normal(0, 7, im.shape); return Image.fromarray(im.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6))
def jpg(im, q=88): b = io.BytesIO(); im.save(b, 'JPEG', quality=q); b.seek(0); return b
def pie(texto):
    def f(c, d): c.setFont('C', 9); c.setFillColor(GRIS); c.drawString(62, 806, texto); c.drawRightString(533, 34, f'Página {d.page}')
    return f
def doc(nombre, partes, titulo, cab, **k): SimpleDocTemplate(str(O / nombre), pagesize=A4, leftMargin=62, rightMargin=62, topMargin=k.pop("arriba", 66), bottomMargin=k.pop("abajo", 62), title=titulo, author='Taller Lomo y Pliego', lang='es', **k).build(partes, onFirstPage=pie(cab), onLaterPages=pie(cab))
def tabla(filas, anchos, der=()): t = Table(filas, colWidths=anchos); t.setStyle(TableStyle([('FONT', (0, 0), (-1, -1), 'C', 11), ('FONT', (0, 0), (-1, 0), 'CB', 11), ('BACKGROUND', (0, 0), (-1, 0), AZUL), ('TEXTCOLOR', (0, 0), (-1, 0), colors.white), ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#eef1fa')]), ('GRID', (0, 0), (-1, -1), .6, colors.HexColor('#b7c0de')), ('TOPPADDING', (0, 0), (-1, -1), 5), ('BOTTOMPADDING', (0, 0), (-1, -1), 6)] + [('ALIGN', (c, 0), (c, -1), 'RIGHT') for c in der])); return t

f1, f2, f3 = foto(0), foto(1), foto(2)
f1.resize((1500, 1000)).save(O / 'foto-1.jpg', quality=84); f2.resize((1000, 1500)).crop((0, 0, 1000, 1500)).save(O / 'foto-2.jpg', quality=84)

# ── Guía
guia = [P('Guía para conservar libros en casa', T), P('Lo que conviene hacer, y lo que no, para que una biblioteca llegue en buen estado a la siguiente generación.', S),
  P('Qué daña un libro', H), P('El principal enemigo de un libro es la humedad. Por encima del 65 % de humedad relativa el papel se ondula, las tintas pueden correrse y aparecen hongos en menos de una semana. Por debajo del 30 % ocurre lo contrario: la cola se vuelve quebradiza y los lomos se agrietan.'), P('La luz también deja huella. La radiación ultravioleta rompe las fibras del papel y lo amarillea, y ese daño no se puede deshacer. Una hora de sol directo equivale a varias semanas de luz artificial suave, así que conviene alejar las estanterías de las ventanas.'), P('Los insectos aparecen cuando se juntan el polvo, la oscuridad y la falta de uso. El pececillo de plata y la carcoma prefieren los rincones que nadie toca, de modo que abrir y airear los volúmenes dos veces al año es la mejor prevención.'),
  P('Condiciones recomendadas', H), P('La mayoría de los archivos trabajan con valores parecidos a los de esta tabla. En una casa basta con acercarse a ellos y, sobre todo, evitar los cambios bruscos, que hacen más daño que una cifra algo alta pero estable.'),
  tabla([['Factor', 'Recomendado', 'Límite'], ['Temperatura', '18 a 20 °C', '24 °C'], ['Humedad relativa', '45 a 55 %', '65 %'], ['Luz', '50 lux', '150 lux'], ['Ventilación', '2 veces al año', '1 vez al año']], [190, 140, 140]), Spacer(1, 12),
  P('Limpieza paso a paso', H), P('Una limpieza sencilla debe hacerse en seco. No use nunca alcohol, vinagre ni productos para muebles: el papel absorbe el líquido y la mancha se extiende.'),
  ListFlowable([P(x) for x in ['Cierre bien el libro y sujételo con el corte superior hacia arriba.', 'Pase una brocha suave desde el lomo hacia fuera, sin apretar.', 'Limpie las tapas con un paño de algodón seco.', 'Deje el volumen abierto en abanico durante diez minutos antes de guardarlo.']], bulletType='1', bulletFontName='C', bulletFontSize=11.5, leftIndent=22),
  PageBreak(), P('Cómo colocarlos en la estantería', H), P('Los libros deben quedar de pie, rectos y sin apretarse. Si están demasiado juntos, al sacar uno se arranca la cabeza del lomo, que es la avería más frecuente en los talleres. Si están demasiado sueltos, se inclinan y la encuadernación se deforma.'), P('Los volúmenes de más de 40 centímetros o de más de tres kilos se guardan tumbados, en pilas de tres como máximo. Es importante dejar unos cinco centímetros libres entre los libros y la pared para que circule el aire.'), Foto(jpg(f1.resize((1200, 700)), 82), 330, 192), Spacer(1, 8),
  P('Cuándo acudir a un taller', H), P('Conviene pedir ayuda profesional cuando las páginas se desprenden, cuando hay manchas de hongos activas o cuando la tapa se ha separado del cuerpo. Un arreglo casero con cinta adhesiva parece inofensivo, pero el adhesivo penetra en el papel y multiplica por cuatro el coste de la restauración.'), P('Una reparación de lomo cuesta entre 60 € y 140 €, y una encuadernación completa, entre 180 € y 450 €. El plazo habitual es de 21 días. Antes de aceptar el presupuesto, pida que el taller describa por escrito los materiales y que incluya fotografías del estado inicial.'),
  P('En resumen', H), P('Conservar una biblioteca doméstica no exige gastar mucho dinero. Se recomienda mantener una temperatura estable, evitar el sol directo, limpiar en seco y abrir los libros con regularidad. Con esos cuatro hábitos, un volumen bien encuadernado puede durar más de doscientos años.'), P('Para cualquier duda, escriba a taller@ejemplo.org antes del 30 de septiembre de 2026 y recibirá una revisión gratuita de hasta tres volúmenes.')]
doc('guia.pdf', guia, 'Guía para conservar libros en casa', 'Taller Lomo y Pliego')

# ── Factura
def factura(ruta, **k):
    fs = [['Concepto', 'Cantidad', 'Precio', 'Importe'], ['Limpieza en seco de volumen', '14', '18,50 €', '259,00 €'], ['Reparación de lomo en piel', '3', '95,00 €', '285,00 €'], ['Encuadernación nueva en tela', '2', '180,00 €', '360,00 €'], ['Caja de conservación a medida', '5', '32,00 €', '160,00 €'], ['Informe fotográfico', '1', '45,00 €', '45,00 €']]; der = ParagraphStyle('d', parent=B, alignment=TA_RIGHT)
    SimpleDocTemplate(str(ruta), pagesize=A4, leftMargin=62, rightMargin=62, topMargin=66, bottomMargin=62, title='Factura 2026-0147', lang='es', **k).build([Table([[P('Factura', T), P('<b>N.º 2026-0147</b><br/>Fecha: 12 de mayo de 2026<br/>Vencimiento: 11 de junio de 2026', der)]], colWidths=[235, 235], style=[('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 0), ('RIGHTPADDING', (0, 0), (-1, -1), 0)]), Spacer(1, 14),
      Table([[P('<b>Taller Lomo y Pliego</b><br/>Calle del Papel, 12<br/>30201 Cartagena<br/>NIF: B00000000<br/>taller@ejemplo.org', ParagraphStyle('i', parent=B, alignment=0)), P('<b>Cliente</b><br/>Marina Olivares Prado<br/>Avenida de la Imprenta, 48, 3.º B<br/>DNI: 00000000T<br/>Teléfono: 600 000 000<br/>marina@ejemplo.org', ParagraphStyle('i2', parent=B, alignment=0))]], colWidths=[235, 235], style=[('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 0)]), Spacer(1, 18), tabla(fs, [220, 70, 85, 95], (1, 2, 3)), Spacer(1, 10),
      Table([['Base imponible', '1.109,00 €'], ['IVA (21 %)', '232,89 €'], ['Total', '1.341,89 €']], colWidths=[375, 95], style=[('FONT', (0, 0), (-1, -2), 'C', 11.5), ('FONT', (0, -1), (-1, -1), 'CB', 14), ('TEXTCOLOR', (0, -1), (-1, -1), AZUL), ('ALIGN', (0, 0), (-1, -1), 'RIGHT'), ('LINEABOVE', (0, -1), (-1, -1), 1, AZUL)]), Spacer(1, 24), P('Forma de pago: transferencia a la cuenta ES00 0000 0000 0000 0000 0000. Indique el número de factura en el concepto.')])
factura(O / 'factura.pdf'); factura(O / 'protegido.pdf', encrypt=StandardEncryption('', 'plego', canPrint=0, canModify=0, canCopy=0, canAnnotate=0, strength=128))
b = (O / 'factura.pdf').read_bytes(); i = b.rfind(b'xref\n'); (O / 'roto.pdf').write_bytes(b'basura del correo\r\n' + b[:i] + b[i:i + 90].replace(b'0000000', b'9999999'))

# ── Contratos
CL = 'El Taller se compromete a mantener las piezas en un espacio con temperatura y humedad estables, a documentar cada intervención con fotografías y a entregar un informe final con los materiales utilizados.'
def contrato(v2):
    conf = [P('Confidencialidad', H), P('El Taller no publicará imágenes de los volúmenes sin permiso escrito de la Biblioteca, salvo en el informe final.')]; g = lambda a, b: b if v2 else a
    x = [P('Contrato de restauración', T), P('Entre Ana Restrepo Lima, en nombre del Taller Lomo y Pliego, y la Biblioteca Municipal de Cartagena.', S), P('Objeto', H), P(f'Este contrato regula la restauración de {g("doce", "catorce")} volúmenes fechados entre 1780 y 1910, propiedad de la Biblioteca. {CL}'), P('Plazo', H), P(f'Los trabajos comenzarán el 1 de marzo de 2026 y terminarán en un plazo máximo de {g(60, 45)} días naturales. {g("", "Cada semana de retraso reducirá el precio un dos por ciento. ")}Si aparece un daño oculto, el Taller avisará por escrito antes de continuar.')]
    if not v2: x += conf
    x += [P('Precio', H), P(f'El precio se detalla en la tabla siguiente y no incluye impuestos. {g("El transporte corre por cuenta de la Biblioteca. ", "")}La mitad se paga al firmar y el resto, con la entrega.'), tabla([['Concepto', 'Unidades', 'Importe'], ['Limpieza en seco', g('12', '14'), '1.450 €'], ['Reparación de lomos', '8', g('2.150 €', '2.300 €')], ['Encuadernación nueva', '3', '900 €']], [230, 110, 130], (1, 2)), Spacer(1, 10), P('Seguro', H), P(f'La póliza cubrirá el valor de tasación de cada volumen{g("", " y los daños por agua")} desde la recogida hasta la entrega.')]
    if v2: x += conf
    x += [P('Firma', H), P('Ambas partes firman por duplicado y en prueba de conformidad.'), Spacer(1, 30), Table([['Por el Taller', '', 'Por la Biblioteca']], colWidths=[190, 90, 190], style=[('LINEABOVE', (0, 0), (0, 0), .8, colors.black), ('LINEABOVE', (2, 0), (2, 0), .8, colors.black), ('FONT', (0, 0), (-1, -1), 'C', 11), ('ALIGN', (0, 0), (-1, -1), 'CENTER')])]; doc(f'contrato-v{2 if v2 else 1}.pdf', x, "Contrato de restauración", "Taller Lomo y Pliego", arriba=52, abajo=46)
contrato(0); contrato(1)

# ── Solicitud plana (sin campos: Plego los encuentra)
c = canvas.Canvas(str(O / 'solicitud.pdf'), pagesize=A4, lang='es'); c.setTitle('Solicitud de carné'); c.setFillColor(AZUL); c.setFont('CB', 23); c.drawString(62, 760, 'Solicitud de carné de lectura'); c.setFillColor(colors.black); c.setFont('C', 11.5); c.drawString(62, 738, 'Rellene los datos con letra clara y marque lo que corresponda.'); y = 694
def linea(t, x0, x1): c.drawString(x0, y, t); c.setLineWidth(.7); c.line(x0 + pdfmetrics.stringWidth(t, 'C', 11.5) + 6, y - 3, x1, y - 3)
linea('Nombre y apellidos:', 62, 533); y -= 34; linea('Documento de identidad:', 62, 300); linea('Fecha de nacimiento:', 316, 533); y -= 34; linea('Dirección:', 62, 533); y -= 34; linea('Teléfono:', 62, 270); linea('Correo electrónico:', 286, 533); y -= 46
def casillas(t, ops):
    global y; c.setFont('CB', 12); c.drawString(62, y, t); y -= 24; c.setFont('C', 11.5); x = 62
    for o in ops: c.rect(x, y - 2, 11, 11); c.drawString(x + 18, y, o); x += 40 + pdfmetrics.stringWidth(o, 'C', 11.5)
    y -= 38
casillas('Tipo de carné', ['Infantil', 'General', 'Investigación']); casillas('Quiero recibir avisos de', ['Novedades', 'Talleres', 'Préstamos por vencer']); c.setFont('CB', 12); c.drawString(62, y, 'Observaciones'); y -= 92; c.rect(62, y, 471, 80); y -= 90; c.setFont('C', 11.5); c.line(320, y, 533, y); c.drawString(390, y - 16, 'Firma'); c.drawString(62, y - 16, 'Fecha: ____ / ____ / ________'); c.save()

# ── Escaneo
import subprocess, tempfile
with tempfile.TemporaryDirectory() as t:
    subprocess.run(['pdftoppm', '-r', '170', '-f', '1', '-l', '1', '-gray', '-png', str(O / 'guia.pdf'), f'{t}/p'], check=True); im = Image.open(next(Path(t).glob('*.png'))).convert('L').rotate(.9, fillcolor=245, resample=Image.BICUBIC); a = np.asarray(im.filter(ImageFilter.GaussianBlur(.7))).astype(float); h, w = a.shape; yy, xx = np.mgrid[0:h, 0:w]; a = a * (.93 + .06 * xx / w - .05 * yy / h) + np.random.default_rng(4).normal(0, 4, a.shape); e = jpg(Image.fromarray(a.clip(0, 255).astype('uint8')), 62)
from reportlab.lib.utils import ImageReader
c = canvas.Canvas(str(O / 'escaneo.pdf'), pagesize=A4); c.setTitle('Escaneo'); c.drawImage(ImageReader(e), 0, 0, A4[0], A4[1]); c.save()

# ── Fotos de papeles sobre una mesa, para probar el escáner
def papel(origen, destino, esquinas, semilla, W=1500, H=2000):
    r = np.random.default_rng(semilla); yy, xx = np.mgrid[0:H, 0:W].astype(float)
    veta = np.asarray(Image.fromarray((r.random((H // 90, W // 3)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)).astype(float) / 255; veta = veta * .7 + .3 * np.sin(yy / 34 + 5 * np.sin(xx / 420)); mesa = np.stack([112 + 34 * veta, 72 + 24 * veta, 46 + 16 * veta], -1); mesa[(yy % 500) < 5] *= .55
    with tempfile.TemporaryDirectory() as t: subprocess.run(['pdftoppm', '-r', '150', '-f', '1', '-l', '1', '-png', str(O / origen), f'{t}/p'], check=True); im = Image.open(next(Path(t).glob('*.png'))).convert('RGB'); im.load()
    w, h = im.size; A = []; B = []
    for (x, y), (u, v) in zip(esquinas, [(0, 0), (w, 0), (w, h), (0, h)]): A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; B += [u, v]
    k = np.linalg.solve(np.array(A, float), np.array(B, float)); hoja = np.asarray(im.transform((W, H), Image.PERSPECTIVE, k, Image.BICUBIC)).astype(float); m = Image.new('L', (w, h), 255).transform((W, H), Image.PERSPECTIVE, k, Image.BICUBIC)
    luz = 1.02 - .3 * xx / W - .16 * yy / H; sombra = np.asarray(m.transform((W, H), Image.AFFINE, (1, 0, -16, 0, 1, -20)).filter(ImageFilter.GaussianBlur(20))).astype(float)[..., None] / 255; m = np.asarray(m.filter(ImageFilter.GaussianBlur(.8))).astype(float)[..., None] / 255
    f = mesa * (1 - .55 * sombra) * (1 - m) + hoja * np.array([.97, .95, .9]) * m; f = f * luz[..., None] + r.normal(0, 3, (H, W, 1)); Image.fromarray(f.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.5)).save(O / destino, quality=74)
papel('guia.pdf', 'papel-1.jpg', [(235, 250), (1255, 180), (1370, 1730), (120, 1790)], 7); papel('factura.pdf', 'papel-2.jpg', [(300, 170), (1330, 300), (1235, 1800), (110, 1690)], 8)

# ── Álbum pesado
doc('fotos.pdf', [P('Álbum de la excursión', T), P('Tres fotos a tamaño completo, tal como salen de la cámara.', S)] + [z for f in (f1, f2, f3) for z in (Foto(jpg(f, 93), 471, 314), Spacer(1, 16))], 'Álbum de la excursión', 'Álbum')

# ── Charla
W, Hh = 960, 540; c = canvas.Canvas(str(O / 'charla.pdf'), pagesize=(W, Hh), lang='es'); c.setTitle('El papel, hoja a hoja')
def dia(t, n): c.setFillColor(colors.white); c.rect(0, 0, W, Hh, fill=1, stroke=0); c.setFillColor(CORAL); p = c.beginPath(); p.moveTo(0, Hh); p.lineTo(90, Hh); p.lineTo(0, Hh - 90); p.close(); c.drawPath(p, fill=1, stroke=0); c.setFillColor(AZUL); c.setFont('CB', 40); c.drawString(110, Hh - 84, t); c.setFillColor(GRIS); c.setFont('C', 14); c.drawRightString(W - 40, 28, str(n))
c.setFillColor(AZUL); c.rect(0, 0, W, Hh, fill=1, stroke=0); c.setFillColor(CORAL); p = c.beginPath(); p.moveTo(W, 0); p.lineTo(W, 250); p.lineTo(W - 250, 0); p.close(); c.drawPath(p, fill=1, stroke=0); c.setFillColor(colors.white); c.setFont('CB', 60); c.drawString(80, 290, 'El papel, hoja a hoja'); c.setFont('C', 26); c.drawString(82, 244, 'Una charla de diez minutos'); c.showPage()
dia('De dónde viene', 2); c.setFillColor(colors.black); c.setFont('C', 24)
for i, t in enumerate(['China, siglo II: fibras de morera y trapos', 'Samarcanda, siglo VIII: llega al mundo árabe', 'Játiva, siglo XI: primer molino en Europa', 'Siglo XIX: la madera sustituye al trapo']): c.setFillColor(CORAL); c.circle(118, 378 - i * 62, 6, fill=1, stroke=0); c.setFillColor(colors.black); c.drawString(140, 370 - i * 62, t)
c.showPage(); dia('Cuánto reciclamos', 3)
for i, (n, v) in enumerate([('2010', 52), ('2015', 60), ('2020', 68), ('2025', 74)]): x = 150 + i * 180; c.setFillColor([colors.HexColor('#4fb4f5'), colors.HexColor('#4fb4f5'), colors.HexColor('#4fb4f5'), CORAL][i]); c.rect(x, 90, 110, v * 4.1, fill=1, stroke=0); c.setFillColor(AZUL); c.setFont('CB', 22); c.drawCentredString(x + 55, 100 + v * 4.1, f'{v} %'); c.setFont('C', 18); c.drawCentredString(x + 55, 62, n)
c.showPage(); dia('Para llevarse', 4); c.drawImage(ImageReader(jpg(f2.resize((900, 600)), 84)), 520, 110, 380, 253); c.setFillColor(colors.black); c.setFont('C', 24)
for i, t in enumerate(['Una hoja se recicla hasta 7 veces', 'Imprime por las dos caras', 'Separa el papel limpio']): c.drawString(110, 350 - i * 56, t)
c.save()

# ── Oficina
import docx; from docx.shared import Pt, RGBColor; from docx.enum.text import WD_ALIGN_PARAGRAPH
d = docx.Document(); d.styles['Normal'].font.name = 'Calibri'; d.styles['Normal'].font.size = Pt(11.5); q = d.add_paragraph('Cartagena, 4 de mayo de 2026'); q.alignment = WD_ALIGN_PARAGRAPH.RIGHT; d.add_heading('Presupuesto de restauración', 1); d.add_paragraph('Estimada Marina:'); q = d.add_paragraph('Hemos revisado los '); q.add_run('catorce volúmenes').bold = True; q.add_run(' que nos dejó la semana pasada. Están en buen estado general, aunque tres de ellos necesitan un lomo nuevo.'); d.add_paragraph('Esto es lo que proponemos:')
for t in ['Limpieza en seco de todos los volúmenes', 'Reparación de tres lomos en piel', 'Cajas de conservación para los cinco más antiguos']: d.add_paragraph(t, style='List Bullet')
t = d.add_table(rows=1, cols=3, style='Light Grid Accent 1')
for i, x in enumerate(['Trabajo', 'Unidades', 'Importe']): t.rows[0].cells[i].text = x
for f in [('Limpieza', '14', '259 €'), ('Lomos', '3', '285 €'), ('Cajas', '5', '160 €')]:
    r = t.add_row().cells
    for i, x in enumerate(f): r[i].text = x
d.add_paragraph(); d.add_paragraph('El plazo es de 21 días desde que nos confirme el encargo. Quedamos a su disposición.'); d.add_paragraph('Un saludo,\nAna Restrepo'); d.core_properties.title = 'Presupuesto de restauración'; d.core_properties.author = 'Taller Lomo y Pliego'; d.save(O / 'carta.docx')
import openpyxl; from openpyxl.styles import Alignment, Font, PatternFill; from openpyxl.chart import BarChart, Reference
wb = openpyxl.Workbook(); w = wb.active; w.title = 'Cuentas 2026'; w.append(['Mes', 'Ingresos', 'Gastos', 'Resultado'])
for i, (m, a, g) in enumerate([('Enero', 4250, 3120), ('Febrero', 3980, 2890), ('Marzo', 5110, 3340), ('Abril', 4760, 3010), ('Mayo', 6115.75, 3580), ('Junio', 5890, 3475)], 2): w.append([m, a, g, f'=B{i}-C{i}'])
w.append(['Total', '=SUM(B2:B7)', '=SUM(C2:C7)', '=SUM(D2:D7)'])
for c2 in w[1]: c2.font = Font(bold=True, color='FFFFFF'); c2.fill = PatternFill('solid', fgColor='0C2064'); c2.alignment = Alignment(horizontal='center')
for c2 in w[8]: c2.font = Font(bold=True)
for r in w.iter_rows(min_row=2, min_col=2, max_col=4):
    for c2 in r: c2.number_format = '#,##0.00 "€"'
for k, a in zip('ABCD', (16, 16, 16, 16)): w.column_dimensions[k].width = a
g = BarChart(); g.title = 'Ingresos y gastos'; g.add_data(Reference(w, min_col=2, max_col=3, min_row=1, max_row=7), titles_from_data=True); g.set_categories(Reference(w, min_col=1, min_row=2, max_row=7)); g.width, g.height = 16, 8; w.add_chart(g, 'A11'); wb.save(O / 'cuentas.xlsx')
import pptx; from pptx.util import Inches, Pt as P2; from pptx.dml.color import RGBColor as C2
p = pptx.Presentation(); p.slide_width, p.slide_height = Inches(13.333), Inches(7.5); s = p.slides.add_slide(p.slide_layouts[6]); s.background.fill.solid(); s.background.fill.fore_color.rgb = C2(12, 32, 100)
def cuadro(s, t, x, y, w, h, tam, col, b=False): q = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)).text_frame; q.word_wrap = True; q.text = t; r = q.paragraphs[0].runs[0]; r.font.size = P2(tam); r.font.bold = b; r.font.name = 'Calibri'; r.font.color.rgb = C2(*col)
cuadro(s, 'Un taller abierto al barrio', 1, 2.6, 11, 1.2, 54, (255, 255, 255), True); cuadro(s, 'Plan para el otoño de 2026', 1, 3.9, 11, .8, 26, (255, 199, 181))
s = p.slides.add_slide(p.slide_layouts[6]); cuadro(s, 'Tres propuestas', .8, .5, 11, 1, 40, (12, 32, 100), True)
for i, (t, u) in enumerate([('Visitas', 'Los sábados, grupos de diez personas'), ('Cursos', 'Encuadernación japonesa en cuatro tardes'), ('Hospital de libros', 'Arreglos gratis el primer lunes de mes')]):
    f = s.shapes.add_shape(1, Inches(.8 + i * 4), Inches(2), Inches(3.7), Inches(3.8)); f.fill.solid(); f.fill.fore_color.rgb = C2(*[(253, 109, 66), (79, 180, 245), (47, 198, 160)][i]); f.line.fill.background(); cuadro(s, t, 1 + i * 4, 2.3, 3.3, .8, 28, (12, 32, 100), True); cuadro(s, u, 1 + i * 4, 3.3, 3.3, 2, 20, (12, 32, 100))
s = p.slides.add_slide(p.slide_layouts[6]); cuadro(s, 'El taller por dentro', .8, .5, 11, 1, 40, (12, 32, 100), True); s.shapes.add_picture(jpg(f3.resize((1200, 600)), 84), Inches(.8), Inches(1.7), Inches(10.4)); p.core_properties.title = 'Un taller abierto al barrio'; p.save(O / 'charla.pptx')
(O / 'articulo.html').write_text('''<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Cómo se hace una hoja de papel</title><style>body{font:18px/1.65 Georgia,serif;max-width:700px;margin:40px auto;padding:0 24px;color:#222}h1{font:800 42px/1.1 Arial,sans-serif;color:#0c2064}h2{font:700 24px Arial,sans-serif;color:#0c2064;margin-top:36px}.nota{background:#ffe9e1;border-radius:12px;padding:18px 22px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ccd;padding:9px;text-align:left}a{color:#d14a1f}</style></head><body><h1>Cómo se hace una hoja de papel</h1><p>Basta un barreño, un bastidor con malla y papel usado. En una tarde salen unas veinte hojas, cada una distinta.</p><h2>Lo que necesitas</h2><table><tr><th>Material</th><th>Cantidad</th></tr><tr><td>Papel usado</td><td>200 g</td></tr><tr><td>Agua tibia</td><td>5 litros</td></tr><tr><td>Paños de algodón</td><td>20</td></tr></table><h2>Los pasos</h2><ol><li>Rompe el papel en trozos y déjalo en remojo toda la noche.</li><li>Tritúralo hasta que parezca una crema.</li><li>Mete el bastidor de canto, sácalo plano y deja escurrir.</li><li>Vuelca la hoja sobre un paño y prénsala.</li></ol><p class="nota">Consejo: añade pétalos o hilos a la pasta antes de sacar la hoja.</p><p>Más ideas en <a href="https://es.wikipedia.org/wiki/Papel">la historia del papel</a>.</p></body></html>''', encoding='utf-8')
print({f.name: f.stat().st_size for f in sorted(O.iterdir())})
