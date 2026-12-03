"""Converte um .tflite float32 em "pesos float16": cada peso constante grande vira float16 e ganha
um DEQUANTIZE na frente (o mesmo esquema do conversor oficial do TF). O cálculo continua em float32,
então funciona em qualquer runtime TFLite, e o arquivo fica com metade do tamanho.

python3 tflite_fp16.py entrada.tflite saida.tflite
"""
import sys
import importlib.util
import flatbuffers
import numpy as np

spec = importlib.util.spec_from_file_location('schema', sys.argv[3] if len(sys.argv) > 3 else 'tflite_schema.py')
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)

src, dst = sys.argv[1], sys.argv[2]
buf = open(src, 'rb').read()
model = S.ModelT.InitFromObj(S.Model.GetRootAsModel(buf, 0))

# índice do opcode DEQUANTIZE (cria se não existir)
deq = None
for i, oc in enumerate(model.operatorCodes):
    code = max(oc.builtinCode, oc.deprecatedBuiltinCode)
    if code == S.BuiltinOperator.DEQUANTIZE:
        deq = i
if deq is None:
    oc = S.OperatorCodeT()
    oc.builtinCode = S.BuiltinOperator.DEQUANTIZE
    oc.deprecatedBuiltinCode = S.BuiltinOperator.DEQUANTIZE
    oc.version = 3
    model.operatorCodes.append(oc)
    deq = len(model.operatorCodes) - 1

WEIGHT_OPS = {S.BuiltinOperator.CONV_2D, S.BuiltinOperator.DEPTHWISE_CONV_2D, S.BuiltinOperator.FULLY_CONNECTED}
converted = 0
for sg in model.subgraphs:
    weight_tensors = set()
    for op in sg.operators:
        oc = model.operatorCodes[op.opcodeIndex]
        if max(oc.builtinCode, oc.deprecatedBuiltinCode) in WEIGHT_OPS and len(op.inputs) > 1:
            weight_tensors.add(op.inputs[1])
    new_ops = []
    for t in sorted(weight_tensors):
        ten = sg.tensors[t]
        b = model.buffers[ten.buffer]
        if ten.type != S.TensorType.FLOAT32 or b.data is None or len(b.data) < 1024:
            continue
        arr = np.frombuffer(bytes(bytearray(b.data)), np.float32)
        hb = S.BufferT()
        hb.data = np.frombuffer(arr.astype(np.float16).tobytes(), np.uint8)
        model.buffers.append(hb)
        ht = S.TensorT()
        ht.shape = ten.shape
        ht.type = S.TensorType.FLOAT16
        ht.buffer = len(model.buffers) - 1
        ht.name = (ten.name or b'w') + b'_fp16' if isinstance(ten.name, bytes) else f'{ten.name}_fp16'
        sg.tensors.append(ht)
        # o tensor original passa a ser saída do DEQUANTIZE (sem dados próprios)
        b.data = None
        op = S.OperatorT()
        op.opcodeIndex = deq
        op.inputs = [len(sg.tensors) - 1]
        op.outputs = [t]
        new_ops.append(op)
        converted += 1
    sg.operators = new_ops + sg.operators

fb = flatbuffers.Builder(1024)
fb.Finish(model.Pack(fb), file_identifier=b'TFL3')
open(dst, 'wb').write(fb.Output())
print(f'{converted} pesos em float16 -> {dst} ({len(fb.Output()) // 1024} KB)')
