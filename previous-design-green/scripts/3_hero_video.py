"""Hero film from the graded photographs. Each shot is a virtual camera (dolly + slight pan/tilt) moving
over the real photo through a perspective transform, with cross-dissolves. No generated pixels.
usage: python 3_hero_video.py <public dir> desktop|mobile"""
import sys,subprocess,numpy as np,cv2
cv2.setNumThreads(2)
pub,kind=sys.argv[1:3]
W,H=(1920,1080) if kind=='desktop' else (720,1280)
FPS,LEN,FADE=30,3.9,.9
#        id, zoom start/end, pan x start/end, pan y start/end, yaw start/end, mobile focus x
S=[('standard-bedroom',1.04,1.17,-.01,.02,0,.03,-1.6,1.2,.56),
   ('deluxe-living',1.18,1.05,.04,-.02,.02,0,1.8,-1.0,.62),
   ('four-cots',1.05,1.16,-.03,.03,.02,.03,-1.4,1.6,.42),
   ('deluxe-bedroom',1.16,1.04,-.02,.01,.03,.0,1.4,-1.2,.45),
   ('standard-living',1.05,1.18,.03,-.02,.02,.04,1.5,-1.4,.45),
   ('exterior',1.16,1.04,.01,.0,.0,-.02,-.8,.8,.52)]
def load(i,fx):
    im=cv2.imread(f'{pub}/images/enhanced/{i}.jpg'); h,w=im.shape[:2]; a=W/H
    cw,ch=(w,int(w/a)) if w/h<a else (int(h*a),h)
    x=int(np.clip(fx*w-cw/2,0,w-cw)) if kind=='mobile' else (w-cw)//2; y=(h-ch)//2
    im=im[y:y+ch,x:x+cw]; s=1.2*W/im.shape[1]
    return cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC)
def frame(im,p,t):
    e=t*t*(3-2*t)*.35+t*.65                                            # nearly constant speed, soft ends
    z,px,py,yaw=[a+(b-a)*e for a,b in ((p[1],p[2]),(p[3],p[4]),(p[5],p[6]),(p[7],p[8]))]
    h,w=im.shape[:2]; f=1.1*W; r=np.radians(yaw)
    A=np.array([[W/w,0,-W/2],[0,H/h,-H/2],[0,0,1.]])
    R=np.array([[np.cos(r),0,np.sin(r)],[0,1,0],[-np.sin(r),0,np.cos(r)]])
    K=np.diag([f,f,1.]); z=max(z,1+2*max(abs(px),abs(py))+abs(yaw)*.026)   # never show an edge
    T=np.array([[z,0,W/2-px*W],[0,z,H/2-py*H],[0,0,1.]])
    return cv2.warpPerspective(im,T@K@R@np.linalg.inv(K)@A,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
step=LEN-FADE; total=int(len(S)*step*FPS); ims=[load(s[0],s[9]) for s in S]
out=f'{pub}/videos/hero/hero-{kind}.mp4'
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','fast','-threads','2','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart','-an',out],stdin=subprocess.PIPE)
for n in range(total):
    t=n/FPS; k=int(t//step); u=t-k*step; a=frame(ims[k],S[k],(u+0)/LEN if True else 0)
    if u<FADE:                                                          # previous shot finishing (loops seamlessly)
        j=(k-1)%len(S); q=u/FADE; q=q*q*(3-2*q); b=frame(ims[j],S[j],(u+step)/LEN); a=cv2.addWeighted(a,q,b,1-q,0)
    ff.stdin.write(a.tobytes())
    if kind=='desktop' and n==int(1.5*FPS): cv2.imwrite(f'{pub}/videos/hero/hero-poster.webp',a,[cv2.IMWRITE_WEBP_QUALITY,78])
ff.stdin.close(); print(out,ff.wait(),total/FPS,'s')
