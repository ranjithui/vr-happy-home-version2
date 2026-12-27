"""Exterior shot made only by moving across the real photo (no generated pixels), matched to the Flow clips: 1280x720, 24 fps, 4 s.
usage: python 5_photo_exterior.py <output.mp4>"""
import os,sys,subprocess,cv2,numpy as np
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); im=cv2.imdecode(np.fromfile(f'{R}/flow-input/exterior-frame.jpg',np.uint8),1); H,W=im.shape[:2]
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s','1280x720','-r','24','-i','-','-c:v','libx264','-crf','14','-pix_fmt','yuv420p',sys.argv[1]],stdin=subprocess.PIPE)
for i in range(96):
    t=i/95; z=1+.14*t; w=W/z; h=H/z; x=(W-w)*.45; y=(H-h)*.45; s=1280/w
    p.stdin.write(cv2.warpAffine(im,np.float32([[s,0,-x*s],[0,s,-y*s]]),(1280,720),flags=cv2.INTER_AREA if s<.8 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).tobytes())
p.stdin.close(); sys.exit(p.wait())
