"""Treina o detector de cantos (CornerNet) com fotos + cantos anotados.

Aumento forte: giro em qualquer ângulo, escala, deslocamento, perspectiva, cor. Depois de cada
transformação os cantos são reordenados pela posição na imagem (TL, TR, BR, BL), igual ao app.
"""
import argparse, json, math, os, random, time
import cv2, numpy as np, torch
from common import corner_input, CORNER_IN
from corners_model import CornerNet

ap = argparse.ArgumentParser()
ap.add_argument('jsons', nargs='+')
ap.add_argument('--epochs', type=int, default=40)
ap.add_argument('--batch', type=int, default=16)
ap.add_argument('--lr', type=float, default=2e-3)
ap.add_argument('--out', default='runs/co')
ap.add_argument('--resume', default='')
args = ap.parse_args()
os.makedirs(args.out, exist_ok=True)
torch.set_num_threads(os.cpu_count())

items = []
for j in args.jsons:
    items += json.load(open(j))
train = [i for i in items if i.get('split', 'train') == 'train']
val = [i for i in items if i.get('split') == 'val']
imgs = {it['path']: cv2.cvtColor(cv2.imread(it['path']), cv2.COLOR_BGR2RGB) for it in items}
print(f'treino {len(train)}, validação {len(val)}', flush=True)


def order(pts):
    c = pts.mean(0)
    ang = np.arctan2(pts[:, 1] - c[1], pts[:, 0] - c[0])
    s = pts[np.argsort(ang)]
    k = int(np.argmin(s[:, 0] + s[:, 1]))
    return np.roll(s, -k, 0)


def augment(img, pts):
    h, w = img.shape[:2]
    # saída com proporção aleatória (retrato/paisagem/quadrado), lado maior 800
    ar = random.choice([1.0, 0.75, 4 / 3, 9 / 16, 16 / 9, random.uniform(0.6, 1.6)])
    W, H = (800, round(800 / ar)) if ar >= 1 else (round(800 * ar), 800)
    # transformação: centro do tabuleiro vai para um ponto aleatório, com giro e escala
    cb = pts.mean(0)
    size = np.mean([np.linalg.norm(pts[i] - pts[(i + 1) % 4]) for i in range(4)])
    target = random.uniform(0.35, 0.95) * min(W, H)
    s = target / size
    a = random.uniform(-180, 180) if random.random() < 0.7 else random.uniform(-15, 15)
    M = cv2.getRotationMatrix2D((float(cb[0]), float(cb[1])), a, s)
    half = target / 2
    M[0, 2] += random.uniform(half * 0.8, W - half * 0.8) - cb[0]
    M[1, 2] += random.uniform(half * 0.8, H - half * 0.8) - cb[1]
    A = np.vstack([M, [0, 0, 1]])
    # perspectiva leve (simula foto de lado)
    src = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
    j = 0.12 * min(W, H)
    dst = (src + np.random.uniform(-j, j, src.shape)).astype(np.float32)
    P = cv2.getPerspectiveTransform(src, dst) @ A
    out = cv2.warpPerspective(img, P, (W, H), borderMode=random.choice([cv2.BORDER_CONSTANT, cv2.BORDER_REPLICATE]))
    p = cv2.perspectiveTransform(pts.reshape(-1, 1, 2).astype(np.float32), P).reshape(4, 2)
    out = out.astype(np.float32) * random.uniform(0.6, 1.3) + random.uniform(-30, 30)
    out = out * np.random.uniform(0.85, 1.15, 3)
    if random.random() < 0.3:
        out = cv2.GaussianBlur(out, (5, 5), 0)
    out = np.clip(out, 0, 255).astype(np.uint8)
    return out, order(p)


def sample(it, aug=True):
    img, pts = imgs[it['path']], np.array(it['corners'], np.float32)
    if aug:
        for _ in range(10):
            a, p = augment(img, pts)
            if (p >= 0).all() and (p[:, 0] < a.shape[1]).all() and (p[:, 1] < a.shape[0]).all():
                img, pts = a, p
                break
    x, s = corner_input(img)
    return x, order(pts) * s / CORNER_IN


model = CornerNet(pretrained=not args.resume)
if args.resume:
    model.load_state_dict(torch.load(args.resume, map_location='cpu'))
opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1e-4)
steps_ep = math.ceil(len(train) / args.batch)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=args.lr, total_steps=args.epochs * steps_ep, pct_start=0.1)


def evaluate():
    model.eval(); errs = []
    with torch.no_grad():
        for it in val:
            x, y = sample(it, aug=False)
            p = model(torch.from_numpy(x.transpose(2, 0, 1)[None].copy())).numpy().reshape(4, 2)
            # erro em "casas": distância / tamanho médio da casa
            side = np.mean([np.linalg.norm(y[i] - y[(i + 1) % 4]) for i in range(4)]) / 8
            errs.append(np.linalg.norm(p - y, axis=1).mean() / side)
    model.train()
    return float(np.mean(errs)), float(np.percentile(errs, 90))


best = 1e9
for ep in range(args.epochs):
    random.shuffle(train); t0 = time.time(); tl = 0
    for b in range(0, len(train), args.batch):
        xs, ys = zip(*[sample(it) for it in train[b:b + args.batch]])
        x = torch.from_numpy(np.stack(xs).transpose(0, 3, 1, 2).copy())
        y = torch.from_numpy(np.stack(ys).reshape(len(ys), 8).astype(np.float32))
        loss = (model(x) - y).abs().mean()
        opt.zero_grad(); loss.backward(); opt.step(); sched.step(); tl += loss.item()
    e, e90 = evaluate()
    print(f'época {ep}: perda {tl / steps_ep:.4f}  erro médio {e:.2f} casa (90%: {e90:.2f})  {time.time() - t0:.0f}s', flush=True)
    torch.save(model.state_dict(), f'{args.out}/last.pt')
    if e < best:
        best = e; torch.save(model.state_dict(), f'{args.out}/best.pt')
print('melhor erro', best)
