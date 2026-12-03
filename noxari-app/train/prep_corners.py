"""Acha os 4 cantos do tabuleiro nas fotos originais casando (SIFT) com a versão já endireitada."""
import os, json, cv2, numpy as np
from multiprocessing import Pool
O='../ds/chess-dataset/labeled_originals'; P='../ds/chess-dataset/labeled_preprocessed'
out='./data/orig'; os.makedirs(out,exist_ok=True)
def grid(fen):
    rows=[]
    for r in fen.split('-'):
        s=''.join('.'*int(ch) if ch.isdigit() else ch for ch in r); rows.append(s)
    return rows
def one(f):
    stem=f.rsplit('.',1)[0]
    o=cv2.imread(os.path.join(O,f)); 
    s=1024/max(o.shape[:2]); o=cv2.resize(o,(round(o.shape[1]*s),round(o.shape[0]*s)),interpolation=cv2.INTER_AREA)
    p=cv2.imread(os.path.join(P,stem+'.png')); 
    if p is None: return None
    p=cv2.resize(p,(768,768),interpolation=cv2.INTER_AREA)
    sift=cv2.SIFT_create(4000)
    k1,d1=sift.detectAndCompute(cv2.cvtColor(p,cv2.COLOR_BGR2GRAY),None)
    k2,d2=sift.detectAndCompute(cv2.cvtColor(o,cv2.COLOR_BGR2GRAY),None)
    m=cv2.BFMatcher().knnMatch(d1,d2,k=2)
    good=[a for a,b in m if a.distance<0.75*b.distance]
    if len(good)<30: return None
    H,mask=cv2.findHomography(np.float32([k1[a.queryIdx].pt for a in good]),np.float32([k2[a.trainIdx].pt for a in good]),cv2.RANSAC,3.0)
    if H is None or mask.sum()<25: return None
    c=cv2.perspectiveTransform(np.float32([[[0,0]],[[768,0]],[[768,768]],[[0,768]]]),H).reshape(4,2)
    path=os.path.join(out,stem+'.jpg'); cv2.imwrite(path,o,[cv2.IMWRITE_JPEG_QUALITY,90])
    return {'path':path,'corners':c.tolist(),'rows':grid(stem.split('_')[0]),'src':'orig','inliers':int(mask.sum())}
if __name__=='__main__':
    fs=sorted(os.listdir(O))
    with Pool(2) as pool: res=pool.map(one,fs)
    ok=[r for r in res if r]
    json.dump(ok,open('./data/orig.json','w'))
    print(len(fs),'fotos,',len(ok),'com cantos; inliers mín',min(r['inliers'] for r in ok))
