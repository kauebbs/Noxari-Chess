"""Exporta o modelo de casas (e o de cantos) para ONNX (web) e TFLite (Android).

python3 export.py squares runs/sq/best.pt out/
python3 export.py corners runs/co/best.pt out/
"""
import os, subprocess, sys, shutil
import numpy as np, torch, timm

kind, ckpt, out = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
if kind == 'squares':
    from common import CH, CW
    model = timm.create_model('mobilenetv3_large_100', pretrained=False, num_classes=13)
    shape = (64, 3, CH, CW)
else:
    from corners_model import CornerNet, IN
    model = CornerNet(pretrained=False)
    shape = (1, 3, IN, IN)
model.load_state_dict(torch.load(ckpt, map_location='cpu'))
model.eval()
x = torch.randn(*shape)
onnx_path = f'{out}/{kind}.onnx'
torch.onnx.export(model, x, onnx_path, input_names=['input'], output_names=['output'], opset_version=17, dynamo=False)
subprocess.run(['onnxsim', onnx_path, onnx_path], check=True, stdout=subprocess.DEVNULL)

# TFLite (entrada NHWC) e ONNX, os dois com pesos em float16 (int8 estragava a precisão)
tmp = f'/tmp/o2t_{kind}'
shutil.rmtree(tmp, ignore_errors=True)
subprocess.run(['onnx2tf', '-i', onnx_path, '-o', tmp, '-n'], check=True, stdout=subprocess.DEVNULL)
here = os.path.dirname(os.path.abspath(__file__))
subprocess.run([sys.executable, f'{here}/tflite_fp16.py', f'{tmp}/{kind}_float32.tflite', f'{out}/{kind}.tflite', f'{here}/tflite_schema.py'], check=True)
subprocess.run([sys.executable, f'{here}/onnx_fp16.py', onnx_path, f'{out}/{kind}.h.onnx'], check=True)

# confere: mesmos números nos dois formatos
import onnxruntime as ort
import tensorflow as tf
Interpreter = tf.lite.Interpreter
xn = x.numpy()
ref = model(x).detach().numpy()
o1 = ort.InferenceSession(f'{out}/{kind}.h.onnx').run(None, {'input': xn})[0]
it = Interpreter(model_path=f'{out}/{kind}.tflite'); it.allocate_tensors()
inp = it.get_input_details()[0]; outd = it.get_output_details()[0]
print('tflite entrada', inp['shape'], 'saída', outd['shape'])
it.set_tensor(inp['index'], xn.transpose(0, 2, 3, 1).astype(np.float32)); it.invoke()
o2 = it.get_tensor(outd['index'])
print('dif onnx', np.abs(o1 - ref).max(), 'dif tflite', np.abs(o2 - ref).max(), 'argmax igual', (o1.argmax(-1)==ref.argmax(-1)).mean(), (o2.argmax(-1)==ref.argmax(-1)).mean())
for f in (f'{out}/{kind}.h.onnx', f'{out}/{kind}.tflite'):
    print(f, os.path.getsize(f) // 1024, 'KB')
