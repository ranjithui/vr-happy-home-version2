"""Cuts the approved clips in flow-clips/ into the short loading film. Nothing is generated; clips are only trimmed, sped up and joined.
The clips are 1280x720. The 4K film enlarges and sharpens each clip before the cuts, so the transitions are true 4K; it cannot add detail the clips never had.
usage: python scripts/6_intro.py [intro-4k | intro-desktop]   (no name: both)"""
import os, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{R}/public/videos/intro'
# clip, start second, seconds on screen, speed
CUT = [('deluxe-living', .3, 1.7, 1.9), ('standard-living', .2, 1.7, 1.9), ('deluxe-bedroom', .3, 1.7, 2), ('four-cots', .2, 1.7, 2), ('exterior-from-photo', 0, 2.2, 1.5)]
F = .34
def film(name, w, h, crf, big):
    a = ['ffmpeg', '-y', '-v', 'error']; g = ''
    up = f'hqdn3d=1.2:1:2:2,scale={w}:{h}:flags=lanczos+accurate_rnd,cas=0.55,unsharp=7:7:0.5:7:7:0,' if big else f'scale={w}:{h},'
    for i, (c, s, d, v) in enumerate(CUT):
        a += ['-i', f'{R}/flow-clips/{c}.mp4']
        g += f'[{i}:v]trim={s}:{s + d * v:.3f},setpts=(PTS-STARTPTS)/{v},fps=30,settb=1/30,{up}format=yuv420p[v{i}];'
    last, t = 'v0', CUT[0][2]; marks = [0]
    for i in range(1, len(CUT)):
        g += f'[{last}][v{i}]xfade=transition=vertopen:duration={F}:offset={t - F:.3f}[x{i}];'; marks.append(round(t - F, 2)); last = f'x{i}'; t += CUT[i][2] - F
    subprocess.run(a + ['-filter_complex', g.rstrip(';'), '-map', f'[{last}]', '-an', '-c:v', 'libx264', '-preset', 'medium' if big else 'slow', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{OUT}/{name}.mp4'], check=True)
    print(name, os.path.getsize(f'{OUT}/{name}.mp4') // 1024, 'KB', 'length', round(t, 2), 'cuts at', marks)
for name, *how in (('intro-desktop', 1280, 720, 23, False), ('intro-4k', 3840, 2160, 26, True)):
    if len(sys.argv) < 2 or name in sys.argv[1:]: film(name, *how)
if len(sys.argv) > 1 and 'intro-desktop' not in sys.argv: sys.exit()
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{OUT}/intro-desktop.mp4', '-frames:v', '1', '-c:v', 'libwebp', '-quality', '78', f'{OUT}/intro-poster.webp'], check=True)
