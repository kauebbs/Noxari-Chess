"""ONNX com pesos guardados em float16 e um Cast para float32 na frente: metade do tamanho,
cálculo continua em float32 (roda igual no onnxruntime-web)."""
import sys, numpy as np, onnx
from onnx import helper, numpy_helper, TensorProto
m = onnx.load(sys.argv[1]); g = m.graph
new_init, casts = [], []
for t in g.initializer:
    a = numpy_helper.to_array(t)
    if a.dtype == np.float32 and a.size >= 256:
        h = numpy_helper.from_array(a.astype(np.float16), t.name + '_h')
        new_init.append(h)
        casts.append(helper.make_node('Cast', [t.name + '_h'], [t.name], to=TensorProto.FLOAT))
    else:
        new_init.append(t)
del g.initializer[:]; g.initializer.extend(new_init)
nodes = list(g.node); del g.node[:]; g.node.extend(casts + nodes)
onnx.save(m, sys.argv[2]); print(len(casts), 'pesos em float16')
