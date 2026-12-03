import json, sys, cv2, numpy as np
from common import crops, to_tensor_batch, CLASSES
IDX={c:i for i,c in enumerate(CLASSES)}
val=[i for i in json.load(open('data/orig.json')) if i['split']=='val']
data=[]
for v in val:
    img=cv2.cvtColor(cv2.imread(v['path']),cv2.COLOR_BGR2RGB)
    data.append((to_tensor_batch(crops(img,v['corners'])),np.array([IDX[c] for r in v['rows'] for c in r])))
for f in sys.argv[1:]:
    if f.endswith('.onnx'):
        import onnxruntime as ort; s=ort.InferenceSession(f); run=lambda x: s.run(None,{'input':x})[0]
    else:
        import tensorflow as tf; it=tf.lite.Interpreter(model_path=f); it.allocate_tensors()
        i0=it.get_input_details()[0]['index']; o0=it.get_output_details()[0]['index']
        def run(x, it=it,i0=i0,o0=o0): it.set_tensor(i0,x.transpose(0,2,3,1).copy()); it.invoke(); return it.get_tensor(o0)
    a=b=0
    for x,y in data: p=run(x).argmax(1); a+=(p==y).mean(); b+=(p==y).all()
    print(f, f'casas {a/len(data)*100:.2f}%  tabuleiros {b/len(data)*100:.0f}%', flush=True)
