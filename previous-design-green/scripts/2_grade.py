"""Stage 2: optical and tonal correction. Nothing is painted in, removed or replaced.
 - architectural perspective: camera roll/pitch estimated from vertical edges, then rotated out
 - white balance from the room's own near-neutral surfaces (partial strength)
 - exposure, gentle local contrast, highlight roll-off, warm-neutral grade, light sharpening
 - web crops: landscape (3:2) and portrait (4:5)
usage: python 2_grade.py <cache dir> <public/images dir> [id ...]"""
import json,os,sys
import cv2,numpy as np
from PIL import Image
cv2.setNumThreads(2)
here=os.path.dirname(os.path.abspath(__file__))
up,pub=sys.argv[1:3]; only=set(sys.argv[3:])   # ids allow several workers to share the job
M=json.load(open(os.path.join(here,'image-manifest.json'),encoding='utf-8'))
LOGS=os.path.join(up,'log'); os.makedirs(LOGS,exist_ok=True); log={}
NO_PERSP={'exterior','exterior-street','veda-entrance'}

def rot(roll,pitch,w,h):
    f=.75*w; K=np.array([[f,0,w/2],[0,f,h/2],[0,0,1.]])
    a,b=np.radians(roll),np.radians(pitch)
    Rz=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]])
    Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]])
    return K@Rx@Rz@np.linalg.inv(K)
def pt(H,P):
    q=np.c_[P,np.ones(len(P))]@H.T; return q[:,:2]/q[:,2:]
def verticals(im):
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY); s=1000/g.shape[1]; g=cv2.resize(g,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
    L=cv2.createLineSegmentDetector().detect(g)[0]
    if L is None: return None,g.shape
    L=L.reshape(-1,4); d=L[:,2:]-L[:,:2]; n=np.hypot(*d.T); a=np.degrees(np.arctan2(np.abs(d[:,0]),np.abs(d[:,1])))
    return L[(n>45)&(a<16)],g.shape
def solve(im):
    L,(h,w)=verticals(im)
    if L is None or len(L)<6: return 0,0,None
    W=np.hypot(L[:,2]-L[:,0],L[:,3]-L[:,1])
    def cost(r,p):
        H=rot(r,p,w,h); A,B=pt(H,L[:,:2]),pt(H,L[:,2:]); d=B-A
        t=np.degrees(np.arctan2(np.abs(d[:,0]),np.abs(d[:,1])))
        return float((W*np.minimum(t,3)).sum()/W.sum())+.012*(abs(r)+abs(p))
    best=min(((cost(r,p),r,p) for r in np.arange(-4,4.1,.5) for p in np.arange(-12,12.1,1)))
    _,r0,p0=best
    best=min(((cost(r,p),r,p) for r in np.arange(r0-.5,r0+.51,.1) for p in np.arange(p0-1,p0+1.01,.2)))
    return float(best[1]),float(best[2]),(cost(0,0),best[0])
def inner(H,w,h):
    """largest centred-ish 'same aspect' rectangle fully inside the warped frame"""
    c=pt(H,np.array([[0,0],[w,0],[w,h],[0,h]],float)).astype(np.float32); best=(0,0,0)
    cx0,cy0=c.mean(0)
    for dx in np.linspace(-.12,.12,9):
        for dy in np.linspace(-.12,.12,9):
            cx,cy=cx0+dx*w,cy0+dy*h; lo,hi=.3,1.3
            for _ in range(12):
                m=(lo+hi)/2; q=[(cx+i*m*w/2,cy+j*m*h/2) for i in(-1,1) for j in(-1,1)]
                if all(cv2.pointPolygonTest(c,(float(x),float(y)),False)>=0 for x,y in q): lo=m
                else: hi=m
            if lo>best[0]: best=(lo,cx,cy)
    return best
def straighten(im,mid):
    if mid in NO_PERSP: return im,None
    h,w=im.shape[:2]; r,p,c=solve(im)
    if c is None or c[0]-c[1]<.15: return im,None
    H=rot(r,p,w,h); s,cx,cy=inner(H,w,h)
    while s<.80:                      # never throw away more than ~20% of the frame width
        r*=.8;p*=.8;H=rot(r,p,w,h); s,cx,cy=inner(H,w,h)
    T=np.array([[1/s,0,-(cx-s*w/2)/s],[0,1/s,-(cy-s*h/2)/s],[0,0,1]])
    return cv2.warpPerspective(im,T@H,(w,h),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE),[round(r,2),round(p,2),round(s,3)]
def grade(im):
    x=im.astype(np.float32)/255; s=x[::6,::6].reshape(-1,3); mx,mn=s.max(1),s.min(1)
    k=(mx>.45)&(mx<.97)&((mx-mn)/(mx+1e-6)<.17); g=np.ones(3,np.float32)
    if k.mean()>.05:
        ill=np.median(s[k],0); tgt=np.array([.950,.985,1.0])*ill.mean()   # BGR, slightly warm neutral
        g=np.clip(tgt/ill,.82,1.2)**.8
    g=(g/float(g@np.array([.114,.587,.299]))).astype(np.float32)
    # blown highlights carry no colour information: fade the correction out so whites stay white
    hi=np.clip((x.max(2)-.86)/.13,0,1)[...,None]; hi=hi*hi*(3-2*hi)
    x=x*(1+(g-1)*(1-hi))
    lum=x@np.array([.114,.587,.299],np.float32); med=float(np.median(lum))
    gam=float(np.clip(np.log(.66)/np.log(np.clip(med,.05,.97)),.80,1.10))   # never darken much: finishes must read true
    y=np.power(np.clip(lum,0,1),gam); y=y-.016*np.sin(2*np.pi*np.clip(y,0,1))
    y=np.where(y>.86,.86+(1-np.exp(-(y-.86)/.14))*.125,y)                   # highlight roll-off
    x=x*(y/np.maximum(lum,1e-3))[...,None]
    x=np.clip(x,0,1); L=cv2.cvtColor((x*255).astype(np.uint8),cv2.COLOR_BGR2LAB)
    c=cv2.createCLAHE(1.6,(6,6)).apply(L[...,0]); L[...,0]=cv2.addWeighted(L[...,0],.72,c,.28,0)
    o=cv2.cvtColor(L,cv2.COLOR_LAB2BGR); b=cv2.GaussianBlur(o,(0,0),1.6)
    return cv2.addWeighted(o,1.35,b,-.35,0),[round(float(v),3) for v in g[::-1]],round(gam,2)
for m in M:
    i=m['id']; p=f'{up}/{i}.png'
    if (only and i not in only) or not os.path.exists(p): continue
    im=cv2.imread(p); im,per=straighten(im,i)
    if im.shape[1]>2400: im=cv2.resize(im,(2400,round(im.shape[0]*2400/im.shape[1])),interpolation=cv2.INTER_AREA)
    im,wb,gam=grade(im)
    rgb=Image.fromarray(im[...,::-1]); w,h=rgb.size
    if w>2400: rgb=rgb.resize((2400,round(h*2400/w)),Image.LANCZOS); w,h=rgb.size
    rgb.save(f'{pub}/enhanced/{i}.jpg',quality=90,subsampling=0)
    d=f"{pub}/{m['folder']}/{i}"
    a=3/2
    fx=m.get('focus',.5)
    def crop(a):
        cw,ch=(w,round(w/a)) if w/h<a else (round(h*a),h); x0=round((w-cw)*fx); y0=(h-ch)//2
        return rgb.crop((x0,y0,x0+cw,y0+ch))
    c=crop(a)
    for s in (1920,960,480): c.resize((s,round(s/a)),Image.LANCZOS).save(f'{d}-{s}.webp',quality=80,method=4)
    crop(4/5).resize((960,1200),Image.LANCZOS).save(f'{d}-portrait.webp',quality=80,method=4)
    log[i]={'perspective':per,'wb_rgb':wb,'gamma':gam,'size':[w,h]}; print(i,log[i],flush=True)
    json.dump(log[i],open(os.path.join(LOGS,i+'.json'),'w'))
