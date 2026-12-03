"""Treina o classificador de casas (13 classes) a partir de tabuleiros com cantos anotados.

Uso: python3 train_squares.py --epochs N --out runs/sq  data/a.json data/b.json ...
Cada json: lista de {path, corners[TL,TR,BR,BL], rows[8 strings, topo da imagem primeiro], src, split?}
"""
import argparse, json, os, random, time
import cv2, numpy as np, torch, torch.nn as nn, timm
from common import CLASSES, crops, to_tensor_batch

ap = argparse.ArgumentParser()
ap.add_argument('jsons', nargs='+')
ap.add_argument('--epochs', type=int, default=6)
ap.add_argument('--boards', type=int, default=6, help='tabuleiros por lote')
ap.add_argument('--lr', type=float, default=1e-3)
ap.add_argument('--out', default='runs/sq')
ap.add_argument('--limit', type=int, default=0)
ap.add_argument('--resume', default='')
args = ap.parse_args()
os.makedirs(args.out, exist_ok=True)
torch.set_num_threads(os.cpu_count())
rng = random.Random(0)

items = []
for j in args.jsons:
    items += json.load(open(j))
for it in items:
    it.setdefault('split', 'train')
train = [it for it in items if it['split'] == 'train']
val = [it for it in items if it['split'] in ('val', 'test')]
if not val:  # sem divisão: separa 10% por arquivo
    rng.shuffle(train)
    k = max(1, len(train) // 10)
    val, train = train[:k], train[k:]
if args.limit:
    train = train[:args.limit]
    val = val[: max(10, args.limit // 10)]
print(f'treino {len(train)} tabuleiros, validação {len(val)}', flush=True)
IDX = {c: i for i, c in enumerate(CLASSES)}


def load(it):
    img = cv2.imread(it['path'])
    return cv2.cvtColor(img, cv2.COLOR_BGR2RGB)


def labels(rows):
    return np.array([IDX[ch] for row in rows for ch in row], np.int64)


def augment(it):
    img = load(it)
    corners = np.array(it['corners'], np.float32)
    rows = list(it['rows'])
    h, w = img.shape[:2]
    # tamanho médio da casa em pixels, para o tremor dos cantos
    side = np.mean([np.linalg.norm(corners[i] - corners[(i + 1) % 4]) for i in range(4)]) / 8
    corners = corners + np.random.uniform(-0.18, 0.18, corners.shape).astype(np.float32) * side
    if it.get('topdown') and random.random() < 0.75:  # vista de cima: qualquer rotação vale
        k = random.randint(1, 3)
        for _ in range(k):
            img = np.ascontiguousarray(np.rot90(img, 1))  # 90° anti-horário
            # ponto (x,y) -> (y, ww-1-x) ... em coords da nova imagem: (x', y') = (y, W-1-x)
            corners = np.stack([corners[:, 1], (img.shape[0] - 1) - corners[:, 0]], 1)
            corners = corners[[1, 2, 3, 0]]  # TR vira TL
            rows = [''.join(rows[r][7 - c] for r in range(8)) for c in range(8)]
    if random.random() < 0.5:  # espelho horizontal
        img = np.ascontiguousarray(img[:, ::-1])
        corners = np.stack([(img.shape[1] - 1) - corners[:, 0], corners[:, 1]], 1)[[1, 0, 3, 2]]
        rows = [r[::-1] for r in rows]
    cr = crops(img, corners)
    # cor / luz / desfoque por tabuleiro
    cr = cr.astype(np.float32)
    cr = cr * np.random.uniform(0.7, 1.3) + np.random.uniform(-25, 25)
    cr = cr * np.random.uniform(0.9, 1.1, (1, 1, 1, 3))
    if random.random() < 0.3:
        k = random.choice([3, 5])
        cr = np.stack([cv2.GaussianBlur(c, (k, k), 0) for c in cr])
    if random.random() < 0.3:
        cr = cr + np.random.normal(0, 6, cr.shape)
    cr = np.clip(cr, 0, 255).astype(np.uint8)
    return cr, labels(rows)


model = timm.create_model('mobilenetv3_large_100', pretrained=False, num_classes=13, drop_rate=0.2)
if args.resume:
    model.load_state_dict(torch.load(args.resume, map_location='cpu'))
else:
    sd = torch.load('mobilenetv3_large_100_ra-f55367f5.pth', map_location='cpu')
    sd = {k: v for k, v in sd.items() if not k.startswith('classifier')}
    print(model.load_state_dict(sd, strict=False))

# vazio domina: peso menor para ele
cw = torch.ones(13); cw[0] = 0.4
lossf = nn.CrossEntropyLoss(weight=cw, label_smoothing=0.05)
opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1e-4)
steps = args.epochs * ((len(train) + args.boards - 1) // args.boards)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=args.lr, total_steps=steps, pct_start=0.1 if steps >= 20 else 0.3)


def evaluate():
    model.eval()
    sq_ok = sq_n = bd_ok = 0
    conf = np.zeros((13, 13), int)
    with torch.no_grad():
        for it in val:
            cr = crops(load(it), it['corners'])
            y = labels(it['rows'])
            p = model(torch.from_numpy(to_tensor_batch(cr))).argmax(1).numpy()
            sq_ok += (p == y).sum(); sq_n += 64; bd_ok += int((p == y).all())
            for a, b in zip(y, p): conf[a, b] += 1
    model.train()
    return sq_ok / sq_n, bd_ok / len(val), conf


best = -1
step = 0
for ep in range(args.epochs):
    rng.shuffle(train)
    t0 = time.time(); tl = 0; n = 0
    for b in range(0, len(train), args.boards):
        xs, ys = [], []
        for it in train[b:b + args.boards]:
            cr, y = augment(it)
            xs.append(to_tensor_batch(cr)); ys.append(y)
        x = torch.from_numpy(np.concatenate(xs)); y = torch.from_numpy(np.concatenate(ys))
        loss = lossf(model(x), y)
        opt.zero_grad(); loss.backward(); opt.step(); sched.step(); step += 1
        tl += loss.item(); n += 1
        if n % 50 == 0:
            print(f'  ep{ep} {b}/{len(train)} perda {tl / n:.3f} {time.time() - t0:.0f}s', flush=True)
    acc, bacc, conf = evaluate()
    print(f'época {ep}: perda {tl / max(n, 1):.3f}  casas {acc * 100:.2f}%  tabuleiros inteiros {bacc * 100:.1f}%  ({time.time() - t0:.0f}s)', flush=True)
    torch.save(model.state_dict(), f'{args.out}/last.pt')
    if acc > best:
        best = acc
        torch.save(model.state_dict(), f'{args.out}/best.pt')
        np.save(f'{args.out}/conf.npy', conf)
print('melhor acerto por casa', best)
