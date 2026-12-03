"""Geometria compartilhada entre treino (Python) e app (JS).

Cantos do tabuleiro: TL, TR, BR, BL na imagem = coordenadas do tabuleiro (0,0),(8,0),(8,8),(0,8),
em "unidades de casa" (u para a direita, v para baixo). Linha 0 = topo da imagem.

Recorte de cada casa (linha r, coluna c), em unidades de casa:
  u em [c - 0.4, c + 1.4]   (1.8 de largura)
  v em [r - 1.5, r + 1.3]   (2.8 de altura: sobe 1.5 casa para pegar peças altas em perspectiva)
amostrado em CW x CH pixels (passo 0.025 casa), com interpolação bilinear e borda replicada.
"""
import cv2
import numpy as np

CLASSES = ['.', 'P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k']
CW, CH = 72, 112
STEP = 0.025
U0, V0 = -0.4, -1.5
MEAN = np.array([0.485, 0.456, 0.406], np.float32)
STD = np.array([0.229, 0.224, 0.225], np.float32)


def homography(corners):
    """Matriz que leva coordenadas do tabuleiro (u,v) para pixels da imagem."""
    src = np.array([[0, 0], [8, 0], [8, 8], [0, 8]], np.float32)
    dst = np.array(corners, np.float32)
    return cv2.getPerspectiveTransform(src, dst)


def square_maps(H, r, c):
    i = (np.arange(CW, dtype=np.float32) + 0.5) * STEP + (c + U0)
    j = (np.arange(CH, dtype=np.float32) + 0.5) * STEP + (r + V0)
    uu, vv = np.meshgrid(i, j)
    den = H[2, 0] * uu + H[2, 1] * vv + H[2, 2]
    x = (H[0, 0] * uu + H[0, 1] * vv + H[0, 2]) / den
    y = (H[1, 0] * uu + H[1, 1] * vv + H[1, 2]) / den
    return x.astype(np.float32), y.astype(np.float32)


def crops(img, corners):
    """img: HxWx3 uint8 RGB. Devolve 64 x CH x CW x 3 uint8 (linha por linha, a partir do topo)."""
    H = homography(corners)
    out = np.empty((64, CH, CW, 3), np.uint8)
    for r in range(8):
        for c in range(8):
            mx, my = square_maps(H, r, c)
            out[r * 8 + c] = cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return out


def to_tensor_batch(cr):
    x = cr.astype(np.float32) / 255.0
    x = (x - MEAN) / STD
    return np.ascontiguousarray(x.transpose(0, 3, 1, 2))


CORNER_IN = 256


def corner_input(img):
    """Igual ao cornerInput do app: encaixa o lado maior em 256 (canto superior esquerdo), resto cinza.
    Devolve (HxWx3 float32 normalizado, escala)."""
    h, w = img.shape[:2]
    s = CORNER_IN / max(w, h)
    xs = (np.arange(CORNER_IN, dtype=np.float32) + 0.5) / s - 0.5
    ys = (np.arange(CORNER_IN, dtype=np.float32) + 0.5) / s - 0.5
    mx, my = np.meshgrid(np.clip(xs, 0, w - 1), np.clip(ys, 0, h - 1))
    out = cv2.remap(img, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_LINEAR).astype(np.float32) / 255
    inside_x = (np.arange(CORNER_IN) + 0.5) / s <= w
    inside_y = (np.arange(CORNER_IN) + 0.5) / s <= h
    out[~inside_y, :, :] = 0.5
    out[:, ~inside_x, :] = 0.5
    return (out - MEAN) / STD, s
