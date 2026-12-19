import sys,struct
import numpy as np
from PIL import Image
d=open(sys.argv[1],'rb').read()
h=struct.unpack('>25I',d[:100])
hs,ver,fmt,depth,w,hh,xoff,border,bu,bbo,bp,bpp,bpl,vc,rm,gm,bm,bpr,cme,ncol=h[:20]
off=hs+ncol*12
img=np.frombuffer(d[off:off+bpl*hh],dtype=np.uint8).reshape(hh,bpl)[:, :w*4].reshape(hh,w,4)
rgb=img[...,[2,1,0]] if border==0 else img[...,[0,1,2]]   # LSBFirst: BGRX
Image.fromarray(rgb).save(sys.argv[2]); print(w,hh,bpp)
