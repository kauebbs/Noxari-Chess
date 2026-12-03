"""Detector dos 4 cantos do tabuleiro.

Entrada: imagem 256×256 (lado maior encaixado, canto superior esquerdo, resto cinza), normalizada ImageNet.
Saída: [1, 8] = (x, y) de TL, TR, BR, BL em fração do quadro 256 (0..1), via soft-argmax de 4 mapas de calor.
"""
import torch, torch.nn as nn, torch.nn.functional as F, timm

IN = 256


class CornerNet(nn.Module):
    def __init__(self, pretrained=True):
        super().__init__()
        self.backbone = timm.create_model('mobilenetv3_large_100', pretrained=False, features_only=True, out_indices=(2, 3, 4))
        if pretrained:
            sd = torch.load('mobilenetv3_large_100_ra-f55367f5.pth', map_location='cpu')
            self.backbone.load_state_dict(sd, strict=False)
        ch = self.backbone.feature_info.channels()  # strides 8, 16, 32
        self.lat = nn.ModuleList([nn.Conv2d(c, 64, 1) for c in ch])
        self.head = nn.Sequential(
            nn.Conv2d(64, 64, 3, padding=1), nn.BatchNorm2d(64), nn.ReLU(),
            nn.Conv2d(64, 64, 3, padding=1), nn.BatchNorm2d(64), nn.ReLU(),
            nn.Conv2d(64, 4, 1),
        )
        n = IN // 8
        g = (torch.arange(n, dtype=torch.float32) + 0.5) / n
        self.register_buffer('gx', g.view(1, 1, 1, n))
        self.register_buffer('gy', g.view(1, 1, n, 1))

    def heatmaps(self, x):
        f8, f16, f32 = self.backbone(x)
        p = self.lat[2](f32)
        p = F.interpolate(p, size=f16.shape[-2:], mode='nearest') + self.lat[1](f16)
        p = F.interpolate(p, size=f8.shape[-2:], mode='nearest') + self.lat[0](f8)
        return self.head(p)  # [B, 4, 32, 32]

    def forward(self, x):
        h = self.heatmaps(x)
        b, k, hh, ww = h.shape
        prob = F.softmax(h.reshape(b, k, hh * ww), -1).reshape(b, k, hh, ww)
        xs = (prob * self.gx).sum((2, 3))
        ys = (prob * self.gy).sum((2, 3))
        return torch.stack([xs, ys], -1).reshape(b, 8)
