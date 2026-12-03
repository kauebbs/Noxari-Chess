# Treino do scanner de tabuleiro

Scripts que geram os dois modelos usados pelo **Escanear tabuleiro** do app. Eles rodam 100% no aparelho, sem internet.

| Modelo | O que faz | Arquivo no app |
|---|---|---|
| `corners` | Acha os 4 cantos do tabuleiro na foto | `assets/models/corners.tflite` (Android) / `corners.q.onnx` (web) |
| `squares` | Diz o que tem em cada uma das 64 casas (vazia ou uma das 12 peças) | `assets/models/squares.tflite` / `squares.q.onnx` |

Os dois usam a MobileNetV3 Large pré-treinada no ImageNet, com os pesos guardados em float16: 8 MB (casas) e 6 MB (cantos). Testei int8 e a precisão despencou, então ficou float16 (`tflite_fp16.py` e `onnx_fp16.py`).

## Como funciona

1. `corners`: a foto é encaixada num quadro de 256×256 e o modelo devolve (x, y) de TL, TR, BR, BL. Ele usa mapas de calor com soft-argmax. Na tela, a pessoa pode arrastar os cantos para corrigir.
2. Com os cantos, cada casa é recortada da foto original numa janela de 1,8 × 2,8 casas (72×112 px). A janela sobe 1,5 casa para pegar o corpo das peças altas, que em perspectiva "invadem" a casa de cima.
3. `squares` classifica os 64 recortes de uma vez.
4. O app descobre de que lado estão as brancas (posição média das peças) e abre o editor para conferir.

A geometria está em `common.py` e é a **mesma** de `src/scan/vision.ts`. Se mudar uma, mude a outra.

## Dados

- [samryan18/chess-dataset](https://github.com/samryan18/chess-dataset) (MIT): 500 fotos reais de cima, com a posição em FEN. Os cantos foram achados casando cada foto original com a versão já endireitada (`prep_corners.py`, SIFT + RANSAC).
- **Prints sintéticos** (`synth_prints.py`): 900 tabuleiros 2D gerados com os 3 jogos de peças do app, cores variadas, coordenadas, casas destacadas e "interface" em volta, para ler prints de tela.
- Próximo passo para melhorar fotos de lado e outros jogos de peças: [ChessReD](https://data.4tu.nl/datasets/99b5c721-280b-450b-b058-b2900b69a90f) (10.800 fotos, licença CC BY-NC-SA 4.0, só uso não comercial).

## Rodar

```bash
pip install torch timm opencv-python-headless onnx onnxruntime onnxsim onnx2tf tensorflow-cpu
git clone https://github.com/samryan18/chess-dataset ../ds/chess-dataset
# pesos ImageNet: mobilenetv3_large_100_ra-f55367f5.pth (releases do pytorch-image-models)
python3 prep_corners.py
python3 synth_prints.py 900 data/synth data/synth.json
python3 train_squares.py data/orig.json --epochs 12 --out runs/sq
python3 train_squares.py data/orig.json data/synth.json --epochs 4 --lr 5e-4 --resume runs/sq/best.pt --out runs/sqmix
python3 train_corners.py data/orig.json --epochs 40 --out runs/co
python3 train_corners.py data/orig.json data/synth.json --epochs 8 --lr 1e-3 --resume runs/co/best.pt --out runs/comix
python3 export.py squares runs/sqmix/best.pt out/
python3 export.py corners runs/comix/best.pt out/
# copie out/*.tflite e out/*.h.onnx para assets/models/
```

## Resultado (validação)

| | Casas certas | Tabuleiros 100% certos |
|---|---|---|
| Fotos reais (50 fotos separadas) | 99,5% | 88% |
| Prints (90) | 100% | 100% |
| Cantos | erro médio de 0,04 casa | |

Limite honesto: as fotos de treino são todas de **um único jogo de peças**, tiradas **de cima**. Com outro tabuleiro, ou com a foto de lado, a leitura erra mais. O editor resolve isso, e o ChessReD é o próximo passo.
