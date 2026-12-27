"""Stage 1: AI super-resolution (Real-ESRGAN, 2x) of the untouched originals.
The AI result is blended with a plain Lanczos upscale (65/35) so real texture is kept.
usage: python 1_upscale.py <originals dir> <cache dir>"""
import json,os,sys,time
from PIL import Image
from realesrgan_ncnn_py import Realesrgan
src,out=sys.argv[1:3]
M=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'image-manifest.json'),encoding='utf-8'))
r=Realesrgan(gpuid=0,model=0,tilesize=200)
for m in M:
    p=os.path.join(out,m['id']+'.png')
    if os.path.exists(p): continue
    t=time.time(); im=Image.open(os.path.join(src,m['src'])).convert('RGB')
    ai=r.process_pil(im); lz=im.resize(ai.size,Image.LANCZOS)
    Image.blend(lz,ai,.65).save(p+'.tmp','PNG',compress_level=1); os.replace(p+'.tmp',p)
    print('DONE',m['id'],ai.size,round(time.time()-t,1),flush=True)
