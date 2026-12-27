"""Joins the Google Flow clips in flow-clips/ into one looping hero (1280x720, 24 fps, silent) with cross-dissolves.
Clips are used whole: the visible Google watermark is left in place.
An optional last shot (e.g. the exterior made from the real photo by 5_photo_exterior.py) can be added.
usage: python 5_flow_hero.py <output.mp4> [extra-shot.mp4]"""
import os,sys,subprocess
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORDER=['standard-bedroom','deluxe-living','four-cots','deluxe-bedroom','standard-living','exterior']
D,F=4.0,.7
clips=[c for c in ORDER if os.path.exists(f'{R}/flow-clips/{c}.mp4')]; print('using',clips,'missing',[c for c in ORDER if c not in clips])
paths=[f'{R}/flow-clips/{c}.mp4' for c in clips]+sys.argv[2:3]
n=len(paths); a=['ffmpeg','-y','-loglevel','error']
for c in paths+paths[:1]: a+=['-i',c]
g=''.join(f'[{i}:v]trim=0:{D},setpts=PTS-STARTPTS,fps=24,settb=1/24,format=yuv420p[v{i}];' for i in range(n+1)); last='v0'
for i in range(1,n+1): g+=f'[{last}][v{i}]xfade=transition=fade:duration={F}:offset={i*(D-F):.3f}[x{i}];'; last=f'x{i}'
g+=f'[{last}]trim={F}:{F+n*(D-F):.3f},setpts=PTS-STARTPTS[o]'      # begins and ends on the same moment of clip 1, so it loops cleanly
a+=['-filter_complex',g,'-map','[o]','-an','-c:v','libx264','-preset','fast','-threads','3','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',sys.argv[1]]
subprocess.run(a,check=True); print(sys.argv[1],round(n*(D-F),1),'s',os.path.getsize(sys.argv[1])//1024,'KB')
