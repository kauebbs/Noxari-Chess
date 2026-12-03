"""Gera "prints de tela" sintéticos de tabuleiros 2D: posições aleatórias, 3 jogos de peças do app,
cores de tabuleiro variadas, coordenadas, casas destacadas, margem com "interface" em volta e JPEG.

python3 synth_prints.py N saida_dir saida.json
"""
import io, json, os, random, re, sys
import numpy as np, cairosvg
from PIL import Image, ImageDraw, ImageFont, ImageFilter

N, OUT, JS = int(sys.argv[1]), sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
src = open('../src/pieces/pieceSets.ts').read()
SETS = {}
for m in re.finditer(r'id: "(\w+)".*?pieces: \{(.*?)\n    \}', src, re.S):
    pieces = {}
    for k, v in re.findall(r'(\w\w): "((?:[^"\\]|\\.)*)"', m.group(2)):
        pieces[k] = json.loads('"' + v + '"')
    SETS[m.group(1)] = pieces
print('jogos de peças:', list(SETS))
cache = {}


def piece_img(setid, code, size):
    key = (setid, code, size)
    if key not in cache:
        png = cairosvg.svg2png(bytestring=SETS[setid][code].encode(), output_width=size, output_height=size)
        cache[key] = Image.open(io.BytesIO(png)).convert('RGBA')
    return cache[key]


PALETTES = [
    ((238, 238, 210), (118, 150, 86)),   # verde clássico
    ((240, 217, 181), (181, 136, 99)),   # marrom
    ((222, 227, 230), (140, 162, 173)),  # azul-cinza
    ((234, 233, 210), (75, 115, 153)),   # azul
    ((255, 255, 255), (200, 200, 200)),  # livro
    ((232, 235, 239), (125, 135, 150)),
    ((240, 241, 240), (196, 216, 228)),
    ((237, 214, 176), (184, 135, 98)),
]


def rand_color(base):
    return tuple(int(np.clip(c + random.randint(-18, 18), 0, 255)) for c in base)


def random_position():
    grid = [['.'] * 8 for _ in range(8)]
    cells = random.sample(range(64), 64)
    def put(p):
        while cells:
            k = cells.pop()
            r = k // 8
            if p in 'Pp' and r in (0, 7):
                cells.insert(0, k)
                if all((c // 8) in (0, 7) for c in cells):
                    return
                continue
            grid[r][k % 8] = p
            return
    put('K'); put('k')
    n = random.choice([random.randint(0, 8), random.randint(6, 20), random.randint(15, 30)])
    pool = 'PPPPPPPPNNBBRRQ' + 'ppppppppnnbbrrq'
    for p in random.sample(pool, min(n, len(pool))):
        put(p)
    if random.random() < 0.15:  # posição inicial às vezes
        grid = [list('rnbqkbnr'), list('pppppppp')] + [list('........') for _ in range(4)] + [list('PPPPPPPP'), list('RNBQKBNR')]
    return grid


font_cache = {}
def font(sz):
    if sz not in font_cache:
        try:
            font_cache[sz] = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', sz)
        except Exception:
            font_cache[sz] = ImageFont.load_default()
    return font_cache[sz]


items = []
for n in range(N):
    S = random.randint(28, 90)
    setid = random.choice(list(SETS))
    light, dark = (rand_color(c) for c in random.choice(PALETTES))
    grid = random_position()
    board = Image.new('RGB', (8 * S, 8 * S))
    d = ImageDraw.Draw(board)
    hl = random.sample(range(64), 2) if random.random() < 0.6 else []
    hlc = random.choice([(246, 246, 105), (205, 210, 106), (170, 162, 58), (155, 199, 0)])
    for r in range(8):
        for c in range(8):
            col = light if (r + c) % 2 == 0 else dark
            if r * 8 + c in hl:
                col = tuple(int(a * 0.5 + b * 0.5) for a, b in zip(col, hlc))
            d.rectangle([c * S, r * S, (c + 1) * S - 1, (r + 1) * S - 1], fill=col)
    if random.random() < 0.6:  # coordenadas nas bordas, estilo chess.com/lichess
        f = font(max(8, S // 6))
        for i in range(8):
            d.text((2, i * S + 1), str(8 - i), fill=dark if i % 2 == 0 else light, font=f)
            d.text(((i + 1) * S - S // 5, 8 * S - S // 4), 'abcdefgh'[i], fill=light if i % 2 == 0 else dark, font=f)
    ps = int(S * random.uniform(0.86, 1.0))
    for r in range(8):
        for c in range(8):
            p = grid[r][c]
            if p == '.':
                continue
            code = ('w' if p.isupper() else 'b') + p.upper()
            im = piece_img(setid, code, ps)
            board.paste(im, (c * S + (S - ps) // 2, r * S + (S - ps) // 2), im)
    # margem em volta: interface do app/site
    ml, mt, mr, mb = (random.randint(0, S * 2) if random.random() < 0.7 else 0 for _ in range(4))
    bg = tuple(random.randint(20, 250) for _ in range(3))
    canvas = Image.new('RGB', (8 * S + ml + mr, 8 * S + mt + mb), bg)
    cd = ImageDraw.Draw(canvas)
    for _ in range(random.randint(0, 5)):  # "botões" e texto falsos
        x, y = random.randint(0, canvas.width), random.randint(0, canvas.height)
        cd.rectangle([x, y, x + random.randint(10, 120), y + random.randint(6, 30)], fill=tuple(random.randint(0, 255) for _ in range(3)))
    canvas.paste(board, (ml, mt))
    if random.random() < 0.3:
        canvas = canvas.filter(ImageFilter.GaussianBlur(random.uniform(0.3, 0.9)))
    # redimensiona como uma foto do app (lado maior até 1024)
    k = min(1.0, 1024 / max(canvas.size)) * random.uniform(0.7, 1.0)
    canvas = canvas.resize((max(64, int(canvas.width * k)), max(64, int(canvas.height * k))), Image.BILINEAR)
    path = f'{OUT}/p{n:05d}.jpg'
    canvas.save(path, quality=random.randint(60, 92))
    corners = [[ml * k, mt * k], [(ml + 8 * S) * k, mt * k], [(ml + 8 * S) * k, (mt + 8 * S) * k], [ml * k, (mt + 8 * S) * k]]
    # cv2.remap: pixel inteiro = centro; a borda do tabuleiro fica em -0.5
    corners = [[x - 0.5, y - 0.5] for x, y in corners]
    items.append({'path': path, 'corners': corners, 'rows': [''.join(r) for r in grid], 'src': 'synth',
                  'split': 'val' if n % 10 == 0 else 'train'})
json.dump(items, open(JS, 'w'))
print(len(items), 'prints')
